import { describe, expect, it } from "vitest";
import { editorThemeBase, editorThemes, normalizeEditorTheme } from "./editorThemes";

describe("editor appearance preferences", () => {
  it("includes the requested named color schemes", () => {
    const names = editorThemes.map((theme) => theme.id);
    expect(names).toEqual(expect.arrayContaining([
      "github-dark", "gruvbox-dark", "nord", "acme", "dracula"
    ]));
  });

  it("maps legacy light and dark preferences to supported editor themes", () => {
    expect(normalizeEditorTheme("light")).toBe("github-light");
    expect(normalizeEditorTheme("dark")).toBe("github-dark");
    expect(editorThemeBase("github-light")).toBe("light");
    expect(editorThemeBase("nord")).toBe("dark");
  });
});
