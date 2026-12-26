import { chromium } from "playwright-core";

export const BASE = process.env.BASE_URL || "http://localhost:3000";
export const launch = () => chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

let failures = 0;
export function check(name, ok, detail = "") {
  if (!ok) failures++;
  console.log(`${ok ? "ok   " : "ÉCHEC"} ${name}${ok ? "" : ` ${detail}`}`);
}
export const finish = async (browser) => {
  await browser.close();
  console.log(failures ? `${failures} échec(s)` : "Tout est conforme");
  process.exit(failures ? 1 : 0);
};
/** Relève les erreurs JavaScript et les violations de la politique de sécurité. */
export function watch(page, errors) {
  page.on("pageerror", (e) => errors.push(`${page.url()} ${e.message}`));
  page.on("console", (m) => { // Le refus d’un faux fichier (400) est provoqué par le test.
    if (m.type() === "error" && !m.location().url.endsWith("/admin/upload") && !/status of 40[34]/.test(m.text())) errors.push(`${page.url()} ${m.text().slice(0, 300)}`); });
}
export const mails = async () => (await (await fetch("http://127.0.0.1:2526")).json()).map((raw) => {
  // Décode les parties base64 et quoted-printable de façon à pouvoir chercher du texte.
  const qp = raw.replace(/=\n/g, "").replace(/(?:=[0-9A-F]{2})+/g, (s) => Buffer.from(s.replace(/=/g, ""), "hex").toString());
  return qp + raw.split("\n\n").map((p) => (/^[A-Za-z0-9+/=\n]{40,}$/.test(p.trim()) ? Buffer.from(p, "base64").toString() : "")).join("\n");
});

/** Inscription complète, lien de confirmation compris. */
export async function joinNewsletter(page, email) {
  const form = page.locator("footer form");
  await page.goto(`${BASE}/fr/contact`);
  await page.waitForTimeout(2200);
  await form.getByLabel("Votre adresse électronique").fill(email);
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "S’inscrire" }).click();
  await page.getByText("Vérifiez votre boîte de réception").waitFor();
  await page.waitForTimeout(1200);
  const token = (await mails()).filter((m) => m.includes(`To: ${email}`)).join().match(/newsletter\/confirm\?token=([\w-]+)/)?.[1];
  await page.goto(`${BASE}/fr/newsletter/confirm?token=${token}`);
  await page.getByRole("button", { name: "Confirmer" }).click();
  await page.getByText("Votre inscription est confirmée").waitFor();
  return Boolean(token);
}
