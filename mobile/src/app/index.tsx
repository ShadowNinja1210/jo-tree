import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError, request } from "../api";
import { useSession } from "../session";
import { type Theme, useTheme } from "../theme";
import { Version } from "../version";

type Project = { key: string; name: string; hue: keyof Theme["hues"]; repo?: string };

export default function Projects() {
  const { token, signOut } = useSession();
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [projects, setProjects] = useState<Project[]>();
  const [error, setError] = useState<string>();
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setProjects(await request<Project[]>("/projects", { token: token! }));
      setError(undefined);
    } catch (problem) {
      // The session ran out, or the password changed.
      if (problem instanceof ApiError && problem.status === 401) return signOut();
      setError(problem instanceof Error ? problem.message : "Could not load the projects.");
    }
  }, [token, signOut]);

  useEffect(() => {
    load();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <FlatList
      data={projects ?? []}
      keyExtractor={(project) => project.key}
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
        error ? undefined : (
          <Text style={{ color: theme.muted }}>{projects ? "No projects yet." : "Loading projects"}</Text>
        )
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: "/projects/[projectKey]", params: { projectKey: item.key } })}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: theme.surface, borderColor: pressed ? theme.accent : theme.border },
          ]}
        >
          <View style={[styles.tile, { backgroundColor: theme.hues[item.hue] ?? theme.accent }]}>
            <Text style={[styles.tileText, { color: theme.onAccent }]}>{item.key}</Text>
          </View>
          <View style={styles.who}>
            <Text style={[styles.name, { color: theme.text }]}>{item.name}</Text>
            {!!item.repo && <Text style={{ color: theme.muted }}>{item.repo}</Text>}
          </View>
        </Pressable>
      )}
      ListFooterComponent={
        <View style={styles.foot}>
          <Pressable accessibilityRole="button" onPress={signOut} style={styles.signOut}>
            <Text style={{ color: theme.accent, fontWeight: "600" }}>Sign out</Text>
          </Pressable>
          <Version />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 10, borderWidth: 1 },
  tile: { width: 44, height: 44, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  tileText: { fontWeight: "700" },
  who: { flex: 1, gap: 2 },
  name: { fontSize: 18, fontWeight: "600" },
  foot: { alignItems: "center", paddingTop: 12, gap: 4 },
  signOut: { minHeight: 44, paddingHorizontal: 16, justifyContent: "center" },
});
