// Server AI untuk Ruang Gelar Perkara (Vercel Serverless Function).
// Variabel lingkungan yang wajib diisi di Vercel:
//   ANTHROPIC_API_KEY  - kunci API Claude (dari platform.claude.com)
//   KODE_AKSES         - kode rahasia yang diketik peserta di "Pengaturan AI"
// Opsional:
//   ALLOWED_ORIGINS    - daftar asal web yang boleh memanggil, dipisah koma
//                        (bawaan: https://albert2k19.github.io)
import Anthropic from "@anthropic-ai/sdk";
import { createHash, timingSafeEqual } from "node:crypto";

const client = new Anthropic(); // membaca ANTHROPIC_API_KEY
const ORIGINS = (process.env.ALLOWED_ORIGINS || "https://albert2k19.github.io")
  .split(",").map((s) => s.trim()).filter(Boolean);
const MAX_PROMPT = 200_000; // karakter

const hash = (s) => createHash("sha256").update(String(s)).digest();
const sameCode = (a, b) => timingSafeEqual(hash(a), hash(b));

export default async function handler(req, res) {
  const origin = req.headers.origin || "";
  const sameHost = origin && req.headers.host && origin === `https://${req.headers.host}`;
  const allowed = !origin || sameHost || ORIGINS.includes(origin);
  if (origin && allowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Kode-Akses");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ code: "method", message: "Gunakan POST." });
  if (!allowed) return res.status(403).json({ code: "origin", message: "Asal web tidak diizinkan." });

  const kode = process.env.KODE_AKSES;
  if (!kode || !process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ code: "server_config", message: "Server belum diatur: isi ANTHROPIC_API_KEY dan KODE_AKSES." });
  }
  if (!sameCode(req.headers["x-kode-akses"] || "", kode)) {
    return res.status(401).json({ code: "bad_code", message: "Kode akses salah." });
  }

  const prompt = req.body?.prompt;
  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ code: "invalid_request", message: "Prompt kosong." });
  }
  if (prompt.length > MAX_PROMPT) {
    return res.status(413).json({ code: "prompt_too_large", message: "Data perkara terlalu panjang." });
  }

  try {
    const stream = client.beta.messages.stream({
      model: "claude-opus-5-5",
      max_tokens: 32000,
      thinking: { type: "adaptive" },
      output_config: { effort: "medium" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{ role: "user", content: prompt }],
    });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === "refusal") {
      return res.status(422).json({ code: "refused", message: "AI menolak permintaan ini." });
    }
    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    if (!text.trim()) return res.status(502).json({ code: "empty_completion", message: "AI tidak memberi jawaban." });
    return res.status(200).json({ text, truncated: msg.stop_reason === "max_tokens" });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return res.status(429).json({ code: "rate_limited", message: "Batas pemakaian API tercapai." });
    } else if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      console.error("Kunci API ditolak:", err.message);
      return res.status(500).json({ code: "server_key", message: "Kunci API di server tidak valid." });
    } else if (err instanceof Anthropic.APIError) {
      console.error("Galat API:", err.status, err.message);
      return res.status(502).json({ code: "upstream_error", message: "Layanan AI sedang bermasalah." });
    }
    console.error(err);
    return res.status(500).json({ code: "upstream_error", message: "Galat server." });
  }
}
