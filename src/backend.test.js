import { describe, expect, it } from "vitest";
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