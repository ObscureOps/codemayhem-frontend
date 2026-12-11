/// <reference path="../pb_data/types.d.ts" />

// This migration expects problem_judges to have been imported first from the
// PocketBase collection configuration. The imported collection must have:
// - required single relations: problem -> problems, author -> users
// - required text fields: harness, solution
// - a UNIQUE index on problem
// - null list/view/create/update/delete rules
//
// Deployment order:
// 1. Back up pb_data.
// 2. Import/create problem_judges using the PocketBase Admin UI.
// 3. Install the matching codemayhem.pb.js hook.
// 4. Run this migration.
// 5. Verify the custom routes before deploying the frontend that uses them.
//
// This migration copies existing judge data before removing the sensitive
// fields from problems. It aborts if any problem is missing judge data, rather
// than silently deleting that data during the schema change.

migrate((app) => {
  const problems = app.findCollectionByNameOrId("problems");
  const judges = app.findCollectionByNameOrId("problem_judges");

  // Validate the imported collection's relation targets before moving data.
  const users = app.findCollectionByNameOrId("users");
  const fields = judges.fields;
  const problemField = fields.getByName("problem");
  const authorField = fields.getByName("author");
  const harnessField = fields.getByName("harness");
  const solutionField = fields.getByName("solution");

  if (!problemField || problemField.type !== "relation" || problemField.collectionId !== problems.id) {
    throw new Error("problem_judges.problem must be a relation to the problems collection.");
  }
  if (!authorField || authorField.type !== "relation" || authorField.collectionId !== users.id) {
    throw new Error("problem_judges.author must be a relation to the users auth collection.");
  }
  if (!harnessField || harnessField.type !== "text" || !harnessField.required) {
    throw new Error("problem_judges.harness must be a required text field.");
  }
  if (!solutionField || solutionField.type !== "text" || !solutionField.required) {
    throw new Error("problem_judges.solution must be a required text field.");
  }

  // Page through problems in bounded batches. Do not modify the source
  // collection until every source record has been copied successfully.
  let offset = 0;
  const batchSize = 500;

  while (true) {
    const rows = app.findRecordsByFilter("problems", "", "created,id", batchSize, offset);

    for (const problem of rows) {
      const harness = problem.getString("harness");
      const solution = problem.getString("solution");
      const author = problem.getString("author");

      if (!harness || !solution || !author) {
        throw new Error(
          "Cannot migrate problem " + problem.id +
          ": author, harness, and reference solution must all be present. No problem fields were removed."
        );
      }

      let judge = null;
      try {
        judge = app.findFirstRecordByFilter(
          "problem_judges",
          "problem = {:problem}",
          { problem: problem.id }
        );
      } catch (_) {
        // No private judge record exists yet; create it below.
      }

      if (!judge) {
        judge = new Record(judges);
      }

      judge.set("problem", problem.id);
      judge.set("author", author);
      judge.set("harness", harness);
      judge.set("solution", solution);
      app.save(judge);
    }

    if (rows.length < batchSize) break;
    offset += rows.length;
  }

  // Only after all judge records have been saved, remove the public copies.
  problems.fields.removeByName("harness");
  problems.fields.removeByName("solution");

  // The hook performs authenticated reads/writes and returns a safe field
  // whitelist. Direct collection access must remain disabled.
  problems.listRule = null;
  problems.viewRule = null;
  problems.createRule = null;
  problems.updateRule = null;
  problems.deleteRule = null;

  app.save(problems);
}, (app) => {
  // Intentionally no automatic rollback: restoring the old public fields would
  // re-expose reference solutions and test harnesses. Restore from a backup
  // and perform a reviewed manual rollback if one is ever required.
});
