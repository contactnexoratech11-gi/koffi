/**
 * Contenus d'EXEMPLE pour présenter la plateforme. Chaque titre commence par « [Exemple] ».
 * npm run db:demo          ajoute les exemples
 * npm run db:demo:remove   les retire tous
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 1 }) });
const mark = "[Exemple]";
const slug = { startsWith: "exemple-" };
const day = (offset: number) => new Date(`${new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10)}T00:00:00Z`);

async function remove() {
  await db.article.deleteMany({ where: { slug } });
  await db.event.deleteMany({ where: { slug } });
  await db.partner.deleteMany({ where: { name: { startsWith: mark } } });
  await db.pressItem.deleteMany({ where: { titleFr: { startsWith: mark } } });
}

async function add() {
  const categories = await db.articleCategory.findMany({ orderBy: { slug: "asc" } });
  const body = "Ce texte montre la mise en page d’une actualité. Il ne contient aucune information officielle.\n\n## Un intertitre\n\nLe management remplace cet exemple depuis le back-office, sans toucher au code.\n\n> Une citation prend cette forme.\n\n- Premier point\n- Second point";
  const titles = ["Titre d’une actualité principale", "Annonce d’une sortie", "Retour en images", "Communiqué du management"];
  for (const [i, title] of titles.entries()) {
    await db.article.create({ data: { slug: `exemple-${i + 1}`, titleFr: `${mark} ${title}`, titleEn: `${mark} Sample story ${i + 1}`, summaryFr: "Résumé de démonstration, à remplacer par un contenu officiel.", summaryEn: "Sample summary, to be replaced with official content.", bodyFr: body, categoryId: categories[i % categories.length]?.id, publishedAt: new Date(Date.now() - (i + 1) * 864e5), status: "PUBLISHED" } });
  }
  const events = [[45, "Concert", "Ville A", "Pays A", "PUBLISHED"], [80, "Festival", "Ville B", "Pays B", "PUBLISHED"], [120, "Concert annulé", "Ville C", "Pays A", "CANCELLED"], [-60, "Concert passé", "Ville D", "Pays B", "PUBLISHED"]] as const;
  for (const [i, [offset, title, city, country, status]] of events.entries()) {
    await db.event.create({
      data: {
        slug: `exemple-${i + 1}`, titleFr: `${mark} ${title}`, titleEn: `${mark} Event ${i + 1}`, date: day(offset), time: "20:00", city, country, venue: "Salle d’exemple", organizer: "Organisateur d’exemple",
        descriptionFr: "Événement de démonstration. Aucune place n’est en vente.", status,
        tiers: i === 0 ? { create: [{ name: "Catégorie standard", price: 50, currency: "EUR", position: 0 }, { name: "Carré or", price: 120, currency: "EUR", availability: "SOLD_OUT", position: 1 }] } : undefined,
      },
    });
  }
  await db.partner.create({ data: { name: `${mark} Partenaire`, descriptionFr: "Présentation du partenaire.", status: "PUBLISHED" } });
  await db.pressItem.create({ data: { titleFr: `${mark} Communiqué`, kind: "RELEASE", textFr: "Texte de démonstration.", status: "PUBLISHED" } });
}

await remove();
if (!process.argv.includes("--remove")) await add();
await db.$disconnect();
console.log(process.argv.includes("--remove") ? "Exemples retirés." : "Exemples ajoutés.");
