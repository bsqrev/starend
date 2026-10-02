import "server-only";
import { headers } from "next/headers";
import { auditSummary, type AuditAction } from "./audit";
import { log } from "./log";
import { prisma } from "./prisma";
import { requestIp } from "./rate-limit";

type Actor = { id: string; email: string };
type Target = { type?: string; id?: string; summary?: string | null };

/**
 * Records one thing an admin did. Called after the action has succeeded. A failure to write the
 * record is logged as an error but never undoes or blocks the action itself: the structured log
 * line below is then the fallback evidence.
 */
export async function audit(actor: Actor, action: AuditAction, target: Target = {}, ipAddress?: string | null) {
  try {
    const resolvedIp = ipAddress ?? (await currentIp());
    await prisma.auditLog.create({
      data: {
        actorId: actor.id,
        actorEmail: actor.email,
        action,
        targetType: target.type ?? null,
        targetId: target.id ?? null,
        summary: auditSummary(target.summary),
        ipAddress: resolvedIp,
      },
    });
  } catch (error) {
    log.error("audit.write_failed", { action, actorId: actor.id, targetId: target.id, error });
  }
}

async function currentIp(): Promise<string | null> {
  try {
    const ip = requestIp(await headers());
    return ip === "unknown" ? null : ip;
  } catch {
    return null; // outside a request (a script, a test)
  }
}
