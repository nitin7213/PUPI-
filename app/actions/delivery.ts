"use server";

import { site } from "@/site.config";
import { getSettings } from "@/lib/settings/server";

export type DeliveryResult =
  | {
      ok: true;
      /** "courier": a live estimate from the courier; "estimate": from site.config.ts */
      source: "courier" | "estimate";
      /** ISO dates (YYYY-MM-DD). from === to when the courier gives one date. */
      from: string;
      to: string;
      cod?: boolean;
    }
  | { ok: false; error: string };

const PINCODE = /^[1-9][0-9]{5}$/;

/* ---------- dates, in India time ---------- */

function todayInIndia(): Date {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return new Date(`${parts}T00:00:00Z`);
}

function addWorkingDays(date: Date, days: number, skipSundays: boolean) {
  const d = new Date(date);
  let added = 0;
  while (added < days) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (skipSundays && d.getUTCDay() === 0) continue;
    added++;
  }
  return d;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/* ---------- Shiprocket (optional) ---------- */

const SR = "https://apiv2.shiprocket.in/v1/external";
let token: { value: string; expires: number } | null = null;

async function shiprocketToken() {
  if (token && token.expires > Date.now()) return token.value;
  const res = await fetch(`${SR}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.SHIPROCKET_EMAIL, password: process.env.SHIPROCKET_PASSWORD }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Shiprocket login ${res.status}`);
  const json = (await res.json()) as { token?: string };
  if (!json.token) throw new Error("Shiprocket login returned no token");
  token = { value: json.token, expires: Date.now() + 8 * 24 * 3600 * 1000 }; // tokens last 10 days
  return token.value;
}

type Courier = { etd?: string; estimated_delivery_days?: string | number; cod?: number };

async function shiprocketEstimate(pincode: string): Promise<DeliveryResult> {
  const params = new URLSearchParams({
    pickup_postcode: process.env.SHIPROCKET_PICKUP_PINCODE!,
    delivery_postcode: pincode,
    weight: process.env.SHIPROCKET_PACK_WEIGHT_KG || "0.1",
    cod: "0",
  });
  const res = await fetch(`${SR}/courier/serviceability/?${params}`, {
    headers: { Authorization: `Bearer ${await shiprocketToken()}` },
    cache: "no-store",
  });
  if (res.status === 404) return { ok: false, error: "We don't deliver to this pincode yet." };
  if (!res.ok) throw new Error(`Shiprocket serviceability ${res.status}`);
  const json = (await res.json()) as { data?: { available_courier_companies?: Courier[] } };
  const couriers = json.data?.available_courier_companies ?? [];
  if (!couriers.length) return { ok: false, error: "We don't deliver to this pincode yet." };

  // Earliest estimated date across the couriers on offer.
  const dates = couriers
    .map((c) => (c.etd ? new Date(`${c.etd} UTC`) : null))
    .filter((d): d is Date => d !== null && !Number.isNaN(d.getTime()))
    .sort((a, b) => a.getTime() - b.getTime());
  const fallbackDays = Math.min(...couriers.map((c) => Number(c.estimated_delivery_days) || 99));
  const best = dates[0] ?? (fallbackDays < 99 ? addWorkingDays(todayInIndia(), fallbackDays, false) : null);
  if (!best) throw new Error("Shiprocket returned no dates");
  return { ok: true, source: "courier", from: iso(best), to: iso(best), cod: couriers.some((c) => c.cod === 1) };
}

/* ---------- public ---------- */

export async function checkDelivery(rawPincode: string): Promise<DeliveryResult> {
  await getSettings(); // live delivery times
  const pincode = String(rawPincode ?? "").replace(/\s/g, "");
  if (!PINCODE.test(pincode)) return { ok: false, error: "Enter a 6-digit pincode." };

  const live = process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD && process.env.SHIPROCKET_PICKUP_PINCODE;
  if (live) {
    try {
      return await shiprocketEstimate(pincode);
    } catch (e) {
      console.error("[delivery] courier lookup failed, using estimate:", e);
    }
  }

  const { dispatchDays, transitDays, skipSundays } = site.delivery;
  const shipped = addWorkingDays(todayInIndia(), dispatchDays, skipSundays);
  return {
    ok: true,
    source: "estimate",
    from: iso(addWorkingDays(shipped, transitDays[0], skipSundays)),
    to: iso(addWorkingDays(shipped, transitDays[1], skipSundays)),
  };
}
