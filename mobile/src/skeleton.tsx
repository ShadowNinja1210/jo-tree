import { type ReactNode, useEffect, useSyncExternalStore } from "react";
import { AccessibilityInfo, Animated, type DimensionValue, type StyleProp, View, type ViewStyle } from "react-native";
import { useTheme } from "./theme";

// Taken as reduced until the phone says otherwise, so nothing pulses against the setting.
let reduced = true;

function watchMotion(changed: () => void) {
  const set = (value: boolean) => {
    reduced = value;
    changed();
  };
  AccessibilityInfo.isReduceMotionEnabled().then(set);
  const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", set);
  return () => listener.remove();
}

// One pulse for every block, so they all dim together.
const pulse = new Animated.Value(1);
const fade = (toValue: number) => Animated.timing(pulse, { toValue, duration: 600, useNativeDriver: true });
let blocks = 0;
let loop: Animated.CompositeAnimation | undefined;

/** A grey block where something is on its way. */
export function Sk({ w, h = 12, r = 4, style }: { w: DimensionValue; h?: number; r?: number; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const still = useSyncExternalStore(watchMotion, () => reduced);

  useEffect(() => {
    if (still) return;
    if (blocks++ === 0) {
      loop = Animated.loop(Animated.sequence([fade(0.5), fade(1)]));
      loop.start();
    }
    return () => {
      if (--blocks > 0) return;
      loop?.stop();
      pulse.setValue(1);
    };
  }, [still]);

  return (
    <Animated.View
      style={[{ width: w, height: h, borderRadius: r, backgroundColor: theme.skeleton, opacity: still ? 1 : pulse }, style]}
    />
  );
}

/** A block standing for one line of text, as tall as the line so nothing moves when the words arrive. */
export function SkLine({ w, line = 20, h = 12 }: { w: DimensionValue; line?: number; h?: number }) {
  return (
    <View style={{ height: line, justifyContent: "center" }}>
      <Sk w={w} h={h} />
    </View>
  );
}

/** One area that is loading. A screen reader hears it said once, and none of the blocks. */
export function Loading({ what, style, children }: { what: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <View accessible accessibilityLabel={`Loading ${what}`} accessibilityLiveRegion="polite" style={style}>
      <View importantForAccessibility="no-hide-descendants">{children}</View>
    </View>
  );
}
