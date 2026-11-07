"use server";

// Audit A-40 — connexion et déconnexion administrateur vérifiées par le serveur.
import { cookies, headers } from "next/headers";
import { administrateurs } from "@/lib/mock-data/administrateurs";
import {
  COOKIE_SESSION_ADMIN,
  DUREE_SESSION_ADMIN_S,
  creerJetonSessionAdmin,
  motDePasseAdminValide,
} from "@/lib/auth/session-admin";
import type { Administrateur } from "@/lib/types/entities";

export async function connecterAdminAction(email: string, motDePasse: string): Promise<Administrateur | null> {
  const administrateur = administrateurs.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
  if (!administrateur || !motDePasseAdminValide(motDePasse)) return null;

  const jeton = creerJetonSessionAdmin(administrateur.id, administrateur.role);
  if (!jeton) return null;

  (await cookies()).set(COOKIE_SESSION_ADMIN, jeton, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: DUREE_SESSION_ADMIN_S,
    // Secure dès que le site est servi en HTTPS ; le serveur local reste en HTTP.
    secure: (await headers()).get("x-forwarded-proto") === "https",
  });
  return administrateur;
}

export async function deconnecterAdminAction(): Promise<void> {
  (await cookies()).delete(COOKIE_SESSION_ADMIN);
}
