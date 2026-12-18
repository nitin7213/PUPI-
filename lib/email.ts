import "server-only";
import { getSettings } from "@/lib/settings/server";
import { decrypt } from "@/lib/server/secrets";

/**
 * Sends the site's emails (sign-up and password-reset codes) through the
 * service chosen in Admin → Customers. Two are supported, both over a plain
 * HTTPS API, so nothing extra needs installing:
 *  - Brevo (brevo.com): can send from a single verified email address.
 *  - Resend (resend.com): sends from your own domain once it's verified.
 */
export const EMAIL_PROVIDERS = { brevo: "Brevo", resend: "Resend" } as const;

export async function emailConfig() {
  const e = (await getSettings()).email;
  const apiKey = await decrypt(e.apiKey);
  return {
    provider: e.provider,
    fromEmail: e.fromEmail,
    fromName: e.fromName || "PUPI",
    hasKey: Boolean(apiKey),
    apiKey,
    configured: Boolean(e.provider && apiKey && e.fromEmail),
  };
}

/** While testing on your own computer (npm run dev) without email set up, codes are shown instead of sent. */
export const testMode = () => process.env.NODE_ENV === "development";

export type Mail = { to: string; subject: string; text: string; html: string };

export async function sendEmail(mail: Mail): Promise<void> {
  const cfg = await emailConfig();
  if (!cfg.configured) throw new Error("Email sending isn't set up. Set it up in Admin → Customers.");
  let res: Response;
  if (cfg.provider === "brevo") {
    res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": cfg.apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { name: cfg.fromName, email: cfg.fromEmail },
        to: [{ email: mail.to }],
        subject: mail.subject,
        htmlContent: mail.html,
        textContent: mail.text,
      }),
      cache: "no-store",
    });
  } else {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: `${cfg.fromName} <${cfg.fromEmail}>`, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
      cache: "no-store",
    });
  }
  if (!res.ok) {
    const body = (await res.text()).slice(0, 300);
    throw new Error(`${EMAIL_PROVIDERS[cfg.provider as keyof typeof EMAIL_PROVIDERS] ?? "Email service"} refused the email (${res.status}): ${body}`);
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** The code email. Plain and short, so it lands well in any inbox. */
export function codeEmail(code: string, purpose: "signup" | "reset", name?: string): Omit<Mail, "to"> {
  const what = purpose === "signup" ? "finish creating your PUPI account" : "reset your PUPI password";
  const hello = name ? `Hi ${name.split(/\s+/)[0]},` : "Hi,";
  const text = `${hello}\n\nYour code to ${what} is ${code}.\nIt works for 10 minutes.\n\nIf you didn't ask for this, you can ignore this email.\n\nPUPI`;
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:16px;line-height:1.5;color:#211d1e;max-width:480px">
<p>${esc(hello)}</p>
<p>Your code to ${what} is:</p>
<p style="font-size:32px;font-weight:800;letter-spacing:6px;margin:16px 0">${code}</p>
<p>It works for 10 minutes.</p>
<p style="color:#6b6466;font-size:14px">If you didn't ask for this, you can ignore this email.</p>
<p style="font-weight:800">PUPI</p></div>`;
  return { subject: `${code} is your PUPI code`, text, html };
}
