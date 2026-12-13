export const editorThemes = [
  { id: "github-dark", label: "GitHub Dark", base: "dark" },
  { id: "gruvbox-dark", label: "Gruvbox Dark", base: "dark" },
  { id: "nord", label: "Nord", base: "dark" },
  { id: "acme", label: "Acme", base: "dark" },
  { id: "dracula", label: "Dracula", base: "dark" },
  { id: "monokai", label: "Monokai", base: "dark" },
  { id: "solarized-dark", label: "Solarized Dark", base: "dark" },
  { id: "vs-dark", label: "Visual Studio Dark", base: "dark" },
  { id: "catppuccin-mocha", label: "Catppuccin Mocha", base: "dark" },
  { id: "tokyo-night", label: "Tokyo Night", base: "dark" },
  { id: "one-dark", label: "One Dark Pro", base: "dark" },
  { id: "rose-pine", label: "Rosé Pine", base: "dark" },
  { id: "ayu-dark", label: "Ayu Dark", base: "dark" },
  { id: "night-owl", label: "Night Owl", base: "dark" },
  { id: "kanagawa", label: "Kanagawa", base: "dark" },
  { id: "palenight", label: "Palenight", base: "dark" },
  { id: "everforest", label: "Everforest", base: "dark" }
];

export function normalizeEditorTheme(value) {
  if (value === "light" || value === "github-light" || value === "vs-light") return "github-dark";
  if (value === "dark" || !value) return "github-dark";
  return editorThemes.some((theme) => theme.id === value) ? value : "github-dark";
}

export function editorThemeBase() {
  return "dark";
}

const palettes = {
  "github-dark": {
    base: "vs-dark", background: "#0d1117", foreground: "#e6edf3", line: "#21262d", selection: "#264f78",
    rules: [["comment", "#8b949e", "italic"], ["keyword", "#ff7b72"], ["string", "#a5d6ff"], ["number", "#79c0ff"], ["type", "#ffa657"], ["function", "#d2a8ff"], ["variable", "#e6edf3"], ["constant", "#79c0ff"], ["delimiter", "#c9d1d9"]]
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
  "catppuccin-mocha": { base:"vs-dark",background:"#1e1e2e",foreground:"#cdd6f4",line:"#313244",selection:"#45475a",rules:[["comment","#9399b2","italic"],["keyword","#cba6f7"],["string","#a6e3a1"],["number","#fab387"],["type","#f9e2af"],["function","#89b4fa"],["variable","#cdd6f4"],["constant","#f38ba8"],["delimiter","#bac2de"]] },
  "tokyo-night": { base:"vs-dark",background:"#1a1b26",foreground:"#c0caf5",line:"#292e42",selection:"#364a82",rules:[["comment","#565f89","italic"],["keyword","#bb9af7"],["string","#9ece6a"],["number","#ff9e64"],["type","#2ac3de"],["function","#7aa2f7"],["variable","#c0caf5"],["constant","#ff9e64"],["delimiter","#a9b1d6"]] },
  "one-dark": { base:"vs-dark",background:"#282c34",foreground:"#abb2bf",line:"#343b45",selection:"#3e4451",rules:[["comment","#7f848e","italic"],["keyword","#c678dd"],["string","#98c379"],["number","#d19a66"],["type","#e5c07b"],["function","#61afef"],["variable","#abb2bf"],["constant","#d19a66"],["delimiter","#abb2bf"]] },
  "rose-pine": { base:"vs-dark",background:"#191724",foreground:"#e0def4",line:"#26233a",selection:"#403d52",rules:[["comment","#6e6a86","italic"],["keyword","#c4a7e7"],["string","#9ccfd8"],["number","#f6c177"],["type","#ebbcba"],["function","#31748f"],["variable","#e0def4"],["constant","#f6c177"],["delimiter","#908caa"]] },
  "ayu-dark": { base:"vs-dark",background:"#0b0e14",foreground:"#bfbdb6",line:"#1c2433",selection:"#273747",rules:[["comment","#5c6773","italic"],["keyword","#ff8f40"],["string","#aad94c"],["number","#d2a6ff"],["type","#73d0ff"],["function","#ffb454"],["variable","#bfbdb6"],["constant","#d2a6ff"],["delimiter","#bfbdb6"]] },
  "night-owl": { base:"vs-dark",background:"#011627",foreground:"#d6deeb",line:"#0b2942",selection:"#1d3b53",rules:[["comment","#637777","italic"],["keyword","#c792ea"],["string","#addb67"],["number","#f78c6c"],["type","#ffcb8b"],["function","#82aaff"],["variable","#d6deeb"],["constant","#f78c6c"],["delimiter","#d6deeb"]] },
  "kanagawa": { base:"vs-dark",background:"#1f1f28",foreground:"#dcd7ba",line:"#2a2a37",selection:"#49443c",rules:[["comment","#727169","italic"],["keyword","#957fb8"],["string","#98bb6c"],["number","#d27e99"],["type","#7e9cd8"],["function","#7fb4ca"],["variable","#dcd7ba"],["constant","#ffa066"],["delimiter","#c8c093"]] },
  "palenight": { base:"vs-dark",background:"#292d3e",foreground:"#a6accd",line:"#343a50",selection:"#444a73",rules:[["comment","#676e95","italic"],["keyword","#c792ea"],["string","#c3e88d"],["number","#f78c6c"],["type","#ffcb6b"],["function","#82aaff"],["variable","#a6accd"],["constant","#f78c6c"],["delimiter","#a6accd"]] },
  "everforest": { base:"vs-dark",background:"#2d353b",foreground:"#d3c6aa",line:"#374145",selection:"#4a555b",rules:[["comment","#859289","italic"],["keyword","#e67e80"],["string","#a7c080"],["number","#d699b6"],["type","#dbbc7f"],["function","#7fbbb3"],["variable","#d3c6aa"],["constant","#e69875"],["delimiter","#d3c6aa"]] }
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
