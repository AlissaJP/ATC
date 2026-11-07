// Audit A-41 — le serveur fixe le prix des lignes à partir du catalogue, quel que soit le contenu du panier.
import { describe, expect, it } from "vitest";
import { tarifierLignesAction } from "@/lib/actions/tarification";

describe("tarification d'une commande", () => {
  it("renvoie le prix du catalogue, variante comprise", async () => {
    const prix = await tarifierLignesAction(
      [
        { produit_id: "ES-13", quantite: 2 },
        { produit_id: "ES-01::ES-01-650-w", quantite: 1 },
      ],
      false
    );
    expect(prix).toEqual([1150, 160]);
  });

  it("refuse une quantité invalide", async () => {
    await expect(tarifierLignesAction([{ produit_id: "ES-13", quantite: 0 }], false)).rejects.toThrow();
    await expect(tarifierLignesAction([{ produit_id: "ES-13", quantite: 1.5 }], false)).rejects.toThrow();
  });
});
