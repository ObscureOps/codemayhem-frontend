import { describe, expect, it } from "vitest";
import { editorThemeBase, editorThemes, normalizeEditorTheme } from "./editorThemes";

describe("editor appearance preferences", () => {
  it("includes the requested named color schemes", () => {
    const names = editorThemes.map((theme) => theme.id);
    expect(names).toEqual(expect.arrayContaining([
      "github-dark", "gruvbox-dark", "nord", "acme", "dracula",
      "catppuccin-mocha", "tokyo-night", "one-dark", "rose-pine", "ayu-dark",
      "night-owl", "kanagawa", "palenight", "everforest"
    ]));
  });

  it("forces legacy light preferences into the dark arena theme", () => {
    expect(normalizeEditorTheme("light")).toBe("github-dark");
    expect(normalizeEditorTheme("github-light")).toBe("github-dark");
    expect(normalizeEditorTheme("vs-light")).toBe("github-dark");
    expect(normalizeEditorTheme("dark")).toBe("github-dark");
    expect(editorThemeBase("github-dark")).toBe("dark");
    expect(editorThemeBase("nord")).toBe("dark");
  });
});
