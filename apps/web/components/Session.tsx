"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "@convex/_generated/api";
import { errorMessage } from "@/lib/format";

type Me = FunctionReturnType<typeof api.members.me>;
const MeContext = createContext<Me | null>(null);

export function useMe(): Me {
  const me = useContext(MeContext);
  if (!me) throw new Error("useMe needs a Session above it");
  return me;
}

/** Waits until Convex knows the user, so that every query below can run. */
export function Session({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useConvexAuth();
  const store = useMutation(api.members.store);
  const [stored, setStored] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    store({}).then(
      () => setStored(true),
      (cause) => setError(errorMessage(cause)),
    );
  }, [isAuthenticated, store]);

  const me = useQuery(api.members.me, isAuthenticated && stored ? {} : "skip");
  if (error)
    return (
      <p className="page notice" role="alert">
        {error}
      </p>
    );
  if (!me)
    return (
      <p className="page notice" role="status">
        Loading…
      </p>
    );
  return <MeContext.Provider value={me}>{children}</MeContext.Provider>;
}
