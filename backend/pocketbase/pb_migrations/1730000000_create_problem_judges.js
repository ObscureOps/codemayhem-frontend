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
      new RelationField({ name: "problem", required: true, maxSelect: 1, collectionId: problems.id, cascadeDelete: true }),
      new RelationField({ name: "author", required: true, maxSelect: 1, collectionId: users.id, cascadeDelete: true }),
      new TextField({ name: "harness", required: true }),
      new TextField({ name: "solution", required: true })
    ],
    indexes: ["CREATE UNIQUE INDEX idx_problem_judges_problem ON problem_judges (problem)"]
  });
  app.save(privateCollection);

  // Copy all existing judge records before removing the publicly readable fields.
  // Page in bounded batches so installations with more than 500 problems are safe.
  let offset = 0;
  const batchSize = 500;
  while (true) {
    const rows = app.findRecordsByFilter("problems", "", "created", batchSize, offset);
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
    if (rows.length < batchSize) break;
    offset += rows.length;
  }

  problems.fields.removeByName("harness");
  problems.fields.removeByName("solution");
  // Disable direct collection access; all problem access goes through the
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
