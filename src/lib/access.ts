import { timingSafeEqual } from "crypto";
import type { Role } from "@/generated/prisma/client";

export const STAFF_ROLES: Role[] = ["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"];

export function isStaff(role: Role | undefined): boolean {
  return !!role && STAFF_ROLES.includes(role);
}

/** Who may create which staff account. Only a super admin can create another one. */
export function canCreateRole(actor: Role | undefined, target: Role): boolean {
  if (actor === "SUPER_ADMIN") return STAFF_ROLES.includes(target);
  if (actor === "SCHOOL_ADMIN") return target === "SCHOOL_ADMIN" || target === "ACCOUNTANT";
  return false;
}

/**
 * Cron routes are called by a scheduler, not a signed-in user, so they carry
 * `Authorization: Bearer $CRON_SECRET`. Refuses everything if the secret is unset.
 */
export function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export const MAX_SLIP_BYTES = 8 * 1024 * 1024;

const SLIP_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Extension for an accepted slip type, or null. The client's filename is never used. */
export function slipExtension(mimeType: string): string | null {
  return SLIP_EXTENSIONS[mimeType] ?? null;
}
