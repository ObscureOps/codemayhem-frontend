import { editorThemes } from "./editorThemes";

const fontFamilies = ["JetBrains Mono", "Fira Code", "IBM Plex Mono", "Cascadia Code", "Source Code Pro", "Consolas", "Monospace"];

export default function EditorPreferences({ editorTheme, setEditorTheme, fontSize, setFontSize, fontFamily, setFontFamily }) {
  return <div className="editor-preferences" aria-label="Editor preferences">
    <label><span>COLOR SCHEME</span><select aria-label="Editor color scheme" value={editorTheme} onChange={(event) => setEditorTheme(event.target.value)}>
      {editorThemes.map((theme) => <option value={theme.id} key={theme.id}>{theme.label}</option>)}
    </select></label>
    <label><span>FONT SIZE</span><select aria-label="Editor font size" value={fontSize} onChange={(event) => setFontSize(Number(event.target.value))}>
      {[12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 26, 28].map((size) => <option value={size} key={size}>{size}px</option>)}
    </select></label>
    {fontFamily && setFontFamily && <label><span>FONT FAMILY</span><select aria-label="Editor font family" value={fontFamily} onChange={(event) => setFontFamily(event.target.value)}>
      {fontFamilies.map((family) => <option value={family} key={family}>{family}</option>)}
    </select></label>}
  </div>;
}
