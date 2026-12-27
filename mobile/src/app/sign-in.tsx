import { useState } from "react";
import { KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSession } from "../session";
import { useTheme } from "../theme";
import { Version } from "../version";

export default function SignIn() {
  const { signIn } = useSession();
  const theme = useTheme();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const off = busy || !password;

  async function submit() {
    if (off) return;
    setBusy(true);
    setError(undefined);
    try {
      await signIn(password); // on success the layout swaps to the projects
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not sign in.");
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View style={styles.form}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Sign in to JoTree
        </Text>
        <Text style={{ color: theme.muted }}>This board is private. Enter its password to open it.</Text>
        <TextInput
          accessibilityLabel="Password"
          placeholder="Password"
          placeholderTextColor={theme.muted}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          returnKeyType="go"
          value={password}
          onChangeText={setPassword}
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
          style={[styles.button, { backgroundColor: theme.accent, opacity: off ? 0.6 : 1 }]}
        >
          <Text style={[styles.buttonText, { color: theme.onAccent }]}>{busy ? "Signing in" : "Sign in"}</Text>
        </Pressable>
        <Version />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: "center", padding: 24 },
  form: { gap: 12, width: "100%", maxWidth: 420, alignSelf: "center" },
  title: { fontSize: 24, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 6, paddingHorizontal: 12, fontSize: 16 },
  button: { minHeight: 48, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  buttonText: { fontSize: 16, fontWeight: "600" },
});
