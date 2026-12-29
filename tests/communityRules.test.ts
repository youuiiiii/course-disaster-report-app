import { describe, expect, test } from "vitest";

import {
  getNextClearedBy,
  shouldAutoResolve,
  shouldSendToReview,
} from "../src/utils/communityRules";

describe("closing a report", () => {
  test("three 'getting worse' updates never close it", () => {
    let clearedBy: string[] = [];
    for (const person of ["a", "b", "c"]) {
      clearedBy = getNextClearedBy(clearedBy, person, "getting_worse");
    }
    expect(shouldAutoResolve(clearedBy)).toBe(false);
  });

  test("one person saying it is over three times counts once", () => {
    let clearedBy: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      clearedBy = getNextClearedBy(clearedBy, "a", "safe_now");
    }
    expect(clearedBy).toEqual(["a"]);
    expect(shouldAutoResolve(clearedBy)).toBe(false);
  });

  test("three different people close it", () => {
    const clearedBy = ["a", "b", "c"].reduce<string[]>(
      (list, person) => getNextClearedBy(list, person, "safe_now"),
      []
    );
    expect(shouldAutoResolve(clearedBy)).toBe(true);
  });

  test("changing your mind takes your name off", () => {
    expect(getNextClearedBy(["a", "b"], "a", "still_happening")).toEqual(["b"]);
  });
});

describe("sending a report to review", () => {
  test.each([
    [0, 4, false],
    [2, 3, true],
    [3, 3, false],
    [5, 0, false],
  ])("%i accurate and %i inaccurate gives %s", (yes, no, expected) => {
    expect(shouldSendToReview(yes, no)).toBe(expected);
  });
});
