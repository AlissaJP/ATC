// ECR-04-001 — Catalogue de packages solaires pré-configurés. BF-04-001.
import Link from "next/link";
import { PackageCheck } from "lucide-react";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { BanniereEnTete } from "@/components/ui/BanniereEnTete";
import { ImageCatalogue } from "@/components/ui/ImageCatalogue";
import { listerPackages, packageEstDisponible } from "@/lib/services/packages";
import { formaterPrix } from "@/lib/services/prix";
import { obtenirTraduction } from "@/lib/i18n/serveur";
import { localiserPackage } from "@/lib/i18n/catalogue";
import type { Metadata } from "next";
import { metadonneesPage } from "@/lib/seo/metadonnees";

// Audit A-33
export async function generateMetadata(): Promise<Metadata> {
  const { t, langue } = await obtenirTraduction();
  return metadonneesPage({ titre: t("packages.titre"), description: t("packages.sousTitre"), chemin: "/packages", langue, image: "/images/bannieres/PK-04.webp" });
}

export default async function PackagesPage() {
  const { t, langue } = await obtenirTraduction();
  const packages = (await listerPackages()).map((pkg) => localiserPackage(pkg, langue));

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6">
      <Breadcrumb items={[{ label: t("nav.packages") }]} />
      {/* Catalogue ATC (étape 6) : bannière d'en-tête PK-04, même mise en page que les pages catégorie. */}
      <div className="mb-8 grid items-center gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="font-titres text-2xl font-bold text-texte-principal md:text-3xl">
              {t("packages.titre")}
            </h1>
            {/* Catalogue ATC (étape 7) : les kits proposés n'ont pas encore de prix — plus de promesse
                « tout compris, prête à ajouter au panier ». */}
            <p className="mt-1 text-texte-secondaire">{t("packages.sousTitre")}</p>
          </div>
          <Link
            href="/packages/configurateur"
            className="inline-flex w-fit items-center gap-2 rounded-lg border-2 border-primaire px-4 py-2.5 text-sm font-semibold text-primaire transition-colors hover:bg-primaire/5"
          >
            {t("packages.composer")}
          </Link>
        </div>
        <BanniereEnTete src="/images/bannieres/PK-04.webp" alt={t("nav.packages")} />
      </div>

      {packages.length === 0 ? (
        <div className="rounded-xl border border-dashed border-bordure py-16 text-center">
          <p className="font-titres text-sm font-semibold text-texte-principal">
            {t("packages.aucun")}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => {
            const disponible = packageEstDisponible(pkg);
            return (
              <Link
                key={pkg.id}
                href={`/packages/${pkg.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-bordure bg-background transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-fond">
                  {pkg.image ? (
                    <ImageCatalogue
                      src={pkg.image}
                      alt={pkg.nom}
                      className="transition-transform duration-200 group-hover:scale-[1.02]"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm text-texte-secondaire">
                      {t("commun.imageAVenir")}
                    </div>
                  )}
                  {disponible && (
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-1 text-[11px] font-semibold text-succes shadow-sm">
                      <PackageCheck size={12} /> {t("packages.disponible")}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h2 className="font-titres text-base font-semibold text-texte-principal">{pkg.nom}</h2>
                  <p className="text-sm text-texte-secondaire">{pkg.description}</p>
                  <p className="mt-auto pt-2 font-titres text-lg font-bold text-primaire">
                    {formaterPrix(pkg.prix_total, langue)}
                    {pkg.prix_total !== null && (
                      <span className="text-sm font-normal text-texte-secondaire"> {t("packages.toutCompris")}</span>
                    )}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
