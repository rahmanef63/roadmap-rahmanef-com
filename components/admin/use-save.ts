"use client";

// The one wrapper every admin write shares: refuse to fire while another is in
// flight, toast what happened either way, and answer whether it worked so the
// caller can decide what comes next (close the menu, clear the input, navigate
// away). Four components had this same block; AGENTS.md says extract on the
// second copy.
import { useState } from "react";
import { errorMessage } from "@/lib/errors";
import { useToast } from "@/components/toast";

export function useSave() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  /** `true` only when the mutation resolved — a refusal leaves the UI as it was. */
  async function run(action: () => Promise<unknown>, ok: string): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    try {
      await action();
      toast(ok);
      return true;
    } catch (err) {
      toast(errorMessage(err), { variant: "error" });
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, run };
}
