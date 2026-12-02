import { supabase } from "@/integrations/supabase/client";

/** Holds the invitation code entered before the special "Obtener Plan Pro" access. */
export const PRO_TRIAL_CODE_KEY = "miiles-pro-trial-code";
export const PRO_TRIAL_PATH = "/obtener-pro";

export type ProTrialResult = {
  granted: boolean;
  reason: "invalid_code" | "already_claimed" | "already_pro" | null;
  expires_at: string | null;
};

/**
 * Cleans what people paste or type: drops spaces, dashes, dots and invisible
 * characters, and turns a letter O typed in the number parts into a zero
 * (e.g. "2OCREATOR26" → "20CREATOR26").
 */
export const normalizeCode = (code: string) => {
  const clean = code.normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const fixDigits = (run: string) => run.replace(/O/g, "0");
  return clean.replace(/^[0-9O]+(?=[A-Z])/, fixDigits).replace(/(?<=[A-Z])[0-9O]+$/, (run) => (/[0-9]/.test(run) ? fixDigits(run) : run));
};

export const getStoredProTrialCode = (): string | null => {
  try { return localStorage.getItem(PRO_TRIAL_CODE_KEY); } catch { return null; }
};

export const storeProTrialCode = (code: string) => {
  try { localStorage.setItem(PRO_TRIAL_CODE_KEY, normalizeCode(code)); } catch { /* ignore */ }
};

export const clearProTrialCode = () => {
  try { localStorage.removeItem(PRO_TRIAL_CODE_KEY); } catch { /* ignore */ }
};

/** Asks the server whether an invitation code is valid (yes/no only). */
export async function checkProTrialCode(code: string): Promise<"valid" | "invalid" | "error"> {
  const p_code = normalizeCode(code);
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase.rpc("check_pro_trial_code", { p_code });
    if (!error) return data === true ? "valid" : "invalid";
    console.error("check_pro_trial_code error:", error);
    await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }
  return "error";
}

/** Grants the free Pro trial to the signed-in user (valid code, once per account — decided by the server). */
export async function claimProTrial(code: string): Promise<ProTrialResult | null> {
  const p_code = normalizeCode(code);
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase.rpc("claim_pro_trial", { p_code });
    if (!error) return data as unknown as ProTrialResult;
    console.error("claim_pro_trial error:", error);
    await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }
  return null;
}
