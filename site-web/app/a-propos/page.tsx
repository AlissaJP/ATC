// RAFF-A-PROPOS — Page « À propos » (Raffinement Design, ajout hors périmètre des 15 cahiers,
// consigné uniquement dans le document de raffinement, aucun BF-XX/ECR-XX officiel).
import { BanniereAPropos } from "@/components/a-propos/BanniereAPropos";
import { BlocMission } from "@/components/a-propos/BlocMission";
import { BlocValeurs } from "@/components/a-propos/BlocValeurs";
import { BlocChiffresCles } from "@/components/home/BlocChiffresCles";
import { CtaFinalAPropos } from "@/components/a-propos/CtaFinalAPropos";
import type { Metadata } from "next";
import { obtenirTraduction } from "@/lib/i18n/serveur";
import { metadonneesPage } from "@/lib/seo/metadonnees";

// Audit A-33
export async function generateMetadata(): Promise<Metadata> {
  const { t, langue } = await obtenirTraduction();
  return metadonneesPage({ titre: t("footer.aPropos"), description: t("aPropos.missionTexte"), chemin: "/a-propos", langue, image: "/images/energie-solaire/energie-04.webp" });
}

export default function AProposPage() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-14 px-4 py-8 md:px-6 md:py-12">
      <BanniereAPropos />
      <BlocMission />
      <BlocValeurs />
      <BlocChiffresCles />
      <CtaFinalAPropos />
    </main>
  );
}
