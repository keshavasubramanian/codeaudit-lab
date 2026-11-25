// Background thread that runs the student's Python with Pyodide (Python compiled to WebAssembly).
// Running here, not on the page, means a slow or infinite loop can't freeze the UI:
// the page can simply terminate this worker.
import harnessSource from "./harness.py?raw";

export const PYODIDE_VERSION = "0.27.7";
// Self-hosted: public/pyodide/ is filled from the npm package by scripts/copy-pyodide.mjs.
const INDEX_URL = `${self.location.origin}${import.meta.env.BASE_URL}pyodide/${PYODIDE_VERSION}/`;

interface Pyodide {
  runPython(code: string): unknown;
  globals: { get(name: string): (challengeId: string, source: string) => string };
}

// The project's TS lib is "DOM", so describe the few worker APIs we use ourselves.
const worker = self as unknown as {
  postMessage(message: WorkerReply): void;
  onmessage: ((event: MessageEvent<{ id: number; challengeId: string; code: string }>) => void) | null;
};

export type WorkerReply =
  | { type: "status"; status: "loading" | "ready" | "running" }
  | { type: "result"; id: number; json: string }
  | { type: "fatal"; id: number; message: string };

let ready: Promise<Pyodide> | null = null;

function loadOnce(): Promise<Pyodide> {
  ready ??= (async () => {
    worker.postMessage({ type: "status", status: "loading" });
    // Fetched from this same site at run time (about 10 MB, cached by the browser after the first visit).
    const mod = await import(/* @vite-ignore */ `${INDEX_URL}pyodide.mjs`);
    const py: Pyodide = await mod.loadPyodide({ indexURL: INDEX_URL });
    py.runPython(harnessSource);
    worker.postMessage({ type: "status", status: "ready" });
    return py;
  })();
  return ready;
}

worker.onmessage = async (event) => {
  const { id, challengeId, code } = event.data;
  try {
    const py = await loadOnce();
    worker.postMessage({ type: "status", status: "running" });
    const json = py.globals.get("run_checks")(challengeId, code);
    worker.postMessage({ type: "result", id, json });
  } catch (err) {
    ready = null; // let the next click retry the download
    worker.postMessage({ type: "fatal", id, message: err instanceof Error ? err.message : String(err) });
  }
};
