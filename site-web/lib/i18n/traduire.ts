// RG-14-001 — résolution d'une clé de traduction, commune au serveur (lib/i18n/serveur.ts) et au client
// (useTranslation). Clé pointée (ex. "nav.securite") ; variables entre accolades remplacées par `valeurs`
// (ex. t("categorie.titre", { nombre: 3 }) pour "{nombre} produits"). Clé introuvable : la clé elle-même
// est renvoyée, pour qu'un oubli se voie à l'écran plutôt que de casser la page.
//
// Audit A-35 — seul le français (langue de repli) est importé ici : ce module part dans le JavaScript du
// navigateur. L'anglais et l'espagnol sont enregistrés par le serveur (lib/i18n/dictionnaires.ts), par
// FournisseurLangue pour la langue du visiteur, ou chargés à la demande au changement de langue.
import fr from "./dictionnaires/fr.json";
import type { Langue } from "@/lib/types/entities";

export type ValeursTraduction = Record<string, string | number>;
export type Traducteur = (cle: string, valeurs?: ValeursTraduction) => string;

const dictionnairesCharges: Partial<Record<Langue, unknown>> = { fr };

export function enregistrerDictionnaire(langue: Langue, dictionnaire: unknown): void {
  dictionnairesCharges[langue] = dictionnaire;
}

export async function chargerDictionnaire(langue: Langue): Promise<void> {
  if (dictionnairesCharges[langue]) return;
  const charge = langue === "en" ? await import("./dictionnaires/en.json") : await import("./dictionnaires/es.json");
  enregistrerDictionnaire(langue, charge.default);
}

function obtenirValeur(dictionnaire: unknown, cle: string): string | undefined {
  let valeur: unknown = dictionnaire;
  for (const segment of cle.split(".")) {
    if (typeof valeur !== "object" || valeur === null) return undefined;
    valeur = (valeur as Record<string, unknown>)[segment];
  }
  return typeof valeur === "string" ? valeur : undefined;
}

export function traduire(langue: Langue, cle: string, valeurs?: ValeursTraduction): string {
  const texte = obtenirValeur(dictionnairesCharges[langue], cle) ?? obtenirValeur(fr, cle) ?? cle;
  if (!valeurs) return texte;
  return texte.replace(/\{(\w+)\}/g, (motif, nom: string) => (nom in valeurs ? String(valeurs[nom]) : motif));
}

export function creerTraducteur(langue: Langue): Traducteur {
  return (cle, valeurs) => traduire(langue, cle, valeurs);
}
