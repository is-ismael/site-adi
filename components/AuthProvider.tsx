"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { firebaseReady, getAuthClient } from "@/lib/firebase";
import { getProfile } from "@/lib/data";
import type { Profile } from "@/lib/types";

interface AuthState {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
}

const AuthContext = createContext<AuthState>({ user: null, profile: null, loading: true });

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

export async function signOutUser(): Promise<void> {
  if (!firebaseReady) return;
  await signOut(getAuthClient());
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, profile: null, loading: firebaseReady });

  useEffect(() => {
    if (!firebaseReady) {
      setState({ user: null, profile: null, loading: false });
      return;
    }
    let current = 0;
    const unsub = onAuthStateChanged(getAuthClient(), (user) => {
      const run = ++current;
      if (!user) {
        setState({ user: null, profile: null, loading: false });
        return;
      }
      setState((s) => ({ ...s, user, loading: true }));
      getProfile(user.uid)
        .then((p) => (p && p.active ? p : null))
        .catch(() => null)
        .then((profile) => {
          if (run === current) setState({ user, profile, loading: false });
        });
    });
    return () => {
      current++;
      unsub();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
