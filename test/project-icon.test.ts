import { describe, expect, it } from "vitest";
import { iconFromName } from "@/lib/project-icon";

describe("iconFromName", () => {
  it.each([
    ["Smart Extension Board", "SEB", "SE"],
    ["Jojo", "JOJO", "JO"],
    ["Jo Tree", "JT", "JT"],
    ["  (TV)  backlight ", "TVB", "TB"],
    ["X", "XY", "XY"],
    ["!!", "CAS", "CA"],
  ])("makes %j into two characters", (name, key, icon) => {
    expect(iconFromName(name, key)).toBe(icon);
  });
});
