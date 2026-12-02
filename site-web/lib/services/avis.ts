import type { AvisClient, Commande, LigneCommande } from "@/lib/types/entities";
import { decomposerIdLigne } from "@/lib/services/variantes";

// BF-10-006 — dépôt d'avis réservé aux acheteurs du produit. Audit A-49 : une ligne de commande d'un produit
// à variantes porte l'identifiant composite "produit::variante" ; l'avis porte sur le produit, quelle que
// soit la variante achetée.
export function aAcheteProduit(
  commandes: Commande[],
  lignesCommande: LigneCommande[],
  utilisateurId: string,
  produitId: string
): boolean {
  const idsCommandes = new Set(commandes.filter((c) => c.utilisateur_id === utilisateurId).map((c) => c.id));
  return lignesCommande.some((l) => idsCommandes.has(l.commande_id) && decomposerIdLigne(l.produit_id).produitId === produitId);
}

// Calcul partagé entre AvisProduit.tsx (fiche produit) et ProductCard.tsx (grille catalogue) —
// seuls les avis "publie" (modérés) sont comptés côté client, jamais ceux en attente/rejetés.
export function calculerAvisPublies(avis: AvisClient[], produitId: string) {
  const publies = avis.filter((a) => a.produit_id === produitId && a.statut === "publie");
  const moyenne = publies.length > 0 ? publies.reduce((s, a) => s + a.note, 0) / publies.length : undefined;
  return { moyenne, nombre: publies.length };
}
