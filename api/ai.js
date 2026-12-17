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
const MAX_IMAGES = 20;
const IMG_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export default async function handler(req, res) {
  if (!guard(req, res, ["POST"])) return;
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ code: "server_config", message: "Server belum diatur: isi ANTHROPIC_API_KEY." });
  }

  // Bentuk permintaan: { prompt } atau { messages:[{role,content}] } ; effort opsional "low";
  // images opsional (halaman berkas hasil scan). Batas badan permintaan Vercel ±4,5 MB.
  const body = req.body || {};
  let messages;
  if (Array.isArray(body.messages)) {
    messages = [];
    for (const m of body.messages) {
      const role = m?.role === "assistant" ? "assistant" : "user";
      const content = typeof m?.content === "string" ? m.content : "";
      if (!content.trim()) continue;
      const last = messages.at(-1);
      if (last && last.role === role) last.content += "\n\n" + content; // gabung giliran beruntun
      else messages.push({ role, content });
    }
    while (messages.length && messages[0].role !== "user") messages.shift();
    if (!messages.length || messages.at(-1).role !== "user") {
      return res.status(400).json({ code: "invalid_request", message: "Percakapan harus diawali dan diakhiri pesan pengguna." });
    }
  } else if (typeof body.prompt === "string" && body.prompt.trim()) {
    messages = [{ role: "user", content: body.prompt }];
  } else {
    return res.status(400).json({ code: "invalid_request", message: "Prompt kosong." });
  }
  if (messages.reduce((n, m) => n + m.content.length, 0) > MAX_PROMPT) {
    return res.status(413).json({ code: "prompt_too_large", message: "Data perkara terlalu panjang." });
  }
  const effort = body.effort === "low" ? "low" : "medium";

  // Gambar halaman berkas (scan/foto) opsional: images:[{media_type,data(base64)}], dilampirkan ke pesan terakhir.
  if (body.images !== undefined) {
    const imgs = Array.isArray(body.images) ? body.images : [];
    if (imgs.length > MAX_IMAGES) {
      return res.status(413).json({ code: "prompt_too_large", message: "Terlalu banyak gambar dalam satu permintaan." });
    }
    const blocks = [];
    for (const im of imgs) {
      if (!IMG_TYPES.has(im?.media_type) || typeof im?.data !== "string" || !/^[A-Za-z0-9+/=]+$/.test(im.data)) {
        return res.status(400).json({ code: "invalid_request", message: "Format gambar tidak didukung." });
      }
      blocks.push({ type: "image", source: { type: "base64", media_type: im.media_type, data: im.data } });
    }
    if (blocks.length) {
      const last = messages.at(-1);
      last.content = [...blocks, { type: "text", text: last.content }];
    }
  }

  try {
    client ??= new Anthropic();
    const stream = client.beta.messages.stream({
      model: "claude-opus-5-5",
      max_tokens: 32000,
      thinking: { type: "adaptive" },
      output_config: { effort },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages,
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
