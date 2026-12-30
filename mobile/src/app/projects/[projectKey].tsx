import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BuildState } from "../../../../src/lib/shapes";
import { type Card, firstColumn, latestCards, sortCards, TREE_LIMIT } from "../../../../src/lib/board";
import {
  DEFAULT_TYPE,
  PRIORITY_NAMES,
  type StageNames,
  stageWords,
  TICKET_PRIORITIES,
  TICKET_TYPES,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "../../../../src/lib/ticket-fields";
import { request } from "../../api";
import { Icon, type IconName, PriorityShape } from "../../icons";
import { useProblemText, useSession } from "../../session";
import { Sheet, StageChoices } from "../../sheet";
import { Loading, Sk, SkLine } from "../../skeleton";
import { useTheme } from "../../theme";
import { typeName } from "../../words";

type Project = { name: string; stages?: TicketStatus[]; stageNames?: StageNames; treeNames?: boolean };
type Ticket = Omit<Card, "comments" | "files" | "updatedAt"> & { updatedAt: string };
type Activity = {
  comments: Record<string, number>;
  commits: Record<string, number>;
  builds: Record<string, { state: BuildState }>;
};

// Comment counts come with the activity, and the sorting rules do not look at them.
/** A tab's width once there are too many to share the screen. */
const TAB = 96;

const card = (ticket: Ticket): Card => ({ ...ticket, comments: 0, files: 0, updatedAt: Date.parse(ticket.updatedAt) });

export default function Board() {
  // The list it was opened from passes the name, so the heading does not start as the key.
  const { projectKey, name: known } = useLocalSearchParams<{ projectKey: string; name?: string }>();
  const { token } = useSession();
  const problemText = useProblemText();
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [project, setProject] = useState<Project>();
  const [cards, setCards] = useState<Card[]>();
  const [activity, setActivity] = useState<Activity>();
  const [tab, setTab] = useState<TicketStatus>();
  const [showOlder, setShowOlder] = useState(false);
  const [moving, setMoving] = useState<Card>();
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  const load = useCallback(async () => {
    try {
      const [found, tickets] = await Promise.all([
        request<Project>(`/projects/${projectKey}`, { token: token! }),
        request<Ticket[]>(`/projects/${projectKey}/tickets`, { token: token! }),
      ]);
      const loaded = tickets.map(card);
      setProject(found);
      setCards(loaded);
      // Kept over a refresh, unless the stage being read has been turned off.
      const { list } = stageWords(found);
      setTab((current) => (current && list.includes(current) ? current : firstColumn(loaded)));
      setError(undefined);
      // Asked after the cards, since GitHub can be slow. Without it they show no counts.
      request<Activity>(`/projects/${projectKey}/activity`, { token: token! }).then(setActivity, () => {});
    } catch (problem) {
      setError(`${problemText(problem)} Pull down to try again.`);
    }
  }, [projectKey, token, problemText]);

  // Read again on coming back, since a ticket may have changed on its own screen.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function refresh() {
    setRefreshing(true);
    setNotice(undefined);
    await load();
    setRefreshing(false);
  }

  const stages = stageWords(project);
  const name = stages.name;
  // Up to four tabs share the width. More keep a readable width, and scroll to the open one.
  const many = stages.list.length > 4;
  const tabs = useRef<ScrollViewInstance>(null);
  const { width } = useWindowDimensions();
  const at = tab ? stages.list.indexOf(tab) : 0;
  const reveal = useCallback(() => {
    if (many) tabs.current?.scrollTo({ x: at * TAB - (width - TAB) / 2, animated: false });
  }, [many, at, width]);
  useEffect(reveal, [reveal]);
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
  async function create(status: TicketStatus, ticket: NewFields) {
    try {
      const made = await request<Ticket>(`/projects/${projectKey}/tickets`, {
        token: token!,
        body: { ...ticket, status },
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
  const hint = tab && stages.hint(tab);
  // Work is not created finished or dropped.
  const creatable = tab && tab !== "tree" && tab !== "fallen";

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: project?.name ?? known ?? projectKey }} />

      <View style={[styles.tabs, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <ScrollView
          ref={tabs}
          horizontal
          accessibilityRole="tablist"
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => requestAnimationFrame(reveal)}
        >
          {stages.list.map((status) => {
            const chosen = status === tab;
            const color = chosen ? theme.stages[status] : theme.muted;
            return (
              <Pressable
                key={status}
                accessibilityRole="tab"
                accessibilityState={{ selected: chosen }}
                onPress={() => setTab(status)}
                style={[
                  styles.tab,
                  { width: many ? TAB : width / stages.list.length, borderBottomColor: chosen ? color : "transparent" },
                ]}
              >
                <Text numberOfLines={1} style={[styles.tabName, { color }]}>
                  {name(status)}
                </Text>
                {cards ? (
                  <Text style={{ color: theme.muted }}>{cards.filter((each) => each.status === status).length}</Text>
                ) : (
                  <SkLine w={16} />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={limited ? latestCards(here) : sortCards(here)}
        keyExtractor={(each) => each.key}
        contentContainerStyle={[styles.list, !creatable && { paddingBottom: insets.bottom + 16 }]}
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
          cards ? <Text style={{ color: theme.muted }}>Nothing here.</Text> : error ? undefined : <CardsSkeleton />
        }
        renderItem={({ item }) => (
          // The whole card opens the ticket. Move sits inside it and takes its own taps.
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.key} ${item.title}`}
            onPress={() =>
              router.push({ pathname: "/tickets/[ticketKey]", params: { ticketKey: item.key, title: item.title } })
            }
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: theme.surface,
                borderColor: pressed ? theme.accent : theme.border,
                borderLeftColor: theme.stages[item.status],
                opacity: item.status === "fallen" ? 0.7 : 1,
              },
            ]}
          >
            <Text style={[styles.title, { color: theme.text }]}>{item.title}</Text>
            <View style={styles.meta}>
              <CardMarks
                card={item}
                comments={activity?.comments[item.key]}
                commits={activity?.commits[item.key]}
                build={activity?.builds[item.key]?.state}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Move ${item.key}`}
                onPress={() => setMoving(item)}
                style={styles.button}
              >
                <Text style={[styles.action, { color: theme.accent }]}>Move</Text>
              </Pressable>
            </View>
          </Pressable>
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

      {cards && creatable && (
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
          <StageChoices stages={stages} current={moving.status} press={(status) => move(moving, status)} />
        </Sheet>
      )}

      {creating && tab && (
        <NewTicket stage={name(tab)} close={() => setCreating(false)} create={(ticket) => create(tab, ticket)} />
      )}
    </View>
  );
}

/** The first column's cards, before they have arrived. */
function CardsSkeleton() {
  const theme = useTheme();
  const box = { backgroundColor: theme.surface, borderColor: theme.border, borderLeftColor: theme.skeleton };

  return (
    <Loading what="tickets">
      <View style={styles.waiting}>
        {/* The line saying what the stage means, which sits above its cards. */}
        <SkLine w={72} line={19} />
        {(["80%", "55%", "70%"] as const).map((width) => (
          <View key={width} style={[styles.card, box]}>
            <SkLine w={width} line={22} h={14} />
            <View style={[styles.meta, styles.button]}>
              <Sk w={20} h={20} />
              <Sk w={64} />
              <View style={styles.marks} />
              <Sk w={40} />
            </View>
          </View>
        ))}
      </View>
    </Loading>
  );
}

const counted = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;
const BUILD_WORDS: Record<BuildState, string> = { passing: "passed", running: "running", failing: "failed" };

type MarksProps = { card: Card; comments?: number; commits?: number; build?: BuildState };

/** The icons a card shows on the website, each named for screen readers. */
function CardMarks({ card, comments, commits, build }: MarksProps) {
  const theme = useTheme();
  const mark = (label: string, icon: ReactNode, count?: number) => (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={styles.mark}>
      {icon}
      {count !== undefined && <Text style={{ color: theme.muted }}>{count}</Text>}
    </View>
  );
  const plain = (name: IconName) => <Icon name={name} color={theme.muted} />;

  return (
    <View style={styles.marks}>
      {mark(typeName(card.type), <Icon name={card.type} color={theme.types[card.type]} />)}
      <Text style={{ color: theme.muted }}>{card.key}</Text>
      {mark(
        `${PRIORITY_NAMES[card.priority]} priority`,
        <PriorityShape priority={card.priority} color={theme.priorities[card.priority]} />,
      )}
      {build && (
        <View style={[styles.build, build === "failing" && { backgroundColor: theme.failingFill }]}>
          {mark(`Build ${BUILD_WORDS[build]}`, <Icon name={build} color={theme.builds[build]} />)}
        </View>
      )}
      {!!comments && mark(counted(comments, "comment"), plain("comment"), comments)}
      {!!commits && mark(counted(commits, "commit"), plain("commit"), commits)}
    </View>
  );
}

type NewFields = { title: string; type: TicketType; priority: TicketPriority };

type NewTicketProps = {
  stage: string;
  close: () => void;
  /** Resolves to what went wrong, or to nothing once the ticket is saved. */
  create: (ticket: NewFields) => Promise<string | undefined>;
};

/** Keeps what was typed until it is saved. */
function NewTicket({ stage, close, create }: NewTicketProps) {
  const theme = useTheme();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<TicketType>(DEFAULT_TYPE);
  const [priority, setPriority] = useState<TicketPriority>("medium");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const off = busy || !title.trim();

  async function submit() {
    if (off) return;
    setBusy(true);
    setError(undefined);
    const problem = await create({ title: title.trim(), type, priority });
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
      <View accessibilityRole="radiogroup" accessibilityLabel="Type" style={styles.chips}>
        {TICKET_TYPES.map((each) => (
          <Chip key={each} label={typeName(each)} chosen={each === type} press={() => setType(each)}>
            <Icon name={each} color={theme.types[each]} />
          </Chip>
        ))}
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Priority" style={styles.chips}>
        {TICKET_PRIORITIES.map((each) => (
          <Chip key={each} label={PRIORITY_NAMES[each]} chosen={each === priority} press={() => setPriority(each)}>
            <PriorityShape priority={each} color={theme.priorities[each]} />
          </Chip>
        ))}
      </View>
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

type ChipProps = { label: string; chosen: boolean; press: () => void; children: ReactNode };

function Chip({ label, chosen, press, children }: ChipProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen }}
      onPress={press}
      style={[
        styles.chip,
        { borderColor: chosen ? theme.accent : theme.border, backgroundColor: chosen ? theme.field : theme.surface },
      ]}
    >
      {children}
      <Text style={{ color: theme.text, fontWeight: chosen ? "700" : "400" }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabs: { borderBottomWidth: 1 },
  tab: { minHeight: 56, alignItems: "center", paddingVertical: 8, paddingHorizontal: 4, borderBottomWidth: 3 },
  tabName: { fontWeight: "600" },
  list: { padding: 16, gap: 12 },
  waiting: { gap: 12 },
  head: { gap: 4 },
  card: { paddingTop: 12, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderLeftWidth: 4 },
  title: { fontSize: 16, fontWeight: "600" },
  meta: { flexDirection: "row", alignItems: "center", gap: 8 },
  marks: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  mark: { flexDirection: "row", alignItems: "center", gap: 2 },
  build: { borderRadius: 4, padding: 2 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 12, borderWidth: 1.5, borderRadius: 6 },
  button: { minHeight: 44, minWidth: 44, paddingHorizontal: 8, alignItems: "center", justifyContent: "center" },
  action: { fontSize: 16, fontWeight: "600" },
  bar: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1 },
  primary: { minHeight: 48, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 6, paddingHorizontal: 12, fontSize: 16 },
});
