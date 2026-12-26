import "server-only";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { del, get, put } from "@vercel/blob";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

interface Storage {
  put(key: string, data: Buffer, mime: string): Promise<void>;
  get(key: string): Promise<Uint8Array<ArrayBuffer> | null>;
  remove(key: string): Promise<void>;
}

const KEY = /^[a-z0-9]+\.(webp|pdf)$/;
export const isStorageKey = (key: string) => KEY.test(key);

function localStorage(): Storage {
  const file = (key: string) => path.join(/*turbopackIgnore: true*/ process.cwd(), "storage", key);
  return {
    async put(key, data) {
      await mkdir(path.dirname(file(key)), { recursive: true });
      await writeFile(file(key), data);
    },
    get: async (key) => {
      const data = await readFile(file(key)).catch(() => null);
      return data && new Uint8Array(data);
    },
    remove: (key) => rm(file(key), { force: true }),
  };
}

function s3Storage(): Storage {
  const { bucket: Bucket, region, endpoint, accessKeyId, secretAccessKey } = env.s3;
  const client = new S3Client({ region, endpoint: endpoint || undefined, credentials: { accessKeyId, secretAccessKey } });
  return {
    async put(Key, Body, ContentType) {
      await client.send(new PutObjectCommand({ Bucket, Key, Body, ContentType }));
    },
    async get(Key) {
      try {
        const object = await client.send(new GetObjectCommand({ Bucket, Key }));
        return object.Body ? new Uint8Array(await object.Body.transformToByteArray()) : null;
      } catch (e) {
        if (e instanceof Error && e.name === "NoSuchKey") return null;
        throw e;
      }
    },
    async remove(Key) {
      await client.send(new DeleteObjectCommand({ Bucket, Key }));
    },
  };
}

/** Stockage Vercel Blob, en accès privé : le site sert lui-même les fichiers. */
function blobStorage(): Storage {
  const access = "private" as const;
  return {
    async put(key, data, contentType) {
      await put(key, data, { access, contentType, addRandomSuffix: false });
    },
    async get(key) {
      const file = await get(key, { access });
      return file?.stream ? new Uint8Array(await new Response(file.stream).arrayBuffer()) : null;
    },
    remove: (key) => del(key),
  };
}

export const storage: Storage = env.s3.bucket ? s3Storage() : env.vercelBlob ? blobStorage() : localStorage();
/** Sur Vercel le disque est éphémère : mieux vaut refuser un envoi que perdre le fichier. */
export const storageReady = Boolean(env.s3.bucket) || env.vercelBlob || !process.env.VERCEL;
