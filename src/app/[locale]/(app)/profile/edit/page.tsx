import type { Metadata } from "next";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Avatar } from "@/components/avatar";
import { ActionButton } from "@/components/forms/action-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { FileUpload } from "@/features/profile/components/file-upload";
import {
  EducationSection,
  ExperienceSection,
} from "@/features/profile/components/history-sections";
import { ProfileForm } from "@/features/profile/components/profile-form";
import { SkillsForm } from "@/features/profile/components/skills-form";
import { getOwnProfile, getProvinces } from "@/features/profile/queries";
import { removeCv, removeImage } from "@/features/profile/upload-actions";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/auth/session";
import { formatMonthYear, toMonthValue } from "@/lib/format/date";
import { storageConfigured } from "@/lib/storage";
import { publicUrl } from "@/lib/storage/public-url";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Profile"))("editTitle") };
}

export default async function EditProfilePage() {
  const user = await requireUser("/profile/edit");
  const [profile, provinces, t, locale] = await Promise.all([
    getOwnProfile(user.id),
    getProvinces(),
    getTranslations("Profile"),
    getLocale(),
  ]);
  const uploads = storageConfigured();
  const cover = publicUrl(profile.coverKey);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("editTitle")}</h1>
        <Button asChild variant="outline">
          <Link href={`/in/${profile.username}`}>{t("viewPublic")}</Link>
        </Button>
      </div>

      <Section title={t("photos")}>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar
            name={profile.name}
            avatarKey={profile.avatarKey}
            image={profile.image}
            size={80}
          />
          <FileUpload purpose="AVATAR" label={t("uploadPhoto")} enabled={uploads} />
          {profile.avatarKey && (
            <ActionButton action={removeImage.bind(null, { kind: "AVATAR" })}>
              {t("removePhoto")}
            </ActionButton>
          )}
        </div>
        {cover && (
          <Image
            src={cover}
            alt=""
            width={1600}
            height={400}
            sizes="(max-width: 768px) 100vw, 720px"
            className="h-32 w-full rounded-lg object-cover"
          />
        )}
        <div className="flex flex-wrap items-center gap-4">
          <FileUpload purpose="COVER" label={t("uploadCover")} enabled={uploads} />
          {profile.coverKey && (
            <ActionButton action={removeImage.bind(null, { kind: "COVER" })}>
              {t("removeCover")}
            </ActionButton>
          )}
        </div>
      </Section>

      <Section title={t("basics")}>
        <ProfileForm
          provinces={provinces}
          values={{
            name: profile.name,
            headline: profile.headline ?? "",
            about: profile.about ?? "",
            phone: profile.phone ?? "",
            districtId: profile.districtId ?? "",
            municipality: profile.municipality ?? "",
          }}
        />
      </Section>

      <Section title={t("experience")}>
        <ExperienceSection
          items={profile.experiences.map((item) => ({
            id: item.id,
            title: item.title,
            companyName: item.companyName,
            employmentType: item.employmentType ?? "",
            startMonth: toMonthValue(item.startDate),
            endMonth: toMonthValue(item.endDate),
            description: item.description ?? "",
            period: `${formatMonthYear(item.startDate, locale)} – ${
              item.endDate ? formatMonthYear(item.endDate, locale) : t("present")
            }`,
          }))}
        />
      </Section>

      <Section title={t("education")}>
        <EducationSection
          items={profile.educations.map((item) => ({
            id: item.id,
            school: item.school,
            degree: item.degree ?? "",
            field: item.field ?? "",
            startYear: item.startYear?.toString() ?? "",
            endYear: item.endYear?.toString() ?? "",
          }))}
        />
      </Section>

      <Section title={t("skills")}>
        <SkillsForm skills={profile.skills.map((s) => s.skill.name)} />
      </Section>

      <Section title={t("cv")}>
        <p className="text-sm text-muted-foreground">{t("cvHint")}</p>
        {profile.currentCv && (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <a
              href={`/api/files/cv/${profile.currentCv.id}`}
              className="min-w-0 font-medium break-all underline underline-offset-4"
            >
              {profile.currentCv.fileName}
            </a>
            <span className="text-muted-foreground">
              {Math.max(1, Math.round(profile.currentCv.sizeBytes / 1024))} KB
            </span>
            <ActionButton action={removeCv} confirmLabel={t("confirmDelete")}>
              {t("delete")}
            </ActionButton>
          </div>
        )}
        <FileUpload purpose="CV" label={t("uploadCv")} enabled={uploads} />
      </Section>
    </div>
  );
}
