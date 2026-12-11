import "dotenv/config";
import { createPrismaClient } from "../../src/lib/db-client";
import { districtSlug, provinces } from "./geo";

/** Safe to run repeatedly: every row is upserted. */
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  const db = createPrismaClient(url, 1);
  try {
    for (const { districts, ...province } of provinces) {
      const { id: provinceId } = await db.province.upsert({
        where: { code: province.code },
        create: province,
        update: province,
      });

      for (const [nameEn, nameNe] of districts) {
        const slug = districtSlug(nameEn);
        const data = { provinceId, slug, nameEn, nameNe };
        await db.district.upsert({ where: { slug }, create: data, update: data });
      }
    }
    console.log(
      `Seeded ${await db.province.count()} provinces, ${await db.district.count()} districts`,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
