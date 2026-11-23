import { useCallback, useEffect, useState } from "react";
import { initialSessionState, type SessionState } from "../types";

const STORAGE_KEY = "codeaudit-lab-session-v1";

function loadSession(): SessionState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialSessionState;
    const parsed = JSON.parse(raw);
    return { ...initialSessionState, ...parsed };
  } catch {
    return initialSessionState;
  }
}

export function useSessionState() {
  const [session, setSession] = useState<SessionState>(loadSession);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // localStorage unavailable (private browsing, quota) — session still works in-memory.
    }
  }, [session]);

  const updateSession = useCallback((patch: Partial<SessionState>) => {
    setSession((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSession = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setSession(initialSessionState);
  }, []);

  return { session, updateSession, resetSession };
}
