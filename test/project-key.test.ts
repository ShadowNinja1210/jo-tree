import { describe, expect, it } from "vitest";
import { keyProblem, suggestKey } from "@/lib/project-key";

const taken = [{ key: "PS", name: "Photo sorter" }];

describe("project keys", () => {
  it("suggests initials, or the start of a single word", () => {
    expect(suggestKey("Portfolio site", [])).toBe("PS");
    expect(suggestKey("Consistency", [])).toBe("CO");
    expect(suggestKey("24 things", [])).toBe("THI"); // a key cannot start with a digit
    expect(suggestKey("", [])).toBe("");
  });

  it("moves on when a key is taken, and names who has it", () => {
    expect(suggestKey("Portfolio site", taken)).toBe("POR");
    expect(keyProblem("PS", taken)).toBe("PS is already used by Photo sorter.");
    expect(keyProblem("1X", taken)).toContain("starting with a letter");
    expect(keyProblem("JT", taken)).toBeUndefined();
  });
});
