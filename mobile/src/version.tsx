import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { Text } from "react-native";
import { useTheme } from "./theme";

/** Says which code is running, so an update that arrived can be told from the APK's own. */
export function Version() {
  const theme = useTheme();
  const code = Updates.isEmbeddedLaunch || !Updates.updateId ? "as installed" : `update ${Updates.updateId.slice(0, 8)}`;
  return (
    <Text style={{ color: theme.muted, fontSize: 13, textAlign: "center" }}>
      Version {Constants.expoConfig?.version}, {code}
    </Text>
  );
}
