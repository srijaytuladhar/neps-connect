import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Select } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JobList } from "@/features/job/components/job-list";
import { searchJobs } from "@/features/job/queries";
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  jobSearchSchema,
  WORK_MODES,
} from "@/features/job/schema";
import { getProvinces } from "@/features/profile/queries";
import { Link } from "@/i18n/navigation";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Jobs"))("title"), alternates: { canonical: "/jobs" } };
}

/** A plain GET form, so searching works without JavaScript and every search has an address. */
export default async function JobsPage({ searchParams }: Props) {
  const search = jobSearchSchema.parse(await searchParams);
  const [t, provinces, { jobs, hasMore }] = await Promise.all([
    getTranslations("Jobs"),
    getProvinces(),
    searchJobs(search),
  ]);

  const pageLink = (page: number) => {
    const query = new URLSearchParams(
      Object.entries({ ...search, page })
        .filter(([, value]) => value)
        .map(([key, value]) => [key, String(value)]),
    );
    return `/jobs?${query}`;
  };

  const filter = (name: string, label: string, value: string, options: [string, string][]) => (
    <label className="space-y-1 text-sm">
      <span>{label}</span>
      <Select name={name} defaultValue={value}>
        <option value="">{t("any")}</option>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </Select>
    </label>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>

      <form method="get" className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-3">
        <label className="space-y-1 text-sm sm:col-span-3">
          <span>{t("search")}</span>
          <Input name="q" type="search" defaultValue={search.q} maxLength={100} />
        </label>
        {filter(
          "district",
          t("district"),
          search.district,
          provinces.flatMap((p) => p.districts.map((d): [string, string] => [d.id, d.nameEn])),
        )}
        {filter(
          "type",
          t("type"),
          search.type,
          EMPLOYMENT_TYPES.map((v) => [v, t(`types.${v}`)]),
        )}
        {filter(
          "mode",
          t("mode"),
          search.mode,
          WORK_MODES.map((v) => [v, t(`modes.${v}`)]),
        )}
        {filter(
          "level",
          t("level"),
          search.level,
          EXPERIENCE_LEVELS.map((v) => [v, t(`levels.${v}`)]),
        )}
        <label className="space-y-1 text-sm">
          <span>{t("minSalary")}</span>
          <Input
            name="minSalary"
            inputMode="numeric"
            defaultValue={search.minSalary || undefined}
          />
        </label>
        <div className="flex items-end">
          <Button type="submit" className="w-full">
            {t("searchButton")}
          </Button>
        </div>
      </form>

      {jobs.length > 0 ? (
        <JobList jobs={jobs} />
      ) : (
        <p className="text-sm text-muted-foreground">{t("noResults")}</p>
      )}

      <div className="flex justify-between">
        {search.page > 1 ? (
          <Button asChild variant="outline">
            <Link href={pageLink(search.page - 1)}>{t("previous")}</Link>
          </Button>
        ) : (
          <span />
        )}
        {hasMore && (
          <Button asChild variant="outline">
            <Link href={pageLink(search.page + 1)}>{t("next")}</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
