import { Fragment, type ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SET_ASIDE, type stageWords, type TicketStatus } from "../../src/lib/ticket-fields";
import { useTheme } from "./theme";

/** A panel from the bottom of the screen. Tapping outside it, or going back, closes it. */
export function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <Pressable accessibilityLabel="Close" onPress={close} style={styles.shade} />
        <View style={[styles.panel, { backgroundColor: theme.surface, paddingBottom: insets.bottom + 16 }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
            {title}
          </Text>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type ChoiceProps = { label: string; note?: string; dot?: string; chosen: boolean; press: () => void };

/** One of the things a sheet offers. The one in force says so. */
export function Choice({ label, note, dot, chosen, press }: ChoiceProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: chosen }}
      onPress={press}
      style={[styles.choice, { borderColor: chosen ? theme.accent : theme.border }]}
    >
      {dot && <View style={[styles.dot, { backgroundColor: dot }]} />}
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <Text style={{ color: theme.muted }}>{chosen ? "Current" : note}</Text>
    </Pressable>
  );
}

type StageChoicesProps = {
  stages: ReturnType<typeof stageWords>;
  current: TicketStatus;
  press: (status: TicketStatus) => void;
};

/** A choice for each stage, the ones where a ticket is set aside below a line. */
export function StageChoices({ stages, current, press }: StageChoicesProps) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const apart = stages.menu.find((status) => SET_ASIDE.includes(status));

  return (
    // Eight of them are taller than a small phone.
    <ScrollView style={{ maxHeight: height * 0.75 }} contentContainerStyle={styles.stages}>
      {stages.menu.map((status) => (
        <Fragment key={status}>
          {status === apart && <View style={[styles.line, { backgroundColor: theme.border }]} />}
          <Choice
            label={stages.name(status)}
            note={stages.hint(status)}
            dot={theme.stages[status]}
            chosen={status === current}
            press={() => press(status)}
          />
        </Fragment>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  stages: { gap: 8 },
  line: { height: 1 },
  screen: { flex: 1, backgroundColor: "rgba(0, 0, 0, 0.45)" },
  shade: { flex: 1 },
  panel: { padding: 16, gap: 8, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  title: { fontSize: 18, fontWeight: "700", marginBottom: 4 },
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
  label: { flex: 1, fontSize: 16, fontWeight: "600" },
});
