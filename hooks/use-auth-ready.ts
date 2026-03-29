"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function useAuthReady(redirectTo = "/login") {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function checkAuth() {
      const supabase = createClient();

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!mounted) return;

      const user = session?.user ?? null;

      if (!user) {
        router.replace(redirectTo);
        return;
      }

      setUserId(user.id);
      setLoading(false);
    }

    checkAuth();

    return () => {
      mounted = false;
    };
  }, [router, redirectTo]);

  return { loading, userId };
}