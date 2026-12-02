// ECR-11-004 (BF-11-004) — Politique de confidentialité multi-juridictions (Haïti, USA, Canada, UE le
// cas échéant — décision actée n°2, Cahier 11 §11). Contenu lu depuis lib/mock-data/contenu-legal.ts,
// éditable par l'admin (BF-12-011, lib/actions/contenu-admin.ts).
import { trouverPageLegale } from "@/lib/mock-data/contenu-legal";
import { obtenirTraduction } from "@/lib/i18n/serveur";
import { LOCALE_INTL } from "@/lib/i18n/langues";
import type { Metadata } from "next";
import { metadonneesPage } from "@/lib/seo/metadonnees";

// Audit A-33
export async function generateMetadata(): Promise<Metadata> {
  const { t, langue } = await obtenirTraduction();
  return metadonneesPage({ titre: trouverPageLegale("confidentialite")?.titre, description: t("meta.description"), chemin: "/confidentialite", langue });
}

export default async function ConfidentialitePage() {
  const { t, langue } = await obtenirTraduction();
  const page = trouverPageLegale("confidentialite");

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 md:px-6">
      <h1 className="mb-2 font-titres text-3xl font-bold text-texte-principal">{page?.titre}</h1>
      <p className="mb-8 text-xs text-texte-secondaire">
        {t("legal.miseAJour", { date: new Date().toLocaleDateString(LOCALE_INTL[langue], { year: "numeric", month: "long" }) })}
      </p>

      {langue !== "fr" && (
        <p className="mb-6 rounded-lg border border-avertissement/30 bg-avertissement/10 px-4 py-3 text-sm text-texte-principal">
          {t("legal.versionFrancaise")}
        </p>
      )}
      {/* RG-14-001 — document juridique : seule la version française fait foi (non traduit). */}
      <div lang="fr" className="flex flex-col gap-6 text-sm leading-relaxed text-texte-secondaire">
        {page?.sections.map((s) => (
          <section key={s.id}>
            <h2 className="mb-2 font-titres text-lg font-semibold text-texte-principal">{s.titre}</h2>
            {s.corps.split("\n\n").map((paragraphe, i) => (
              <p key={i} className={i > 0 ? "mt-2" : undefined}>
                {paragraphe}
              </p>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
