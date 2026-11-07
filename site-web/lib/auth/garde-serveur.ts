// Audit A-39 — à appeler en première ligne de chaque Server Action d'administration. Une Server Action est un
// point d'entrée HTTP public, joignable sans passer par l'interface ni par /admin : ce contrôle est la vraie
// protection, le masquage dans les menus n'en est pas une.
import { cookies } from "next/headers";
import { COOKIE_SESSION_ADMIN, lireJetonSessionAdmin, type SessionAdminServeur } from "@/lib/auth/session-admin";

export async function exigerAdminGeneral(): Promise<SessionAdminServeur> {
  const session = lireJetonSessionAdmin((await cookies()).get(COOKIE_SESSION_ADMIN)?.value);
  if (session?.role !== "general") throw new Error("Session d'administrateur général requise.");
  return session;
}
