import { connectDatabase } from "@/lib/db";
import { LoginAttempt } from "@/lib/models";

export const ATTEMPT_LIMIT = 10;
export const ATTEMPT_MINUTES = 15;

/**
 * Counts a try before the password is looked at, so many tries at once cannot all slip through.
 * Returns how many minutes to wait when this address has used up its tries.
 * Stored in the database because each server instance has its own memory.
 */
export async function countAttempt(ip: string, now = Date.now()) {
  await connectDatabase();
  await LoginAttempt.init(); // one row per address
  // MongoDB clears expired rows only about once a minute.
  await LoginAttempt.deleteOne({ ip, expires: { $lte: new Date(now) } });
  const row = await LoginAttempt.findOneAndUpdate(
    { ip },
    { $inc: { count: 1 }, $setOnInsert: { expires: new Date(now + ATTEMPT_MINUTES * 60_000) } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  if (row && row.count > ATTEMPT_LIMIT) return Math.ceil((+row.expires - now) / 60_000);
}

export async function forgetAttempts(ip: string) {
  await LoginAttempt.deleteOne({ ip });
}
