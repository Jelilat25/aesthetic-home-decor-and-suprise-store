/* ACCOUNT PAGE — where customers create an account, sign in, and see their
 * own orders. Words live in src/content/siteContent.ts (accountContent).
 * This page talks to the customer-account database only
 * (src/lib/accountBackend.ts); the shop and checkout are unaffected. */
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { LogOut, MailCheck, Package, UserRound } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAccount } from "@/hooks/useAccount";
import {
  createAccount,
  minorToUnits,
  signInToAccount,
  signOutOfAccount,
  sendAccountVerification,
} from "@/lib/accountSession";
import { accountContent } from "@/content/siteContent";
import { money } from "@/lib/shop";

const Account = () => {
  const { ready, signedIn, email, profile, orders, refresh } = useAccount();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const result =
      mode === "signup"
        ? await createAccount(address.trim(), password, name.trim())
        : await signInToAccount(address.trim(), password);
    setBusy(false);
    if (!result.ok) {
      setNotice(result.message);
      return;
    }
    setPassword("");
    if (result.needsConfirmation) {
      setNotice(accountContent.confirmationNotice.replace("{email}", address.trim()));
      return;
    }
    await refresh();
  };

  const leave = async () => {
    await signOutOfAccount();
    setNotice("");
    await refresh();
  };

  const greeting = profile?.displayName?.trim() || email;

  const verifyEmail = async () => {
    setBusy(true);
    setNotice("");
    try {
      const result = await sendAccountVerification();
      setNotice(result.ok ? accountContent.verificationSent : result.message);
    } catch {
      setNotice(accountContent.verificationError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Layout>
      <section className="py-10 md:py-16">
        <div className="container-full">
          <h1 className="font-serif text-4xl md:text-5xl mb-2">{accountContent.title}</h1>
          <p className="text-muted-foreground mb-10 max-w-xl">{accountContent.intro}</p>

          {!ready ? (
            <p className="text-sm text-muted-foreground">{accountContent.busyNotice}</p>
          ) : !signedIn ? (
            <div className="max-w-md">
              <div className="flex gap-6 border-b border-border mb-8">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setNotice("");
                  }}
                  className={`pb-3 text-xs font-medium tracking-[0.15em] uppercase transition-colors ${
                    mode === "signin"
                      ? "text-foreground border-b border-foreground -mb-px"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {accountContent.signInTitle}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setNotice("");
                  }}
                  className={`pb-3 text-xs font-medium tracking-[0.15em] uppercase transition-colors ${
                    mode === "signup"
                      ? "text-foreground border-b border-foreground -mb-px"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {accountContent.signUpTitle}
                </button>
              </div>

              <form onSubmit={submit} className="space-y-5">
                {mode === "signup" && (
                  <div className="space-y-2">
                    <Label htmlFor="account-name" className="text-xs tracking-[0.15em] uppercase">
                      {accountContent.nameLabel}
                    </Label>
                    <Input
                      id="account-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      className="rounded-none"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="account-email" className="text-xs tracking-[0.15em] uppercase">
                    {accountContent.emailLabel}
                  </Label>
                  <Input
                    id="account-email"
                    type="email"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    autoComplete="email"
                    className="rounded-none"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="account-password" className="text-xs tracking-[0.15em] uppercase">
                    {accountContent.passwordLabel}
                  </Label>
                  <Input
                    id="account-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    className="rounded-none"
                  />
                  {mode === "signup" && (
                    <p className="text-xs text-muted-foreground">{accountContent.passwordHelp}</p>
                  )}
                </div>

                {notice && (
                  <p role="status" className="text-sm text-primary">
                    {notice}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-none py-6 text-xs tracking-[0.2em] uppercase"
                >
                  {busy
                    ? accountContent.busyNotice
                    : mode === "signup"
                      ? accountContent.signUpButton
                      : accountContent.signInButton}
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "signup" ? "signin" : "signup");
                    setNotice("");
                  }}
                  className="w-full text-xs tracking-[0.1em] uppercase text-muted-foreground hover:text-foreground transition-colors"
                >
                  {mode === "signup" ? accountContent.switchToSignIn : accountContent.switchToSignUp}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-12">
              <div className="flex flex-wrap items-center justify-between gap-4 border border-border p-6">
                <div className="flex items-center gap-4">
                  <UserRound className="w-6 h-6 text-muted-foreground" />
                  <div>
                    <p className="font-serif text-2xl">
                      {accountContent.signedInGreeting}
                      {greeting ? `, ${greeting}` : ""}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {accountContent.emailLine} {email}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={leave}
                  className="rounded-none text-xs tracking-[0.15em] uppercase gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  {accountContent.signOutButton}
                </Button>
              </div>

              <div className="space-y-3">
                <h2 className="font-serif text-2xl">{accountContent.verificationTitle}</h2>
                <p className="text-sm text-muted-foreground max-w-xl">{accountContent.verificationOptional}</p>
                <Button variant="outline" onClick={verifyEmail} disabled={busy} className="rounded-none gap-2">
                  <MailCheck className="h-4 w-4" />
                  {busy ? accountContent.busyNotice : accountContent.verificationButton}
                </Button>
                {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
              </div>

              <div>
                <h2 className="font-serif text-2xl mb-6">{accountContent.ordersTitle}</h2>
                {orders.length === 0 ? (
                  <div className="py-16 text-center border border-dashed border-border">
                    <Package className="w-12 h-12 mx-auto mb-5 text-muted-foreground/30" />
                    <p className="text-muted-foreground mb-8">{accountContent.ordersEmpty}</p>
                    <Button
                      asChild
                      className="rounded-none px-10 py-6 text-xs tracking-[0.15em] uppercase"
                    >
                      <Link to="/products">{accountContent.browseButton}</Link>
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-4">
                    {orders.map((order) => (
                      <li key={order.id} className="border border-border p-6">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-serif text-lg">{order.reference}</span>
                          <span>{money(minorToUnits(order.totalMinor))}</span>
                        </div>
                        <p className="mt-2 text-[11px] uppercase tracking-[0.15em] text-muted-foreground">
                          {new Date(order.createdAt).toLocaleDateString()} · {order.orderStatus} ·{" "}
                          {accountContent.paymentLine}: {order.paymentStatus}
                        </p>
                        {order.items.length > 0 && (
                          <ul className="mt-4 space-y-1 text-sm text-muted-foreground">
                            {order.items.map((item, index) => (
                              <li key={`${order.id}-${index}`}>
                                {item.quantity} × {item.name} —{" "}
                                {money(minorToUnits(item.lineTotalMinor))}
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Account;
