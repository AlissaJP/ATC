// Audit A-23 — le chatbot répond par une FAQ seulement quand la question y correspond vraiment ; sinon
// il donne son message de repli (orientation vers un conseiller sur WhatsApp).
import { describe, it, expect } from "vitest";
import { questionsFAQ } from "@/lib/mock-data/faq";
import { localiserFAQ } from "@/lib/i18n/contenu";
import { trouverMeilleureReponse } from "@/lib/services/chatbot";
import type { Langue } from "@/lib/types/entities";

const reponse = (saisie: string, langue: Langue = "fr") => trouverMeilleureReponse(saisie, langue, questionsFAQ)?.id;

describe("Chatbot — correspondance avec la FAQ", () => {
  for (const langue of ["fr", "en", "es"] as Langue[]) {
    it(`retrouve chaque question de la FAQ posée telle quelle (${langue})`, () => {
      for (const faq of questionsFAQ) {
        expect(reponse(localiserFAQ(faq, langue).question, langue)).toBe(faq.id);
      }
    });
  }

  it("comprend des reformulations courantes", () => {
    expect(reponse("Livrez-vous à domicile ?")).toBe("faq-retrait");
    expect(reponse("Est-ce que je peux payer avec MonCash ?")).toBe("faq-paiement");
    expect(reponse("garantie ?")).toBe(questionsFAQ.find((q) => q.question.includes("garantie"))?.id);
  });

  it("ne répond pas à côté d'une question hors sujet (constat d'A-23)", () => {
    expect(reponse("Avez-vous des pompes à eau solaires ?")).toBeUndefined();
    expect(reponse("Vendez-vous des réfrigérateurs ?")).toBeUndefined();
    expect(reponse("Quel temps fait-il à Port-au-Prince ?")).toBeUndefined();
    expect(reponse("Do you sell solar water pumps?", "en")).toBeUndefined();
    expect(reponse("¿Venden bombas de agua solares?", "es")).toBeUndefined();
  });

  it("ne répond pas sur un mot générique seul", () => {
    expect(reponse("solaire")).toBeUndefined();
    expect(reponse("produits ATC")).toBeUndefined();
  });
});
