// Server AI untuk Ruang Gelar Perkara (Vercel Serverless Function).
// Variabel lingkungan yang wajib diisi di Vercel:
//   ANTHROPIC_API_KEY  - kunci API Claude (dari platform.claude.com)
//   KODE_AKSES         - kode rahasia yang diketik peserta di "Pengaturan AI"
// Opsional:
//   ALLOWED_ORIGINS    - daftar asal web yang boleh memanggil, dipisah koma
//                        (bawaan: https://albert2k19.github.io)
import Anthropic from "@anthropic-ai/sdk";
import { guard } from "./_lib.js";

let client; // dibuat saat pertama dipakai; membaca ANTHROPIC_API_KEY
const MAX_PROMPT = 200_000; // karakter

export default async function handler(req, res) {
  if (!guard(req, res, ["POST"])) return;
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ code: "server_config", message: "Server belum diatur: isi ANTHROPIC_API_KEY." });
  }

  const prompt = req.body?.prompt;
  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ code: "invalid_request", message: "Prompt kosong." });
  }
  if (prompt.length > MAX_PROMPT) {
    return res.status(413).json({ code: "prompt_too_large", message: "Data perkara terlalu panjang." });
  }

  try {
    client ??= new Anthropic();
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
