import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Editor from "@monaco-editor/react";
import EditorPreferences from "./EditorPreferences";
import { registerEditorThemes } from "./editorThemes";
import { ArrowLeft, CheckCircle2, CircleAlert, Play, Save } from "lucide-react";
import { decodeWorkspace, encodeWorkspace, editorLanguage, friendlyError, getMyAttempt, getCompilerInfo, pb } from "./backend";
import { compareWithReference, languageFiles } from "./problemWorkflow";

export default function ProblemWorkspace({ user, editorTheme, fontSize, setEditorTheme, setFontSize }) {
  const { id } = useParams();
  const qc = useQueryClient();
  const problem = useQuery({ queryKey: ["problem", id], queryFn: () => pb.collection("problems").getOne(id) });
  const compiler = useQuery({ queryKey: ["compiler-info"], queryFn: getCompilerInfo });
  const attempt = useQuery({ queryKey: ["attempt", user.id, id], queryFn: () => getMyAttempt(user.id, id) });
  const record = problem.data;
  const [code, setCode] = useState("");
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState(null);
  const language = record?.language;
  const filename = languageFiles[language]?.boilerplate || "solution.txt";

  useEffect(() => { setReady(false); setResult(null); }, [id]);

  useEffect(() => {
    if (!record || attempt.isLoading || ready) return;
    const saved = decodeWorkspace(attempt.data?.solution, filename, record.boilerplate || "");
    setCode(saved.files[filename] ?? Object.values(saved.files)[0] ?? record.boilerplate ?? "");
    setReady(true);
  }, [record, attempt.data, attempt.isLoading, ready, filename]);

  const save = useMutation({
    mutationFn: async () => {
      const solution = encodeWorkspace({ [filename]: code }, "");
      return attempt.data?.id
        ? pb.collection("attempted").update(attempt.data.id, { solution })
        : pb.collection("attempted").create({ author: user.id, problem: id, solution });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["attempt", user.id, id] })
  });
  const submit = useMutation({
    mutationFn: async () => {
      const comparison = await compareWithReference(language, record.harness, record.solution, code);
      const savedSolution = encodeWorkspace({ [filename]: code }, "");
      if (attempt.data?.id) await pb.collection("attempted").update(attempt.data.id, { solution: savedSolution });
      else await pb.collection("attempted").create({ author: user.id, problem: id, solution: savedSolution });
      if (comparison.passed) {
        const existing = await pb.collection("solved").getFirstListItem('author = "' + user.id + '" && problem = "' + id + '"').catch(e => e?.status === 404 ? null : Promise.reject(e));
        if (!existing) await pb.collection("solved").create({ author: user.id, problem: id, solution: savedSolution });
      }
      return comparison;
    },
    onSuccess: async comparison => {
      setResult(comparison);
      await qc.invalidateQueries({ queryKey: ["attempt", user.id, id] });
      await qc.invalidateQueries({ queryKey: ["attempts", user.id] });
      await qc.invalidateQueries({ queryKey: ["solved", user.id] });
      await qc.invalidateQueries({ queryKey: ["problems"] });
    }
  });

  if (problem.error) return <div className="alert alert-error">{friendlyError(problem.error)}</div>;
  if (attempt.error) return <div className="alert alert-error">{friendlyError(attempt.error)}</div>;
  if (compiler.error) return <div className="alert alert-error">{friendlyError(compiler.error)}</div>;
  if (problem.isLoading || attempt.isLoading || compiler.isLoading || !ready) return <div className="loading-page">Preparing your problem…</div>;
  if (!compiler.data?.[language]) return <div className="alert alert-error">This language is not currently advertised by compilerms.</div>;

  return <div className="workspace-page">
    <div className="workspace-breadcrumb"><Link to="/problems"><ArrowLeft size={14}/> Problem library</Link><span>/</span><strong>{record.title}</strong></div>
    <div className="workspace-title-row"><div><span className="eyebrow">PROBLEM WORKSPACE</span><h1>{record.title}</h1><p>Implement the required behavior, then compare your result with the reference solution.</p></div></div>
    <div className="workspace-layout">
      <aside className="prompt-panel"><div className="panel-heading"><span>Problem brief</span></div><div className="prompt-content">{record.description}</div></aside>
      <section className="editor-column">
        <div className="editor-shell">
          <div className="editor-shell-toolbar"><strong>{filename}</strong><div className="editor-actions"><EditorPreferences editorTheme={editorTheme} setEditorTheme={setEditorTheme} fontSize={fontSize} setFontSize={setFontSize} /><button className="button button-secondary button-compact" onClick={()=>save.mutate()} disabled={save.isPending}><Save size={13}/> Save attempt</button><button className="button button-primary button-compact" onClick={()=>submit.mutate()} disabled={submit.isPending}><Play size={13}/>{submit.isPending ? "Checking…" : "Run & check"}</button></div></div>
          <Editor height="460px" path={filename} language={editorLanguage(language)} theme={editorTheme} beforeMount={registerEditorThemes} value={code} onChange={v=>{setCode(v || "");setResult(null);}} options={{automaticLayout:true,minimap:{enabled:false},fontSize:Number(fontSize) || 16,lineHeight:26,padding:{top:18},scrollBeyondLastLine:false}}/>
        </div>
        {result && <div className={"alert " + (result.passed ? "alert-success" : "alert-error")}>{result.passed ? <CheckCircle2 size={16}/> : <CircleAlert size={16}/>}<div><strong>{result.passed ? "Problem solved!" : "Not solved yet"}</strong><p>{result.reason || "Your output and exit status match the reference."}</p><details><summary>Reference execution</summary><pre>{result.expected.output || "(No output)"}</pre><small>Exit status: {result.expected.status}</small></details><details><summary>Your execution</summary><pre>{result.actual.output || "(No output)"}</pre><small>Exit status: {result.actual.status}</small></details></div></div>}
        {(submit.error || save.error) && <div className="alert alert-error">{friendlyError(submit.error || save.error)}</div>}
      </section>
    </div>
  </div>;
}
