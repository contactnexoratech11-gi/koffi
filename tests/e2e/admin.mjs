import sharp from "sharp";
import { BASE, check, finish, joinNewsletter, launch, mails, watch } from "./lib.mjs";

const [email, first] = [process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD];
const password = `Test-${Date.now().toString(36)}-Bercy`;
const stamp = Date.now().toString(36);
const browser = await launch();
const errors = [];
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
page.setDefaultTimeout(15000);
watch(page, errors);
const main = page.locator("main");
const signIn = async (p, mail, pass) => {
  await p.goto(`${BASE}/admin/login`);
  await p.getByLabel("E-mail").fill(mail);
  await p.getByLabel("Mot de passe").fill(pass);
  await p.getByRole("button", { name: "Se connecter" }).click();
};
const newPassword = async (p, from, to) => {
  await p.waitForURL("**/admin/password");
  await p.locator("[name=current]").fill(from);
  await p.locator("[name=next]").fill(to);
  await p.locator("[name=confirm]").fill(to);
  await p.getByRole("button", { name: "Enregistrer" }).click();
  await p.waitForURL(/\/admin$/);
};

// Accès anonyme
const anonymous = await Promise.all(["/admin", "/admin/bookings", "/admin/users", "/admin/export/bookings"].map(async (p) => (await fetch(BASE + p, { redirect: "manual" })).status));
check("routes fermées aux visiteurs", anonymous.every((c) => c === 307), anonymous.join());
const forged = await fetch(`${BASE}/admin/export/bookings`, { redirect: "manual", headers: { cookie: "__Host-ko_session=faux; ko_session=faux" } });
check("faux cookie refusé", forged.status === 307, String(forged.status));
check("envoi anonyme refusé", (await fetch(`${BASE}/admin/upload`, { method: "POST", redirect: "manual", headers: { origin: BASE, cookie: "__Host-ko_session=faux; ko_session=faux" }, body: new FormData() })).status === 403);

await signIn(page, email, first);
await newPassword(page, first, password);
check("première connexion et changement de mot de passe", true);

// Toutes les pages du back-office
const nav = await page.locator("#admin-nav a[href^='/admin']").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
const bad = [];
for (const l of [...nav, "/admin/c/news-categories", "/admin/c/gallery-categories", "/admin/c/events/new", "/admin/newsletter/new"]) { const r = await page.goto(BASE + l); if (r.status() !== 200) bad.push(l); }
check(`${nav.length} modules accessibles`, nav.length >= 17 && !bad.length, bad.join());

// Actualité avec image : brouillon, publication, mise en ligne, suppression
const png = await sharp({ create: { width: 1200, height: 800, channels: 3, background: "#8a6a2c" } }).png().toBuffer();
const title = `[Test] Article ${stamp}`;
await page.goto(`${BASE}/admin/c/articles/new`);
await page.getByRole("button", { name: "Créer" }).click();
await page.getByText("Certains champs sont à corriger.").waitFor();
await page.getByLabel("Titre (français)").fill(title);
await page.getByLabel("Résumé (français)").fill("Résumé du test.");
await page.getByLabel("Texte (français)").fill("Un texte **important** <script>alert(1)</script>");
await page.locator("input[type=file]").first().setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: png });
await page.getByText("Fichier ajouté").waitFor();
await page.getByRole("button", { name: "Créer" }).click();
await page.waitForURL(/articles\/c[a-z0-9]+\?created/);
const slug = `test-article-${stamp}`;
const url = `${BASE}/fr/actualites/${slug}`;
check("brouillon invisible du public", (await fetch(url)).status === 404);
await page.getByLabel("Statut").selectOption("PUBLISHED");
await page.getByRole("button", { name: "Enregistrer" }).click();
await page.getByText("Modifications enregistrées.").waitFor();
const html = await (await fetch(url)).text();
check("article publié avec image", html.includes(title) && html.includes("/media/") && html.includes("<strong>important</strong>"));
check("HTML saisi neutralisé", !html.includes("<script>alert(1)"));
check("article en page d'accueil", (await (await fetch(`${BASE}/fr`)).text()).includes(title));
await page.getByRole("button", { name: "Supprimer" }).first().click();
await page.getByRole("dialog").getByRole("button", { name: "Supprimer" }).click();
await page.waitForURL(/articles\?deleted/);
check("article supprimé du site", (await fetch(url)).status === 404);

// Fichier suspect
await page.goto(`${BASE}/admin/media`);
await page.locator("input[type=file]").setInputFiles({ name: "faux.png", mimeType: "image/png", buffer: Buffer.from("<svg onload=alert(1)>") });
await page.getByText("illisible").waitFor();
check("faux fichier image refusé", true);

// Événement et billetterie
await page.goto(`${BASE}/admin/c/events/new`);
await page.getByLabel("Titre (français)").fill(`[Test] Concert ${stamp}`);
await page.getByLabel("Date", { exact: false }).first().fill("2031-03-14");
await page.getByLabel("Heure locale").fill("20:30");
await page.getByLabel("Ville").fill("Ville test");
await page.getByLabel("Pays").fill("Pays test");
await page.getByRole("button", { name: "Ajouter une ligne" }).click();
await page.getByLabel("Catégorie").fill("Standard");
await page.getByLabel("Prix").fill("45,50");
await page.getByLabel("Devise").fill("eur");
await page.getByLabel("Lien d’achat").fill("https://example.com/billets");
await page.getByLabel("Statut").selectOption("PUBLISHED");
await page.getByRole("button", { name: "Créer" }).click();
await page.waitForURL(/events\/c[a-z0-9]+\?created/);
const eventHtml = await (await fetch(`${BASE}/fr/evenements/test-concert-${stamp}`)).text();
check("événement et billets en ligne", eventHtml.includes("45,5") && eventHtml.includes("https://example.com/billets") && eventHtml.includes("20:30"));
await page.getByLabel("Statut").selectOption("CANCELLED");
await page.getByRole("button", { name: "Enregistrer" }).click();
await page.getByText("Modifications enregistrées.").waitFor();
const cancelled = await (await fetch(`${BASE}/fr/evenements/test-concert-${stamp}`)).text();
check("annulation affichée, vente fermée", cancelled.includes("Annulé") && !cancelled.includes("example.com/billets"));
await page.getByRole("button", { name: "Supprimer" }).first().click();
await page.getByRole("dialog").getByRole("button", { name: "Supprimer" }).click();
await page.waitForURL(/events\?deleted/);

// Album : lignes de titres et liens
await page.goto(`${BASE}/admin/c/releases/new`);
await page.getByLabel("Titre", { exact: false }).first().fill(`[Test] Album ${stamp}`);
await page.getByLabel("Année").fill("2020");
await page.getByRole("button", { name: "Ajouter une ligne" }).nth(1).click();
await page.getByLabel("Plateforme").fill("Test");
await page.getByLabel("Adresse").fill("javascript:alert(1)");
await page.getByRole("button", { name: "Créer" }).click();
check("lien dangereux refusé", await page.getByText("Ligne 1 :").waitFor().then(() => true));
await page.getByLabel("Adresse").fill("https://example.com/ecoute");
await page.getByLabel("Statut").selectOption("PUBLISHED");
await page.getByRole("button", { name: "Créer" }).click();
await page.waitForURL(/releases\/c[a-z0-9]+\?created/);
check("album en ligne avec lien d'écoute", (await (await fetch(`${BASE}/fr/discographie/test-album-${stamp}`)).text()).includes("example.com/ecoute"));
await page.getByRole("button", { name: "Supprimer" }).first().click();
await page.getByRole("dialog").getByRole("button", { name: "Supprimer" }).click();
await page.waitForURL(/releases\?deleted/);

// Contact officiel dans le pied de page, puis remise à vide
await page.goto(`${BASE}/admin/site/contact`);
await page.getByLabel("Instagram").fill(`https://instagram.com/test-${stamp}`);
await page.getByRole("button", { name: "Enregistrer" }).click();
await page.getByText("enregistrées et publiées").waitFor();
check("réglages visibles sur le site", (await (await fetch(`${BASE}/fr/contact`)).text()).includes(`test-${stamp}`));
await page.getByLabel("Instagram").fill("");
await page.getByRole("button", { name: "Enregistrer" }).click();
await page.waitForTimeout(800);

// Textes du site : modification visible, puis retour au texte d'origine
await page.goto(`${BASE}/admin/texts?s=home`);
const intro = page.locator('[name="fr.home.discover"]');
const before = await intro.inputValue();
await intro.fill(`Entrer ${stamp} <b>`);
await page.getByRole("button", { name: "Enregistrer" }).click();
await page.getByText("Textes enregistrés et publiés").waitFor();
const edited = await (await fetch(`${BASE}/fr`)).text();
check("texte modifié visible et neutralisé", edited.includes(`Entrer ${stamp} &lt;b&gt;`));
await page.goto(`${BASE}/admin/texts?s=home`);
await intro.fill("");
await page.getByRole("button", { name: "Enregistrer" }).click();
await page.getByText("Textes enregistrés et publiés").waitFor();
await page.goto(`${BASE}/admin/texts?s=home`);
check("texte d'origine rétabli", (await intro.inputValue()) === before && (await (await fetch(`${BASE}/fr`)).text()).includes(before.replace("’", "’")));

// Booking : statut, note, recherche, export
await page.goto(`${BASE}/admin/bookings`);
const row = main.locator("tbody a").first();
if (await row.count()) {
  const name = await row.textContent();
  await row.click();
  await page.waitForURL(/bookings\/c/);
  await page.getByLabel("Statut").selectOption("NEGOTIATING");
  await page.getByRole("button", { name: "Enregistrer le statut" }).click();
  await page.waitForFunction(() => document.querySelector("select[name=status]")?.value === "NEGOTIATING");
  await page.getByLabel("Nouvelle note").fill(`Note ${stamp}`);
  await page.getByRole("button", { name: "Ajouter la note" }).click();
  await main.locator("li", { hasText: `Note ${stamp}` }).waitFor();
  await page.goto(`${BASE}/admin/bookings?status=NEGOTIATING&q=${encodeURIComponent(name)}`);
  check("statut, note, filtre et recherche", (await main.locator("tbody tr").count()) >= 1);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /Exporter/ }).click()]);
  const csv = (await import("node:fs")).readFileSync(await download.path(), "utf8");
  check("export CSV filtré", csv.includes(name) && csv.includes("En négociation") && csv.startsWith("\ufeff"));
} else check("une demande de booking existe (lancer public.mjs avant)", false);

// Newsletter
const fan = await (await browser.newContext({ locale: "fr-FR" })).newPage();
await joinNewsletter(fan, `abonne-${stamp}@example.com`);
await page.goto(`${BASE}/admin/newsletter/new`);
await page.getByLabel("Objet (français)").fill(`[Test] Lettre ${stamp}`);
await page.getByLabel("Message (français)").fill("Bonjour.");
await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
await page.waitForURL(/newsletter\/c[a-z0-9]+\?created/);
await page.getByRole("button", { name: "Envoyer aux abonnés" }).click();
await page.getByRole("dialog").getByRole("button", { name: "Envoyer", exact: true }).click();
await page.getByText("Newsletter envoyée.").waitFor();
const letters = (await mails()).filter((m) => m.includes(`To: abonne-${stamp}`) && m.includes("List-Unsubscribe"));
check("newsletter reçue avec désinscription", letters.length === 1);
const token = letters.join().match(/newsletter\/leave\?token=([\w-]+)/)?.[1];
check("désinscription en un clic", (await fetch(`${BASE}/api/newsletter/unsubscribe?token=${token}`, { method: "POST" })).status === 200);

// Comptes et rôles
await page.goto(`${BASE}/admin/users`);
await page.getByLabel("Nom").fill("Éditeur test");
await page.getByLabel("E-mail").fill(`editeur-${stamp}@example.com`);
await page.getByLabel("Actualités").check();
await page.getByRole("button", { name: "Créer le compte" }).click();
const temporary = await page.locator("[data-temp-password]").textContent();
const other = await (await browser.newContext()).newPage();
other.setDefaultTimeout(15000);
await signIn(other, `editeur-${stamp}@example.com`, temporary);
await newPassword(other, temporary, `${password}-2`);
const visible = await other.locator("#admin-nav a[href^='/admin/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
check("menu de l'éditeur limité", visible.includes("/admin/c/articles") && !visible.some((l) => /bookings|users|events/.test(l)), visible.join());
const denied = [];
for (const p of ["/admin/bookings", "/admin/users", "/admin/c/events", "/admin/export/bookings", "/admin/audit"]) denied.push((await other.request.get(BASE + p)).status());
check("accès refusé hors périmètre", denied.every((c) => c === 403), denied.join());
await other.goto(`${BASE}/admin/c/articles/new`);
check("l'éditeur ne publie pas", (await other.getByLabel("Statut").count()) === 0 && (await other.getByText("Un responsable se charge").count()) === 1);
await page.goto(`${BASE}/admin/users`);
await page.getByRole("link", { name: "Éditeur test" }).last().click();
await page.getByLabel("Compte actif").uncheck();
await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
await page.getByText("Compte enregistré.").waitFor();
await other.goto(`${BASE}/admin`);
check("désactivation immédiate", other.url().endsWith("/admin/login"));

// Limitation des tentatives
for (let i = 0; i < 6; i++) { await signIn(other, `inconnu-${stamp}@example.com`, "mauvais"); await other.getByText(/incorrect|Trop de tentatives/).waitFor(); }
check("connexions limitées", (await other.getByText("Trop de tentatives").count()) === 1);

check("aucune erreur JavaScript ni CSP", !errors.length, errors.slice(0, 5).join("\n"));
await page.locator("#admin-nav").getByRole("button", { name: "Se déconnecter" }).click();
await page.waitForURL("**/admin/login");
await finish(browser);
