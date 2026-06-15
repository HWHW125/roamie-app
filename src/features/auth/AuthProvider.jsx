/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { isSupabaseConfigured, requireSupabase, supabase } from "../../lib/supabase.js";

const AuthContext = createContext(null);

function getMessage(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    let active = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) console.error("Unable to restore Supabase session", error);
      setSession(data.session ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      isConfigured: isSupabaseConfigured,
      async signIn({ email, password }) {
        try {
          const client = requireSupabase();
          const { data, error } = await client.auth.signInWithPassword({ email, password });
          if (error) throw error;
          return data;
        } catch (error) {
          throw new Error(getMessage(error, "Unable to log in."), { cause: error });
        }
      },
      async signUp({ name, email, password }) {
        try {
          const client = requireSupabase();
          const { data, error } = await client.auth.signUp({
            email,
            password,
            options: {
              data: {
                display_name: name,
              },
            },
          });
          if (error) throw error;
          return data;
        } catch (error) {
          throw new Error(getMessage(error, "Unable to create the account."), { cause: error });
        }
      },
      async resetPassword(email) {
        try {
          const client = requireSupabase();
          const { error } = await client.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin,
          });
          if (error) throw error;
        } catch (error) {
          throw new Error(getMessage(error, "Unable to send the password reset email."), { cause: error });
        }
      },
      async signOut() {
        try {
          const client = requireSupabase();
          const { error } = await client.auth.signOut();
          if (error) throw error;
        } catch (error) {
          throw new Error(getMessage(error, "Unable to log out."), { cause: error });
        }
      },
    }),
    [loading, session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
