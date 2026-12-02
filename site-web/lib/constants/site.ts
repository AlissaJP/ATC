// Audit A-34 — adresse publique du site et pages à tenir hors des moteurs de recherche.
// SITE_URL (.env.local) : domaine définitif d'ATC, pas encore communiqué. Sans lui, sitemap.xml et
// robots.txt pointent vers le serveur local de démonstration.
export const URL_SITE = (process.env.SITE_URL ?? "http://localhost:3002").replace(/\/$/, "");

// Espaces privés (compte, achat, back-office) et résultats de recherche : exclus de robots.txt et
// marqués noindex par l'en-tête X-Robots-Tag (next.config.ts), y compris pour les pages client.
export const CHEMINS_PRIVES = [
  "/admin",
  "/compte",
  "/panier",
  "/paiement",
  "/commande",
  "/commandes",
  "/facture",
  "/devis",
  "/sav",
  "/recherche",
];
