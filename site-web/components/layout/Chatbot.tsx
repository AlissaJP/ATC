"use client";

// Raffinement Design — Chatbot : assistant virtuel intégré au site, seul widget flottant depuis le
// retrait de la bulle WhatsApp (ChatFlottant.tsx, supprimée — le support humain reste joignable via le
// bandeau WhatsApp de BlocReassurance.tsx et via le repli ci-dessous). Recherche par mots-clés dans la
// FAQ déjà validée (lib/mock-data/faq.ts — mêmes questions/réponses que /faq, y compris les entrées
// ajoutées depuis le back-office) plutôt qu'un moteur IA : pas d'infrastructure LLM réelle dans cette
// démo statique (décision actée n°41), et un assistant à réponses scriptées ne peut structurellement
// pas dériver vers une conversation hors-sujet — contrainte demandée, obtenue sans garde-fou
// additionnel. Toute question sans correspondance suffisante redirige honnêtement vers WhatsApp.
//
// Raffinement Design (refonte esthétique) — le délai avant réponse et l'indicateur "en train d'écrire"
// sont purement cosmétiques (la réponse est déjà connue au moment de l'envoi, recherche synchrone dans
// la FAQ) : ils simulent le rythme d'une vraie conversation plutôt qu'un affichage instantané, sans
// prétendre à une génération réelle. MotionConfig (app/layout.tsx) applique reducedMotion="user" à tout
// le sous-arbre : aucune vérification manuelle de prefers-reduced-motion n'est nécessaire ici.
import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Send, X } from "lucide-react";
import { questionsFAQ } from "@/lib/mock-data/faq";
import { lienWhatsApp } from "@/lib/constants/contact";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { localiserFAQ } from "@/lib/i18n/contenu";
import { trouverMeilleureReponse } from "@/lib/services/chatbot";

const DELAI_REPONSE_MS = 700;

// Les messages du bot gardent leur nature (accueil, repli, réponse FAQ) plutôt qu'un texte figé : ils
// s'affichent ainsi toujours dans la langue courante, même après un changement de langue en cours de
// conversation. Seule la saisie de l'utilisateur est stockée telle quelle.
interface Message {
  id: string;
  role: "bot" | "utilisateur";
  texte?: string;
  type?: "accueil" | "repli" | "faq";
  faqId?: string;
  estRepli?: boolean;
}

let compteurMessage = 0;
function idMessage(): string {
  compteurMessage += 1;
  return `msg-${compteurMessage}`;
}

const MESSAGE_ACCUEIL: Message = { id: idMessage(), role: "bot", type: "accueil" };

export function Chatbot() {
  const pathname = usePathname();
  const { t, langue } = useTranslation();
  const [ouvert, setOuvert] = useState(false);
  const [aDejaOuvert, setADejaOuvert] = useState(false);
  const [messages, setMessages] = useState<Message[]>([MESSAGE_ACCUEIL]);
  const [saisie, setSaisie] = useState("");
  const [enTrainDecrire, setEnTrainDecrire] = useState(false);
  const idChamp = useId();
  const finDesMessagesRef = useRef<HTMLDivElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const champRef = useRef<HTMLInputElement>(null);
  const ouvertAuClavier = useRef(false);

  useEffect(() => {
    finDesMessagesRef.current?.scrollIntoView({ block: "end" });
  }, [messages, enTrainDecrire]);

  // Audit A-29 — au clavier, le focus passe dans le champ à l'ouverture ; Échap ferme et le rend au bouton.
  useEffect(() => {
    if (!ouvert) return;
    if (ouvertAuClavier.current) champRef.current?.focus();
    function surTouche(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOuvert(false);
      boutonRef.current?.focus();
    }
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [ouvert]);

  if (pathname.startsWith("/admin")) return null;

  // Sous 1024 px, le panier a une barre de paiement fixe en bas d'écran (PanierContenu.tsx) : le chatbot passe
  // au-dessus pour ne pas masquer le montant (audit A-31).
  const surPanier = pathname === "/panier";

  // event.detail vaut 0 pour une activation au clavier (Entrée, Espace) : sur téléphone, un toucher n'ouvre
  // donc pas le clavier virtuel.
  function ouvrirFermer(e: React.MouseEvent) {
    ouvertAuClavier.current = e.detail === 0;
    setOuvert((v) => !v);
    setADejaOuvert(true);
  }

  function poserQuestion(question: string) {
    const texteQuestion = question.trim();
    if (!texteQuestion || enTrainDecrire) return;

    const correspondance = trouverMeilleureReponse(texteQuestion, langue, questionsFAQ);
    setMessages((etat) => [...etat, { id: idMessage(), role: "utilisateur", texte: texteQuestion }]);
    setSaisie("");
    setEnTrainDecrire(true);

    setTimeout(() => {
      setMessages((etat) => [
        ...etat,
        correspondance
          ? { id: idMessage(), role: "bot", type: "faq", faqId: correspondance.id }
          : { id: idMessage(), role: "bot", type: "repli", estRepli: true },
      ]);
      setEnTrainDecrire(false);
    }, DELAI_REPONSE_MS);
  }

  function texteMessage(m: Message): string {
    if (m.type === "accueil") return t("chatbot.accueil");
    if (m.type === "repli") return t("chatbot.repli");
    if (m.type === "faq") {
      const faq = questionsFAQ.find((q) => q.id === m.faqId);
      return faq ? localiserFAQ(faq, langue).reponse : "";
    }
    return m.texte ?? "";
  }

  return (
    <>
      <motion.button
        ref={boutonRef}
        type="button"
        onClick={ouvrirFermer}
        aria-label={ouvert ? t("chatbot.fermer") : t("chatbot.ouvrir")}
        aria-expanded={ouvert}
        initial={{ opacity: 0, scale: 0.5 }}
        animate={
          !ouvert && !aDejaOuvert
            ? { opacity: 1, scale: [1, 1.06, 1] }
            : { opacity: 1, scale: 1 }
        }
        transition={
          !ouvert && !aDejaOuvert
            ? { scale: { duration: 1.6, repeat: Infinity, repeatDelay: 4, ease: "easeInOut" } }
            : { duration: 0.3, ease: "easeOut" }
        }
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        className={`fixed right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primaire to-primaire-clair text-white shadow-lg print:hidden ${
          surPanier ? "bottom-24 lg:bottom-5" : "bottom-5"
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={ouvert ? "fermer" : "ouvrir"}
            initial={{ opacity: 0, rotate: -45, scale: 0.6 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 45, scale: 0.6 }}
            transition={{ duration: 0.15 }}
            className="flex"
          >
            {ouvert ? <X size={24} /> : <Bot size={26} />}
          </motion.span>
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {ouvert && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={`fixed right-5 z-30 flex h-[min(70vh,24rem)] w-[min(18rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-bordure bg-background shadow-2xl print:hidden sm:h-[min(65vh,25rem)] sm:w-80 ${
              surPanier ? "bottom-[168px] lg:bottom-[92px]" : "bottom-[92px]"
            }`}
          >
            <div className="flex items-center gap-2.5 bg-gradient-to-r from-primaire to-primaire-clair px-4 py-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15">
                <Bot size={18} className="text-white" />
              </div>
              <div>
                <p className="font-titres text-sm font-semibold text-white">{t("chatbot.titre")}</p>
                <p className="text-xs text-white/80">{t("chatbot.sousTitre")}</p>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-sm shadow-sm ${
                    m.role === "utilisateur"
                      ? "self-end bg-primaire text-white"
                      : m.estRepli
                        ? "self-start bg-avertissement/10 text-texte-principal"
                        : "self-start bg-fond text-texte-principal"
                  }`}
                >
                  <p>{texteMessage(m)}</p>
                  {m.estRepli && (
                    <a
                      href={lienWhatsApp(t("chatbot.messageWhatsapp"))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primaire hover:underline"
                    >
                      {t("chatbot.contacterSupport")}
                    </a>
                  )}
                </div>
              ))}

              {enTrainDecrire && (
                <div
                  className="flex items-center gap-1 self-start rounded-xl bg-fond px-3 py-2.5 shadow-sm"
                  aria-live="polite"
                  aria-label={t("chatbot.ecrit")}
                >
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="h-1.5 w-1.5 rounded-full bg-texte-secondaire"
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
                    />
                  ))}
                </div>
              )}

              <div ref={finDesMessagesRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                poserQuestion(saisie);
              }}
              className="flex items-center gap-2 border-t border-bordure p-3"
            >
              <label htmlFor={idChamp} className="sr-only">
                {t("chatbot.votreQuestion")}
              </label>
              <input
                ref={champRef}
                id={idChamp}
                type="text"
                value={saisie}
                onChange={(e) => setSaisie(e.target.value)}
                placeholder={t("chatbot.placeholder")}
                disabled={enTrainDecrire}
                className="w-full rounded-lg border border-bordure bg-fond px-3 py-2 text-sm text-texte-principal placeholder:text-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire-clair disabled:opacity-60"
              />
              <motion.button
                type="submit"
                aria-label={t("chatbot.envoyer")}
                disabled={enTrainDecrire}
                whileTap={{ scale: 0.9 }}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primaire text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <Send size={16} />
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
