import { accountClient } from "@/lib/accountBackend";
import { friendlyMessage, type AccountResult } from "@/lib/accountSession";

type RecoveryState = "waiting" | "ready" | "invalid";
const hash = new URLSearchParams(window.location.hash.slice(1));
let state: RecoveryState = hash.get("type") === "recovery" ? "waiting" : "invalid";
const listeners = new Set<() => void>();
const change = (next: RecoveryState) => {
  state = next;
  listeners.forEach(listener => listener());
};
// Register at module load, before the account client finishes reading the link.
accountClient.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") change("ready");
  if (event === "SIGNED_OUT" || (event === "INITIAL_SESSION" && state === "waiting")) change("invalid");
});
export const recoverySnapshot = () => state;
export const subscribeRecovery = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export async function requestPasswordReset(email: string): Promise<AccountResult> {
  const address = email.trim().toLowerCase();
  if (!address) return { ok: false, needsConfirmation: false, message: "Please enter your email address." };
  const { error } = await accountClient.auth.resetPasswordForEmail(address, {
    redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}reset-password`,
  });
  return { ok: !error, needsConfirmation: false, message: error ? friendlyMessage(error.message) : "" };
}
export async function completePasswordReset(password: string): Promise<AccountResult> {
  if (state !== "ready") return { ok: false, needsConfirmation: false, message: "Please request a new password reset link." };
  if (password.length < 8) return { ok: false, needsConfirmation: false, message: "Please use a password of at least 8 characters." };
  const { data, error: userError } = await accountClient.auth.getUser();
  if (userError || !data.user) return { ok: false, needsConfirmation: false, message: "Please request a new password reset link." };
  const { error } = await accountClient.auth.updateUser({ password });
  if (!error) change("invalid");
  return { ok: !error, needsConfirmation: false, message: error ? friendlyMessage(error.message) : "" };
}