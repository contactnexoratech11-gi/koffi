import { BASE, check, finish, joinNewsletter, launch, mails, watch } from "./lib.mjs";

const browser = await launch();
const errors = [];
const page = await browser.newPage({ locale: "fr-FR", viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(10000);
watch(page, errors);

// Pages, codes HTTP et langues
const paths = ["/fr", "/en", "/fr/biographie", "/en/biography", "/fr/musique-et-video", "/en/music-and-video", "/fr/discographie", "/en/discography", "/fr/actualites", "/fr/evenements", "/fr/evenements?v=past", "/fr/booking", "/fr/galerie", "/fr/presse", "/fr/contact", "/fr/mentions-legales", "/fr/confidentialite", "/sitemap.xml", "/robots.txt", "/fr/og", "/api/health"];
const codes = await Promise.all(paths.map(async (p) => [p, (await fetch(BASE + p)).status]));
check("toutes les pages répondent", codes.every(([, c]) => c === 200), JSON.stringify(codes.filter(([, c]) => c !== 200)));
const missing = await Promise.all(["/fr/rien", "/fr/discographie/rien", "/fr/actualites/rien", "/media/../.env", "/media/x.webp"].map(async (p) => (await fetch(BASE + p)).status));
check("404 réels", missing.every((c) => c === 404), missing.join());
const root = await fetch(BASE, { redirect: "manual", headers: { "accept-language": "en-US" } });
check("langue détectée", root.headers.get("location")?.endsWith("/en"), root.headers.get("location"));

// Liens internes
await page.goto(`${BASE}/fr`);
const links = await page.$$eval("a[href^='/']", (as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
const dead = (await Promise.all(links.map(async (l) => [l, (await fetch(BASE + l)).status]))).filter(([, c]) => c !== 200);
check(`${links.length} liens internes valides`, !dead.length, JSON.stringify(dead));
check("disque 3D rendu", (await page.locator("main canvas").count()) === 1 || (await page.locator("main section img").count()) > 0);

// Langue : même page conservée
await page.goto(`${BASE}/fr/discographie`);
await page.locator("header a[hreflang=en]").first().click();
await page.waitForURL("**/en/discography");
check("changement de langue sur la même page", true);

// Discographie : recherche et filtres
await page.goto(`${BASE}/fr/discographie`);
const cards = page.locator("main ul > li");
const all = await cards.count();
await page.getByLabel("Titre de l’album ou du morceau").fill("affaire d'etat");
check("recherche sans accents", (await cards.count()) === 1, String(await cards.count()));
await page.getByLabel("Titre de l’album ou du morceau").fill("");
await page.getByLabel("Année").selectOption("1997");
const y = await cards.count();
await page.getByRole("button", { name: "Compilations" }).click();
check("filtres année et format", y > 0 && y < all && (await cards.count()) < y, `${all}/${y}`);

// Tilt et bouton magnétique
await page.goto(`${BASE}/fr/discographie`);
await page.waitForTimeout(500);
const card = cards.first();
const box = await card.boundingBox();
await page.mouse.move(box.x + box.width * 0.85, box.y + 40, { steps: 5 });
await page.waitForTimeout(500);
check("carte inclinée au survol", /rotate/.test(await card.locator("a > div > div").first().getAttribute("style")));
await page.goto(`${BASE}/fr`);
const cta = page.getByRole("link", { name: "Découvrir l’univers" });
await page.waitForTimeout(1800);
const before = await cta.boundingBox();
await page.mouse.move(before.x + before.width - 8, before.y + before.height - 6, { steps: 6 });
await page.waitForTimeout(500);
const after = await cta.boundingBox();
check("bouton magnétique", after.x - before.x > 5, `${before.x} ${after.x}`);

// Booking : erreurs, puis envoi
await page.goto(`${BASE}/fr/booking`);
const main = page.locator("main form");
await page.waitForTimeout(2200);
await main.getByRole("button", { name: "Envoyer la demande" }).click();
await main.getByText("Certains champs sont à corriger").waitFor();
check("erreurs par champ et focus", (await main.locator("[aria-invalid=true]").count()) >= 9 && (await page.evaluate(() => document.activeElement?.getAttribute("name"))) === "fullName");
const stamp = Date.now().toString(36);
const email = `test-${stamp}@example.com`;
const values = { "Nom complet": `Test ${stamp}`, "Adresse électronique": email, "Téléphone": "+243 810 000 000", Pays: "RDC", "Ville": "Kinshasa", "Budget estimatif": "10 000 USD", "Description du projet": "Demande automatique envoyée par le test de bout en bout." };
for (const [label, value] of Object.entries(values)) await main.getByLabel(label, { exact: false }).first().fill(value);
await main.getByLabel("Type de prestation").selectOption("festival");
await main.getByLabel("Date souhaitée").fill("2031-06-21");
await main.getByRole("checkbox").check();
await main.getByRole("button", { name: "Envoyer la demande" }).click();
const reference = await page.locator("[data-reference]").textContent();
check("référence unique", /^KO-\d{4}-[A-Z2-9]{6}$/.test(reference), reference);
let box2 = await mails();
for (let i = 0; i < 24 && box2.filter((m) => m.includes(reference)).length < 2; i++) { await page.waitForTimeout(500); box2 = await mails(); }
check("notification au management", box2.some((m) => m.includes("management@test.local") && m.includes(reference)));
check("accusé de réception", box2.some((m) => m.includes(`To: ${email}`) && m.includes(reference)));

// Newsletter : double consentement
check("inscription confirmée par e-mail", await joinNewsletter(page, email));

// Contact
await page.goto(`${BASE}/fr/contact`);
await page.waitForTimeout(2200);
await main.getByLabel("Nom", { exact: false }).first().fill(`Test ${stamp}`);
await main.getByLabel("Adresse électronique").fill(email);
await main.getByLabel("Message").fill("Message automatique du test de bout en bout.");
await main.getByRole("button", { name: "Envoyer le message" }).click();
await page.getByText("Message envoyé").waitFor();
check("message de contact", true);

// Mobile : menu, et aucun débordement horizontal
const phone = await browser.newPage({ locale: "fr-FR", viewport: { width: 375, height: 760 }, hasTouch: true, isMobile: true });
watch(phone, errors);
const wide = [];
for (const p of ["/fr", "/fr/biographie", "/fr/musique-et-video", "/fr/discographie", "/fr/actualites", "/fr/evenements", "/fr/booking", "/fr/galerie", "/fr/presse", "/fr/contact", "/fr/confidentialite", "/en/booking", "/en/press"]) {
  await phone.goto(BASE + p);
  const over = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) wide.push(`${p} +${over}`);
}
check("aucun débordement sur mobile", !wide.length, wide.join());
await phone.goto(`${BASE}/fr`);
await phone.getByRole("button", { name: "Menu" }).click();
await phone.getByRole("dialog").getByRole("link", { name: "Événements" }).click();
await phone.waitForURL("**/evenements");
check("menu mobile", !(await phone.getByRole("dialog").isVisible()));

// Musique et vidéo, pochettes, mentions des photographies
await page.goto(`${BASE}/fr/musique-et-video`);
await page.getByRole("button", { name: /Lire la vidéo/ }).first().click();
check("lecteur YouTube à la demande", (await page.locator('iframe[src^="https://www.youtube-nocookie.com/embed/"]').count()) === 1);
await page.getByRole("button", { name: "Ouvrir le lecteur" }).click();
await page.frameLocator('iframe[title="Spotify"]').getByText(/Olomid/i).first().waitFor({ timeout: 20000 });
check("lecteur Spotify affiché", true);
const accounts = await page.locator('main a[rel~="me"]').evaluateAll((all) => all.map((a) => new URL(a.href).host));
// La suite du back-office modifie Instagram : on vérifie les autres.
check("comptes officiels", ["www.youtube.com", "open.spotify.com", "www.facebook.com", "www.tiktok.com", "x.com", "music.apple.com"].every((h) => accounts.includes(h)), accounts.join());
await page.goto(`${BASE}/fr/discographie`);
const covers = await page.locator('main li img[alt^="Pochette"]').count();
check("vraies pochettes", covers >= 38, covers);
const credited = [];
for (const p of ["/fr", "/fr/biographie", "/fr/galerie"]) if ((await (await page.request.get(BASE + p)).text()).includes("COFFI")) credited.push(p);
check("aucune mention de source près des photos", !credited.length, credited.join());
check("crédits regroupés aux mentions légales", (await (await page.request.get(`${BASE}/fr/mentions-legales`)).text()).includes("COFFI"));

const homeText = await (await page.request.get(`${BASE}/fr`)).text();
check("THE GOAT INTEMPOREL à l'accueil", homeText.includes("THE GOAT INTEMPOREL"));
const bercy = [];
for (const p of ["/fr", "/en", "/fr/biographie", "/en/biography"]) if ((await (await page.request.get(BASE + p)).text()).includes("Bercy")) bercy.push(p);
check("plus de mention de Bercy", !bercy.length, bercy.join());
check("signature sans SARL", homeText.includes("AMSUS TECH, Beyond Technology") && !homeText.includes("SARL"));

check("aucune erreur JavaScript ni CSP", !errors.length, errors.slice(0, 5).join("\n"));
await finish(browser);
