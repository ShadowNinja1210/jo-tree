import { useColorScheme } from "react-native";

// The website's colours, from src/app/globals.css.
const light = {
  bg: "#f3f6f4",
  surface: "#ffffff",
  field: "#f7faf8",
  text: "#16211c",
  muted: "#52605a",
  accent: "#1f7a4d",
  onAccent: "#ffffff",
  border: "#d5ddd8",
  borderInput: "#75837c",
  error: "#b3261e",
  stages: { seed: "#8f5410", sapling: "#586b10", growing: "#15687f", tree: "#1a6b43" },
  hues: { green: "#1a6b43", indigo: "#4a55a3", rust: "#a1452a", plum: "#8a3f73", teal: "#17697a", slate: "#4d5f6b" },
};

const dark: typeof light = {
  bg: "#0e1412",
  surface: "#161e1a",
  field: "#111815",
  text: "#eaf1ed",
  muted: "#a7b6ae",
  accent: "#5cc98f",
  onAccent: "#0c1a12",
  border: "#2c3832",
  borderInput: "#7a8c82",
  error: "#ff8f85",
  stages: { seed: "#e0a458", sapling: "#b5cc4f", growing: "#5bb8d4", tree: "#5cc98f" },
  hues: { green: "#5cc98f", indigo: "#a5aef0", rust: "#ee9d80", plum: "#d79ac4", teal: "#7cc7d6", slate: "#a9bdc9" },
};

export type Theme = typeof light;
export const useTheme = () => (useColorScheme() === "dark" ? dark : light);
