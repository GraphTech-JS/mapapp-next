import { NextResponse } from "next/server";
import { site } from "@/config/site";
import { sendTelegramMessage } from "@/lib/telegram/send";

const recent = new Map<string, number[]>();

export type Lead = {
  type: "complex" | "listing" | "business" | "question";
  name: string;
  contact: string;
  complex?: string;
  address?: string;
  role?: string;
  business?: string;
  message?: string;
  latitude?: number;
  longitude?: number;
  locale: "uk" | "en";
};

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function coord(v: unknown, limit: number) {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) && Math.abs(n) <= limit ? Math.round(n * 1e6) / 1e6 : undefined;
}

export type Contact = { value: string; html: string };

export function parseContact(raw: string): Contact | null {
  const digits = raw.replace(/\D/g, "");
  if (/^\+?[0-9\s\-()]+$/.test(raw) && digits.length >= 10 && digits.length <= 15)
    return { value: raw, html: `<b>Телефон:</b> ${esc(raw)}` };
  const username = raw.replace(/^(https?:\/\/)?t\.me\//i, "").replace(/^@/, "");
  if (/^[A-Za-z0-9_]{5,32}$/.test(username))
    return { value: `@${username}`, html: `<b>Telegram:</b> <a href="https://t.me/${username}">@${username}</a>` };
  return null;
}

export async function readForm(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}

export function rateLimited(req: Request, max = 5, windowMs = 10 * 60_000) {
  const ip = clientIp(req) || "unknown";
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length > max;
}

const MIN_FILL_MS = 3000;
// Russian (+7 9xx / 8 9xx) and Belarusian (+375) mobiles: every spam lead so far came from these.
const BLOCKED_PHONE = /(?:^|\D)(?:\+?7|8)[\s\-()]*9\d{2}(?:[\s\-()]*\d){7}(?!\d)|\+?375(?:[\s\-()]*\d){9}(?!\d)/;

// Silent spam check: returns a reason when the lead should be dropped without notifying anyone.
// The bot still gets {ok:true}, so it has no signal to adapt to.
export function spamReason(req: Request, body: Record<string, unknown>, texts: string[]): string | null {
  if (str(body.website, 200)) return "honeypot";
  const elapsed = Number(body.elapsed);
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) return "too-fast";
  if (!sameSite(req)) return "origin";
  if (BLOCKED_PHONE.test(texts.join(" "))) return "ru-by-phone";
  return null;
}

const bare = (h: string) => h.toLowerCase().replace(/^www\./, "");

// Browsers always send Origin on a fetch POST; scripts hitting the API directly usually don't.
function sameSite(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  let host: string;
  try {
    host = bare(new URL(origin).host);
  } catch {
    return false;
  }
  const allowed = [req.headers.get("x-forwarded-host"), req.headers.get("host"), new URL(site.url).host];
  return allowed.some((h) => h && bare(h.split(",")[0].trim()) === host);
}

export function dropSpam(reason: string) {
  console.warn("site-leads: dropped spam", reason);
  return NextResponse.json({ ok: true });
}

const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "";

async function saveToAdmin(lead: Lead, ip: string): Promise<boolean | null> {
  const api = process.env.QMAP_API_URL;
  if (!api) return null;
  const body = Object.fromEntries(Object.entries(lead).filter(([, v]) => v !== "" && v !== undefined));
  try {
    const res = await fetch(`${api.replace(/\/$/, "")}/v1/site-leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(ip ? { "x-forwarded-for": ip } : {}) },
      body: JSON.stringify(body),
    });
    if (!res.ok) console.error("site-leads: admin API error", res.status, await res.text());
    return res.ok;
  } catch (error) {
    console.error("site-leads: admin API unreachable", error);
    return false;
  }
}

export async function deliverLead(req: Request, lead: Lead, telegramText: string) {
  const [admin, telegram] = await Promise.all([saveToAdmin(lead, clientIp(req)), sendTelegramMessage(telegramText)]);
  if (admin === null && telegram === null) {
    console.error("site-leads: neither QMAP_API_URL nor Telegram is configured");
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  const ok = admin === true || telegram === true;
  if (!ok) console.error("site-leads: delivery failed", { admin, telegram });
  return NextResponse.json({ ok }, { status: ok ? 200 : 502 });
}
