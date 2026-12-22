"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { firebaseReady, getAuthClient } from "@/lib/firebase";
import { getProfile } from "@/lib/data";
import { EMAIL_KEY, EXPIRED_KEY, sessionRemaining, writeStored } from "@/lib/session";
import type { Profile } from "@/lib/types";

interface AuthState {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
}

/** Relê o perfil depois de uma mudança (ex.: apelido). */
type AuthValue = AuthState & { refreshProfile: () => Promise<void> };

const AuthContext = createContext<AuthValue>({ user: null, profile: null, loading: true, refreshProfile: async () => {} });

export function useAuth(): AuthValue {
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
    const auth = getAuthClient();
    let current = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let authTime = ""; // quando a senha foi digitada

    // Sai da conta se as 12 horas já passaram (RN19).
    function expireIfDue(): boolean {
      if (!auth.currentUser || !authTime || sessionRemaining(authTime) > 0) return false;
      writeStored(EXPIRED_KEY, "1");
      void signOut(auth);
      return true;
    }
    // O relógio do timer para quando o aparelho dorme: confere de novo ao voltar.
    function onVisible() {
      if (!document.hidden) expireIfDue();
    }
    document.addEventListener("visibilitychange", onVisible);

    const unsub = onAuthStateChanged(auth, async (user) => {
      const run = ++current;
      clearTimeout(timer);
      authTime = "";
      if (!user) {
        setState({ user: null, profile: null, loading: false });
        return;
      }
      setState((s) => ({ ...s, user, loading: true }));
      if (user.email) writeStored(EMAIL_KEY, user.email);
      // Sem rede o token pode falhar: não desconecta por isso.
      const signedAt = await user.getIdTokenResult().then((r) => r.authTime, () => "");
      if (run !== current) return;
      authTime = signedAt;
      if (expireIfDue()) return;
      writeStored(EXPIRED_KEY, "");
      if (authTime) timer = setTimeout(expireIfDue, sessionRemaining(authTime) + 1000);
      getProfile(user.uid)
        .then((p) => (p && p.active ? p : null))
        .catch(() => null)
        .then((profile) => {
          if (run === current) setState({ user, profile, loading: false });
        });
    });
    return () => {
      current++;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      unsub();
    };
  }, []);

  async function refreshProfile() {
    const user = state.user;
    if (!user) return;
    const profile = await getProfile(user.uid);
    setState((s) => (s.user === user ? { ...s, profile: profile?.active ? profile : null } : s));
  }

  return <AuthContext.Provider value={{ ...state, refreshProfile }}>{children}</AuthContext.Provider>;
}
