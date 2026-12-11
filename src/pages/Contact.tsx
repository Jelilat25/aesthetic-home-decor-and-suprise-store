/* CONTACT US PAGE
 * Words, the Formspree link, phone, address and social links are all edited in
 * src/content/siteContent.ts (contactContent, brand, socialLinks).
 */
import { useState } from "react";
import { z } from "zod";
import { Mail, Phone, MapPin } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { SocialIcons, isFilled } from "@/components/SocialIcons";
import { brand, contactContent as c } from "@/content/siteContent";

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(255),
  phone: z.string().trim().max(30).regex(/^[+\d\s()-]*$/, "Please enter a valid phone number"),
  message: z.string().trim().min(1, "Please enter a message").max(2000),
});
type Fields = z.infer<typeof schema>;

const inputClass =
  "w-full h-12 px-4 text-sm bg-background border border-border focus:outline-none focus:border-foreground transition-colors";

const Contact = () => {
  const [values, setValues] = useState<Fields>({ name: "", email: "", phone: "", message: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const ready = isFilled(c.formspreeUrl);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const errs: typeof errors = {};
      parsed.error.issues.forEach((i) => (errs[i.path[0] as keyof Fields] = i.message));
      setErrors(errs);
      return;
    }
    setErrors({});
    if (!ready) return;
    setStatus("sending");
    try {
      const res = await fetch(c.formspreeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!res.ok) throw new Error();
      setStatus("sent");
      setValues({ name: "", email: "", phone: "", message: "" });
    } catch {
      setStatus("error");
    }
  };

  const field = (k: keyof Fields, label: string, type = "text") => (
    <div>
      <label htmlFor={k} className="block text-xs font-medium tracking-wide uppercase mb-2">{label}</label>
      {k === "message" ? (
        <textarea id={k} rows={6} value={values[k]} onChange={set(k)} className={`${inputClass} h-auto py-3`} />
      ) : (
        <input id={k} type={type} value={values[k]} onChange={set(k)} className={inputClass} />
      )}
      {errors[k] && <p className="mt-1 text-xs text-destructive">{errors[k]}</p>}
    </div>
  );

  return (
    <Layout>
      <section className="container-full py-16 md:py-24">
        <div className="text-center mb-14">
          <p className="text-[11px] font-semibold tracking-[0.3em] uppercase text-primary mb-3">{c.smallTitle}</p>
          <h1 className="font-serif text-4xl md:text-5xl text-foreground mb-4">{c.title}</h1>
          <p className="text-muted-foreground max-w-lg mx-auto">{c.text}</p>
        </div>

        <div className="grid gap-14 md:grid-cols-5 max-w-5xl mx-auto">
          <form id="contact-form" onSubmit={onSubmit} noValidate className="md:col-span-3 space-y-5 scroll-mt-24">
            {field("name", c.form.nameLabel)}
            {field("email", c.form.emailLabel, "email")}
            {field("phone", c.form.phoneLabel, "tel")}
            {field("message", c.form.messageLabel)}
            {!ready && <p className="text-sm text-muted-foreground">{c.form.notReadyText}</p>}
            {status === "sent" && (
              <p className="text-sm text-foreground"><strong>{c.form.successTitle}.</strong> {c.form.successText}</p>
            )}
            {status === "error" && <p className="text-sm text-destructive">{c.form.errorText}</p>}
            <Button type="submit" size="lg" disabled={!ready || status === "sending"}>
              {status === "sending" ? c.form.sendingText : c.form.buttonText}
            </Button>
          </form>

          <aside className="md:col-span-2 space-y-8">
            <div id="shipping-returns" className="scroll-mt-24 border border-border p-5">
              <h2 className="text-[11px] font-semibold tracking-[0.25em] uppercase text-muted-foreground mb-4">{c.shippingReturns.title}</h2>
              <ul className="space-y-2 text-sm list-disc pl-4">
                {c.shippingReturns.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
            </div>
            <div>
              <h2 className="text-[11px] font-semibold tracking-[0.25em] uppercase text-muted-foreground mb-4">{c.detailsTitle}</h2>
              <ul className="space-y-4 text-sm">
                <li className="flex gap-3"><Mail className="w-4 h-4 mt-0.5 shrink-0" /><a href={`mailto:${brand.email}`} className="break-all hover:underline">{brand.email}</a></li>
                {isFilled(brand.phone) && (
                  <li className="flex gap-3"><Phone className="w-4 h-4 mt-0.5 shrink-0" /><a href={`tel:${brand.phone.replace(/[^+\d]/g, "")}`} className="hover:underline">{brand.phone}</a></li>
                )}
                {isFilled(brand.address) && (
                  <li className="flex gap-3"><MapPin className="w-4 h-4 mt-0.5 shrink-0" /><span className="whitespace-pre-line">{brand.address}</span></li>
                )}
              </ul>
              <p className="mt-4 text-sm text-muted-foreground">{brand.openingHours}</p>
            </div>
            <div>
              <h2 className="text-[11px] font-semibold tracking-[0.25em] uppercase text-muted-foreground mb-4">{c.socialTitle}</h2>
              <SocialIcons />
            </div>
          </aside>
        </div>
      </section>
    </Layout>
  );
};

export default Contact;
