// PocketBase JSVM extension for CodeMayhem.
// Install in pb_hooks/codemayhem.pb.js after the Admin UI schema and data migration.
// Do not install pb_migrations. The browser must use these routes instead of direct problem/judge CRUD.

const COMPILER_URL = "https://compilerms.dcism.org";
const COMPILER_TIMEOUT_MS = 30000;

function cmJson(response) {
  if (typeof response.body === "string") {
    try { return JSON.parse(response.body); } catch (_) { return { output: response.body }; }
  }
  return response.body || {};
}

function cmCompiler(language, solution, harness, input) {
  const lang = String(language || "").toLowerCase();
  let files = {};

  if (lang === "c") {
    // Matches compiler allowlist: include/*.h and src/*.c.
    // The harness owns main(); the candidate supplies implementation symbols.
    files["src/main.c"] = harness;
    files["src/solution.c"] = solution;
  } else if (lang === "bash") {
    // Harness must call functions/commands defined by solution.sh.
    files["solution.sh"] = solution;
    files["main.sh"] = harness;
  } else {
    throw new BadRequestError("Unsupported judge language: " + lang);
  }

  const response = $http.send({
    url: COMPILER_URL + "/" + encodeURIComponent(lang),
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ files: files, input: input || "" }),
    timeout: COMPILER_TIMEOUT_MS
  });

  const result = cmJson(response);
  if (response.statusCode < 200 || response.statusCode >= 300) {
    throw new BadRequestError("Compiler service returned HTTP " + response.statusCode);
  }
  if (typeof result.status !== "number" || typeof result.output !== "string") {
    throw new BadRequestError("Compiler returned an unexpected response.");
  }
  return result;
}

function cmNormalizeOutput(value) {
  return String(value || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .trim();
}

function cmPublicProblem(record) {
  return {
    id: record.id,
    title: record.getString("title"),
    description: record.getString("description"),
    language: record.getString("language"),
    boilerplate: record.getString("boilerplate"),
    author: record.getString("author"),
    created: record.getString("created"),
    updated: record.getString("updated")
  };
}

function cmFindJudge(problemId) {
  return $app.findFirstRecordByFilter("problem_judges", "problem = {:problem}", { problem: problemId });
}

function cmProblem(id) {
  return $app.findRecordById("problems", id);
}

// All routes are authenticated. Do not loosen the collection API rules to compensate:
// Public display profile: expose only fields needed by the frontend.
// This works even when the users collection list rule is locked.
routerAdd("GET", "/api/codemayhem/profiles/{id}", (e) => {
  const user = $app.findRecordById("users", e.request.pathValue("id"));
  e.json(200, {
    id: user.id,
    name: user.getString("name"),
    created: user.getString("created")
  });
}, $apis.requireAuth());

// problems and problem_judges are intentionally not directly readable by ordinary clients.
routerAdd("GET", "/api/codemayhem/problems", (e) => {
  const page = Math.max(1, Number(e.request.url.query().get("page") || 1));
  const perPage = Math.min(100, Math.max(1, Number(e.request.url.query().get("perPage") || 30)));
  const records = $app.findRecordsByFilter("problems", "", "-created", perPage, (page - 1) * perPage);
  const items = records.map(cmPublicProblem);
  e.json(200, { page: page, perPage: perPage, items: items });
}, $apis.requireAuth());

routerAdd("GET", "/api/codemayhem/problems/{id}", (e) => {
  const record = cmProblem(e.request.pathValue("id"));
  const result = cmPublicProblem(record);
  // Only the author receives judge source; list responses never include it.
  if (record.getString("author") === e.auth.id) {
    const judge = cmFindJudge(record.id);
    result.harness = judge.getString("harness");
    result.solution = judge.getString("solution");
  }
  e.json(200, result);
}, $apis.requireAuth());

routerAdd("POST", "/api/codemayhem/problems", (e) => {
  const data = new DynamicModel({
    title: "",
    description: "",
    language: "",
    boilerplate: "",
    harness: "",
    solution: ""
  });
  e.bindBody(data);
  const title = String(data.title || "").trim();
  const language = String(data.language || "").toLowerCase();
  if (!title || !data.harness || !data.solution) throw new BadRequestError("Title, harness, and reference solution are required.");
  if (language !== "c" && language !== "bash") throw new BadRequestError("Only C and Bash are enabled by this compiler configuration.");

  // Validate the reference workspace before saving either public or private data.
  const reference = cmCompiler(language, data.solution, data.harness, "");
  if (reference.status !== 0) throw new BadRequestError("The reference solution did not pass its harness: " + reference.output);

  const problem = new Record($app.findCollectionByNameOrId("problems"));
  problem.set("author", e.auth.id);
  problem.set("title", title);
  problem.set("description", String(data.description || ""));
  problem.set("language", language);
  problem.set("boilerplate", String(data.boilerplate || ""));
  $app.save(problem);

  try {
    const judge = new Record($app.findCollectionByNameOrId("problem_judges"));
    judge.set("problem", problem.id);
    judge.set("author", e.auth.id);
    judge.set("harness", String(data.harness));
    judge.set("solution", String(data.solution));
    $app.save(judge);
  } catch (err) {
    $app.delete(problem);
    throw err;
  }
  e.json(201, { id: problem.id });
}, $apis.requireAuth());

routerAdd("DELETE", "/api/codemayhem/problems/{id}", (e) => {
  const problem = cmProblem(e.request.pathValue("id"));
  if (problem.getString("author") !== e.auth.id) throw new ForbiddenError("Only the problem author can delete this problem.");

  // Remove dependent user records explicitly because solved.problem is not
  // configured for cascade deletion in the current collection schema.
  const attempted = $app.findRecordsByFilter("attempted", "problem = {:problem}", "", 0, 0, { problem: problem.id });
  for (const record of attempted) $app.delete(record);
  const solved = $app.findRecordsByFilter("solved", "problem = {:problem}", "", 0, 0, { problem: problem.id });
  for (const record of solved) $app.delete(record);
  const judge = cmFindJudge(problem.id);
  $app.delete(judge);
  $app.delete(problem);
  e.noContent(204);
}, $apis.requireAuth());

routerAdd("PATCH", "/api/codemayhem/problems/{id}", (e) => {
  const problem = cmProblem(e.request.pathValue("id"));
  if (problem.getString("author") !== e.auth.id) throw new ForbiddenError("Only the problem author can edit this problem.");

  const data = new DynamicModel({ title: "", description: "", boilerplate: "" });
  e.bindBody(data);
  const title = String(data.title || "").trim();
  if (!title) throw new BadRequestError("A title is required.");
  problem.set("title", title);
  problem.set("description", String(data.description || ""));
  problem.set("boilerplate", String(data.boilerplate || ""));
  $app.save(problem);
  e.noContent(204);
}, $apis.requireAuth());

routerAdd("PATCH", "/api/codemayhem/problems/{id}/judge", (e) => {
  const problem = cmProblem(e.request.pathValue("id"));
  if (problem.getString("author") !== e.auth.id) throw new ForbiddenError("Only the problem author can edit judge data.");

  const data = new DynamicModel({ harness: "", solution: "" });
  e.bindBody(data);
  if (!data.harness || !data.solution) throw new BadRequestError("Harness and reference solution are required.");
  const language = problem.getString("language");
  const result = cmCompiler(language, data.solution, data.harness, "");
  if (result.status !== 0) throw new BadRequestError("The reference solution did not pass its harness: " + result.output);

  const judge = cmFindJudge(problem.id);
  judge.set("harness", String(data.harness));
  judge.set("solution", String(data.solution));
  $app.save(judge);
  e.noContent(204);
}, $apis.requireAuth());

routerAdd("POST", "/api/codemayhem/problems/{id}/submit", (e) => {
  const problem = cmProblem(e.request.pathValue("id"));
  const data = new DynamicModel({ solution: "" });
  e.bindBody(data);
  if (!data.solution || !String(data.solution).trim()) throw new BadRequestError("A solution is required.");

  const judge = cmFindJudge(problem.id);
  const language = problem.getString("language");
  const expected = cmCompiler(language, judge.getString("solution"), judge.getString("harness"), "");
  if (expected.status !== 0) throw new InternalServerError("The stored reference solution currently fails its harness.");

  const actual = cmCompiler(language, String(data.solution), judge.getString("harness"), "");
  if (actual.status !== 0) {
    e.json(400, { kind: "execution_error", got: actual });
    return;
  }

  if (cmNormalizeOutput(actual.output) !== cmNormalizeOutput(expected.output)) {
    e.json(400, {
      kind: "wrong_answer",
      got: actual
    });
    return;
  }

  const existing = $app.findFirstRecordByFilter(
    "solved",
    "author = {:author} && problem = {:problem}",
    { author: e.auth.id, problem: problem.id }
  );
  const solved = existing || new Record($app.findCollectionByNameOrId("solved"));
  solved.set("author", e.auth.id);
  solved.set("problem", problem.id);
  solved.set("solution", String(data.solution));
  $app.save(solved);
  e.json(201, { id: solved.id, accepted: true });
}, $apis.requireAuth());
