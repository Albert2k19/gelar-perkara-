// Penyimpanan bersama perkara (Upstash Redis).
// Variabel lingkungan: diisi otomatis oleh integrasi Upstash di Vercel
// (UPSTASH_REDIS_REST_URL/TOKEN atau KV_REST_API_URL/TOKEN), plus KODE_AKSES.
//
// GET    /api/perkara[?rev=N]        -> { rev, items:[{v,data}] } atau { rev, unchanged:true }
// PUT    /api/perkara  {data,version} -> { v }  (409 { code:"conflict", v } bila sudah diubah orang lain)
// DELETE /api/perkara?id=ID          -> { ok:true }
import { Redis } from "@upstash/redis";
import { guard } from "./_lib.js";

const HASH = "gp:perkara";
const REV = "gp:rev";
const MAX_BYTES = 900_000;
const ID = /^[\w-]{1,80}$/;

// Tulis hanya bila versi yang dikirim sama dengan versi tersimpan (mencegah saling timpa).
const SAVE = `
local cur = redis.call('HGET', KEYS[1], ARGV[1])
local v = 0
if cur then v = tonumber(string.match(cur, '^{"v":(%d+)')) or 0 end
if tonumber(ARGV[2]) ~= v then return {0, tostring(v), cur and 1 or 0} end
local nv = v + 1
redis.call('HSET', KEYS[1], ARGV[1], '{"v":' .. nv .. ',"data":' .. ARGV[3] .. '}')
redis.call('INCR', KEYS[2])
return {1, tostring(nv), 1}`;

let redis;
function db() {
  redis ??= Redis.fromEnv({ automaticDeserialization: false });
  return redis;
}

export default async function handler(req, res) {
  if (!guard(req, res, ["GET", "PUT", "DELETE"])) return;
  try {
    const r = db();
    if (req.method === "GET") {
      const rev = String((await r.get(REV)) ?? "0");
      if (req.query.rev !== undefined && String(req.query.rev) === rev) {
        return res.status(200).json({ rev, unchanged: true });
      }
      const all = (await r.hgetall(HASH)) || {};
      const items = [];
      for (const raw of Object.values(all)) {
        try { items.push(typeof raw === "string" ? JSON.parse(raw) : raw); } catch {}
      }
      return res.status(200).json({ rev, items });
    }

    if (req.method === "PUT") {
      const { data, version } = req.body || {};
      if (!data || typeof data !== "object" || !ID.test(String(data.id || ""))) {
        return res.status(400).json({ code: "invalid_request", message: "Data perkara tidak sah." });
      }
      const json = JSON.stringify(data);
      if (Buffer.byteLength(json) > MAX_BYTES) {
        return res.status(413).json({ code: "too_large", message: "Data perkara terlalu besar." });
      }
      const [ok, v, exists] = await r.eval(SAVE, [HASH, REV], [data.id, String(Number(version) || 0), json]);
      if (Number(ok) !== 1) {
        return res.status(409).json({ code: "conflict", v: Number(v), exists: Number(exists) === 1 });
      }
      return res.status(200).json({ v: Number(v) });
    }

    // DELETE
    const id = String(req.query.id || "");
    if (!ID.test(id)) return res.status(400).json({ code: "invalid_request", message: "ID tidak sah." });
    await r.hdel(HASH, id);
    await r.incr(REV);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    const cfg = /UPSTASH|KV_REST|url|token/i.test(String(err?.message));
    return res.status(500).json({
      code: cfg ? "db_config" : "db_error",
      message: cfg ? "Database belum terhubung ke server." : "Galat database.",
    });
  }
}
