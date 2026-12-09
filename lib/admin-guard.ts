import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, verifyAdminToken } from "./security";

export async function isAdmin() {
  return verifyAdminToken((await cookies()).get(ADMIN_COOKIE)?.value);
}

/** Defense in depth: server actions re-check the session (not only middleware). */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
