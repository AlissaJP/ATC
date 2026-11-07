// Audit A-21 — une ligne de devis peut porter une variante ("produit::variante") : son prix est celui de la
// variante choisie, jamais 0 ni le prix de la variante la moins chère.
import { beforeEach, describe, expect, it } from "vitest";
import { prixApplicablePourUtilisateur, useDevisStore } from "@/lib/store/devis-store";
import { construireIdLigne } from "@/lib/services/variantes";
import { produits } from "@/lib/mock-data/produits";

const ES01 = produits.find((p) => p.ref === "ES-01")!;
const v650 = ES01.variantes!.find((v) => v.valeur === "650 W")!;
const ligne650 = construireIdLigne(ES01.id, v650.id);

describe("devis avec variantes", () => {
  beforeEach(() => {
    useDevisStore.setState({ devis: [], lignesDevis: [] });
  });

  it("applique le prix de la variante choisie", () => {
    expect(prixApplicablePourUtilisateur(ligne650, 2, "client-test")).toBe(160);
  });

  it("tarifie la réponse au devis ligne par ligne", () => {
    const devis = useDevisStore.getState().creerDevis("client-test", "configurateur_personnalise", [
      { produit_id: ligne650, quantite: 2 },
      { produit_id: "ES-13", quantite: 1 },
    ]);
    useDevisStore.getState().repondreDevis(devis.id, 500, "admin-general");
    const repondu = useDevisStore.getState().devis.find((d) => d.id === devis.id);
    expect(repondu?.prix_total).toBe(2 * 160 + 1150 + 500);
  });
});
