// BF-10-006 / audit A-49 — seul un acheteur du produit peut déposer un avis, quelle que soit la variante achetée.
import { describe, it, expect } from "vitest";
import { aAcheteProduit } from "@/lib/services/avis";
import type { Commande, LigneCommande } from "@/lib/types/entities";

const commande = (id: string, utilisateur_id: string): Commande => ({
  id, utilisateur_id, montant_total: 100, statut: "en_preparation", date_creation: "2026-11-01T10:00:00Z",
});
const ligne = (commande_id: string, produit_id: string): LigneCommande => ({
  id: `${commande_id}-${produit_id}`, commande_id, produit_id, quantite: 1, prix_unitaire_applique: 100,
});

describe("Avis — achat vérifié", () => {
  const commandes = [commande("c1", "client-a"), commande("c2", "client-b")];
  const lignes = [ligne("c1", "ES-01::ES-01-630-w"), ligne("c1", "ES-13"), ligne("c2", "ES-04::ES-04-8kw")];

  it("reconnaît l'achat d'un produit à variantes (A-49)", () => {
    expect(aAcheteProduit(commandes, lignes, "client-a", "ES-01")).toBe(true);
  });

  it("reconnaît l'achat d'un produit sans variante", () => {
    expect(aAcheteProduit(commandes, lignes, "client-a", "ES-13")).toBe(true);
  });

  it("refuse un produit acheté par un autre client", () => {
    expect(aAcheteProduit(commandes, lignes, "client-a", "ES-04")).toBe(false);
  });

  it("refuse un produit jamais acheté, même au préfixe proche", () => {
    expect(aAcheteProduit(commandes, lignes, "client-a", "ES-1")).toBe(false);
    expect(aAcheteProduit(commandes, lignes, "client-c", "ES-01")).toBe(false);
  });
});
