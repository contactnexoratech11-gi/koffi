import "server-only";
import { db } from "@/lib/db";
import type { Resource } from "./resources";

export type Row = { id: string; status?: string } & Record<string, unknown>;

/** Surface commune des modèles administrables. Les noms de modèles viennent de resources.ts, jamais de la requête. */
type Delegate = {
  findMany(args: object): Promise<Row[]>;
  findFirst(args: object): Promise<Row | null>;
  count(args: object): Promise<number>;
  create(args: object): Promise<Row>;
  update(args: object): Promise<Row>;
  delete(args: object): Promise<Row>;
};

export const delegate = (model: Resource["model"], client: object = db) => (client as Record<string, unknown>)[model] as Delegate;
