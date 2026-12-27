import { useState } from "react";
import { KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Icon, TreeMark } from "../icons";
import { useSession } from "../session";
import { useTheme } from "../theme";
import { Version } from "../version";

export default function SignIn() {
  const { signIn } = useSession();
  const theme = useTheme();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);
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
        <View style={styles.logo}>
          <TreeMark color={theme.accent} size={56} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Sign in to JoTree
        </Text>
        <Text style={{ color: theme.muted }}>This board is private. Enter its password to open it.</Text>
        <View style={[styles.field, { backgroundColor: theme.field, borderColor: theme.borderInput }]}>
          <TextInput
            accessibilityLabel="Password"
            placeholder="Password"
            placeholderTextColor={theme.muted}
            secureTextEntry={!shown}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            returnKeyType="go"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submit}
            style={[styles.input, { color: theme.text }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={shown ? "Hide password" : "Show password"}
            onPress={() => setShown(!shown)}
            style={styles.eye}
          >
            <Icon name={shown ? "eyeOff" : "eye"} color={theme.muted} size={22} />
          </Pressable>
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
          style={[
            styles.button,
            off
              ? { backgroundColor: theme.surface, borderColor: theme.borderInput }
              : { backgroundColor: theme.accent, borderColor: theme.accent },
          ]}
        >
          <Text style={[styles.buttonText, { color: off ? theme.muted : theme.onAccent }]}>{busy ? "Signing in" : "Sign in"}</Text>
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
  logo: { alignItems: "center" },
  field: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 6 },
  input: { flex: 1, minHeight: 48, paddingHorizontal: 12, fontSize: 16 },
  eye: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  button: { minHeight: 48, borderWidth: 1, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  buttonText: { fontSize: 16, fontWeight: "600" },
});
