// Pemeriksaan bersama untuk semua endpoint: asal web (CORS) dan kode akses.
import { createHash, timingSafeEqual } from "node:crypto";

const ORIGINS = (process.env.ALLOWED_ORIGINS || "https://albert2k19.github.io")
  .split(",").map((s) => s.trim()).filter(Boolean);
const hash = (s) => createHash("sha256").update(String(s)).digest();

// Mengembalikan true bila permintaan boleh dilanjutkan; bila tidak, respons sudah dikirim.
export function guard(req, res, methods) {
  const origin = req.headers.origin || "";
  const sameHost = origin && req.headers.host && origin === `https://${req.headers.host}`;
  const allowed = !origin || sameHost || ORIGINS.includes(origin);
  if (origin && allowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", [...methods, "OPTIONS"].join(", "));
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Kode-Akses");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") { res.status(204).end(); return false; }
  if (!methods.includes(req.method)) { res.status(405).json({ code: "method", message: "Metode tidak didukung." }); return false; }
  if (!allowed) { res.status(403).json({ code: "origin", message: "Asal web tidak diizinkan." }); return false; }
  const kode = process.env.KODE_AKSES;
  if (!kode) { res.status(500).json({ code: "server_config", message: "Server belum diatur: isi KODE_AKSES." }); return false; }
  if (!timingSafeEqual(hash(req.headers["x-kode-akses"] || ""), hash(kode))) {
    res.status(401).json({ code: "bad_code", message: "Kode akses salah." }); return false;
  }
  return true;
}
