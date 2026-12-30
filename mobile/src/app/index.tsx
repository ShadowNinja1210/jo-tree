import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { byGroup } from "../../../src/lib/groups";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PRIORITY_NAMES, stageHint, type StageNames, stageName, stageWords, DEFAULT_STAGES, type TicketPriority, type TicketStatus, type TicketType, WORKING } from "../../../src/lib/ticket-fields";
import { ApiError, BASE, request } from "../api";
import { useClosedGroups } from "../closed-groups";
import { Icon, PriorityShape } from "../icons";
import { useSession } from "../session";
import { Loading, Sk, SkLine } from "../skeleton";
import { type Theme, useTheme } from "../theme";
import { Version } from "../version";
import { typeName } from "../words";

type Ticket = {
  key: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  type: TicketType;
  updatedAt: string;
};
type Project = { key: string; name: string; icon: string; image?: string; hue: keyof Theme["hues"]; repo?: string; stages?: TicketStatus[]; stageNames?: StageNames; treeNames?: boolean; group?: string };
type Found = Project & { tickets: Ticket[] };
/** A line of the list: the heading of a group, or a project, in a group or on its own. */
type Row = { group: string; count: number } | { project: Found; grouped: boolean };

const IN_PROGRESS_LIMIT = 5;

export default function Projects() {
  const { token, signOut } = useSession();
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [projects, setProjects] = useState<Found[]>();
  const [error, setError] = useState<string>();
  const [refreshing, setRefreshing] = useState(false);
  const [closed, toggle] = useClosedGroups();

  const load = useCallback(async () => {
    try {
      const found = await request<Project[]>("/projects", { token: token! });
      setProjects(
        await Promise.all(
          found.map(async (project) => ({
            ...project,
            tickets: await request<Ticket[]>(`/projects/${project.key}/tickets`, { token: token! }),
          })),
        ),
      );
      setError(undefined);
    } catch (problem) {
      // The session ran out, or the password changed.
      if (problem instanceof ApiError && problem.status === 401) return signOut();
      setError(problem instanceof Error ? problem.message : "Could not load the projects.");
    }
  }, [token, signOut]);

  // Read again on coming back, so the counts follow what was done on a board.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const working = (projects ?? [])
    .flatMap((project) => project.tickets)
    .filter((ticket) => WORKING.includes(ticket.status))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, IN_PROGRESS_LIMIT);

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const { groups, alone } = byGroup(projects ?? []);
  const rows: Row[] = [
    ...groups.flatMap(({ name, projects }) => [
      { group: name, count: projects.length },
      ...(closed.includes(name) ? [] : projects.map((project) => ({ project, grouped: true }))),
    ]),
    ...alone.map((project) => ({ project, grouped: false })),
  ];

  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => ("group" in row ? `group ${row.group}` : row.project.key)}
      contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      ListHeaderComponent={
        error ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error} Pull down to try again.
          </Text>
        ) : undefined
      }
      ListEmptyComponent={
        error ? undefined : projects ? (
          <Text style={{ color: theme.muted }}>No projects yet.</Text>
        ) : (
          <ProjectsSkeleton />
        )
      }
      renderItem={({ item: row }) => {
        if ("group" in row) {
          const open = !closed.includes(row.group);
          const size = row.count === 1 ? "1 project" : `${row.count} projects`;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${row.group}, ${size}`}
              accessibilityState={{ expanded: open }}
              onPress={() => toggle(row.group)}
              style={styles.group}
            >
              <View style={open && styles.turned}>
                <Icon name="next" color={theme.muted} size={20} />
              </View>
              <Text numberOfLines={1} style={[styles.name, styles.groupName, { color: theme.text }]}>
                {row.group}
              </Text>
              <Text style={{ color: theme.muted }}>{size}</Text>
            </Pressable>
          );
        }
        const item = row.project;
        return (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: "/projects/[projectKey]", params: { projectKey: item.key, name: item.name } })
            }
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: theme.surface, borderColor: pressed ? theme.accent : theme.border },
              // Set in from the edge, so it reads as part of the group above.
              row.grouped && styles.grouped,
            ]}
          >
            <View style={styles.top}>
              <View style={[styles.tile, { backgroundColor: theme.hues[item.hue] ?? theme.accent }]}>
                {item.image ? (
                  <Image
                    style={styles.picture}
                    source={{
                      uri: `${BASE}/api/projects/${item.key}/image?v=${item.image}`,
                      headers: { authorization: `Bearer ${token}` },
                    }}
                  />
                ) : (
                  <Text style={[styles.tileText, { color: theme.onAccent }]}>{item.icon}</Text>
                )}
              </View>
              <View style={styles.who}>
                <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
                  {item.name}
                </Text>
                <Text style={{ color: theme.muted }}>
                  {ticketCount(item)}
                </Text>
              </View>
              <Icon name="next" color={theme.muted} size={20} />
            </View>
            <Stages project={item} />
          </Pressable>
        );
      }}
      ListFooterComponent={
        <View style={styles.foot}>
          {!!projects?.length && (
            <View style={styles.working}>
              <Text accessibilityRole="header" style={[styles.name, { color: theme.text }]}>
                In progress
              </Text>
              {working.length === 0 && <Text style={{ color: theme.muted }}>Nothing in progress.</Text>}
              {working.map((ticket) => (
                <Pressable
                  key={ticket.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${ticket.key} ${ticket.title}, ${typeName(ticket.type)}, ${PRIORITY_NAMES[ticket.priority]} priority`}
                  onPress={() =>
                    router.push({
                      pathname: "/tickets/[ticketKey]",
                      params: { ticketKey: ticket.key, title: ticket.title },
                    })
                  }
                  style={({ pressed }) => [
                    styles.row,
                    { backgroundColor: theme.surface, borderColor: pressed ? theme.accent : theme.border },
                  ]}
                >
                  <Icon name={ticket.type} color={theme.types[ticket.type]} />
                  <Text numberOfLines={2} style={[styles.rowTitle, { color: theme.text }]}>
                    {ticket.title}
                  </Text>
                  <PriorityShape priority={ticket.priority} color={theme.priorities[ticket.priority]} />
                  <Text style={{ color: theme.muted }}>{ticket.key}</Text>
                </Pressable>
              ))}
            </View>
          )}
          <Pressable accessibilityRole="button" onPress={signOut} style={styles.signOut}>
            <Text style={{ color: theme.accent, fontWeight: "600" }}>Sign out</Text>
          </Pressable>
          <Version />
        </View>
      }
    />
  );
}

/** Project cards and the list under them, before anything has arrived. */
function ProjectsSkeleton() {
  const theme = useTheme();
  const box = { backgroundColor: theme.surface, borderColor: theme.border };

  return (
    <Loading what="projects">
      <View style={styles.waiting}>
        {["55%", "40%", "65%"].map((width) => (
          <View key={width} style={[styles.card, box]}>
            <View style={styles.top}>
              <Sk w={44} h={44} r={6} />
              <View style={styles.who}>
                <SkLine w={width as `${number}%`} line={24} h={16} />
                <SkLine w={64} />
              </View>
            </View>
            <Sk w="100%" h={6} r={3} />
            <View style={styles.stages}>
              {DEFAULT_STAGES.map((status) => (
                <View key={status} style={styles.stage}>
                  <SkLine w={16} line={24} h={16} />
                  <SkLine w="80%" line={17} h={10} />
                </View>
              ))}
            </View>
          </View>
        ))}
        <Text style={[styles.name, { color: theme.text }]}>In progress</Text>
        <View style={[styles.row, box]}>
          <Sk w={20} h={20} />
          <Sk w="60%" />
        </View>
      </View>
    </Loading>
  );
}

/** How many tickets there are, the dropped ones told apart so the numbers below add up. */
function ticketCount(project: Found) {
  const dropped = project.tickets.filter((ticket) => ticket.status === "fallen").length;
  const counted = project.tickets.length - dropped;
  const said = counted === 1 ? "1 ticket" : `${counted} tickets`;
  return dropped ? `${said}, and ${dropped} in ${stageWords(project).name("fallen")}` : said;
}

/** A bar in the stage colours, and the number of tickets in each stage under its name. */
function Stages({ project }: { project: Found }) {
  const theme = useTheme();
  const list = stageWords(project).list.filter((status) => status !== "fallen");
  const counts = list.map((status) => ({
    status,
    count: project.tickets.filter((ticket) => ticket.status === status).length,
  }));

  return (
    <>
      {counts.some(({ count }) => count > 0) && (
        <View style={styles.bar}>
          {counts.map(
            ({ status, count }) =>
              count > 0 && <View key={status} style={{ flex: count, backgroundColor: theme.stages[status] }} />,
          )}
        </View>
      )}
      <View style={[styles.stages, counts.length > 4 && styles.wrapped]}>
        {counts.map(({ status, count }) => (
          <View key={status} style={counts.length > 4 ? styles.quarter : styles.stage}>
            <Text style={[styles.count, { color: theme.stages[status] }]}>{count}</Text>
            <Text numberOfLines={1} style={[styles.stageName, { color: theme.muted }]}>
              {stageHint(status, project.stageNames) || stageName(status, project.stageNames)}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  waiting: { gap: 12 },
  group: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  groupName: { flex: 1 },
  turned: { transform: [{ rotate: "90deg" }] },
  grouped: { marginLeft: 16 },
  card: { gap: 12, padding: 16, borderRadius: 10, borderWidth: 1 },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  bar: { flexDirection: "row", gap: 2, height: 6, borderRadius: 3, overflow: "hidden" },
  stages: { flexDirection: "row", gap: 8 },
  stage: { flex: 1 },
  wrapped: { flexWrap: "wrap" },
  quarter: { width: "22%" }, // four to a line, with the gaps
  count: { fontSize: 18, fontWeight: "700" },
  stageName: { fontSize: 12 },
  working: { alignSelf: "stretch", gap: 8, marginBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 52, padding: 12, borderRadius: 10, borderWidth: 1 },
  rowTitle: { flex: 1, fontSize: 16 },
  tile: { width: 44, height: 44, borderRadius: 6, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  picture: { width: "100%", height: "100%" },
  tileText: { fontWeight: "700" },
  who: { flex: 1, gap: 2 },
  name: { fontSize: 18, fontWeight: "600" },
  foot: { alignItems: "center", paddingTop: 12, gap: 4 },
  signOut: { minHeight: 44, paddingHorizontal: 16, justifyContent: "center" },
});
