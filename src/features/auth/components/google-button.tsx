import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { googleEnabled } from "@/lib/auth";
import { signInWithGoogle } from "../actions";

/** Shown only when Google credentials are configured. */
export async function GoogleButton({ next }: { next?: string }) {
  if (!googleEnabled) return null;
  const t = await getTranslations("Auth");

  return (
    <form action={signInWithGoogle}>
      <input type="hidden" name="next" value={next ?? ""} />
      <Button type="submit" variant="outline" size="lg" className="w-full">
        {t("continueWithGoogle")}
      </Button>
    </form>
  );
}
