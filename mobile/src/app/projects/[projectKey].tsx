import { Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { type Card, firstColumn, latestCards, sortCards, TREE_LIMIT } from "../../../../src/lib/board";
import {
  PRIORITY_NAMES,
  stageHint,
  type StageNames,
  stageName,
  TICKET_STATUSES,
  type TicketStatus,
} from "../../../../src/lib/ticket-fields";
import { ApiError, request } from "../../api";
import { useSession } from "../../session";
import { Sheet } from "../../sheet";
import { useTheme } from "../../theme";

type Project = { name: string; stageNames?: StageNames };
type Ticket = Omit<Card, "comments" | "updatedAt"> & { updatedAt: string };

// The list of tickets has no comment counts, and the sorting rules do not look at them.
const card = (ticket: Ticket): Card => ({ ...ticket, comments: 0, updatedAt: Date.parse(ticket.updatedAt) });

export default function Board() {
  const { projectKey } = useLocalSearchParams<{ projectKey: string }>();
  const { token, signOut } = useSession();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [project, setProject] = useState<Project>();
  const [cards, setCards] = useState<Card[]>();
  const [tab, setTab] = useState<TicketStatus>();
  const [showOlder, setShowOlder] = useState(false);
  const [moving, setMoving] = useState<Card>();
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  // What went wrong, in words. A session that ran out goes back to the sign-in screen instead.
  const problemText = useCallback(
    (problem: unknown) => {
      if (problem instanceof ApiError && problem.status === 401) signOut();
      return problem instanceof Error ? problem.message : "Something went wrong.";
    },
    [signOut],
  );

  const load = useCallback(async () => {
    try {
      const [found, tickets] = await Promise.all([
        request<Project>(`/projects/${projectKey}`, { token: token! }),
        request<Ticket[]>(`/projects/${projectKey}/tickets`, { token: token! }),
      ]);
      const loaded = tickets.map(card);
      setProject(found);
      setCards(loaded);
      // Chosen once, so a refresh does not move away from the stage being read.
      setTab((current) => current ?? firstColumn(loaded));
      setError(undefined);
    } catch (problem) {
      setError(`${problemText(problem)} Pull down to try again.`);
    }
  }, [projectKey, token, problemText]);

  useEffect(() => {
    load();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    setNotice(undefined);
    await load();
    setRefreshing(false);
  }

  const name = (status: TicketStatus) => stageName(status, project?.stageNames);
  const place = (key: string, status: TicketStatus) =>
    setCards((all) => all?.map((each) => (each.key === key ? { ...each, status } : each)));

  async function move(ticket: Card, to: TicketStatus) {
    setMoving(undefined);
    if (to === ticket.status) return;
    setError(undefined);
    setNotice(`${ticket.key} moved to ${name(to)}`);
    place(ticket.key, to); // shown at once, and put back if saving fails
    try {
      await request(`/tickets/${ticket.key}`, { method: "PATCH", token: token!, body: { status: to } });
    } catch (problem) {
      place(ticket.key, ticket.status);
      setNotice(undefined);
      setError(`${ticket.key} is back in ${name(ticket.status)}. ${problemText(problem)}`);
    }
  }

  /** Saves a ticket in the stage being read. Resolves to what went wrong, if anything did. */
  async function create(status: TicketStatus, title: string) {
    try {
      const made = await request<Ticket>(`/projects/${projectKey}/tickets`, {
        token: token!,
        body: { title, status },
      });
      setCards((all) => [...(all ?? []), card(made)]);
      setError(undefined);
      setNotice(`${made.key} added to ${name(status)}`);
      setCreating(false);
    } catch (problem) {
      return problemText(problem);
    }
  }

  const here = cards?.filter((each) => each.status === tab) ?? [];
  const limited = tab === "tree" && !showOlder;
  const hint = tab && stageHint(tab, project?.stageNames);

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: project?.name ?? projectKey }} />

      <View
        accessibilityRole="tablist"
        style={[styles.tabs, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        {TICKET_STATUSES.map((status) => {
          const chosen = status === tab;
          const color = chosen ? theme.stages[status] : theme.muted;
          return (
            <Pressable
              key={status}
              accessibilityRole="tab"
              accessibilityState={{ selected: chosen }}
              onPress={() => setTab(status)}
              style={[styles.tab, { borderBottomColor: chosen ? color : "transparent" }]}
            >
              <Text numberOfLines={1} style={[styles.tabName, { color }]}>
                {name(status)}
              </Text>
              <Text style={{ color: theme.muted }}>{cards?.filter((each) => each.status === status).length ?? " "}</Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={limited ? latestCards(here) : sortCards(here)}
        keyExtractor={(each) => each.key}
        contentContainerStyle={[styles.list, tab === "tree" && { paddingBottom: insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListHeaderComponent={
          error || notice || hint ? (
            <View accessibilityLiveRegion="polite" style={styles.head}>
              {!!error && (
                <Text accessibilityRole="alert" style={{ color: theme.error }}>
                  {error}
                </Text>
              )}
              {!!notice && <Text style={{ color: theme.accent }}>{notice}</Text>}
              {!!hint && <Text style={{ color: theme.muted }}>{hint}</Text>}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          error && !cards ? undefined : (
            <Text style={{ color: theme.muted }}>{cards ? "Nothing here." : "Loading tickets"}</Text>
          )
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border, borderLeftColor: theme.stages[item.status] },
            ]}
          >
            <Text style={[styles.title, { color: theme.text }]}>{item.title}</Text>
            <View style={styles.meta}>
              <Text style={[styles.about, { color: theme.muted }]}>
                {item.key} · {item.type[0].toUpperCase() + item.type.slice(1)} · {PRIORITY_NAMES[item.priority]}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Move ${item.key}`}
                onPress={() => setMoving(item)}
                style={styles.button}
              >
                <Text style={[styles.action, { color: theme.accent }]}>Move</Text>
              </Pressable>
            </View>
          </View>
        )}
        ListFooterComponent={
          tab === "tree" && here.length > TREE_LIMIT ? (
            <Pressable accessibilityRole="button" onPress={() => setShowOlder(!showOlder)} style={styles.button}>
              <Text style={[styles.action, { color: theme.accent }]}>
                {showOlder ? "Show fewer" : `Show older (${here.length - TREE_LIMIT})`}
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      {/* Finished work is not created, so Tree has no Create. */}
      {cards && tab && tab !== "tree" && (
        <View style={[styles.bar, { borderColor: theme.border, paddingBottom: insets.bottom + 12 }]}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCreating(true)}
            style={[styles.primary, { backgroundColor: theme.accent }]}
          >
            <Text style={[styles.action, { color: theme.onAccent }]}>Create ticket</Text>
          </Pressable>
        </View>
      )}

      {moving && (
        <Sheet title={`Move ${moving.key} to`} close={() => setMoving(undefined)}>
          {TICKET_STATUSES.map((status) => (
            <Pressable
              key={status}
              accessibilityRole="button"
              accessibilityState={{ selected: status === moving.status }}
              onPress={() => move(moving, status)}
              style={[styles.choice, { borderColor: status === moving.status ? theme.accent : theme.border }]}
            >
              <View style={[styles.dot, { backgroundColor: theme.stages[status] }]} />
              <Text style={[styles.title, styles.about, { color: theme.text }]}>{name(status)}</Text>
              <Text style={{ color: theme.muted }}>
                {status === moving.status ? "Here now" : stageHint(status, project?.stageNames)}
              </Text>
            </Pressable>
          ))}
        </Sheet>
      )}

      {creating && tab && (
        <NewTicket stage={name(tab)} close={() => setCreating(false)} create={(title) => create(tab, title)} />
      )}
    </View>
  );
}

type NewTicketProps = {
  stage: string;
  close: () => void;
  /** Resolves to what went wrong, or to nothing once the ticket is saved. */
  create: (title: string) => Promise<string | undefined>;
};

/** Keeps what was typed until it is saved. */
function NewTicket({ stage, close, create }: NewTicketProps) {
  const theme = useTheme();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const off = busy || !title.trim();

  async function submit() {
    if (off) return;
    setBusy(true);
    setError(undefined);
    const problem = await create(title.trim());
    if (!problem) return;
    setError(problem);
    setBusy(false);
  }

  return (
    <Sheet title={`New ticket in ${stage}`} close={close}>
      <TextInput
        accessibilityLabel="Title"
        placeholder="What needs to be done?"
        placeholderTextColor={theme.muted}
        autoFocus
        maxLength={200}
        returnKeyType="done"
        value={title}
        onChangeText={setTitle}
        onSubmitEditing={submit}
        style={[styles.input, { color: theme.text, backgroundColor: theme.field, borderColor: theme.borderInput }]}
      />
      {error && (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: off }}
        disabled={off}
        onPress={submit}
        style={[styles.primary, { backgroundColor: theme.accent, opacity: off ? 0.6 : 1 }]}
      >
        <Text style={[styles.action, { color: theme.onAccent }]}>{busy ? "Saving" : "Create"}</Text>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabs: { flexDirection: "row", borderBottomWidth: 1 },
  tab: { flex: 1, minHeight: 56, alignItems: "center", paddingVertical: 8, paddingHorizontal: 4, borderBottomWidth: 3 },
  tabName: { fontWeight: "600" },
  list: { padding: 16, gap: 12 },
  head: { gap: 4 },
  card: { paddingTop: 12, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderLeftWidth: 4 },
  title: { fontSize: 16, fontWeight: "600" },
  meta: { flexDirection: "row", alignItems: "center", gap: 8 },
  about: { flex: 1 },
  button: { minHeight: 44, minWidth: 44, paddingHorizontal: 8, alignItems: "center", justifyContent: "center" },
  action: { fontSize: 16, fontWeight: "600" },
  bar: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1 },
  primary: { minHeight: 48, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  choice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 6,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 6, paddingHorizontal: 12, fontSize: 16 },
});
