// Audit A-40 — protection de /admin côté serveur : sans session signée valide, la page n'est pas servie. Les
// droits de l'Agent SAV sont appliqués ici aussi (cahier 4 : Devis, Commandes, Clients, Assistance/SAV), en
// complément de GardeRoleAdmin, qui ne s'appuie que sur l'état du navigateur.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSION_ADMIN, lireJetonSessionAdmin } from "@/lib/auth/session-admin";

const ROUTES_AGENT_SAV = ["/admin/devis", "/admin/commandes", "/admin/clients", "/admin/sav", "/admin/installations"];

export function proxy(request: NextRequest) {
  const session = lireJetonSessionAdmin(request.cookies.get(COOKIE_SESSION_ADMIN)?.value);
  if (!session) return NextResponse.redirect(new URL("/compte/connexion", request.url));

  const chemin = request.nextUrl.pathname;
  const autorise = session.role === "general" || chemin === "/admin" || ROUTES_AGENT_SAV.some((r) => chemin.startsWith(r));
  return autorise ? NextResponse.next() : NextResponse.redirect(new URL("/admin", request.url));
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
