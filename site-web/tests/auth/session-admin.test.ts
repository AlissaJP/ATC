// Audit A-39 / A-40 — le jeton de session administrateur ne peut être ni falsifié, ni réutilisé après expiration,
// et rien n'est accepté sans configuration.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DUREE_SESSION_ADMIN_S,
  creerJetonSessionAdmin,
  lireJetonSessionAdmin,
  motDePasseAdminValide,
} from "@/lib/auth/session-admin";

describe("session administrateur", () => {
  beforeEach(() => {
    process.env.SESSION_SECRET = "secret-de-test-suffisamment-long-pour-etre-accepte";
    process.env.ADMIN_MOT_DE_PASSE = "motdepasse-test";
  });
  afterEach(() => {
    delete process.env.SESSION_SECRET;
    delete process.env.ADMIN_MOT_DE_PASSE;
  });

  it("relit un jeton valide", () => {
    const session = lireJetonSessionAdmin(creerJetonSessionAdmin("admin-general", "general")!);
    expect(session).toMatchObject({ id: "admin-general", role: "general" });
  });

  it("refuse un jeton dont le rôle a été modifié", () => {
    const [contenu, signature] = creerJetonSessionAdmin("admin-agent-sav", "agent_sav")!.split(".");
    const session = JSON.parse(Buffer.from(contenu, "base64url").toString("utf8"));
    const falsifie = Buffer.from(JSON.stringify({ ...session, role: "general" })).toString("base64url");
    expect(lireJetonSessionAdmin(`${falsifie}.${signature}`)).toBeNull();
  });

  it("refuse un jeton signé avec un autre secret", () => {
    const jeton = creerJetonSessionAdmin("admin-general", "general")!;
    process.env.SESSION_SECRET = "un-autre-secret-suffisamment-long-pour-etre-accepte";
    expect(lireJetonSessionAdmin(jeton)).toBeNull();
  });

  it("refuse un jeton expiré", () => {
    const debut = Date.now();
    const jeton = creerJetonSessionAdmin("admin-general", "general", debut)!;
    expect(lireJetonSessionAdmin(jeton, debut + DUREE_SESSION_ADMIN_S * 1000 + 1)).toBeNull();
  });

  it("refuse tout sans secret ou avec un secret trop court", () => {
    const jeton = creerJetonSessionAdmin("admin-general", "general")!;
    process.env.SESSION_SECRET = "court";
    expect(creerJetonSessionAdmin("admin-general", "general")).toBeNull();
    expect(lireJetonSessionAdmin(jeton)).toBeNull();
  });

  it("vérifie le mot de passe, et refuse tout s'il n'est pas configuré", () => {
    expect(motDePasseAdminValide("motdepasse-test")).toBe(true);
    expect(motDePasseAdminValide("autre")).toBe(false);
    delete process.env.ADMIN_MOT_DE_PASSE;
    expect(motDePasseAdminValide("")).toBe(false);
  });
});
