/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const problems = app.findCollectionByNameOrId("problems");
  const users = app.findCollectionByNameOrId("users");
  const privateCollection = new Collection({
    type: "base",
    name: "problem_judges",
    listRule: null,
    viewRule: null,
    createRule: null,
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "problem", type: "relation", required: true, maxSelect: 1, collectionId: problems.id, cascadeDelete: true },
      { name: "author", type: "relation", required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true },
      { name: "harness", type: "text", required: true },
      { name: "solution", type: "text", required: true }
    ],
    indexes: ["CREATE UNIQUE INDEX idx_problem_judges_problem ON problem_judges (problem)"]
  });
  app.save(privateCollection);

  // Move existing secrets before removing the exposed fields from problems.
  const rows = app.findRecordsByFilter("problems", "", "created", 500, 0);
  for (const problem of rows) {
    const harness = problem.getString("harness");
    const solution = problem.getString("solution");
    if (!harness || !solution) continue;
    const judge = new Record(privateCollection);
    judge.set("problem", problem.id);
    judge.set("author", problem.getString("author"));
    judge.set("harness", harness);
    judge.set("solution", solution);
    app.save(judge);
  }

  problems.fields = problems.fields.filter((field) => field.name !== "harness" && field.name !== "solution");
  // Disable direct collection reads/writes; all problem access goes through the
  // authenticated, field-whitelisting routes in pb_hooks/codemayhem.pb.js.
  problems.listRule = null;
  problems.viewRule = null;
  problems.createRule = null;
  problems.updateRule = null;
  problems.deleteRule = null;
  app.save(problems);
}, (app) => {
  // Intentionally no automatic down migration: re-exposing judge fields would
  // silently weaken confidentiality. Restore from a backup if rollback is needed.
});
