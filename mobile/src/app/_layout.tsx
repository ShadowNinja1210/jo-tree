import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SessionProvider, useSession } from "../session";
import { useTheme } from "../theme";

function Screens() {
  const { token } = useSession();
  const theme = useTheme();
  if (token === undefined) return null;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.surface },
        headerTintColor: theme.text,
        contentStyle: { backgroundColor: theme.bg },
      }}
    >
      {/* Signed out, only the sign-in screen exists, so nothing else can be opened. */}
      <Stack.Protected guard={token !== null}>
        <Stack.Screen name="index" options={{ title: "Projects" }} />
        <Stack.Screen name="projects/[projectKey]" options={{ title: "" }} />
        <Stack.Screen name="tickets/[ticketKey]" options={{ title: "" }} />
      </Stack.Protected>
      <Stack.Protected guard={token === null}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function Layout() {
  return (
    <SessionProvider>
      <StatusBar style="auto" />
      <Screens />
    </SessionProvider>
  );
}
