import { describe, expect, it } from "vitest";
import { isAllowedFilename, starterCode } from "./playgroundUtils";

describe("Playground starter snippets", () => {
  it.each(["bash", "c", "cpp", "js", "php", "python", "sqlite"])(
    "provides a Hello World starter for %s",
    (language) => {
      expect(starterCode(language).toLowerCase()).toContain("hello, world!");
      if (language === "bash") expect(starterCode(language)).not.toMatch(/^\\s*#!/);
    }
  );
});

describe("Playground filename validation", () => {
  const patterns = ["src/*.c", "include/*.h", "*.py"];

  it("accepts a custom filename matching an allowed compiler pattern", () => {
    expect(isAllowedFilename("src/linked_list.c", patterns)).toBe(true);
    expect(isAllowedFilename("include/linked_list.h", patterns)).toBe(true);
    expect(isAllowedFilename("helpers.py", patterns)).toBe(true);
  });

  it("rejects filenames outside the allow-list and path traversal", () => {
    expect(isAllowedFilename("src/linked_list.cpp", patterns)).toBe(false);
    expect(isAllowedFilename("../linked_list.c", patterns)).toBe(false);
    expect(isAllowedFilename("src/../secret.c", patterns)).toBe(false);
    expect(isAllowedFilename("/src/linked_list.c", patterns)).toBe(false);
  });
});
