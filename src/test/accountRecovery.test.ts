import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ reset: vi.fn(), update: vi.fn(), getUser: vi.fn(), listen: vi.fn() }));
vi.mock("@/lib/accountBackend", () => ({ accountClient: { auth: {
  resetPasswordForEmail: mocks.reset, updateUser: mocks.update, getUser: mocks.getUser, onAuthStateChange: mocks.listen,
} } }));
vi.mock("@/lib/accountSession", () => ({ friendlyMessage: (text: string) => text }));
let authEvent: ((event: string) => void) | undefined;
beforeEach(() => {
  vi.resetModules(); vi.clearAllMocks();
  window.history.replaceState({}, "", "/reset-password");
  mocks.listen.mockImplementation(handler => { authEvent = handler; return { data: { subscription: { unsubscribe: vi.fn() } } }; });
  mocks.reset.mockResolvedValue({ error: null });
  mocks.update.mockResolvedValue({ error: null });
  mocks.getUser.mockResolvedValue({ data: { user: { id: "customer" } }, error: null });
});
describe("password recovery", () => {
  it("sends a reset link back to the public reset-password page", async () => {
    const { requestPasswordReset } = await import("@/lib/accountRecovery");
    expect((await requestPasswordReset(" Customer@Example.test ")).ok).toBe(true);
    expect(mocks.reset).toHaveBeenCalledWith("customer@example.test", { redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}reset-password` });
  });
  it("does not update a password from a typed recovery hash alone", async () => {
    window.history.replaceState({}, "", "/reset-password#type=recovery");
    const recovery = await import("@/lib/accountRecovery");
    expect(recovery.recoverySnapshot()).toBe("waiting");
    expect((await recovery.completePasswordReset("new-password123")).ok).toBe(false);
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("requires a revalidated recovery session and updates without a current password", async () => {
    const recovery = await import("@/lib/accountRecovery");
    authEvent?.("PASSWORD_RECOVERY");
    expect((await recovery.completePasswordReset("new-password123")).ok).toBe(true);
    expect(mocks.getUser).toHaveBeenCalledOnce();
    expect(mocks.update).toHaveBeenCalledWith({ password: "new-password123" });
    expect(recovery.recoverySnapshot()).toBe("invalid");
  });
  it("rejects passwords shorter than eight characters", async () => {
    const recovery = await import("@/lib/accountRecovery"); authEvent?.("PASSWORD_RECOVERY");
    expect((await recovery.completePasswordReset("1234567")).ok).toBe(false);
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("refuses expired sessions even after a recovery event", async () => {
    const recovery = await import("@/lib/accountRecovery"); authEvent?.("PASSWORD_RECOVERY");
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: "expired" } });
    expect((await recovery.completePasswordReset("new-password123")).ok).toBe(false);
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("does not claim success if sending or updating fails", async () => {
    const recovery = await import("@/lib/accountRecovery");
    mocks.reset.mockResolvedValue({ error: { message: "Rate limited" } });
    expect((await recovery.requestPasswordReset("customer@example.test")).ok).toBe(false);
    authEvent?.("PASSWORD_RECOVERY"); mocks.update.mockResolvedValue({ error: { message: "Update failed" } });
    expect((await recovery.completePasswordReset("new-password123")).ok).toBe(false);
  });
});