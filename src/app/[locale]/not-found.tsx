import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Container from "@/components/ui/Container";
import { site } from "@/config/site";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main>
      <title>{`${t("title")} · ${site.app}`}</title>
      <Container className="flex flex-col items-start gap-5 py-24">
        <span className="eyebrow">404</span>
        <h1 className="text-4xl font-bold">{t("title")}</h1>
        <p className="max-w-[520px] text-[17px] text-ink-2">{t("text")}</p>
        <Link href="/" className="rounded-full bg-orange px-6 py-3.5 font-semibold text-white hover:bg-orange-deep">
          ← {t("home")}
        </Link>
      </Container>
    </main>
  );
}
