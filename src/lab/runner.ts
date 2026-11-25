// Page-side wrapper around the Pyodide worker: one call, one promise, with time limits.
import type { WorkerReply } from "./pyodide.worker";

export interface Check {
  id: string;
  issue: "issue1" | "issue2" | "issue3" | null;
  label: string;
  passed: boolean;
  detail: string;
}

export interface HarnessResult {
  ok: boolean;
  error: string | null;
  checks: Check[];
}

export type RunStatus = "loading" | "running";

const LOAD_LIMIT_MS = 60_000; // first download on a slow connection
const RUN_LIMIT_MS = 8_000; // the slow-but-correct path finishes in well under a second

let worker: Worker | null = null;
let nextId = 1;

function getWorker(): Worker {
  worker ??= new Worker(new URL("./pyodide.worker.ts", import.meta.url), { type: "module" });
  return worker;
}

/** Throws away the worker; the next run starts a fresh one (and reloads Python). */
function killWorker() {
  worker?.terminate();
  worker = null;
}

export function runChecks(challengeId: string, code: string, onStatus?: (s: RunStatus) => void): Promise<HarnessResult> {
  const w = getWorker();
  const id = nextId++;

  return new Promise((resolve, reject) => {
    let timer = window.setTimeout(() => fail("Python took too long to load. Check your connection and try again."), LOAD_LIMIT_MS);

    function cleanup() {
      window.clearTimeout(timer);
      w.removeEventListener("message", onMessage);
    }
    function fail(message: string) {
      cleanup();
      killWorker();
      reject(new Error(message));
    }

    function onMessage(event: MessageEvent<WorkerReply>) {
      const msg = event.data;
      if (msg.type === "status") {
        if (msg.status === "running") {
          // Python is loaded; now give the student's code its own, shorter limit.
          window.clearTimeout(timer);
          timer = window.setTimeout(
            () => fail(`Your code ran for more than ${RUN_LIMIT_MS / 1000} seconds, so it was stopped. Is there an infinite loop?`),
            RUN_LIMIT_MS,
          );
        }
        if (msg.status !== "ready") onStatus?.(msg.status);
        return;
      }
      if (msg.id !== id) return;
      cleanup();
      if (msg.type === "fatal") reject(new Error(`Python couldn't start: ${msg.message}`));
      else resolve(JSON.parse(msg.json) as HarnessResult);
    }

    w.addEventListener("message", onMessage);
    w.postMessage({ id, challengeId, code });
  });
}
