import { useColorScheme } from "react-native";

// The website's colours, from src/app/globals.css.
const light = {
  bg: "#f4f5f5",
  surface: "#ffffff",
  field: "#f8f9f9",
  text: "#1a1d1e",
  muted: "#565d5f",
  accent: "#1f7a4d",
  onAccent: "#ffffff",
  border: "#d9dcdd",
  skeleton: "#dfe2e3",
  code: "#eceeef",
  borderInput: "#7a8184",
  error: "#b3261e",
  types: { bug: "#b3261e", story: "#1a6b43", task: "#2a5ea8", feature: "#7b3fb0" },
  priorities: { low: "#2a5ea8", medium: "#565d5f", high: "#a34e00", veryhigh: "#b3261e", highest: "#b3261e" },
  builds: { passing: "#1a6b43", running: "#15687f", failing: "#8c1d17" },
  failingFill: "#fbe9e7",
  stages: { seed: "#8f5410", sapling: "#586b10", growing: "#15687f", tree: "#1a6b43", pruning: "#6a47ad", flowering: "#a3326b", dormant: "#494e55", fallen: "#6b3430" },
  hues: { green: "#1a6b43", indigo: "#4a55a3", rust: "#a1452a", plum: "#8a3f73", teal: "#17697a", slate: "#4d5f6b" },
};

const dark: typeof light = {
  bg: "#101211",
  surface: "#17191a",
  field: "#121415",
  text: "#eceeed",
  muted: "#a9b0ad",
  accent: "#5cc98f",
  onAccent: "#0c1a12",
  border: "#303537",
  skeleton: "#363c3f",
  code: "#2e3335",
  borderInput: "#70797c",
  error: "#ff8f85",
  types: { bug: "#ff8f85", story: "#6fd39c", task: "#8fb4e8", feature: "#cba8f5" },
  priorities: { low: "#8fb4e8", medium: "#a9b0ad", high: "#f5a55a", veryhigh: "#ff8f85", highest: "#ff8f85" },
  builds: { passing: "#5cc98f", running: "#5bb8d4", failing: "#ff8f85" },
  failingFill: "#46201d",
  stages: { seed: "#e0a458", sapling: "#b5cc4f", growing: "#5bb8d4", tree: "#5cc98f", pruning: "#c3a9f5", flowering: "#f098c0", dormant: "#959ba2", fallen: "#c17c76" },
  hues: { green: "#5cc98f", indigo: "#a5aef0", rust: "#ee9d80", plum: "#d79ac4", teal: "#7cc7d6", slate: "#a9bdc9" },
};

export type Theme = typeof light;
export const useTheme = () => (useColorScheme() === "dark" ? dark : light);
