"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, ApiError, type Repository } from "@/lib/catalog";
import { usePathname } from "next/navigation";
type Data = {
  items: Repository[] | null;
  locked: boolean;
  error: string;
  refresh: () => Promise<void>;
  importPath: string | null;
  requestImport: (path: string | null) => void;
  unlock: (token: string) => Promise<void>;
};
const Context = createContext<Data | null>(null);
export function useWorkspace() {
  const context = useContext(Context);
  if (!context) throw Error("Workspace context missing");
  return context;
}
export default function WorkspaceData({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [items, setItems] = useState<Repository[] | null>(null),
    [locked, setLocked] = useState(false),
    [error, setError] = useState("");
  const [importPath, requestImport] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    try {
      setItems(await api<Repository[]>());
      setLocked(false);
      setError("");
    } catch (e) {
      setItems(null);
      if (e instanceof ApiError && e.status === 401) {
        setLocked(true);
        setError("");
      } else
        setError(
          "Repository service unavailable. Check runtime health and retry.",
        );
    }
  }, []);
  const unlock = useCallback(
    async (token: string) => {
      const r = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!r.ok)
        throw Error(
          r.status === 401
            ? "The workspace key is incorrect or expired."
            : "The repository service is unavailable.",
        );
      await refresh();
    },
    [refresh],
  );
  useEffect(() => {
    function enter() {
      const token = new URLSearchParams(location.hash.slice(1)).get("access");
      if (token) {
        history.replaceState(null, "", location.pathname + location.search);
        void unlock(token).catch((e) => {
          setLocked(true);
          setError(e.message);
        });
      } else void refresh();
    }
    enter();
    const onFocus = () => {
      if (!new URLSearchParams(location.hash.slice(1)).has("access"))
        void refresh();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("hashchange", enter);
    return () => {
      window.removeEventListener("hashchange", enter);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh, unlock, pathname]);
  return (
    <Context.Provider
      value={{
        items,
        locked,
        error,
        refresh,
        unlock,
        importPath,
        requestImport,
      }}
    >
      {children}
    </Context.Provider>
  );
}
