import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { db } from "@/lib/db";
import { env, mailConfigured } from "@/lib/env";

type Mail = { to: string; subject: string; text: string; replyTo?: string; headers?: Record<string, string> };

let transport: Transporter | undefined;
const getTransport = () =>
  (transport ??= nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.password } : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 20_000,
  }));

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function toHtml(text: string) {
  const body = escape(text)
    .replace(/https?:\/\/[^\s<]+/g, (url) => `<a href="${url}" style="color:#12703f">${url}</a>`)
    .replace(/\n/g, "<br>");
  return `<div style="background:#edf3ef;padding:32px 16px"><div style="max-width:560px;margin:0 auto;background:#fff;padding:36px;font:16px/1.6 Helvetica,Arial,sans-serif;color:#111"><p style="font:700 28px/1.1 Roboto,Arial,sans-serif;margin:0 0 28px;color:#080808">Koffi Olomidé</p>${body}</div></div>`;
}

/** Envoie et journalise. N'échoue jamais bruyamment : une panne d'e-mail ne doit pas perdre une demande. */
export async function sendMail(mail: Mail) {
  let status: "SENT" | "FAILED" | "NOT_CONFIGURED" = "NOT_CONFIGURED";
  let error = "";
  if (mailConfigured) {
    try {
      await getTransport().sendMail({ ...mail, from: env.smtp.from, html: toHtml(mail.text) });
      status = "SENT";
    } catch (e) {
      status = "FAILED";
      error = e instanceof Error ? e.message.slice(0, 500) : "Erreur inconnue";
    }
  }
  await db.emailLog.create({ data: { to: mail.to, subject: mail.subject.slice(0, 300), status, error } });
  return status;
}
