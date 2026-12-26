// Restauration : npm run db:restore -- backups/fichier.json.gz
// Refuse une base qui contient déjà des données : migrer d'abord une base vide.
import "dotenv/config";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import pg from "pg";

const file = process.argv[2];
if (!file) throw new Error("Indiquez le fichier de sauvegarde.");
const { data } = JSON.parse(gunzipSync(await readFile(file)).toString());

// Les tables référencées passent avant celles qui les référencent.
const order = ["User", "Media", "SiteContent", "ArticleCategory", "GalleryCategory", "Event", "BookingRequest", "Subscriber", "Newsletter"];
const tables = [...order.filter((t) => data[t]), ...Object.keys(data).filter((t) => !order.includes(t))];

const client = new pg.Client(process.env.DIRECT_URL || process.env.DATABASE_URL);
await client.connect();
try {
  await client.query("BEGIN");
  for (const table of tables) {
    if (!/^[A-Za-z]+$/.test(table)) throw new Error(`Nom de table inattendu : ${table}`);
    const { rows } = await client.query(`SELECT count(*)::int AS n FROM "${table}"`);
    if (rows[0].n) throw new Error(`La table ${table} n'est pas vide : restauration annulée.`);
    await client.query(`INSERT INTO "${table}" SELECT * FROM jsonb_populate_recordset(NULL::"${table}", $1::jsonb)`, [JSON.stringify(data[table])]);
  }
  await client.query("COMMIT");
  console.log(`${Object.values(data).flat().length} lignes restaurées.`);
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  await client.end();
}
