// Audit A-39 / A-40 — session administrateur vérifiée côté serveur : jeton signé (HMAC) porté par un cookie
// httpOnly, illisible et non falsifiable depuis le navigateur. Le store Zustand de session ne sert plus qu'à
// l'affichage ; c'est ce jeton qui autorise l'accès à /admin (proxy.ts) et aux Server Actions.
// Solution intermédiaire sans base de données : les comptes admin partagent un mot de passe d'environnement,
// à remplacer par des mots de passe hachés par compte avec le backend. Sans secret configuré, tout est refusé.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { RoleAdmin } from "@/lib/types/entities";

export const COOKIE_SESSION_ADMIN = "atc-session-admin";
export const DUREE_SESSION_ADMIN_S = 8 * 60 * 60;
const LONGUEUR_MIN_SECRET = 32;

export interface SessionAdminServeur {
  id: string;
  role: RoleAdmin;
  expire: number; // timestamp en millisecondes
}

function secretSession(): string | null {
  const secret = process.env.SESSION_SECRET;
  return secret && secret.length >= LONGUEUR_MIN_SECRET ? secret : null;
}

function signer(contenu: string, secret: string): string {
  return createHmac("sha256", secret).update(contenu).digest("base64url");
}

// Comparaison à durée constante : les empreintes ont toujours la même longueur.
function chainesEgales(a: string, b: string): boolean {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

export function creerJetonSessionAdmin(id: string, role: RoleAdmin, maintenant = Date.now()): string | null {
  const secret = secretSession();
  if (!secret) return null;
  const session: SessionAdminServeur = { id, role, expire: maintenant + DUREE_SESSION_ADMIN_S * 1000 };
  const contenu = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${contenu}.${signer(contenu, secret)}`;
}

export function lireJetonSessionAdmin(jeton: string | undefined, maintenant = Date.now()): SessionAdminServeur | null {
  const secret = secretSession();
  if (!secret || !jeton) return null;
  const [contenu, signature] = jeton.split(".");
  if (!contenu || !signature || !chainesEgales(signature, signer(contenu, secret))) return null;
  try {
    const session = JSON.parse(Buffer.from(contenu, "base64url").toString("utf8")) as SessionAdminServeur;
    return session.expire > maintenant ? session : null;
  } catch {
    return null;
  }
}

export function motDePasseAdminValide(motDePasse: string): boolean {
  const attendu = process.env.ADMIN_MOT_DE_PASSE;
  return !!attendu && chainesEgales(motDePasse, attendu);
}
