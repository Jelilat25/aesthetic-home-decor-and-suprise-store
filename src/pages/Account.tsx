/* ACCOUNT PAGE — where customers create an account, sign in, and see their
 * own orders. Words live in src/content/siteContent.ts (accountContent).
 * Authentication stays on the account service; Cloud purchases are tracked
 * through a server-validated account or private per-order access. */
import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { LogOut, MailCheck, Package, UserRound, Truck, CheckCircle2, RotateCw } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAccount } from "@/hooks/useAccount";
import {
  createAccount,
  signInToAccount,
  signOutOfAccount,
  sendAccountVerification,
  sendAccountAccessLink,
} from "@/lib/accountSession";
import { accountContent } from "@/content/siteContent";
import { requestPasswordReset } from "@/lib/accountRecovery";
import { AccountOrderCard } from "@/components/AccountOrderCard";
import { forgetOrderAccess } from "@/lib/shopTracking";
import { shopBackend } from "@/lib/shopBackend";
import { createBachsPayment, paymentCodeNote } from "@/lib/bachsPayment";
import type { AccountOrder } from "@/lib/accountSession";

const Account = () => {
  const { ready, signedIn, hasOrderAccess, email, profile, orders, loadError, refresh } = useAccount();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const paymentResult = searchParams.get("payment");
  const confirmation = location.state as {orderConfirmed?: boolean; needsReview?: boolean; paymentError?: boolean; paymentCode?: string} | null;
  const [mode, setMode] = useState<"signin" | "signup" | "email" | "forgot">("signin");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");

  const pay = async (order: AccountOrder) => {
    setPaymentBusy(order.id);
    setPaymentNotice("");
    try {
      const payment = await createBachsPayment(order.id);
      if (payment.paid) await refresh();
      else window.location.assign(payment.checkoutUrl);
    } catch (error) { setPaymentNotice(accountContent.paymentPageError + paymentCodeNote(error)); }
    finally { setPaymentBusy(""); }
  };

  // A browser return is never proof of payment. Refresh until the signed
  // Bachs webhook has had a few moments to update the saved order.
  useEffect(() => {
    if (paymentResult !== "returned") return;
    let reads = 0;
    const timer = window.setInterval(() => {
      reads += 1;
      void refresh();
      if (reads >= 5) window.clearInterval(timer);
    },2000);
    return () => window.clearInterval(timer);
  },[paymentResult,refresh]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
    if (mode === "forgot") {
      const result = await requestPasswordReset(address);
      setNotice(result.ok ? accountContent.resetEmailSent : result.message);
      return;
    }
    if (mode === "email") {
      const result = await sendAccountAccessLink(address);
      setNotice(result.ok ? accountContent.emailSignInSent : result.message);
      return;
    }
    const result =
      mode === "signup"
        ? await createAccount(address.trim(), password, name.trim())
        : await signInToAccount(address.trim(), password);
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
    } catch {
      setNotice(accountContent.requestError);
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    if (signedIn) await signOutOfAccount();
    else forgetOrderAccess();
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

  const guestHistory = async () => {
    setBusy(true);
    setNotice("");
    try {
      const result = await sendAccountAccessLink(email);
      setNotice(result.ok ? accountContent.emailSignInSent : result.message);
    } catch { setNotice(accountContent.requestError); }
    finally { setBusy(false); }
  };

  return (
    <Layout>
      <section className="py-10 md:py-16">
        <div className="container-full">
          {ready && signedIn && (
            <div className="mb-6 border-b border-border pb-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <MailCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{accountContent.verificationOptional}</span>
                <Button variant="link" size="sm" onClick={verifyEmail} disabled={busy} className="h-auto px-0 py-1 text-xs">
                  {busy ? accountContent.busyNotice : accountContent.verificationButton}
                </Button>
              </div>
              {notice && <p role="status" className="mt-2 text-xs text-primary">{notice}</p>}
            </div>
          )}
          <h1 className="font-serif text-4xl md:text-5xl mb-2">{accountContent.title}</h1>
          <p className="text-muted-foreground mb-10 max-w-xl">{accountContent.intro}</p>
          {confirmation?.orderConfirmed && <p role="status" className="mb-6 border-l-2 border-primary pl-4 text-sm">
            {confirmation.needsReview ? accountContent.orderUnderReview : confirmation.paymentError ? accountContent.paymentPageError + (confirmation.paymentCode ?? "") : shopBackend === "separate" ? accountContent.onlineOrderAccepted : accountContent.orderAccepted}
          </p>}
          {(paymentResult || paymentNotice) && <p role="status" className="mb-6 border-l-2 border-primary pl-4 text-sm">
            {paymentNotice || (paymentResult === "returned" ? orders.length > 0 && orders.every(order => order.paymentStatus === "Paid") ? accountContent.paymentConfirmed : accountContent.paymentReturned : accountContent.paymentCancelled)}
          </p>}

          {!ready ? (
            <p className="text-sm text-muted-foreground">{accountContent.busyNotice}</p>
          ) : !signedIn && !hasOrderAccess ? (
            <div className="max-w-md mx-auto border-t border-border pt-6">
              <div className="flex gap-6 border-b border-border mb-8">
                <Button
                  variant="ghost"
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
                </Button>
                <Button
                  variant="ghost"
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
                </Button>
              </div>

              {mode === "forgot" && <h2 className="font-serif text-2xl mb-4">{accountContent.forgotTitle}</h2>}
              {mode !== "signup" && <p className="text-sm leading-relaxed text-muted-foreground mb-6">{accountContent.guestReturnHelp}</p>}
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

                {(mode === "signin" || mode === "signup") && <div className="space-y-2">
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
                </div>}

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
                      : mode === "email" ? accountContent.emailSignInButton : mode === "forgot" ? accountContent.resetEmailButton : accountContent.signInButton}
                </Button>

                <Button
                  variant="link"
                  type="button"
                  onClick={() => {
                    setMode(mode === "signup" ? "signin" : "signup");
                    setNotice("");
                  }}
                  className="w-full text-xs tracking-[0.1em] uppercase text-muted-foreground hover:text-foreground transition-colors"
                >
                  {mode === "signup" ? accountContent.switchToSignIn : accountContent.switchToSignUp}
                </Button>
                {mode === "signin" && <Button variant="link" type="button" disabled={busy} className="w-full text-sm"
                  onClick={() => { setMode("forgot"); setNotice(""); setPassword(""); }}>
                  {accountContent.forgotPassword}
                </Button>}
                {mode !== "signup" && (
                  <Button variant="link" type="button" disabled={busy} className="w-full text-sm"
                    onClick={() => { setMode(mode === "email" ? "signin" : "email"); setNotice(""); }}>
                    {mode === "email" ? accountContent.signInTitle : accountContent.emailSignInTitle}
                  </Button>
                )}
              </form>
            </div>
          ) : (
            <div className="space-y-10">
              <div className="grid grid-cols-3 divide-x divide-border border-y border-border py-5">
                {[
                  { label: accountContent.summaryOrders, count: orders.length, Icon: Package },
                  { label: accountContent.summaryOnTheWay, count: orders.filter(order => order.orderStatus === "Shipped").length, Icon: Truck },
                  { label: accountContent.summaryDelivered, count: orders.filter(order => ["Delivered", "Received"].includes(order.orderStatus)).length, Icon: CheckCircle2 },
                ].map(({ label, count, Icon }) => <div key={label} className="px-2 sm:px-5 min-w-0">
                  <Icon className="h-5 w-5 text-primary mb-3" /><p className="font-serif text-3xl mb-1">{loadError ? "—" : count}</p><p className="text-xs text-muted-foreground">{label}</p>
                </div>)}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-6">
                <div className="flex items-center gap-4">
                  <UserRound className="w-6 h-6 text-muted-foreground" />
                  <div>
                    <p className="font-serif text-2xl">
                      {signedIn ? accountContent.signedInGreeting : accountContent.guestAccess}
                      {greeting ? `, ${greeting}` : ""}
                    </p>
                    <p className="text-sm text-muted-foreground break-all">
                      {signedIn ? accountContent.emailLine : accountContent.guestEmailLine} {email}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={leave}
                  className="rounded-none text-xs tracking-[0.15em] uppercase gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  {signedIn ? accountContent.signOutButton : accountContent.leaveGuest}
                </Button>
              </div>
              {!signedIn && email && <div className="border-b border-border pb-6 space-y-3">
                <p className="text-sm text-muted-foreground">{accountContent.guestHistory}</p>
                <Button variant="outline" disabled={busy} onClick={guestHistory} className="gap-2">
                  <MailCheck className="h-4 w-4" />{busy ? accountContent.busyNotice : accountContent.guestHistoryButton}
                </Button>
                {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
              </div>}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                  <h2 className="font-serif text-2xl">{accountContent.ordersTitle}</h2>
                  <Button variant="ghost" size="sm" className="gap-2" onClick={() => void refresh()}><RotateCw className="h-4 w-4" />{accountContent.refreshOrders}</Button>
                </div>
                {loadError ? (
                  <div role="alert" className="space-y-3">
                    <p className="text-sm text-destructive">{accountContent.ordersError}</p>
                    <Button variant="outline" onClick={() => void refresh()}>{accountContent.retryButton}</Button>
                  </div>
                ) : orders.length === 0 ? (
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
                     {orders.map(order => <AccountOrderCard key={order.id} order={order} onPay={shopBackend === "separate" ? pay : undefined} paymentBusy={paymentBusy === order.id} />)}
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
