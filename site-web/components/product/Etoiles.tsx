import { Star } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";

// Rangée d'étoiles partagée — AvisProduit.tsx (fiche produit) et ProductCard.tsx (grille catalogue).
// Audit A-28 : role="img" pour que le lecteur d'écran lise la note (un aria-label sur une div sans rôle
// est ignoré), dans la langue du visiteur.
export function Etoiles({ note, taille = 16 }: { note: number; taille?: number }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-0.5" role="img" aria-label={t("avis.noteEtoiles", { note })}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={taille} className={n <= note ? "fill-avertissement text-avertissement" : "text-bordure"} />
      ))}
    </div>
  );
}
