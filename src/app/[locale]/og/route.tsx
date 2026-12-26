import { ImageResponse } from "next/og";
import { locales } from "@/i18n/routes";

export const dynamic = "force-static";
export const generateStaticParams = () => locales.map((locale) => ({ locale }));

export async function GET(_: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", background: "linear-gradient(120deg, #080808 35%, #0b4a2c)", color: "#fff", padding: 70, position: "relative" }}>
        <div style={{ position: "absolute", right: -190, top: -100, width: 820, height: 820, borderRadius: 820, border: "3px solid #27b26a", background: "#0b1f15", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 290, height: 290, borderRadius: 290, background: "#27b26a", display: "flex" }} />
        </div>
        <div style={{ fontSize: 132, letterSpacing: -6, lineHeight: 0.95, display: "flex" }}>Koffi</div>
        <div style={{ fontSize: 132, letterSpacing: -6, lineHeight: 0.95, color: "#a5ecc4", display: "flex" }}>Olomidé</div>
        <div style={{ fontSize: 30, marginTop: 28, color: "#a5a5a5", display: "flex" }}>{locale === "en" ? "Official website" : "Site officiel"}</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
