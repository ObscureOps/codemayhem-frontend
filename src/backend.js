import PocketBase from "pocketbase";

export const pocketBaseUrl = (import.meta.env.VITE_POCKETBASE_URL || "https://codemayhem-api.dcism.org").replace(/\/+$/, "");
export const compilerUrl = (import.meta.env.VITE_COMPILERMS_URL || "https://compilerms.dcism.org").replace(/\/+$/, "");

export const pb = new PocketBase(pocketBaseUrl);
pb.autoCancellation(false);

export const problemFields = "id,title,description,language,boilerplate,author,created,updated";

export async function getCompilerInfo() {
  const response = await requestCompiler("/");
  if (!response || typeof response.info !== "object" || response.info === null) {
    throw new Error("The compiler service returned an unexpected language catalog.");
  }
  return response.info;
}

export async function runCompiler(language, files, input) {
  if (!language) throw new Error("This problem does not specify a compiler language.");
  return requestCompiler("/" + encodeURIComponent(language), {
    method: "POST",
    body: JSON.stringify({ files: files || {}, input: input || "" })
  });
}

async function requestCompiler(path, options = {}) {
  const response = await fetch(compilerUrl + path, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(detail || ("Compiler service returned HTTP " + response.status));
  }
  return response.json();
}

export function getProblemList() {
  return pb.collection("problems").getList(1, 100, {
    sort: "-created",
    fields: problemFields
  });
}

export function getMyRecords(collection, userId, expand = "") {
  return pb.collection(collection).getList(1, 100, {
    filter: 'author = "' + userId + '"',
    sort: "-updated",
    expand: expand || undefined
  });
}

export async function getMyAttempt(userId, problemId) {
  try {
    return await pb.collection("attempted").getFirstListItem(
      'author = "' + userId + '" && problem = "' + problemId + '"'
    );
  } catch (error) {
    if (error?.status === 404) return null;
    throw error;
  }
}

export function defaultFileName(language, allowedFiles = []) {
  if (language === "sqlite") return "query.sql";
  const pattern = allowedFiles.find((item) => item.startsWith("src/")) ||
    allowedFiles.find((item) => !item.startsWith("include/")) || allowedFiles[0];
  if (!pattern) return "main.txt";
  const ext = pattern.slice(pattern.lastIndexOf("."));
  return pattern.replace("*", "main").replace(ext, ext);
}

export function editorLanguage(language) {
  return ({
    bash: "shell", c: "c", cpp: "cpp", js: "javascript",
    php: "php", python: "python", sqlite: "sql"
  })[language] || "plaintext";
}

export function compilerPayload(language, files, stdin) {
  if (language === "sqlite") return { files: {}, input: Object.values(files || {})[0] || "" };
  return { files, input: stdin || "" };
}

export function encodeWorkspace(files, input = "") {
  return JSON.stringify({ files, input });
}

export function decodeWorkspace(value, initialName, fallbackCode = "") {
  if (!value) return { files: { [initialName]: fallbackCode }, input: "" };

  try {
    const parsed = JSON.parse(value);
    if (parsed && typeof parsed === "object" && parsed.files && typeof parsed.files === "object") {
      const entries = Object.entries(parsed.files).filter(([name, code]) =>
        typeof name === "string" && typeof code === "string"
      );
      return {
        files: Object.fromEntries(entries.length ? entries : [[initialName, fallbackCode]]),
        input: typeof parsed.input === "string" ? parsed.input : ""
      };
    }
  } catch {
    // Older records stored source text directly; preserve it as the main file.
  }
  return { files: { [initialName]: value }, input: "" };
}

export function friendlyError(error) {
  return error?.response?.message || error?.message || "Something went wrong. Please try again.";
}

export function avatarUrl(record) {
  if (!record?.avatar) return "";
  return pb.files.getURL(record, record.avatar, { thumb: "96x96" });
}