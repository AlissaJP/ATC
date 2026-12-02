// Audit A-33 — titre, description, URL canonique et aperçu de partage (Open Graph) propres à chaque page.
// Next.js fusionne les métadonnées superficiellement : l'objet `openGraph` d'une page remplace celui du
// layout. Chaque page passe donc par cette fonction, qui reconstruit l'aperçu complet.
import type { Metadata } from "next";
import type { Langue } from "@/lib/types/entities";

export const NOM_SITE = "ATC — Alpha Tech Center";
const IMAGE_PAR_DEFAUT = "/images/logo/logo-02.png";
const LONGUEUR_DESCRIPTION = 160;
const LOCALE_OPEN_GRAPH: Record<Langue, string> = { fr: "fr_FR", en: "en_US", es: "es_ES" };

// Coupe au dernier mot entier : Google et WhatsApp tronquent eux-mêmes au-delà d'environ 160 caractères.
function raccourcir(texte: string): string {
  const propre = texte.replace(/\s+/g, " ").trim();
  if (propre.length <= LONGUEUR_DESCRIPTION) return propre;
  const coupe = propre.slice(0, LONGUEUR_DESCRIPTION - 1);
  return `${coupe.slice(0, coupe.lastIndexOf(" "))}…`;
}

export function metadonneesPage({
  titre,
  description,
  chemin,
  langue,
  image,
}: {
  titre?: string; // absent = titre du site seul (accueil)
  description: string;
  chemin: string;
  langue: Langue;
  image?: string;
}): Metadata {
  const descriptionCourte = raccourcir(description);
  // Une photo ajoutée depuis l'admin est une data URL (pas de stockage de fichiers) : inutilisable dans un aperçu.
  const imagePartage = image && image.startsWith("/") ? image : IMAGE_PAR_DEFAUT;
  return {
    title: titre ?? { absolute: NOM_SITE },
    description: descriptionCourte,
    alternates: { canonical: chemin },
    openGraph: {
      title: titre ?? NOM_SITE,
      description: descriptionCourte,
      url: chemin,
      siteName: NOM_SITE,
      locale: LOCALE_OPEN_GRAPH[langue],
      type: "website",
      images: [{ url: imagePartage, alt: titre ?? NOM_SITE }],
    },
  };
}
