// Chatbot (components/layout/Chatbot.tsx) — recherche par mots-clés dans la FAQ. Fonction pure, sortie du
// composant pour être testée (tests/chatbot/correspondance.test.ts).
//
// Audit A-23 : un seul mot commun suffisait (« pompes à eau solaires » recevait la FAQ installation par
// « solaires »). Une FAQ n'est désormais retenue que si elle couvre au moins la moitié des mots
// significatifs de la question, dont au moins un mot spécifique ; sinon le chatbot oriente vers WhatsApp.
import type { QuestionFAQ } from "@/lib/mock-data/faq";
import { localiserFAQ } from "@/lib/i18n/contenu";
import type { Langue } from "@/lib/types/entities";

const MOTS_VIDES = new Set([
  "le", "la", "les", "de", "des", "du", "un", "une", "et", "est", "que", "qui", "pour", "avec", "dans", "sur",
  "vous", "je", "ai", "mon", "ma", "mes", "au", "aux", "ou", "en", "ce", "cette", "comment", "quel", "quelle",
  "quels", "quelles", "proposez", "vos", "votre", "nos", "notre", "combien", "temps", "faire", "puis",
  "avez", "vendez", "sont", "peut", "peux",
  // EN / ES (RG-14-001 : la question est comparée à la FAQ dans la langue du visiteur)
  "the", "and", "for", "you", "your", "what", "how", "can", "are", "does", "with", "long", "los", "las",
  "del", "por", "para", "una", "como", "cual", "sus", "este", "esta", "puedo", "cuanto",
  "have", "sell", "any", "tienen", "venden", "hay",
]);

// Mots présents dans presque toute question adressée à ATC : ils comptent dans la question, mais ne
// suffisent jamais seuls à choisir une réponse.
const MOTS_GENERIQUES = new Set(["solaire", "solar", "energie", "energy", "energia", "produit", "product", "producto", "atc"]);

const COUVERTURE_MINIMALE = 0.5;

// Déstemming naïf (retire un -s final sur les mots de plus de 4 lettres) — les pluriels français
// s'écrivent presque toujours par simple ajout d'un -s, donc "professionnels"/"professionnel" et
// "solaires"/"solaire" se retrouvent comparables sans dictionnaire de synonymes.
function normaliser(texte: string): string[] {
  return texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((mot) => mot.length > 2 && !MOTS_VIDES.has(mot))
    .map((mot) => (mot.length > 4 && mot.endsWith("s") ? mot.slice(0, -1) : mot));
}

export function trouverMeilleureReponse(saisie: string, langue: Langue, faqs: QuestionFAQ[]): QuestionFAQ | undefined {
  const motsSaisie = new Set(normaliser(saisie));
  if (motsSaisie.size === 0) return undefined;

  let meilleur: { faq: QuestionFAQ; communs: number } | undefined;
  for (const faq of faqs) {
    const local = localiserFAQ(faq, langue);
    const motsFaq = new Set(normaliser(`${local.question} ${local.reponse}`));
    const communs = [...motsSaisie].filter((mot) => motsFaq.has(mot));
    const specifique = communs.some((mot) => !MOTS_GENERIQUES.has(mot));
    if (!specifique || communs.length / motsSaisie.size < COUVERTURE_MINIMALE) continue;
    if (!meilleur || communs.length > meilleur.communs) meilleur = { faq, communs: communs.length };
  }
  return meilleur?.faq;
}
