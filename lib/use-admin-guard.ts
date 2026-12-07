"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "./supabase";

export type GuardState = "checking" | "allowed";

/**
 * Sends the visitor to /login/ unless the current session belongs to an
 * administrator (public.is_admin()). Returns "checking" until that is proven,
 * so a page can render a loading state instead of flashing private content.
 */
export function useAdminGuard(): GuardState {
  const router = useRouter();
  const [state, setState] = useState<GuardState>("checking");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (cancelled) return;

      if (userError || !userData.user) {
        router.replace("/login/");
        return;
      }

      const { data: admin, error: adminError } = await supabase.rpc("is_admin");
      if (cancelled) return;

      if (adminError || admin !== true) {
        await supabase.auth.signOut();
        router.replace("/login/");
        return;
      }

      setState("allowed");
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  return state;
}
