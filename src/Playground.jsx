import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Check, CheckCircle2, CircleAlert, Copy, FileCode2,
  FilePlus2, Pencil, Play, Terminal, Trash2, X
} from "lucide-react";
import Editor from "@monaco-editor/react";
import EditorPreferences from "./EditorPreferences";
import { registerEditorThemes } from "./editorThemes";
import { isAllowedFilename, starterCode } from "./playgroundUtils";
import {
  compilerPayload, decodeWorkspace, defaultFileName, editorLanguage,
  encodeWorkspace, friendlyError, getCompilerInfo, runCompiler
} from "./backend";

const languageNames = {
  bash: "Bash", c: "C", cpp: "C++", js: "JavaScript",
  php: "PHP", python: "Python", sqlite: "SQLite"
};

export default function Playground({ editorTheme, fontSize, setEditorTheme, setFontSize }) {
  const compiler = useQuery({
    queryKey: ["compiler-info"],
    queryFn: getCompilerInfo,
    staleTime: 120_000
  });
  const [language, setLanguage] = useState("");
  const [files, setFiles] = useState({});
  const [activeFile, setActiveFile] = useState("");
  const [stdin, setStdin] = useState("");
  const [runResult, setRunResult] = useState(null);
  const [notice, setNotice] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [fontFamily, setFontFamily] = useState(() => {
    try { return localStorage.getItem("codemayhem-playground-font-family") || "JetBrains Mono"; }
    catch { return "JetBrains Mono"; }
  });
  const [copied, setCopied] = useState(false);
  const [workspaceReady, setWorkspaceReady] = useState(false);

  const languageInfo = compiler.data?.[language];
  const isSqlite = language === "sqlite";
  const allowedFiles = languageInfo?.allowedFiles || [];


  useEffect(() => {
    if (!compiler.data || language) return;
    const available = Object.keys(compiler.data);
    setLanguage(available.includes("c") ? "c" : available[0] || "");
  }, [compiler.data, language]);

  useEffect(() => {
    if (!language || !languageInfo) return;
    setWorkspaceReady(false);
    setRunResult(null);
    setNotice(null);
    const initialName = defaultFileName(language, allowedFiles);
    let saved = null;
    try { saved = localStorage.getItem("codemayhem-playground-" + language); } catch { /* optional browser storage */ }
    const workspace = decodeWorkspace(saved, initialName, starterCode(language));
    const hasSavedCode = Object.values(workspace.files).some((source) => source.trim().length > 0);
    if (!hasSavedCode && !workspace.input.trim()) workspace.files[initialName] = starterCode(language);
    const nextFiles = { ...workspace.files };
    if (isSqlite && !nextFiles["query.sql"]) nextFiles["query.sql"] = workspace.input || "";
    setFiles(nextFiles);
    setActiveFile(Object.keys(nextFiles)[0] || initialName);
    setStdin(workspace.input);
    setWorkspaceReady(true);
  }, [language, languageInfo, allowedFiles, isSqlite]);

  useEffect(() => {
    if (!language || !workspaceReady) return;
    try {
      localStorage.setItem("codemayhem-playground-" + language, encodeWorkspace(files, isSqlite ? "" : stdin));
    } catch { /* editor remains usable if storage is unavailable */ }
  }, [language, files, stdin, isSqlite, workspaceReady]);

  useEffect(() => {
    try { localStorage.setItem("codemayhem-playground-font-family", fontFamily); }
    catch { /* font choice remains active for this session */ }
  }, [fontFamily]);

  const runner = useMutation({
    mutationFn: () => {
      const payload = compilerPayload(language, files, stdin);
      return runCompiler(language, payload.files, payload.input);
    },
    onSuccess: (result) => { setRunResult(result); setNotice(null); },
    onError: (error) => { setRunResult(null); setNotice({ type: "error", text: friendlyError(error) }); }
  });

  function changeLanguage(nextLanguage) {
    if (nextLanguage === language) return;
    setWorkspaceReady(false);
    setLanguage(nextLanguage);
  }

  function addFile(event) {
    event.preventDefault();
    const fileName = newFileName.trim();
    if (!isAllowedFilename(fileName, allowedFiles)) {
      setNotice({ type: "error", text: "That filename does not match any filename pattern allowed by the compiler." });
      return;
    }
    if (Object.prototype.hasOwnProperty.call(files, fileName)) {
      setNotice({ type: "error", text: "A file with that name already exists in this workspace." });
      return;
    }
    setFiles((current) => ({ ...current, [fileName]: "" }));
    setActiveFile(fileName);
    setNewFileName("");
    setAddOpen(false);
    setNotice(null);
  }

  function startRename(fileName) {
    setRenameValue(fileName);
    setRenameOpen(true);
  }

  function renameFile(event) {
    event.preventDefault();
    const nextName = renameValue.trim();
    if (!isAllowedFilename(nextName, allowedFiles)) {
      setNotice({ type: "error", text: "That filename does not match any filename pattern allowed by the compiler." });
      return;
    }
    if (nextName !== activeFile && Object.prototype.hasOwnProperty.call(files, nextName)) {
      setNotice({ type: "error", text: "A file with that name already exists in this workspace." });
      return;
    }
    if (nextName === activeFile) {
      setRenameOpen(false);
      return;
    }
    setFiles((current) => {
      const updated = {};
      for (const [name, source] of Object.entries(current)) updated[name === activeFile ? nextName : name] = source;
      return updated;
    });
    setActiveFile(nextName);
    setRenameOpen(false);
    setNotice({ type: "success", text: "File renamed." });
  }

  function deleteFile(fileName) {
    if (Object.keys(files).length <= 1) {
      setNotice({ type: "error", text: "Keep at least one source file in the workspace." });
      return;
    }
    if (!window.confirm("Delete " + fileName + " from this workspace?")) return;
    const remaining = Object.keys(files).filter((name) => name !== fileName);
    setFiles((current) => Object.fromEntries(Object.entries(current).filter(([name]) => name !== fileName)));
    if (activeFile === fileName) setActiveFile(remaining[0]);
    setNotice({ type: "success", text: fileName + " deleted from the workspace." });
  }

  function saveWorkspace() {
    try {
      localStorage.setItem("codemayhem-playground-" + language, encodeWorkspace(files, isSqlite ? "" : stdin));
      setNotice({ type: "success", text: "Workspace saved in this browser." });
    } catch {
      setNotice({ type: "error", text: "Browser storage is unavailable. Your code remains in this session." });
    }
  }

  async function copyOutput() {
    if (!runResult?.output) return;
    try {
      await navigator.clipboard.writeText(runResult.output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setNotice({ type: "error", text: "Clipboard access is unavailable in this browser." });
    }
  }

  function resetWorkspace() {
    const initialName = defaultFileName(language, allowedFiles);
    setFiles({ [initialName]: starterCode(language) });
    setActiveFile(initialName);
    setStdin("");
    setRunResult(null);
    setNotice({ type: "success", text: "The current workspace has been cleared." });
  }

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && languageInfo && workspaceReady && !runner.isPending) {
        event.preventDefault();
        runner.mutate();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s" && languageInfo && workspaceReady) {
        event.preventDefault();
        saveWorkspace();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (compiler.isLoading) return <div className="loading-page"><span className="spinner" /> Connecting to the compiler catalog…</div>;
  if (compiler.error) return <div className="playground-page"><PlaygroundIntro /><div className="alert alert-error">{friendlyError(compiler.error)}</div></div>;
  if (!Object.keys(compiler.data || {}).length) return <div className="playground-page"><PlaygroundIntro /><div className="alert alert-error">The compiler catalog did not advertise any available languages.</div></div>;

  return <div className="playground-page">
    <PlaygroundIntro />
    <section className="playground-toolbar">
      <div className="playground-language-control">
        <label htmlFor="playground-language">LANGUAGE</label>
        <select id="playground-language" value={language} onChange={(event) => changeLanguage(event.target.value)}>
          {Object.keys(compiler.data).map((key) => <option key={key} value={key}>{languageNames[key] || key}</option>)}
        </select>
      </div>
      <div className="playground-toolchain"><span className="connected-dot" /><span>{Object.keys(languageInfo?.toolchain || {}).length} toolchain component(s) advertised</span></div>
      <div className="playground-toolbar-actions">
        <button className="button button-secondary button-compact" onClick={resetWorkspace}><X size={13} /> Reset example</button>
        <button className="button button-secondary button-compact" onClick={saveWorkspace}><Check size={13} /> Save locally <kbd>⌘ S</kbd></button>
        <button className="button button-primary button-compact" onClick={() => runner.mutate()} disabled={!workspaceReady || runner.isPending}><Play size={13} fill="currentColor" />{runner.isPending ? "Running…" : "Run code"}<kbd>⌘ ↵</kbd></button>
      </div>
    </section>

    <section className="playground-editor-card">
      <div className="editor-shell-toolbar">
        <div className="editor-shell-label"><span className="connected-dot" /><strong>Source files</strong><span className="editor-subtitle">Independent workspace</span></div>
        <div className="editor-actions">
          <EditorPreferences editorTheme={editorTheme} setEditorTheme={setEditorTheme} fontSize={fontSize} setFontSize={setFontSize} fontFamily={fontFamily} setFontFamily={setFontFamily} />
          {!isSqlite && allowedFiles.length > 0 && <Dialog.Root open={addOpen} onOpenChange={setAddOpen}>
            <Dialog.Trigger asChild><button className="button button-secondary button-compact"><FilePlus2 size={13} /> Add file</button></Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="dialog-overlay" />
              <Dialog.Content className="dialog-content">
                <div className="dialog-header"><div><span className="eyebrow">PLAYGROUND FILES</span><Dialog.Title>Add a source file</Dialog.Title><Dialog.Description>Enter any filename that matches the compiler's allowed patterns.</Dialog.Description></div><Dialog.Close asChild><button className="icon-action" aria-label="Close"><X size={17} /></button></Dialog.Close></div>
                <form className="add-file-form" onSubmit={addFile}>
                  <label htmlFor="playground-new-filename">Filename</label>
                  <input id="playground-new-filename" autoFocus value={newFileName} onChange={(event) => setNewFileName(event.target.value)} placeholder="Enter a filename and extension" />
                  <div className="allowed-patterns"><span>Allowed patterns</span>{allowedFiles.map((pattern) => <code key={pattern}>{pattern}</code>)}</div>
                  <div className="add-file-actions"><button type="button" className="button button-secondary" onClick={() => setAddOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={!newFileName.trim()}>Create file</button></div>
                </form>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>}
        </div>
      </div>
      <div className="file-tabs">
        <div className="file-tab-list">
          {Object.keys(files).map((fileName) => <button key={fileName} className={"file-tab" + (activeFile === fileName ? " file-tab-active" : "")} onClick={() => setActiveFile(fileName)}><FileCode2 size={13} />{fileName}</button>)}
        </div>
        <span className="editor-language">{languageNames[language] || language}</span>
      </div>
      <div className="playground-file-operations">
        {Object.keys(files).map((fileName) => <div className={"playground-file-item" + (activeFile === fileName ? " is-active" : "")} key={fileName}>
          <button className="file-tab" onClick={() => setActiveFile(fileName)} title={"Open " + fileName}><FileCode2 size={14} />{fileName}</button>
          {activeFile === fileName && <span className="file-item-actions">
            <button className="icon-action" onClick={() => startRename(fileName)} title="Rename file" aria-label={"Rename " + fileName}><Pencil size={14} /></button>
            <button className="icon-action" onClick={() => deleteFile(fileName)} title="Delete file" aria-label={"Delete " + fileName} disabled={Object.keys(files).length <= 1}><Trash2 size={14} /></button>
          </span>}
        </div>)}
      </div>
      <Dialog.Root open={renameOpen} onOpenChange={setRenameOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content">
            <div className="dialog-header"><div><span className="eyebrow">PLAYGROUND FILES</span><Dialog.Title>Rename source file</Dialog.Title><Dialog.Description>Use a filename supported by the selected compiler.</Dialog.Description></div><Dialog.Close asChild><button className="icon-action" aria-label="Close"><X size={17} /></button></Dialog.Close></div>
            <form className="add-file-form" onSubmit={renameFile}>
              <label htmlFor="playground-rename-filename">New filename</label>
              <input id="playground-rename-filename" autoFocus value={renameValue} onChange={(event) => setRenameValue(event.target.value)} />
              <div className="allowed-patterns"><span>Allowed patterns</span>{allowedFiles.map((pattern) => <code key={pattern}>{pattern}</code>)}</div>
              <div className="add-file-actions"><button type="button" className="button button-secondary" onClick={() => setRenameOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={!renameValue.trim()}>Save name</button></div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <div className="monaco-host playground-monaco">
        <Editor
          height="min(58vh, 620px)"
          beforeMount={registerEditorThemes}
          path={activeFile}
          language={editorLanguage(language)}
          theme={editorTheme}
          value={files[activeFile] || ""}
          onChange={(value) => setFiles((current) => ({ ...current, [activeFile]: value || "" }))}
          options={{
            automaticLayout: true, minimap: { enabled: true }, fontSize: Number(fontSize) || 16, lineHeight: 26,
            fontFamily: "'" + fontFamily + "', 'SFMono-Regular', Consolas, monospace",
            fontLigatures: fontFamily === "JetBrains Mono" || fontFamily === "Fira Code",
            padding: { top: 20, bottom: 20 }, scrollBeyondLastLine: false,
            tabSize: 2, wordWrap: "on", roundedSelection: false,
            renderLineHighlight: "all", overviewRulerBorder: false,
            scrollbar: { verticalScrollbarSize: 9, horizontalScrollbarSize: 9 },
            suggestOnTriggerCharacters: true
          }}
        />
      </div>
      {!isSqlite && <div className="stdin-panel">
        <div className="stdin-heading"><span><Terminal size={14} /> Standard input</span><small>Optional · passed to your program</small></div>
        <textarea value={stdin} onChange={(event) => setStdin(event.target.value)} placeholder="Type input your program should receive…" rows={3} />
      </div>}
    </section>

    <section className="playground-output-card">
      <div className="output-topbar"><span><Terminal size={14} /> Execution console</span><div>{runResult && <span className={"exit-code" + (runResult.status === 0 ? " exit-success" : " exit-error")}>Exit code {runResult.status}</span>}{runResult?.output && <button className="copy-output" onClick={copyOutput}><Copy size={13} />{copied ? "Copied" : "Copy output"}</button>}</div></div>
      <pre className={"console-output playground-console" + (!runResult ? " console-empty" : "")}>{runner.isPending ? "The compiler is running your program…" : runResult ? runResult.output || "(No output returned.)" : "Run your code to see the compiler's output here."}</pre>
      {runResult && <div className="run-metadata"><span>Execution step: <b>{runResult.name || "Program"}</b></span><span>{Object.keys(runResult.toolchain || {}).length} toolchain component(s)</span></div>}
      {runResult?.toolchain && <details className="toolchain-details"><summary>Toolchain versions</summary>{Object.entries(runResult.toolchain).map(([name, version]) => <div key={name}><b>{name}</b><span>{version.trim()}</span></div>)}</details>}
    </section>

    {notice && <div className={"toast-inline " + (notice.type === "success" ? "toast-success" : "toast-error")}>{notice.type === "success" ? <CheckCircle2 size={15} /> : <CircleAlert size={15} />}{notice.text}</div>}
  </div>;
}

function PlaygroundIntro() {
  return <div className="playground-heading">
    <div>
      <span className="eyebrow"><span className="eyebrow-line" /> OPEN CODING SPACE</span>
      <h1>Ideas into <em>execution.</em></h1>
      <p>A free-form coding workspace. No problem statement required.</p>
    </div>
    <div className="playground-heading-meta"><span className="connected-dot" /> Compiler catalog integration</div>
  </div>;
}
