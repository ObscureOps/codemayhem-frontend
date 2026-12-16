import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, CircleAlert, Play, Save } from "lucide-react";
import { getCompilerInfo, pb, friendlyError } from "./backend";
import { executeReference, languageFiles } from "./problemWorkflow";

const examples = {
  c: {
    harness: '#include <assert.h>\n#include <stdio.h>\nint add(int a, int b);\nint main(void) { assert(add(1, 2) == 3); puts("All tests passed"); return 0; }',
    solution: 'int add(int a, int b);\nint add(int a, int b) { return a + b; }',
    boilerplate: 'int add(int a, int b);\nint add(int a, int b) {\n    // Write your solution here.\n    return 0;\n}'
  },
  cpp: {
    harness: '#include <cassert>\n#include <iostream>\nint add(int a, int b);\nint main() { assert(add(1, 2) == 3); std::cout << "All tests passed\\n"; }',
    solution: 'int add(int a, int b);\nint add(int a, int b) { return a + b; }',
    boilerplate: 'int add(int a, int b);\nint add(int a, int b) {\n    // Write your solution here.\n    return 0;\n}'
  },
  python: {
    harness: 'from solution import add\nassert add(1, 2) == 3\nprint("All tests passed")',
    solution: 'def add(a, b):\n    return a + b',
    boilerplate: 'def add(a, b):\n    # Write your solution here.\n    pass'
  },
  js: {
    harness: 'import { add } from "./solution.js";\nif (add(1, 2) !== 3) throw new Error("add test failed");\nconsole.log("All tests passed");',
    solution: 'export function add(a, b) { return a + b; }',
    boilerplate: 'export function add(a, b) {\n  // Write your solution here.\n  return 0;\n}'
  },
  php: {
    harness: '<?php\nrequire "/rodir/solution.php";\nif (add(1, 2) !== 3) { throw new Exception("add test failed"); }\necho "All tests passed";',
    solution: '<?php\nfunction add($a, $b) { return $a + $b; }',
    boilerplate: '<?php\nfunction add($a, $b) {\n    // Write your solution here.\n    return 0;\n}'
  },
  bash: {
    harness: 'source /rodir/solution.sh\n[[ "$(add 1 2)" == "3" ]] || exit 1\necho "All tests passed"',
    solution: 'add() { echo $(($1 + $2)); }',
    boilerplate: 'add() {\n  # Write your solution here.\n  echo 0\n}'
  },
  sqlite: {
    harness: 'SELECT 3 AS result;',
    solution: 'SELECT 1 + 2 AS result;',
    boilerplate: '-- Write your SQL solution here'
  }
};

const names = { bash: "Bash", c: "C", cpp: "C++", js: "JavaScript", php: "PHP", python: "Python", sqlite: "SQLite" };

export default function ProblemStudio({ user }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const compiler = useQuery({ queryKey: ["compiler-info"], queryFn: getCompilerInfo, staleTime: 120000 });
  const [language, setLanguage] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [harness, setHarness] = useState("");
  const [solution, setSolution] = useState("");
  const [boilerplate, setBoilerplate] = useState("");
  const [validation, setValidation] = useState(null);
  const available = Object.keys(compiler.data || {});
  const files = languageFiles[language];
  const isSqlite = language === "sqlite";

  function selectLanguage(next) {
    setLanguage(next);
    const sample = examples[next] || { harness: "", solution: "", boilerplate: "" };
    setHarness(sample.harness);
    setSolution(sample.solution);
    setBoilerplate(sample.boilerplate);
    setValidation(null);
  }

  const validate = useMutation({
    mutationFn: () => executeReference(language, harness, solution),
    onSuccess: result => setValidation({ ok: result.status === 0, result }),
    onError: error => setValidation({ ok: false, error: friendlyError(error) })
  });
  const publish = useMutation({
    mutationFn: async () => {
      if (!validation?.ok) throw new Error("Validate the reference solution successfully before publishing.");
      return pb.collection("problems").create({ title: title.trim(), description: description.trim(), language, harness, solution, boilerplate, author: user.id });
    },
    onSuccess: async record => {
      await queryClient.invalidateQueries({ queryKey: ["problems"] });
      navigate("/problems/" + record.id);
    }
  });

  return <div className="studio-page">
    <div className="workspace-breadcrumb"><Link to="/problems"><ArrowLeft size={14} /> Problem library</Link><span>/</span><strong>Problem Studio</strong></div>
    <section className="page-intro"><div><span className="eyebrow">CREATE A CHALLENGE</span><h1>Problem <em>Studio.</em></h1><p>Write the challenge, define its executable harness, and verify the reference solution.</p></div></section>
    {compiler.isLoading ? <p>Loading compiler languages…</p> : compiler.error ? <div className="alert alert-error">{friendlyError(compiler.error)}</div> : <>
      <div className="studio-form-grid">
        <label className="studio-field">Problem title<input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Add two numbers" /></label>
        <label className="studio-field">Language<select value={language} onChange={e => selectLanguage(e.target.value)}><option value="">Choose a compiler language</option>{available.map(key => <option key={key} value={key}>{names[key] || key}</option>)}</select></label>
      </div>
      <label className="studio-field">Problem description<textarea rows={5} value={description} onChange={e => setDescription(e.target.value)} placeholder="Explain the task, function signature, constraints, and expected behavior." /></label>
      {language && <>
        <div className="studio-editor-grid">
          <label className="studio-field">Harness · {isSqlite ? "SQL test query" : files?.harness || "main file"}<textarea className="studio-code" spellCheck="false" value={harness} onChange={e => { setHarness(e.target.value); setValidation(null); }} /></label>
          <label className="studio-field">Reference solution · {isSqlite ? "SQL solution" : files?.solution || "solution file"}<textarea className="studio-code" spellCheck="false" value={solution} onChange={e => { setSolution(e.target.value); setValidation(null); }} /></label>
          <label className="studio-field">User boilerplate · {isSqlite ? "SQL starter" : files?.boilerplate || "starter file"}<textarea className="studio-code" spellCheck="false" value={boilerplate} onChange={e => setBoilerplate(e.target.value)} /></label>
        </div>
        <div className="studio-actions">
          <button className="button button-secondary" onClick={() => validate.mutate()} disabled={validate.isPending || !harness.trim() || !solution.trim()}><Play size={14} />{validate.isPending ? "Validating…" : "Validate reference"}</button>
          <button className="button button-primary" onClick={() => publish.mutate()} disabled={!validation?.ok || !title.trim() || !description.trim() || publish.isPending}><Save size={14} />{publish.isPending ? "Publishing…" : "Publish problem"}</button>
        </div>
      </>}
      {validation && <div className={"alert " + (validation.ok ? "alert-success" : "alert-error")}>{validation.ok ? <CheckCircle2 size={15} /> : <CircleAlert size={15} />}<span>{validation.error || (validation.ok ? "Reference solution passed. Exit status 0." : "Reference solution failed. Exit status " + validation.result?.status + ".")}<pre>{validation.result?.output}</pre></span></div>}
      {publish.error && <div className="alert alert-error">{friendlyError(publish.error)}</div>}
      <p className="contract-note">The harness is the main calling/test code. Normal languages use separate harness and solution files with empty standard input. SQLite combines the solution followed by the harness and sends it as SQL input.</p>
    </>}
  </div>;
}
