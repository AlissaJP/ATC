"use server";

// Audit A-41 — le prix de chaque ligne de commande est fixé par le serveur, à partir du catalogue et des paliers
// B2B qu'il détient : le prix stocké dans le panier du navigateur n'est jamais repris. Reste à faire avec le
// backend : le statut B2B est encore déclaré par le navigateur, et la commande y est encore enregistrée.
import { resoudrePrixUnitaire } from "@/lib/services/prix";

export async function tarifierLignesAction(lignes: { produit_id: string; quantite: number }[], estB2B: boolean): Promise<number[]> {
  return lignes.map((l) => {
    if (!Number.isInteger(l.quantite) || l.quantite <= 0) throw new Error("Quantité invalide.");
    return resoudrePrixUnitaire(l.produit_id, l.quantite, estB2B);
  });
}
