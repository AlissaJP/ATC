import type { Metadata } from "next";
import { MotionConfig } from "framer-motion";
import { clashDisplay } from "@/lib/fonts/clash-display";
import { generalSans } from "@/lib/fonts/general-sans";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Chatbot } from "@/components/layout/Chatbot";
import { FournisseurLangue } from "@/components/i18n/FournisseurLangue";
import { dictionnaireDuVisiteur, obtenirTraduction } from "@/lib/i18n/serveur";
import { URL_SITE } from "@/lib/constants/site";
import { NOM_SITE, metadonneesPage } from "@/lib/seo/metadonnees";
import "./globals.css";

// Remplace Sora/Inter (Cahier 7 §2.2, décision n°43), puis Manrope, puis Montserrat — paire demandée :
// Clash Display pour les titres (font-titres) + General Sans pour le corps de texte (font-corps), toutes
// deux Fontshare et auto-hébergées via next/font/local (cf. lib/fonts/). Analogue (demandé initialement
// pour le corps) écarté : sa version gratuite ne contient que les lettres A-Z sans accents/chiffres/
// ponctuation, inutilisable pour un site en français — General Sans retenu comme équivalent visuel
// complet. Clash Display vérifiée avec le même test avant intégration (cf. lib/fonts/clash-display.ts).

// Audit A-33 — valeurs par défaut ; chaque page publique les précise via metadonneesPage.
export async function generateMetadata(): Promise<Metadata> {
  const { t, langue } = await obtenirTraduction();
  return {
    metadataBase: new URL(URL_SITE),
    ...metadonneesPage({ description: t("meta.description"), chemin: "/", langue }),
    title: { default: NOM_SITE, template: "%s — ATC" },
    alternates: undefined,
  };
}

// RG-14-001 — la langue (cookie) est lue ici une fois : <html lang> et FournisseurLangue pour les
// composants client ; les pages serveur la relisent via obtenirTraduction().
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { t, langue } = await obtenirTraduction();
  return (
    <html lang={langue} className={`${clashDisplay.variable} ${generalSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-fond text-texte-principal">
        {/* Audit A-29 — lien d'évitement : invisible jusqu'à la première tabulation, il saute l'en-tête. */}
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primaire focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          {t("commun.allerAuContenu")}
        </a>
        {/* Raffinement Design — micro-animations (Framer Motion). reduceMotion="user" respecte
            automatiquement prefers-reduced-motion pour toutes les animations du site, sans vérification
            manuelle dans chaque composant. */}
        <FournisseurLangue langueInitiale={langue} dictionnaire={dictionnaireDuVisiteur(langue)}>
          <MotionConfig reducedMotion="user">
            <Header />
            <div id="contenu" tabIndex={-1} className="flex flex-1 flex-col outline-none">
              {children}
            </div>
            <Footer />
            <Chatbot />
          </MotionConfig>
        </FournisseurLangue>
      </body>
    </html>
  );
}
