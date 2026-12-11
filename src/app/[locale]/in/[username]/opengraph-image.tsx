import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { getPublicProfile } from "@/features/profile/queries";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "NepsConnect";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}) {
  const { locale, username } = await params;
  const profile = await getPublicProfile(username);
  if (!profile) notFound();
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "#0a0a0a",
        color: "#fafafa",
      }}
    >
      <div style={{ display: "flex", fontSize: 72, fontWeight: 700 }}>{profile.name}</div>
      <div style={{ display: "flex", fontSize: 36, marginTop: 24, color: "#d4d4d4" }}>
        {profile.headline ?? ""}
      </div>
      <div style={{ display: "flex", fontSize: 28, marginTop: 64, color: "#a3a3a3" }}>
        {t("title")}
      </div>
    </div>,
    size,
  );
}
