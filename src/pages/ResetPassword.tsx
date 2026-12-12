import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { accountContent as copy } from "@/content/siteContent";
import { completePasswordReset, recoverySnapshot, subscribeRecovery } from "@/lib/accountRecovery";

export default function ResetPassword() {
  const recovery = useSyncExternalStore(subscribeRecovery, recoverySnapshot);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirm) { setNotice(copy.passwordMismatch); return; }
    setBusy(true);
    try {
      const result = await completePasswordReset(password);
      setNotice(result.ok ? copy.resetSuccess : result.message);
      if (result.ok) { setPassword(""); setConfirm(""); setDone(true); }
    } catch { setNotice(copy.requestError); }
    finally { setBusy(false); }
  };
  return <Layout><section className="container-full py-12 md:py-20">
    <div className="max-w-md mx-auto">
      <KeyRound className="h-7 w-7 text-primary mb-5" />
      <h1 className="font-serif text-4xl mb-4">{copy.resetTitle}</h1>
      {done ? <><p role="status" className="mb-6 text-sm">{notice}</p><Button asChild><Link to="/account">{copy.returnToAccount}</Link></Button></>
      : recovery === "waiting" ? <p>{copy.busyNotice}</p>
      : recovery !== "ready" ? <><p role="alert" className="text-muted-foreground mb-6">{copy.resetInvalid}</p><Button asChild variant="outline"><Link to="/account">{copy.returnToAccount}</Link></Button></>
      : <form onSubmit={submit} className="space-y-5">
        <p className="text-sm text-muted-foreground">{copy.passwordHelp}</p>
        <div className="space-y-2"><Label htmlFor="new-password">{copy.newPasswordLabel}</Label><Input id="new-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="confirm-password">{copy.confirmPasswordLabel}</Label><Input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)} /></div>
        {notice && <p role="alert" className="text-sm text-destructive">{notice}</p>}
        <Button type="submit" disabled={busy} className="w-full">{busy ? copy.busyNotice : copy.resetButton}</Button>
      </form>}
    </div>
  </section></Layout>;
}