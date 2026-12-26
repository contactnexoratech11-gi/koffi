import { notFound } from "next/navigation";
import { saveSitePage } from "@/admin/content-actions";
import { sitePages } from "@/admin/resources";
import { Head } from "@/components/admin/bits";
import { ContentForm } from "@/components/admin/content-form";
import { can } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { isSiteKey } from "@/lib/site-content";
import { getSite } from "@/server/content";

export default async function SitePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isSiteKey(key) || !Object.hasOwn(sitePages, key)) notFound();
  const page = sitePages[key];
  const user = await requirePermission(page.module, "edit");
  return <><Head title={page.title} /><ContentForm fields={page.fields} row={await getSite(key)} canPublish={can(user, page.module, "publish")} action={saveSitePage.bind(null, key)} /></>;
}
