import { describe, expect, it } from "vitest";
import { executionPayload, sourceFiles } from "./problemWorkflow";
import {
  compilerPayload, decodeWorkspace, defaultFileName, encodeWorkspace
} from "./backend";

describe("backend contract helpers", () => {
  it("derives the C entry filename from the allow-list", () => {
    expect(defaultFileName("c", ["src/*.c", "include/*.h"])).toBe("src/main.c");
  });

  it("routes SQLite source through input and sends no files", () => {
    expect(compilerPayload("sqlite", { "query.sql": "SELECT 42;" }, "unused")).toEqual({
      files: {}, input: "SELECT 42;"
    });
  });

  it("keeps SQLite execution working after the SQL file is renamed", () => {
    expect(compilerPayload("sqlite", { "arena-query.sql": "SELECT 7;" }, "unused")).toEqual({
      files: {}, input: "SELECT 7;"
    });
  });

  it("preserves files and stdin when a workspace is saved and restored", () => {
    const workspace = { "src/main.c": "int main(void) { return 0; }", "include/math.h": "#pragma once" };
    expect(decodeWorkspace(encodeWorkspace(workspace, "5"), "src/main.c")).toEqual({
      files: workspace, input: "5"
    });
  });

  it("loads legacy attempts containing a single source string", () => {
    expect(decodeWorkspace("print('hello')", "main.py")).toEqual({
      files: { "main.py": "print('hello')" }, input: ""
    });
  });
});

describe("problem harness execution contract", () => {
  it("pairs C harness and solution in the compiler source directory", () => {
    expect(sourceFiles("c", "int main(void) { return add(1, 2) != 3; }", "int add(int a,int b){return a+b;}")).toEqual({
      "src/main.c": "int main(void) { return add(1, 2) != 3; }",
      "src/solution.c": "int add(int a,int b){return a+b;}"
    });
  });

  it("pairs Python harness and imported solution without stdin", () => {
    expect(executionPayload("python", "from solution import add", "def add(a,b): return a+b")).toEqual({
      files: { "main.py": "from solution import add", "solution.py": "def add(a,b): return a+b" },
      input: ""
    });
  });

  it("combines SQLite solution before harness and sends it as input", () => {
    expect(executionPayload("sqlite", "SELECT * FROM result;", "CREATE TABLE result(value); INSERT INTO result VALUES (42);")).toEqual({
      files: {},
      input: "CREATE TABLE result(value); INSERT INTO result VALUES (42);\nSELECT * FROM result;"
    });
  });

  it("sources the Bash solution from the harness", () => {
    expect(sourceFiles("bash", "echo \"test\"", "add() { echo $(($1 + $2)); }")).toEqual({
      "main.sh": "source /rodir/solution.sh\necho \"test\"",
      "solution.sh": "add() { echo $(($1 + $2)); }"
    });
  });
});
