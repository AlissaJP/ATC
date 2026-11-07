"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Minus, Plus, Send } from "lucide-react";
import { VisuelProduit } from "@/components/product/VisuelProduit";
import { produits } from "@/lib/mock-data/produits";
import { categories } from "@/lib/mock-data/categories";
import { quantiteDisponible } from "@/lib/mock-data/stock";
import { formaterPrix, resoudrePrixUnitaire } from "@/lib/services/prix";
import {
  construireIdLigne,
  decomposerIdLigne,
  prixEffectif,
  resoudreProduitEtVariante,
} from "@/lib/services/variantes";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { localiserProduit, nomCategorie, nomLigneLocalise } from "@/lib/i18n/catalogue";
import {
  categorieComposantDepuisCategorieProduit,
  configurationEstValidable,
  type ComposantConfigurateur,
} from "@/lib/business-rules/configurateur-coherence";
import { useSessionStore, estClientB2BVerifie } from "@/lib/store/session-store";
import { useDevisStore } from "@/lib/store/devis-store";
import { usePackageDraftStore } from "@/lib/store/package-draft-store";

const CATEGORIES_CONFIGURATEUR = [
  { id: "cat-panneaux", titre: "Panneaux solaires" },
  { id: "cat-batteries-lithium", titre: "Batteries lithium" },
  { id: "cat-onduleurs", titre: "Onduleurs" },
  { id: "cat-structures-accessoires", titre: "Structures et accessoires" },
] as const;

// Stock d'une ligne : celui de la variante choisie, sinon celui du produit. Infini = non suivi.
function stockLigne(idLigne: string): number {
  const resolu = resoudreProduitEtVariante(idLigne, produits);
  if (resolu?.variante) return resolu.variante.stock ?? Number.POSITIVE_INFINITY;
  return quantiteDisponible(idLigne) ?? Number.POSITIVE_INFINITY;
}

// ECR-04-002 — Configurateur de package personnalisé. RG-04-002, RG-04-006, RG-03-004.
// La sélection est indexée par ligne ("produit" ou "produit::variante", comme le panier) : le client choisit
// la puissance ou la capacité voulue, et peut prendre plusieurs variantes d'un même produit (audit A-21).
export function ConfigurateurPackage() {
  const router = useRouter();
  const { t, langue } = useTranslation();
  const session = useSessionStore((s) => s.session);
  const estB2B = estClientB2BVerifie(session);
  const creerDevis = useDevisStore((s) => s.creerDevis);
  const viderPackageDraft = usePackageDraftStore((s) => s.vider);

  // Reprend le produit ajouté depuis une fiche produit ("Ajouter au package personnalisé" — BF-03-004),
  // via un initialiseur paresseux (lu une seule fois au montage) plutôt qu'un effet, pour éviter un
  // setState synchrone dans un effet (react-hooks/set-state-in-effect).
  const [selection, setSelection] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const id of usePackageDraftStore.getState().produitsIds) {
      const resolu = resoudreProduitEtVariante(id, produits);
      // Même règle que la grille : un produit « Prix sur demande » n'entre pas dans le devis.
      if (!resolu?.produit.prix_disponible) continue;
      const variante = resolu.variante ?? resolu.produit.variantes?.[0];
      initial[construireIdLigne(resolu.produit.id, variante?.id)] = 1;
    }
    return initial;
  });
  // Variante affichée sur chaque carte (produit → variante) ; la première par défaut, ou celle venant de la fiche.
  const [variantesAffichees, setVariantesAffichees] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const id of Object.keys(selection)) {
      const { produitId, varianteId } = decomposerIdLigne(id);
      if (varianteId) initial[produitId] = varianteId;
    }
    return initial;
  });
  const [envoye, setEnvoye] = useState(false);

  function modifierQuantite(idLigne: string, delta: number) {
    setSelection((prev) => {
      const actuelle = prev[idLigne] ?? 0;
      const suivante = Math.min(Math.max(0, actuelle + delta), stockLigne(idLigne));
      const copie = { ...prev };
      if (suivante === 0) delete copie[idLigne];
      else copie[idLigne] = suivante;
      return copie;
    });
  }

  const composants: ComposantConfigurateur[] = useMemo(
    () =>
      Object.entries(selection).map(([idLigne, quantite]) => {
        const produit = resoudreProduitEtVariante(idLigne, produits)?.produit;
        return {
          produit_id: idLigne,
          quantite,
          categorie_composant: categorieComposantDepuisCategorieProduit(produit?.categorie_id ?? "") ?? "accessoire",
        };
      }),
    [selection]
  );

  const validable = configurationEstValidable(composants);
  const nombreElements = Object.values(selection).reduce((n, q) => n + q, 0);
  const prixTotal = Object.entries(selection).reduce(
    (total, [idLigne, quantite]) => total + resoudrePrixUnitaire(idLigne, quantite, estB2B) * quantite,
    0
  );

  function envoyerDemande() {
    if (!session || session.type !== "client" || !validable) return;
    creerDevis(
      session.utilisateur_id,
      "configurateur_personnalise",
      Object.entries(selection).map(([produit_id, quantite]) => ({ produit_id, quantite }))
    );
    viderPackageDraft();
    setEnvoye(true);
    setTimeout(() => router.push("/devis"), 1200);
  }

  if (!session || session.type !== "client") {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-bordure bg-background p-8 text-center">
        <p className="font-titres text-lg font-semibold text-texte-principal">{t("garde.connexionRequise")}</p>
        <p className="mt-2 text-sm text-texte-secondaire">
          {t("configurateur.connexionTexte")}
        </p>
        <Link
          href="/compte/connexion"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primaire px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
        >
          {t("commun.seConnecter")}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-10">
        {CATEGORIES_CONFIGURATEUR.map((cat) => {
          const categorie = categories.find((c) => c.id === cat.id);
          const produitsCategorie = produits.filter((p) => p.categorie_id === cat.id);
          return (
            <section key={cat.id}>
              <h2 className="mb-4 font-titres text-lg font-semibold text-texte-principal">
                {categorie ? nomCategorie(categorie, langue) : cat.titre}
              </h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {produitsCategorie.map((produitSource) => {
                  const produit = localiserProduit(produitSource, langue);
                  const variantes = produit.variantes;
                  const varianteActive = variantes?.find((v) => v.id === variantesAffichees[produit.id]) ?? variantes?.[0];
                  const idLigne = construireIdLigne(produit.id, varianteActive?.id);
                  const stockMax = stockLigne(idLigne);
                  // « Prix sur demande » : non sélectionnable, la réponse au devis tarifie chaque ligne au prix
                  // catalogue (devis-store, prixApplicablePourUtilisateur) et ne saurait pas le chiffrer.
                  const rupture = stockMax <= 0;
                  const indisponible = rupture || !produit.prix_disponible;
                  const quantite = selection[idLigne] ?? 0;
                  const produitSelectionne = Object.keys(selection).some((id) => decomposerIdLigne(id).produitId === produit.id);
                  const nomLigne = nomLigneLocalise(produitSource, resoudreProduitEtVariante(idLigne, produits)?.variante, langue);
                  return (
                    <div
                      key={produit.id}
                      className={`flex flex-col overflow-hidden rounded-xl border ${
                        produitSelectionne ? "border-primaire ring-1 ring-primaire" : "border-bordure"
                      } bg-background ${indisponible ? "opacity-50" : ""}`}
                    >
                      <div className="relative aspect-square w-full bg-fond">
                        <VisuelProduit produit={produit} sizes="200px" />
                        {rupture && (
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-danger px-2 py-0.5 text-[10px] font-semibold text-white">
                            {t("configurateur.rupture")}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col gap-1.5 p-2.5">
                        <p className="text-xs font-medium leading-snug text-texte-principal">{produit.nom}</p>
                        <p className="text-xs text-texte-secondaire">
                          {formaterPrix(prixEffectif(produit, varianteActive), langue)}
                        </p>
                        {variantes && variantes.length > 1 && (
                          <div role="group" aria-label={variantes[0].attribut} className="flex flex-wrap gap-1">
                            {variantes.map((v) => (
                              <button
                                key={v.id}
                                type="button"
                                aria-pressed={v.id === varianteActive?.id}
                                onClick={() => setVariantesAffichees((prev) => ({ ...prev, [produit.id]: v.id }))}
                                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                                  v.id === varianteActive?.id
                                    ? "border-primaire bg-primaire/5 text-primaire"
                                    : "border-bordure text-texte-principal hover:border-primaire"
                                }`}
                              >
                                {v.valeur}
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="mt-auto flex items-center justify-between pt-1">
                          <button
                            type="button"
                            disabled={indisponible || quantite === 0}
                            aria-label={t("configurateur.retirer", { produit: nomLigne })}
                            onClick={() => modifierQuantite(idLigne, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-bordure text-texte-principal disabled:opacity-30"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="text-sm font-semibold text-texte-principal">{quantite}</span>
                          <button
                            type="button"
                            disabled={indisponible || quantite >= stockMax}
                            aria-label={t("configurateur.ajouter", { produit: nomLigne })}
                            onClick={() => modifierQuantite(idLigne, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-bordure text-texte-principal disabled:opacity-30"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Récapitulatif fixe (sticky) — Cahier 7, ECR-04-002 */}
      <aside className="h-fit lg:sticky lg:top-20">
        <div className="rounded-xl border border-bordure bg-background p-5">
          <p className="font-titres text-sm font-semibold text-texte-principal">{t("configurateur.recapitulatif")}</p>
          <p className="mt-1 text-sm text-texte-secondaire">{t("configurateur.elements", { nombre: nombreElements })}</p>
          {nombreElements > 0 && (
            <ul className="mt-3 flex flex-col gap-1 border-t border-bordure pt-3 text-xs text-texte-principal">
              {Object.entries(selection).map(([idLigne, quantite]) => {
                const resolu = resoudreProduitEtVariante(idLigne, produits);
                return (
                  <li key={idLigne}>
                    {resolu ? nomLigneLocalise(resolu.produit, resolu.variante, langue) : t("commun.produit")} × {quantite}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 font-titres text-2xl font-bold text-primaire">${prixTotal.toFixed(2)}</p>
          <p className="mt-1 text-xs text-texte-secondaire">{t("configurateur.estimation")}</p>

          {!validable && nombreElements > 0 && (
            <p className="mt-3 rounded-lg bg-avertissement/10 px-3 py-2 text-xs text-avertissement">
              {t("configurateur.requis")}
            </p>
          )}

          <button
            type="button"
            onClick={envoyerDemande}
            disabled={!validable || envoye}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={16} />
            {envoye ? t("configurateur.envoye") : t("configurateur.envoyer")}
          </button>
        </div>
      </aside>
    </div>
  );
}
