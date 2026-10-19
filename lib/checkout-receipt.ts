import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const RECEIPT_COOKIE = "nepal_bazaar_receipt";
export const RECEIPT_MAX_AGE = 60 * 60 * 24 * 7;

function sign(body: string) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Server checkout credentials are missing.");
  return createHmac("sha256", secret).update(`cod-receipt-v1:${body}`).digest("base64url");
}

export function createReceipt(orderId: string) {
  const body = `${orderId}.${Math.floor(Date.now() / 1000) + RECEIPT_MAX_AGE}`;
  return `${body}.${sign(body)}`;
}

export function canReadReceipt(orderId: string, token: string | undefined) {
  if (!token || token.length > 160) return false;
  const [id, expires, signature, extra] = token.split(".");
  if (id !== orderId || extra || !signature || !/^\d{10,12}$/.test(expires) || Number(expires) <= Date.now() / 1000) return false;
  const expected = Buffer.from(sign(`${id}.${expires}`));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
