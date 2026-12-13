import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Check, CheckCircle2, CircleAlert, Copy, FileCode2,
  FilePlus2, Play, Terminal, X
} from "lucide-react";
import Editor from "@monaco-editor/react";
import EditorPreferences from "./EditorPreferences";
import { registerEditorThemes } from "./editorThemes";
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
        <button className="button button-secondary button-compact" onClick={resetWorkspace}><X size={13} /> Clear</button>
        <button className="button button-secondary button-compact" onClick={saveWorkspace}><Check size={13} /> Save locally <kbd>⌘ S</kbd></button>
        <button className="button button-primary button-compact" onClick={() => runner.mutate()} disabled={!workspaceReady || runner.isPending}><Play size={13} fill="currentColor" />{runner.isPending ? "Running…" : "Run code"}<kbd>⌘ ↵</kbd></button>
      </div>
    </section>

    <section className="playground-editor-card">
      <div className="editor-shell-toolbar">
        <div className="editor-shell-label"><span className="connected-dot" /><strong>Source files</strong><span className="editor-subtitle">Independent workspace</span></div>
        <div className="editor-actions">
          <EditorPreferences editorTheme={editorTheme} setEditorTheme={setEditorTheme} fontSize={fontSize} setFontSize={setFontSize} />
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
            automaticLayout: true, minimap: { enabled: true }, fontSize: Number(fontSize) || 16, lineHeight: 24,
            fontFamily: "'JetBrains Mono', 'SFMono-Regular', Consolas, monospace",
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
    <div className="contract-note"><CircleAlert size={14} /><span>This Playground calls only the compiler languages and execution API advertised by the backend. Workspaces stay in this browser; no problem, attempt, or solved records are created.</span></div>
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

export function starterCode(language) {
  return ({
    bash: '#!/usr/bin/env bash\necho "Hello, world!"\n',
    c: '#include <stdio.h>\n\nint main(void) {\n    printf("Hello, world!\\n");\n    return 0;\n}\n',
    cpp: '#include <iostream>\n\nint main() {\n    std::cout << "Hello, world!" << std::endl;\n    return 0;\n}\n',
    js: 'console.log("Hello, world!");\n',
    php: '<?php\necho "Hello, world!" . PHP_EOL;\n',
    python: 'print("Hello, world!")\n',
    sqlite: "SELECT 'Hello, world!' AS message;" + "\n"
  })[language] || "";
}

export function isAllowedFilename(fileName, patterns) {
  if (!fileName || fileName.startsWith('/') || fileName.includes('\\') || fileName.split('/').some((part) => !part || part === '.' || part === '..')) return false;
  const parts = fileName.split('/');
  return patterns.some((pattern) => {
    const allowed = pattern.split('/');
    if (allowed.length !== parts.length) return false;
    return allowed.every((segment, index) => {
      const wildcard = segment.indexOf('*');
      if (wildcard === -1) return segment === parts[index];
      const prefix = segment.slice(0, wildcard);
      const suffix = segment.slice(wildcard + 1);
      return parts[index].startsWith(prefix) && parts[index].endsWith(suffix) && parts[index].length > prefix.length + suffix.length;
    });
  });
}
