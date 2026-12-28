import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { type Dispatch, type SetStateAction, useCallback, useEffect, useState } from "react";
import { Alert, Image, type ImageStyle, Modal, Pressable, type StyleProp, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FILE_LIMIT, PICTURES, sizeText } from "../../src/lib/file-limits";
import { BASE, request } from "./api";
import { useProblemText, useSession } from "./session";
import { Choice, Sheet } from "./sheet";
import { useTheme } from "./theme";

export type Attachment = { id: string; name: string; type: string; size: number };

/** A file on the phone that is about to be sent. */
type Picked = { uri: string; name: string; type: string };
type Props = { ticketKey: string; files: Attachment[]; change: Dispatch<SetStateAction<Attachment[]>> };

/**
 * Sends a file on the phone as the whole request. React Native reads it from its address;
 * the file library's own upload is not allowed to read what the pickers hand over.
 */
function put(url: string, uri: string, type: string) {
  return new Promise<void>((done, fail) => {
    const failed = () => fail(new Error("The upload did not go through."));
    const sending = new XMLHttpRequest();
    sending.open("PUT", url);
    sending.setRequestHeader("content-type", type);
    sending.onload = () => (sending.status < 300 ? done() : failed());
    sending.onerror = failed;
    sending.send({ uri } as unknown as XMLHttpRequestBodyInit);
  });
}

/**
 * A copy of an attachment on the phone, downloaded once. The download sends the sign-in, which
 * Android's picture view does not, and an attachment never changes, so a whole copy can be kept.
 */
function useCopy(ticketKey: string) {
  const { token } = useSession();

  return useCallback(
    async ({ id, name, size }: Attachment) => {
      const folder = new Directory(Paths.cache, "attachments", id);
      folder.create({ intermediates: true, idempotent: true });
      const file = new File(folder, name.replace(/[/\\%#?]/g, "_"));
      if (file.exists && file.size === size) return file;
      return File.downloadFileAsync(`${BASE}/api/tickets/${ticketKey}/attachments/${id}`, file, {
        headers: { authorization: `Bearer ${token}` },
        idempotent: true,
      });
    },
    [ticketKey, token],
  );
}

type PictureProps = { ticketKey: string; of: Attachment; style: StyleProp<ImageStyle>; contain?: boolean };

/** An attached picture. It stays blank until it has arrived. */
function Picture({ ticketKey, of, style, contain }: PictureProps) {
  const copy = useCopy(ticketKey);
  const [uri, setUri] = useState<string>();

  useEffect(() => {
    let wanted = true;
    copy(of).then(
      (file) => wanted && setUri(file.uri),
      () => {}, // the row still names the file, and opening it says what is wrong
    );
    return () => {
      wanted = false;
    };
  }, [copy, of]);

  return (
    <Image
      accessibilityLabel={of.name}
      source={uri ? { uri } : undefined}
      resizeMode={contain ? "contain" : "cover"}
      style={style}
    />
  );
}

export function Attachments({ ticketKey, files, change }: Props) {
  const { token } = useSession();
  const problemText = useProblemText();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [choosing, setChoosing] = useState(false);
  const [sending, setSending] = useState<string[]>([]);
  const [opening, setOpening] = useState<string>(); // the id being downloaded
  const [viewing, setViewing] = useState<Attachment>(); // the picture on screen
  const [error, setError] = useState<string>();

  const copy = useCopy(ticketKey);

  /** Sends one file: ask for a link, send the bytes straight to storage, then confirm. */
  async function send({ uri, name, type }: Picked) {
    const file = new File(uri);
    if (file.size > FILE_LIMIT) throw new Error("It is over 10 MB.");
    const path = `/tickets/${ticketKey}/attachments`;
    const started = await request<{ id: string; uploadUrl: string }>(path, {
      token: token!,
      body: { name: name.slice(-200), type, size: file.size },
    });
    await put(started.uploadUrl, uri, type || "application/octet-stream");
    return request<Attachment>(`${path}/${started.id}`, { token: token!, method: "POST" });
  }

  async function add(pick: () => Promise<Picked[]>) {
    setChoosing(false);
    setError(undefined);
    try {
      for (const picked of await pick()) {
        setSending((names) => [...names, picked.name]);
        try {
          const made = await send(picked);
          change((all) => [...all, made]);
        } catch (problem) {
          setError(`${picked.name}: ${problemText(problem)}`);
        }
        setSending((names) => names.filter((name) => name !== picked.name));
      }
    } catch (problem) {
      setError(problemText(problem));
    }
  }

  /** The camera names a photo with a random code and the gallery with a bare number; the time says more. */
  const photos = (result: ImagePicker.ImagePickerResult, taken?: boolean): Picked[] =>
    (result.assets ?? []).map(({ uri, fileName, mimeType }) => {
      const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000);
      const type = mimeType ?? "image/jpeg";
      const dated = `Photo ${now.toISOString().slice(0, 19).replace("T", " ").replace(/:/g, ".")}.${type.split("/")[1]}`;
      const named = !taken && fileName && !/^\d+\.\w+$/.test(fileName);
      return { uri, name: named ? fileName : dated, type };
    });

  async function fromCamera() {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) throw new Error("JoTree is not allowed to use the camera. Change that in the phone's settings.");
    // A little compression keeps a camera photo well under the limit.
    return photos(await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 }), true);
  }

  const fromGallery = async () =>
    photos(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true }));

  async function fromFiles() {
    const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
    return (result.assets ?? []).map(({ uri, name, mimeType }) => ({ uri, name, type: mimeType ?? "" }));
  }

  /** Pictures show here. Anything else is downloaded and handed to an app that reads it. */
  async function open(attachment: Attachment) {
    if (PICTURES.has(attachment.type)) return setViewing(attachment);
    setError(undefined);
    setOpening(attachment.id);
    try {
      const file = await copy(attachment);
      try {
        // The server sends some types as plain bytes, so the type comes from the list.
        await File.preview(file, { mimeType: attachment.type });
      } catch {
        throw new Error("No app on this phone can open it.");
      }
    } catch (problem) {
      setError(`${attachment.name}: ${problemText(problem)}`);
    }
    setOpening(undefined);
  }

  function remove({ id, name }: Attachment) {
    Alert.alert("Remove this file?", name, [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          setError(undefined);
          try {
            await request(`/tickets/${ticketKey}/attachments/${id}`, { token: token!, method: "DELETE" });
            change((all) => all.filter((each) => each.id !== id));
          } catch (problem) {
            setError(`${name}: ${problemText(problem)}`);
          }
        },
      },
    ]);
  }

  const box = { backgroundColor: theme.surface, borderColor: theme.border };
  const muted = { color: theme.muted };

  return (
    <>
      <View style={styles.headingRow}>
        <Text accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>
          Attachments{files.length ? ` (${files.length})` : ""}
        </Text>
        <Pressable accessibilityRole="button" onPress={() => setChoosing(true)} hitSlop={12} style={styles.press}>
          <Text style={[styles.action, { color: theme.accent }]}>Add files</Text>
        </Pressable>
      </View>

      {!!error && (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      )}
      {files.length + sending.length === 0 && <Text style={muted}>No files yet. Up to 10 MB each.</Text>}

      {files.map((file) => (
        <View key={file.id} style={[styles.row, box]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open ${file.name}`}
            disabled={opening === file.id}
            onPress={() => open(file)}
            style={styles.file}
          >
            {PICTURES.has(file.type) ? (
              <Picture ticketKey={ticketKey} of={file} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.kind, { borderColor: theme.border }]}>
                <Text numberOfLines={1} style={[styles.kindText, muted]}>
                  {file.name.includes(".") ? file.name.split(".").pop()!.slice(0, 4).toUpperCase() : "FILE"}
                </Text>
              </View>
            )}
            <View style={styles.words}>
              <Text numberOfLines={1} ellipsizeMode="middle" style={{ color: theme.text }}>
                {file.name}
              </Text>
              <Text style={muted}>{opening === file.id ? "Opening…" : sizeText(file.size)}</Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${file.name}`}
            onPress={() => remove(file)}
            hitSlop={8}
            style={styles.press}
          >
            <Text style={[styles.action, muted]}>Remove</Text>
          </Pressable>
        </View>
      ))}
      {sending.map((name, index) => (
        <View key={`${name}-${index}`} style={[styles.row, styles.sending, box]}>
          <Text numberOfLines={1} ellipsizeMode="middle" style={[styles.words, { color: theme.text }]}>
            {name}
          </Text>
          <Text style={muted}>Uploading…</Text>
        </View>
      ))}

      {choosing && (
        <Sheet title="Add files" close={() => setChoosing(false)}>
          <Choice label="Camera" chosen={false} press={() => add(fromCamera)} />
          <Choice label="Gallery" chosen={false} press={() => add(fromGallery)} />
          <Choice label="Files" note="PDFs and others" chosen={false} press={() => add(fromFiles)} />
        </Sheet>
      )}

      {viewing && (
        <Modal statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={() => setViewing(undefined)}>
          <View style={[styles.viewer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <View style={styles.viewerBar}>
              <Text numberOfLines={1} style={[styles.words, styles.white]}>
                {viewing.name}
              </Text>
              <Pressable accessibilityRole="button" onPress={() => setViewing(undefined)} hitSlop={12} style={styles.press}>
                <Text style={[styles.action, styles.white]}>Close</Text>
              </Pressable>
            </View>
            <Picture ticketKey={ticketKey} of={viewing} style={styles.picture} contain />
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  headingRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  heading: { fontSize: 18, fontWeight: "700", marginTop: 12 },
  action: { fontSize: 16, fontWeight: "600" },
  press: { paddingHorizontal: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, padding: 8, borderWidth: 1, borderRadius: 10 },
  sending: { minHeight: 64, paddingHorizontal: 12 },
  file: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  thumb: { width: 48, height: 48, borderRadius: 6 },
  kind: { borderWidth: 1, alignItems: "center", justifyContent: "center" },
  kindText: { fontSize: 12, fontWeight: "700" },
  words: { flex: 1 },
  viewer: { flex: 1, backgroundColor: "#000" },
  viewerBar: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 16 },
  white: { color: "#fff" },
  picture: { flex: 1 },
});
