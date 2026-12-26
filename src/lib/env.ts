import "server-only";

const read = (name: string) => process.env[name]?.trim() ?? "";

export const env = {
  siteUrl: (read("SITE_URL") || "http://localhost:3000").replace(/\/$/, ""),
  get appSecret() {
    const value = read("APP_SECRET");
    if (value.length < 32) throw new Error("APP_SECRET manquant ou trop court (32 caractères minimum).");
    return value;
  },
  smtp: {
    host: read("SMTP_HOST"),
    port: Number(read("SMTP_PORT") || 587),
    user: read("SMTP_USER"),
    password: read("SMTP_PASSWORD"),
    from: read("MAIL_FROM"),
  },
  managementEmail: read("MANAGEMENT_EMAIL"),
  s3: {
    bucket: read("S3_BUCKET"),
    region: read("S3_REGION") || "auto",
    endpoint: read("S3_ENDPOINT"),
    accessKeyId: read("S3_ACCESS_KEY_ID"),
    secretAccessKey: read("S3_SECRET_ACCESS_KEY"),
  },
  /** Variables posées par Vercel quand un stockage Blob est relié au projet. */
  vercelBlob: Boolean(read("BLOB_READ_WRITE_TOKEN") || read("BLOB_STORE_ID")),
  plausible: { domain: read("PLAUSIBLE_DOMAIN"), apiKey: read("PLAUSIBLE_API_KEY") },
};

export const mailConfigured = Boolean(env.smtp.host && env.smtp.from);
