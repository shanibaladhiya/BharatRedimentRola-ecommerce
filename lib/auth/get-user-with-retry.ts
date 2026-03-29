import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getUserWithRetry(
  retries = 5,
  delayMs = 250
): Promise<User | null> {
  const supabase = createClient();

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) {
        console.error("getSession error:", error);
      }

      if (session?.user) {
        return session.user;
      }
    } catch (error) {
      console.error("Session restore attempt failed:", error);
    }

    if (attempt < retries - 1) {
      await wait(delayMs);
    }
  }

  return null;
}