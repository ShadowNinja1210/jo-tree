import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { type Block, type Inline, markdown } from "../../src/lib/markdown";
import { useTheme } from "./theme";

type Props = {
  source: string;
  /** A tap on the plain words, to edit them. */
  press?: () => void;
  /** Without it, the boxes only show what is done. */
  tick?: (line: number, done: boolean) => void;
};

/** A description or comment as it reads, drawn from the same parser as the web. */
export function Markdown({ source, press, tick }: Props) {
  return (
    <View style={styles.all}>
      {markdown(source).map((block, index) => (
        <BlockView key={index} block={block} press={press} tick={tick} />
      ))}
    </View>
  );
}

/** The characters a run of parts shows, to size a table column by. */
const length = (parts: Inline[]): number =>
  parts.reduce((sum, part) => sum + ("text" in part ? part.text.length : length(part.parts)), 0);

function BlockView({ block, press, tick }: { block: Block; press?: () => void; tick?: Props["tick"] }) {
  const theme = useTheme();
  const text = [styles.text, { color: theme.text }];

  const words = (parts: Inline[]) =>
    parts.map((part, index) => {
      if (part.kind === "text") return part.text;
      if (part.kind === "code") {
        return (
          <Text key={index} style={[styles.mono, { backgroundColor: theme.code }]}>
            {part.text}
          </Text>
        );
      }
      if (part.kind === "bold") {
        return (
          <Text key={index} style={styles.bold}>
            {words(part.parts)}
          </Text>
        );
      }
      return (
        <Text
          key={index}
          accessibilityRole="link"
          onPress={() => Linking.openURL(part.href)}
          style={[styles.link, { color: theme.accent }]}
        >
          {words(part.parts)}
        </Text>
      );
    });

  if (block.kind === "heading") {
    return (
      <Text accessibilityRole="header" onPress={press} style={[text, styles.heading]}>
        {words(block.parts)}
      </Text>
    );
  }
  if (block.kind === "paragraph") {
    return (
      <Text onPress={press} style={text}>
        {words(block.parts)}
      </Text>
    );
  }
  if (block.kind === "code") {
    return (
      <ScrollView horizontal style={[styles.codeBox, { backgroundColor: theme.code }]}>
        <Text onPress={press} style={[styles.mono, styles.code, { color: theme.text }]}>
          {block.text}
        </Text>
      </ScrollView>
    );
  }
  if (block.kind === "table") {
    // Each column is as wide as its longest cell, within limits, so the rows line up.
    const widths = block.head.map((head, at) => {
      const longest = Math.max(length(head), ...block.rows.map((row) => length(row[at] ?? [])));
      return Math.min(Math.max(longest * 9 + 24, 64), 220);
    });
    return (
      <ScrollView horizontal>
        <View>
          {[block.head, ...block.rows].map((row, index) => (
            <View key={index} style={[styles.tableRow, { borderColor: theme.border }]}>
              {widths.map((width, at) => (
                <Text key={at} onPress={press} style={[text, styles.cell, { width }, !index && { color: theme.muted }]}>
                  {words(row[at] ?? [])}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.list}>
      {block.items.map((item, index) => {
        const indent = { marginLeft: item.depth * 20 };
        if (block.list === "check") {
          return (
            <View key={item.line} style={[styles.item, indent]}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.done, disabled: !tick }}
                accessibilityLabel={item.parts.map((part) => ("text" in part ? part.text : "")).join("")}
                disabled={!tick}
                onPress={() => tick?.(item.line, !item.done)}
                hitSlop={12}
                style={[
                  styles.box,
                  { borderColor: item.done ? theme.accent : theme.borderInput },
                  item.done && { backgroundColor: theme.accent },
                ]}
              >
                {item.done && <Text style={[styles.tick, { color: theme.onAccent }]}>✓</Text>}
              </Pressable>
              <Text onPress={press} style={[text, styles.itemText, item.done && { color: theme.muted }]}>
                {words(item.parts)}
              </Text>
            </View>
          );
        }
        return (
          <View key={item.line} style={[styles.item, indent]}>
            <Text style={[styles.text, styles.marker, { color: theme.muted }]}>
              {block.list === "number" ? `${block.start + index}.` : "•"}
            </Text>
            <Text onPress={press} style={[text, styles.itemText]}>
              {words(item.parts)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: 10 },
  text: { fontSize: 16, lineHeight: 24 },
  heading: { fontWeight: "700", marginTop: 4 },
  bold: { fontWeight: "700" },
  link: { textDecorationLine: "underline" },
  mono: { fontFamily: "monospace", fontSize: 14 },
  codeBox: { borderRadius: 6 },
  code: { paddingHorizontal: 12, paddingVertical: 10, lineHeight: 20 },
  list: { gap: 6 },
  item: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  itemText: { flex: 1 },
  marker: { minWidth: 18, textAlign: "right" },
  box: { width: 22, height: 22, marginTop: 1, borderWidth: 2, borderRadius: 4, alignItems: "center", justifyContent: "center" },
  tick: { fontSize: 14, lineHeight: 18, fontWeight: "700" },
  tableRow: { flexDirection: "row", borderBottomWidth: 1 },
  cell: { paddingVertical: 6, paddingRight: 16 },
});
