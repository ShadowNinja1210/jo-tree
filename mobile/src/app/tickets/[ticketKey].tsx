import { Stack, useLocalSearchParams, useNavigation, usePreventRemove } from "expo-router";
import { type ComponentRef, useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  PRIORITY_NAMES,
  stageHint,
  type StageNames,
  stageName,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TICKET_TYPES,
  type TicketPriority,
  type TicketStatus,
  type TicketType,
} from "../../../../src/lib/ticket-fields";
import { setItem } from "../../../../src/lib/markdown";
import { request } from "../../api";
import { type Attachment, Attachments } from "../../attachments";
import { Markdown } from "../../markdown";
import { useProblemText, useSession } from "../../session";
import { Choice, Sheet } from "../../sheet";
import { Loading, Sk, SkLine } from "../../skeleton";
import { useTheme } from "../../theme";
import { typeName } from "../../words";

type Ticket = {
  key: string;
  projectKey: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  type: TicketType;
  createdAt: string;
  updatedAt: string;
};
type Comment = { body: string; createdAt: string };
type Commit = { sha: string; url: string; title: string; author: string; date: string };
type Commits = { repo: string; commits: Commit[] };
type Field = "status" | "type" | "priority";
/** What has been typed and not saved yet. A field that is left out is as saved. */
type Draft = { title?: string; description?: string };

const when = (iso: string) => new Date(iso).toLocaleString();

export default function TicketScreen() {
  // A board or list passes the title it was showing, so it is there at once.
  const { ticketKey, title: known } = useLocalSearchParams<{ ticketKey: string; title?: string }>();
  const { token } = useSession();
  const problemText = useProblemText();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const [ticket, setTicket] = useState<Ticket>();
  const [stageNames, setStageNames] = useState<StageNames>();
  const [comments, setComments] = useState<Comment[]>();
  const [files, setFiles] = useState<Attachment[]>([]);
  const [commits, setCommits] = useState<Commits>();
  const [commitsError, setCommitsError] = useState<string>();
  const [draft, setDraft] = useState<Draft>({});
  const [comment, setComment] = useState("");
  const [choosing, setChoosing] = useState<Field>();
  const [busy, setBusy] = useState<"text" | "comment">();
  const [editing, setEditing] = useState(false); // the description, as plain text
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string>();

  // How far down the screen starts, so the keyboard is avoided by the right amount.
  const screen = useRef<ComponentRef<typeof View>>(null);
  const [top, setTop] = useState(0);

  const load = useCallback(async () => {
    const auth = { token: token! };
    // GitHub can be slow, so the rest of the ticket does not wait for it.
    const found = request<Commits>(`/tickets/${ticketKey}/commits`, auth).then(
      (result) => {
        setCommits(result);
        setCommitsError(undefined);
      },
      (problem) => setCommitsError(problemText(problem)),
    );
    try {
      const [loaded, list, attached] = await Promise.all([
        request<Ticket>(`/tickets/${ticketKey}`, auth),
        request<Comment[]>(`/tickets/${ticketKey}/comments`, auth),
        request<Attachment[]>(`/tickets/${ticketKey}/attachments`, auth),
      ]);
      const project = await request<{ stageNames?: StageNames }>(`/projects/${loaded.projectKey}`, auth);
      setTicket(loaded);
      setStageNames(project.stageNames);
      setComments(list);
      setFiles(attached);
      setError(undefined);
    } catch (problem) {
      setError(`${problemText(problem)} Pull down to try again.`);
    }
    return found;
  }, [ticketKey, token, problemText]);

  useEffect(() => {
    load();
  }, [load]);

  // Android's Back hides the keyboard and leaves the box focused, so this ends the editing too.
  useEffect(() => {
    const hidden = Keyboard.addListener("keyboardDidHide", () => setEditing(false));
    return () => hidden.remove();
  }, []);

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const title = draft.title ?? ticket?.title ?? "";
  const description = draft.description ?? ticket?.description ?? "";
  const changed = !!ticket && (title !== ticket.title || description !== ticket.description);

  // Leaving with something typed and not saved asks first.
  usePreventRemove(changed || !!comment.trim(), ({ data }) => {
    Alert.alert("Discard changes?", "What you typed has not been saved.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const patch = (body: object) =>
    request<Ticket>(`/tickets/${ticketKey}`, { method: "PATCH", token: token!, body });

  async function saveText() {
    const sent: Draft = {};
    if (title !== ticket!.title) sent.title = title;
    if (description !== ticket!.description) sent.description = description;
    setBusy("text");
    setError(undefined);
    try {
      setTicket(await patch(sent));
      // Anything typed while this was saving stays, still unsaved.
      setDraft((now) => ({
        title: now.title === sent.title ? undefined : now.title,
        description: now.description === sent.description ? undefined : now.description,
      }));
    } catch (problem) {
      setError(`Not saved. ${problemText(problem)}`);
    }
    setBusy(undefined);
  }

  /** Shows the choice at once, and puts the old one back if saving fails. */
  async function choose<F extends Field>(field: F, value: Ticket[F]) {
    setChoosing(undefined);
    const before = ticket![field];
    if (value === before) return;
    setError(undefined);
    setTicket((now) => now && { ...now, [field]: value });
    try {
      await patch({ [field]: value });
    } catch (problem) {
      setTicket((now) => now && { ...now, [field]: before });
      setError(`Not saved. ${problemText(problem)}`);
    }
  }

  /** Saves a tick at once. With other words not saved yet, it waits for Save with them. */
  async function tick(line: number, done: boolean) {
    const next = setItem(description, line, done);
    if (draft.description !== undefined) return setDraft((now) => ({ ...now, description: next }));
    const before = ticket!.description;
    setError(undefined);
    setTicket((now) => now && { ...now, description: next });
    try {
      await patch({ description: next });
    } catch (problem) {
      setTicket((now) => now && { ...now, description: before });
      setError(`Not saved. ${problemText(problem)}`);
    }
  }

  async function addComment() {
    const body = comment.trim();
    setBusy("comment");
    setError(undefined);
    try {
      const made = await request<Comment>(`/tickets/${ticketKey}/comments`, { token: token!, body: { body } });
      setComments((all) => [...(all ?? []), made]);
      setComment("");
    } catch (problem) {
      setError(`Comment not added. ${problemText(problem)}`);
    }
    setBusy(undefined);
  }

  const field = [styles.input, { color: theme.text, backgroundColor: theme.field, borderColor: theme.borderInput }];
  const heading = [styles.heading, { color: theme.text }];
  const muted = { color: theme.muted };

  function button(label: string, off: boolean, press: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: off }}
        disabled={off}
        onPress={press}
        style={[styles.primary, { backgroundColor: theme.accent, opacity: off ? 0.6 : 1 }]}
      >
        <Text style={[styles.action, { color: theme.onAccent }]}>{label}</Text>
      </Pressable>
    );
  }

  function row(name: Field, label: string, value: string, dot?: string) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}. Change`}
        onPress={() => setChoosing(name)}
        style={[styles.row, { borderColor: theme.border, backgroundColor: theme.surface }]}
      >
        <Text style={[styles.label, muted]}>{label}</Text>
        {dot && <View style={[styles.dot, { backgroundColor: dot }]} />}
        <Text style={[styles.value, { color: theme.text }]}>{value}</Text>
        <Text style={[styles.action, { color: theme.accent }]}>Change</Text>
      </Pressable>
    );
  }

  const box = { backgroundColor: theme.surface, borderColor: theme.border };

  /** The screen before the ticket arrives: words that never change are real, the rest are blocks. */
  const waiting = (
    <Loading what="ticket">
      <View style={styles.waiting}>
        <View style={field}>
          {known ? <Text style={[styles.title, { color: theme.text }]}>{known}</Text> : <SkLine w="70%" line={26} h={18} />}
        </View>
        {["Stage", "Type", "Priority"].map((label) => (
          <View key={label} style={[styles.row, box]}>
            <Text style={[styles.label, muted]}>{label}</Text>
            <Sk w={96} />
          </View>
        ))}
        <Text style={heading}>Description</Text>
        <Sk w="100%" h={120} r={6} />
        <Text style={heading}>Comments</Text>
        <Sk w="100%" h={72} r={6} />
        <Text style={heading}>Commits</Text>
        <Sk w="100%" h={64} r={10} />
      </View>
    </Loading>
  );

  return (
    <View ref={screen} style={styles.screen} onLayout={() => screen.current?.measureInWindow((_x, y) => setTop(y))}>
      <Stack.Screen options={{ title: ticketKey }} />
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top} style={styles.screen}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + 24 }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        >
          {!!error && (
            <Text accessibilityRole="alert" style={{ color: theme.error }}>
              {error}
            </Text>
          )}

          {!ticket ? (
            !error && waiting
          ) : (
            <>
              <TextInput
                accessibilityLabel="Title"
                multiline
                submitBehavior="blurAndSubmit"
                maxLength={200}
                value={title}
                onChangeText={(text) => setDraft((now) => ({ ...now, title: text.replace(/\n/g, " ") }))}
                style={[field, styles.title]}
              />

              {row("status", "Stage", stageName(ticket.status, stageNames), theme.stages[ticket.status])}
              {row("type", "Type", typeName(ticket.type))}
              {row("priority", "Priority", PRIORITY_NAMES[ticket.priority])}

              <View style={styles.headingRow}>
                <Text accessibilityRole="header" style={heading}>
                  Description
                </Text>
                {!editing && !!description.trim() && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Edit description"
                    onPress={() => setEditing(true)}
                    hitSlop={12}
                    style={styles.edit}
                  >
                    <Text style={[styles.action, { color: theme.accent }]}>Edit</Text>
                  </Pressable>
                )}
              </View>
              {!editing && description.trim() ? (
                <Markdown source={description} press={() => setEditing(true)} tick={tick} />
              ) : (
                <TextInput
                  accessibilityLabel="Description"
                  multiline
                  autoFocus={editing}
                  maxLength={20_000}
                  placeholder="Add a description"
                  placeholderTextColor={theme.muted}
                  value={description}
                  onFocus={() => setEditing(true)}
                  onBlur={() => setEditing(false)}
                  onChangeText={(text) => setDraft((now) => ({ ...now, description: text }))}
                  style={[field, styles.long]}
                />
              )}
              {changed && button(busy === "text" ? "Saving" : "Save", busy === "text" || !title.trim(), saveText)}

              <Attachments ticketKey={ticket.key} files={files} change={setFiles} />

              <Text accessibilityRole="header" style={heading}>
                Comments{comments?.length ? ` (${comments.length})` : ""}
              </Text>
              <TextInput
                accessibilityLabel="New comment"
                multiline
                maxLength={10_000}
                placeholder="Add a comment"
                placeholderTextColor={theme.muted}
                value={comment}
                onChangeText={setComment}
                style={[field, styles.short]}
              />
              {!!comment.trim() &&
                button(busy === "comment" ? "Adding" : "Add comment", busy === "comment", addComment)}
              {[...(comments ?? [])].reverse().map((each) => (
                <View
                  key={each.createdAt}
                  style={[styles.entry, { backgroundColor: theme.surface, borderColor: theme.border }]}
                >
                  <Markdown source={each.body} />
                  <Text style={muted}>{when(each.createdAt)}</Text>
                </View>
              ))}

              <Text accessibilityRole="header" style={heading}>
                Commits{commits?.commits.length ? ` (${commits.commits.length})` : ""}
              </Text>
              {commitsError ? (
                <Text style={{ color: theme.error }}>{commitsError}</Text>
              ) : !commits ? (
                <Loading what="commits">
                  <Sk w="100%" h={64} r={10} />
                </Loading>
              ) : commits.commits.length === 0 ? (
                <Text style={muted}>
                  {commits.repo ? `No commit mentions ${ticket.key} yet.` : "This project has no repository."}
                </Text>
              ) : (
                commits.commits.map((commit) => (
                  <Pressable
                    key={commit.sha}
                    accessibilityRole="link"
                    onPress={() => Linking.openURL(commit.url)}
                    style={[styles.entry, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  >
                    <Text style={{ color: theme.text }}>{commit.title}</Text>
                    <Text style={muted}>
                      {commit.sha.slice(0, 7)} · {commit.author} · {when(commit.date)}
                    </Text>
                  </Pressable>
                ))
              )}

              <Text style={[styles.dates, muted]}>
                Created {when(ticket.createdAt)}
                {"\n"}Updated {when(ticket.updatedAt)}
              </Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {ticket && choosing === "status" && (
        <Sheet title={`Move ${ticket.key} to`} close={() => setChoosing(undefined)}>
          {TICKET_STATUSES.map((status) => (
            <Choice
              key={status}
              label={stageName(status, stageNames)}
              note={stageHint(status, stageNames)}
              dot={theme.stages[status]}
              chosen={status === ticket.status}
              press={() => choose("status", status)}
            />
          ))}
        </Sheet>
      )}
      {ticket && choosing === "type" && (
        <Sheet title="Type" close={() => setChoosing(undefined)}>
          {TICKET_TYPES.map((type) => (
            <Choice key={type} label={typeName(type)} chosen={type === ticket.type} press={() => choose("type", type)} />
          ))}
        </Sheet>
      )}
      {ticket && choosing === "priority" && (
        <Sheet title="Priority" close={() => setChoosing(undefined)}>
          {[...TICKET_PRIORITIES].reverse().map((priority) => (
            <Choice
              key={priority}
              label={PRIORITY_NAMES[priority]}
              chosen={priority === ticket.priority}
              press={() => choose("priority", priority)}
            />
          ))}
        </Sheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: { padding: 16, gap: 10 },
  waiting: { gap: 10 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  title: { fontSize: 20, fontWeight: "700" },
  long: { minHeight: 120, textAlignVertical: "top" },
  short: { minHeight: 72, textAlignVertical: "top" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 6,
  },
  label: { width: 64 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  value: { flex: 1, fontSize: 16, fontWeight: "600" },
  heading: { fontSize: 18, fontWeight: "700", marginTop: 12 },
  headingRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  edit: { paddingHorizontal: 4 },
  primary: { minHeight: 48, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  action: { fontSize: 16, fontWeight: "600" },
  entry: { padding: 12, gap: 4, borderWidth: 1, borderRadius: 10 },
  dates: { marginTop: 12 },
});
