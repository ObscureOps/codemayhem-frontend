import { compilerPayload, runCompiler } from "./backend";

export const languageFiles = {
  bash: { harness: "main.sh", solution: "solution.sh", boilerplate: "solution.sh" },
  c: { harness: "src/main.c", solution: "src/solution.c", boilerplate: "src/solution.c" },
  cpp: { harness: "src/main.cpp", solution: "src/solution.cpp", boilerplate: "src/solution.cpp" },
  js: { harness: "main.js", solution: "solution.js", boilerplate: "solution.js" },
  php: { harness: "main.php", solution: "solution.php", boilerplate: "solution.php" },
  python: { harness: "main.py", solution: "solution.py", boilerplate: "solution.py" },
  sqlite: { harness: "main.sql", solution: "solution.sql", boilerplate: "solution.sql" }
};

export function sourceFiles(language, harness, solution) {
  if (language === "sqlite") return {};
  const names = languageFiles[language];
  if (!names) throw new Error("No harness file convention is defined for " + language + ".");
  const files = { [names.harness]: harness, [names.solution]: solution };
  if (language === "bash") {
    files[names.harness] = harness.includes("/rodir/solution.sh") || harness.includes("solution.sh")
      ? harness
      : harness.replace(/^(\s*#![^\n]*\n)?/, "$1source /rodir/solution.sh\n");
  }
  return files;
}

export function executionPayload(language, harness, solution) {
  if (language === "sqlite") return { files: {}, input: solution + "\n" + harness };
  return { files: sourceFiles(language, harness, solution), input: "" };
}

export async function executeReference(language, harness, solution) {
  const payload = executionPayload(language, harness, solution);
  return runCompiler(language, payload.files, payload.input);
}

export async function compareWithReference(language, harness, reference, submitted) {
  const [expected, actual] = await Promise.all([
    executeReference(language, harness, reference),
    executeReference(language, harness, submitted)
  ]);
  const expectedOk = expected.status === 0;
  const actualOk = actual.status === 0;
  return {
    expected,
    actual,
    passed: expectedOk && actualOk && expected.output === actual.output,
    reason: !expectedOk ? "The problem's reference solution failed its harness." :
      !actualOk ? "Your solution exited with a non-zero status." :
      expected.output !== actual.output ? "Your output does not match the reference output." : ""
  };
}
