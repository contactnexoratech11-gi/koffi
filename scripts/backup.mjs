// Sauvegarde logique complète : npm run db:backup → backups/AAAA-MM-JJTHH-MM-SS.json.gz
// Contient des données personnelles : à conserver chiffrée et en accès restreint.
import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import pg from "pg";

const client = new pg.Client(process.env.DIRECT_URL || process.env.DATABASE_URL);
await client.connect();
await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
const { rows: tables } = await client.query(
  `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename NOT IN ('_prisma_migrations', 'Session', 'RateLimit') ORDER BY 1`,
);
const data = {};
for (const { tablename } of tables) {
  const { rows } = await client.query(`SELECT to_jsonb(t) AS row FROM "${tablename}" t`);
  data[tablename] = rows.map((r) => r.row);
}
await client.query("COMMIT");
await client.end();
await mkdir("backups", { recursive: true });
const file = `backups/${new Date().toISOString().slice(0, 19).replaceAll(":", "-")}.json.gz`;
await writeFile(file, gzipSync(JSON.stringify({ version: 1, data })), { mode: 0o600 });
console.log(`${file} : ${Object.values(data).flat().length} lignes, ${tables.length} tables`);
