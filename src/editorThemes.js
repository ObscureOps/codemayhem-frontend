export const editorThemes = [
  { id: "github-dark", label: "GitHub Dark", base: "dark" },
  { id: "github-light", label: "GitHub Light", base: "light" },
  { id: "gruvbox-dark", label: "Gruvbox Dark", base: "dark" },
  { id: "nord", label: "Nord", base: "dark" },
  { id: "acme", label: "Acme", base: "dark" },
  { id: "dracula", label: "Dracula", base: "dark" },
  { id: "monokai", label: "Monokai", base: "dark" },
  { id: "solarized-dark", label: "Solarized Dark", base: "dark" },
  { id: "vs-dark", label: "Visual Studio Dark", base: "dark" },
  { id: "vs-light", label: "Visual Studio Light", base: "light" }
];

export function normalizeEditorTheme(value) {
  if (value === "light") return "github-light";
  if (value === "dark" || !value) return "github-dark";
  return editorThemes.some((theme) => theme.id === value) ? value : "github-dark";
}

export function editorThemeBase(value) {
  return editorThemes.find((theme) => theme.id === normalizeEditorTheme(value))?.base || "dark";
}

const palettes = {
  "github-dark": {
    base: "vs-dark", background: "#0d1117", foreground: "#e6edf3", line: "#21262d", selection: "#264f78",
    rules: [["comment", "#8b949e", "italic"], ["keyword", "#ff7b72"], ["string", "#a5d6ff"], ["number", "#79c0ff"], ["type", "#ffa657"], ["function", "#d2a8ff"], ["variable", "#e6edf3"], ["constant", "#79c0ff"], ["delimiter", "#c9d1d9"]]
  },
  "github-light": {
    base: "vs", background: "#ffffff", foreground: "#1f2328", line: "#d1d9e0", selection: "#add6ff",
    rules: [["comment", "#6e7781", "italic"], ["keyword", "#cf222e"], ["string", "#0a3069"], ["number", "#0550ae"], ["type", "#953800"], ["function", "#8250df"], ["variable", "#1f2328"], ["constant", "#0550ae"], ["delimiter", "#57606a"]]
  },
  "gruvbox-dark": {
    base: "vs-dark", background: "#282828", foreground: "#ebdbb2", line: "#3c3836", selection: "#504945",
    rules: [["comment", "#928374", "italic"], ["keyword", "#fb4934"], ["string", "#b8bb26"], ["number", "#d3869b"], ["type", "#fabd2f"], ["function", "#8ec07c"], ["variable", "#ebdbb2"], ["constant", "#d3869b"], ["delimiter", "#a89984"]]
  },
  nord: {
    base: "vs-dark", background: "#2e3440", foreground: "#d8dee9", line: "#3b4252", selection: "#434c5e",
    rules: [["comment", "#616e88", "italic"], ["keyword", "#81a1c1"], ["string", "#a3be8c"], ["number", "#b48ead"], ["type", "#8fbcbb"], ["function", "#88c0d0"], ["variable", "#d8dee9"], ["constant", "#b48ead"], ["delimiter", "#d8dee9"]]
  },
  acme: {
    base: "vs-dark", background: "#101820", foreground: "#f2f4f8", line: "#263746", selection: "#244b62",
    rules: [["comment", "#8296a5", "italic"], ["keyword", "#ff6b6b"], ["string", "#a8e6cf"], ["number", "#ffd166"], ["type", "#f4a261"], ["function", "#72ddf7"], ["variable", "#f2f4f8"], ["constant", "#ffd166"], ["delimiter", "#c5d0d9"]]
  },
  dracula: {
    base: "vs-dark", background: "#282a36", foreground: "#f8f8f2", line: "#44475a", selection: "#44475a",
    rules: [["comment", "#6272a4", "italic"], ["keyword", "#ff79c6"], ["string", "#f1fa8c"], ["number", "#bd93f9"], ["type", "#8be9fd"], ["function", "#50fa7b"], ["variable", "#f8f8f2"], ["constant", "#bd93f9"], ["delimiter", "#f8f8f2"]]
  },
  monokai: {
    base: "vs-dark", background: "#272822", foreground: "#f8f8f2", line: "#3e3d32", selection: "#49483e",
    rules: [["comment", "#75715e", "italic"], ["keyword", "#f92672"], ["string", "#e6db74"], ["number", "#ae81ff"], ["type", "#66d9ef"], ["function", "#a6e22e"], ["variable", "#f8f8f2"], ["constant", "#ae81ff"], ["delimiter", "#f8f8f2"]]
  },
  "solarized-dark": {
    base: "vs-dark", background: "#002b36", foreground: "#839496", line: "#073642", selection: "#073642",
    rules: [["comment", "#586e75", "italic"], ["keyword", "#859900"], ["string", "#2aa198"], ["number", "#d33682"], ["type", "#b58900"], ["function", "#268bd2"], ["variable", "#839496"], ["constant", "#d33682"], ["delimiter", "#93a1a1"]]
  },
  "vs-dark": {
    base: "vs-dark", background: "#1e1e1e", foreground: "#d4d4d4", line: "#333333", selection: "#264f78",
    rules: [["comment", "#6a9955", "italic"], ["keyword", "#569cd6"], ["string", "#ce9178"], ["number", "#b5cea8"], ["type", "#4ec9b0"], ["function", "#dcdcaa"], ["variable", "#9cdcfe"], ["constant", "#4fc1ff"], ["delimiter", "#d4d4d4"]]
  },
  "vs-light": {
    base: "vs", background: "#ffffff", foreground: "#333333", line: "#e5e5e5", selection: "#add6ff",
    rules: [["comment", "#008000", "italic"], ["keyword", "#0000ff"], ["string", "#a31515"], ["number", "#098658"], ["type", "#267f99"], ["function", "#795e26"], ["variable", "#001080"], ["constant", "#0070c1"], ["delimiter", "#333333"]]
  }
};

export function registerEditorThemes(monaco) {
  for (const [name, palette] of Object.entries(palettes)) {
    monaco.editor.defineTheme(name, {
      base: palette.base,
      inherit: true,
      rules: palette.rules.map(([token, foreground, fontStyle]) => ({ token, foreground: foreground.slice(1), ...(fontStyle ? { fontStyle } : {}) })),
      colors: {
        "editor.background": palette.background,
        "editor.foreground": palette.foreground,
        "editorLineNumber.foreground": palette.base === "vs" ? "#8a8a8a" : "#68717d",
        "editorLineNumber.activeForeground": palette.foreground,
        "editor.lineHighlightBackground": palette.line,
        "editor.selectionBackground": palette.selection,
        "editor.inactiveSelectionBackground": palette.selection,
        "editorCursor.foreground": palette.foreground,
        "editorIndentGuide.background": palette.line,
        "editorIndentGuide.activeBackground": palette.foreground
      }
    });
  }
}
