// PostgreSQL de développement (PGlite), sans installation système. Données dans ./.base-locale
// Réservé au développement : en production, utiliser un vrai serveur PostgreSQL.
// Une copie saine est gardée dans ./.base-locale-copie.tar : si un arrêt brutal abîme la base,
// elle est mise de côté (jamais supprimée) et la copie prend le relais.
import { existsSync } from "node:fs";
import { readFile, rename, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const DIR = "./.base-locale";
const COPY = "./.base-locale-copie.tar";

// Deux programmes sur le même dossier l'abîment : un verrou réseau, pris avant toute ouverture, l'interdit.
const lock = createServer();
await new Promise((ok, fail) => lock.once("error", fail).listen(5543, "127.0.0.1", ok)).catch(() => {
  console.log("La base locale tourne déjà dans une autre fenêtre. Rien à faire de plus.");
  process.exit(0);
});

async function open() {
  try {
    return await PGlite.create(DIR);
  } catch (error) {
    if (!existsSync(COPY)) throw new Error("La base locale est illisible et aucune copie n'existe.", { cause: String(error).slice(0, 200) });
    const aside = `${DIR}-abimee-${Date.now()}`;
    await rename(DIR, aside);
    console.warn(`Base abîmée par un arrêt brutal : mise de côté dans ${aside}, reprise de la dernière copie.`);
    return PGlite.create(DIR, { loadDataDir: new Blob([await readFile(COPY)]) });
  }
}

const db = await open();
const changes = async () => (await db.query("SELECT coalesce(sum(n_tup_ins + n_tup_upd + n_tup_del), 0)::text AS n FROM pg_stat_user_tables")).rows[0].n;
let saved;
async function snapshot() {
  const now = await changes();
  if (now === saved) return;
  const file = await db.dumpDataDir("none");
  await writeFile(`${COPY}.tmp`, Buffer.from(await file.arrayBuffer()));
  await rename(`${COPY}.tmp`, COPY);
  saved = now;
}
await snapshot();
const timer = setInterval(() => snapshot().catch((e) => console.warn("Copie impossible :", e.message)), 60_000);

const server = new PGLiteSocketServer({ db, port: 5544, host: "127.0.0.1", maxConnections: 50 });
await server.start();
console.log("PostgreSQL local prêt sur le port 5544 (Ctrl+C pour arrêter)");

const stop = async () => {
  clearInterval(timer);
  await server.stop();
  await snapshot().catch(() => {});
  await db.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
