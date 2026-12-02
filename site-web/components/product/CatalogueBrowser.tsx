"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "./ProductCard";
import { ProductListItem } from "./ProductListItem";
import type { ProduitEnrichi } from "@/lib/services/catalogue";
import { useTranslation } from "@/lib/i18n/useTranslation";

// Raffinement Design (#24) — pagination du résultat filtré. Sans backend réel dans cette démo (décision
// actée n°41, pas de NestJS/PostgreSQL) le catalogue complet de la catégorie est déjà nécessairement
// chargé côté serveur en un seul appel pour permettre le filtrage/tri déjà en place ci-dessous (entièrement
// côté client, existant avant ce correctif) ; c'est donc le RENDU qui est paginé (une seule page de
// résultats montée dans le DOM à la fois), pas la requête de données elle-même.
// 6 par page, valeur conservée à l'intégration du catalogue ATC (24 produits en Énergie solaire, soit
// 4 pages ; les onglets de sous-catégorie de la page catégorie réduisent ensuite la liste).
const PRODUITS_PAR_PAGE = 6;

// ECR-01-002 / ECR-02-001 (template partagé, Raffinement Design) — Panneau de filtres (marque,
// caractéristiques techniques dynamiques par catégorie, prix, disponible en package, disponibilité —
// BF-01-006, BF-02-002/003/004), tri, bascule vue grille/liste, et grille de produits.
type Tri = "pertinence" | "prix-asc" | "prix-desc" | "nouveautes";
type Vue = "grille" | "liste";

// Libellés lisibles pour les clés de specifications (dynamiques par catégorie — n'importe quelle clé
// présente dans les produits affichés devient un filtre, pas de liste figée par catégorie). Traduits via
// les dictionnaires (catalogue.spec.<clé>) ; clé inconnue : la clé elle-même, capitalisée.
function libelleSpec(cle: string, t: (cle: string) => string): string {
  const cleTraduction = `catalogue.spec.${cle}`;
  const traduit = t(cleTraduction);
  return traduit === cleTraduction ? cle.charAt(0).toUpperCase() + cle.slice(1) : traduit;
}

function clesSpecDisponibles(produits: ProduitEnrichi[]): string[] {
  const cles = new Set<string>();
  for (const { produit } of produits) {
    for (const cle of Object.keys(produit.specifications ?? {})) cles.add(cle);
  }
  return Array.from(cles);
}

function valeursDistinctes(produits: ProduitEnrichi[], cle: string): string[] {
  const valeurs = new Set<string>();
  for (const { produit } of produits) {
    const v = produit.specifications?.[cle];
    if (v) valeurs.add(v);
  }
  return Array.from(valeurs).sort();
}

// Tri par prix : les produits « Prix sur demande » (null) restent en fin de liste dans les deux sens.
function comparerPrix(a: number | null, b: number | null, sens: 1 | -1): number {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  return (a - b) * sens;
}

export function CatalogueBrowser({ produits }: { produits: ProduitEnrichi[] }) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const resultatsRef = useRef<HTMLDivElement>(null);
  const estMontageInitial = useRef(true);

  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const [marques, setMarques] = useState<string[]>([]);
  const [specsSelectionnees, setSpecsSelectionnees] = useState<Record<string, string[]>>({});
  const [uniquementPackage, setUniquementPackage] = useState(false);
  const [uniquementEnStock, setUniquementEnStock] = useState(false);
  const [prixMax, setPrixMax] = useState<number | null>(null);
  const [tri, setTri] = useState<Tri>("pertinence");
  const [vue, setVue] = useState<Vue>("grille");

  const marquesDisponibles = useMemo(() => {
    const vues = new Map<string, string>();
    for (const { marque } of produits) {
      if (marque) vues.set(marque.id, marque.nom);
    }
    return Array.from(vues.entries());
  }, [produits]);

  const clesSpec = useMemo(() => clesSpecDisponibles(produits), [produits]);
  const valeursParCle = useMemo(
    () => Object.fromEntries(clesSpec.map((cle) => [cle, valeursDistinctes(produits, cle)])),
    [produits, clesSpec]
  );
  const packageDisponible = useMemo(() => produits.some((p) => p.produit.eligible_package), [produits]);
  const prixPlafondCatalogue = useMemo(
    () => Math.ceil(Math.max(...produits.map((p) => p.produit.prix_public ?? 0), 0)),
    [produits]
  );

  const resultats = useMemo(() => {
    let liste = produits.filter(({ produit, niveauStock }) => {
      if (marques.length > 0 && (!produit.marque_id || !marques.includes(produit.marque_id))) return false;
      for (const [cle, valeurs] of Object.entries(specsSelectionnees)) {
        if (valeurs.length > 0 && !valeurs.includes(produit.specifications?.[cle] ?? "")) return false;
      }
      if (uniquementPackage && !produit.eligible_package) return false;
      if (uniquementEnStock && niveauStock === "rupture") return false;
      // « Prix sur demande » : rien ne garantit qu'il soit sous le plafond, exclu dès que le filtre est actif.
      if (prixMax !== null && (produit.prix_public === null || produit.prix_public > prixMax)) return false;
      return true;
    });

    if (tri === "prix-asc") liste = [...liste].sort((a, b) => comparerPrix(a.produit.prix_public, b.produit.prix_public, 1));
    else if (tri === "prix-desc") liste = [...liste].sort((a, b) => comparerPrix(a.produit.prix_public, b.produit.prix_public, -1));
    // "Nouveautés" — le catalogue n'a pas de champ date_creation (démo statique) ; l'ordre inverse du
    // tableau produits.ts (dernier ajouté = affiché en premier) sert d'approximation raisonnable.
    else if (tri === "nouveautes") liste = [...liste].reverse();

    return liste;
  }, [produits, marques, specsSelectionnees, uniquementPackage, uniquementEnStock, prixMax, tri]);

  // Pagination — état reflété dans l'URL (?page=N) pour permettre le partage de lien direct et la
  // navigation avant/arrière du navigateur (useSearchParams est réactif à ces deux cas dans l'App Router).
  const pageDemandee = Number(searchParams.get("page")) || 1;
  const totalPages = Math.max(1, Math.ceil(resultats.length / PRODUITS_PAR_PAGE));
  const pageActuelle = Math.min(Math.max(1, pageDemandee), totalPages);
  const resultatsPage = useMemo(
    () => resultats.slice((pageActuelle - 1) * PRODUITS_PAR_PAGE, pageActuelle * PRODUITS_PAR_PAGE),
    [resultats, pageActuelle]
  );

  // Un changement de filtre/tri doit toujours ramener à la page 1 du nouveau résultat, plutôt que de
  // rester sur un numéro de page qui pourrait ne plus rien afficher de pertinent. Effet légitime ici
  // (synchronisation avec l'URL, un système externe à React) — pas déclenché au montage initial, pour ne
  // pas écraser un lien direct vers ?page=2. eslint-disable : router/pathname sont stables entre rendus
  // dans l'App Router, et pageDemandee ne doit volontairement pas redéclencher cet effet (seul un
  // changement de filtre doit ramener à la page 1, pas une navigation de page elle-même).
  useEffect(() => {
    if (estMontageInitial.current) {
      estMontageInitial.current = false;
      return;
    }
    if (pageDemandee !== 1) router.replace(pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marques, specsSelectionnees, uniquementPackage, uniquementEnStock, prixMax, tri]);

  function allerALaPage(n: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (n <= 1) params.delete("page");
    else params.set("page", String(n));
    const requete = params.toString();
    router.push(requete ? `${pathname}?${requete}` : pathname, { scroll: false });
    resultatsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function basculer(liste: string[], valeur: string, setter: (v: string[]) => void) {
    setter(liste.includes(valeur) ? liste.filter((v) => v !== valeur) : [...liste, valeur]);
  }

  function basculerSpec(cle: string, valeur: string) {
    setSpecsSelectionnees((etat) => {
      const actuelles = etat[cle] ?? [];
      return {
        ...etat,
        [cle]: actuelles.includes(valeur) ? actuelles.filter((v) => v !== valeur) : [...actuelles, valeur],
      };
    });
  }

  const filtresActifs =
    marques.length > 0 ||
    Object.values(specsSelectionnees).some((v) => v.length > 0) ||
    uniquementPackage ||
    uniquementEnStock ||
    prixMax !== null;

  const contenuFiltres = (
    <div className="flex flex-col gap-6">
      {marquesDisponibles.length > 0 && (
        <fieldset>
          <legend className="mb-2 font-titres text-sm font-semibold text-texte-principal">{t("catalogue.marque")}</legend>
          <div className="flex flex-col gap-2">
            {marquesDisponibles.map(([id, nom]) => (
              <label key={id} className="flex items-center gap-2 text-sm text-texte-principal">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-bordure accent-primaire"
                  checked={marques.includes(id)}
                  onChange={() => basculer(marques, id, setMarques)}
                />
                {nom}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {clesSpec.map((cle) => {
        const valeurs = valeursParCle[cle];
        if (!valeurs || valeurs.length === 0) return null;
        return (
          <fieldset key={cle}>
            <legend className="mb-2 font-titres text-sm font-semibold text-texte-principal">
              {libelleSpec(cle, t)}
            </legend>
            <div className="flex flex-col gap-2">
              {valeurs.map((v) => (
                <label key={v} className="flex items-center gap-2 text-sm text-texte-principal">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-bordure accent-primaire"
                    checked={(specsSelectionnees[cle] ?? []).includes(v)}
                    onChange={() => basculerSpec(cle, v)}
                  />
                  {v}
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}

      {/* Masqué quand aucun produit affiché n'a de prix (catalogue ATC : tout « Prix sur demande ») —
          un curseur « Jusqu'à $0 » n'aurait aucun sens. */}
      {prixPlafondCatalogue > 0 && (
        <fieldset>
          <legend className="mb-2 font-titres text-sm font-semibold text-texte-principal">{t("catalogue.prixMax")}</legend>
          <input
            type="range"
            min={0}
            max={prixPlafondCatalogue}
            value={prixMax ?? prixPlafondCatalogue}
            onChange={(e) => setPrixMax(Number(e.target.value))}
            aria-label={t("catalogue.prixMax")}
            className="w-full accent-primaire"
          />
          <p className="text-sm text-texte-secondaire">
            {t("catalogue.jusqua", { prix: `$${prixMax ?? prixPlafondCatalogue}` })}
          </p>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-2 font-titres text-sm font-semibold text-texte-principal">{t("catalogue.disponibilite")}</legend>
        <label className="flex items-center gap-2 text-sm text-texte-principal">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-bordure accent-primaire"
            checked={uniquementEnStock}
            onChange={(e) => setUniquementEnStock(e.target.checked)}
          />
          {t("catalogue.enStockSeulement")}
        </label>
      </fieldset>

      {packageDisponible && (
        <label className="flex items-center gap-2 text-sm text-texte-principal">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-bordure accent-primaire"
            checked={uniquementPackage}
            onChange={(e) => setUniquementPackage(e.target.checked)}
          />
          {t("catalogue.packageSeulement")}
        </label>
      )}

      {filtresActifs && (
        <button
          type="button"
          className="self-start text-sm font-medium text-primaire hover:underline"
          onClick={() => {
            setMarques([]);
            setSpecsSelectionnees({});
            setUniquementPackage(false);
            setUniquementEnStock(false);
            setPrixMax(null);
          }}
        >
          {t("catalogue.reinitialiser")}
        </button>
      )}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:block">{contenuFiltres}</aside>

      <div ref={resultatsRef}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-bordure px-3 py-2 text-sm font-medium text-texte-principal lg:hidden"
            onClick={() => setFiltresOuverts(true)}
          >
            <SlidersHorizontal size={16} /> {t("catalogue.filtres")}
          </button>
          <p className="hidden text-sm text-texte-secondaire sm:block">{t("catalogue.nombreProduits", { nombre: resultats.length })}</p>

          <div className="ml-auto flex items-center gap-2">
            <select
              value={tri}
              onChange={(e) => setTri(e.target.value as Tri)}
              className="rounded-lg border border-bordure bg-background px-3 py-2 text-sm text-texte-principal"
              aria-label={t("catalogue.trier")}
            >
              <option value="pertinence">{t("catalogue.triPertinence")}</option>
              <option value="prix-asc">{t("catalogue.triPrixAsc")}</option>
              <option value="prix-desc">{t("catalogue.triPrixDesc")}</option>
              <option value="nouveautes">{t("catalogue.triNouveautes")}</option>
            </select>

            <div className="hidden items-center gap-1 rounded-lg border border-bordure p-1 sm:flex">
              <button
                type="button"
                aria-label={t("catalogue.vueGrille")}
                aria-pressed={vue === "grille"}
                onClick={() => setVue("grille")}
                className={`flex h-8 w-8 items-center justify-center rounded-md ${
                  vue === "grille" ? "bg-primaire text-white" : "text-texte-secondaire hover:bg-fond"
                }`}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                aria-label={t("catalogue.vueListe")}
                aria-pressed={vue === "liste"}
                onClick={() => setVue("liste")}
                className={`flex h-8 w-8 items-center justify-center rounded-md ${
                  vue === "liste" ? "bg-primaire text-white" : "text-texte-secondaire hover:bg-fond"
                }`}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {resultats.length === 0 ? (
          <div className="rounded-xl border border-dashed border-bordure py-16 text-center">
            <p className="font-titres text-sm font-semibold text-texte-principal">
              {t("catalogue.aucunTitre")}
            </p>
            <p className="mt-1 text-sm text-texte-secondaire">{t("catalogue.aucunTexte")}</p>
          </div>
        ) : (
          // key={vue} — transition douce (Raffinement Design) à la bascule grille/liste, plutôt qu'un
          // changement brutal ; AnimatePresence anime la sortie de l'ancienne vue avant l'entrée de la nouvelle.
          <AnimatePresence mode="wait">
            <motion.div
              key={vue}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {vue === "grille" ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                  {resultatsPage.map(({ produit, niveauStock, paliers }) => (
                    <ProductCard niveauTitre="h2" key={produit.id} produit={produit} niveauStock={niveauStock} paliers={paliers} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {resultatsPage.map(({ produit, niveauStock, paliers }) => (
                    <ProductListItem niveauTitre="h2" key={produit.id} produit={produit} niveauStock={niveauStock} paliers={paliers} />
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {totalPages > 1 && (
          <nav aria-label={t("catalogue.pagination")} className="mt-8 flex items-center justify-center gap-1">
            <button
              type="button"
              aria-label={t("catalogue.pagePrecedente")}
              disabled={pageActuelle === 1}
              onClick={() => allerALaPage(pageActuelle - 1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-bordure text-texte-principal disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                aria-current={n === pageActuelle ? "page" : undefined}
                onClick={() => allerALaPage(n)}
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-medium ${
                  n === pageActuelle
                    ? "bg-primaire text-white"
                    : "border border-bordure text-texte-principal hover:border-primaire hover:text-primaire"
                }`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              aria-label={t("catalogue.pageSuivante")}
              disabled={pageActuelle === totalPages}
              onClick={() => allerALaPage(pageActuelle + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-bordure text-texte-principal disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </nav>
        )}
      </div>

      <AnimatePresence>
        {filtresOuverts && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.button
              type="button"
              aria-label={t("catalogue.fermerFiltres")}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-texte-principal/40"
              onClick={() => setFiltresOuverts(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-2xl bg-background p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="font-titres text-base font-semibold text-texte-principal">{t("catalogue.filtres")}</p>
                <button type="button" aria-label={t("commun.fermer")} onClick={() => setFiltresOuverts(false)}>
                  <X size={22} />
                </button>
              </div>
              {contenuFiltres}
              <button
                type="button"
                className="mt-6 w-full rounded-lg bg-primaire py-3 text-sm font-semibold text-white"
                onClick={() => setFiltresOuverts(false)}
              >
                {t("catalogue.voirResultats", { nombre: resultats.length })}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
