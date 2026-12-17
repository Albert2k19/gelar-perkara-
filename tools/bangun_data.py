"""Membangun data/*.json (teks pasal) untuk Ruang Gelar Perkara.

Sumber (transkripsi tidak resmi dari naskah resmi; verifikasi bila menyangkut hal penting):
- KUHP baru & lama: https://github.com/banding-kuhp/banding-kuhp (data/kuhp-baru.json, data/kuhp-lama.json)
- KUHAP 2025:       https://github.com/bangaiptop/kuhap_kuhp (official/kuhap-uu-no-20-tahun-2025.md)

Pemakaian: python3 tools/bangun_data.py FOLDER_BANDING_KUHP FOLDER_KUHAP_KUHP
"""
import json, re, sys, pathlib

banding, kuhapdir = map(pathlib.Path, sys.argv[1:3])
out = pathlib.Path(__file__).resolve().parent.parent / "data"
out.mkdir(exist_ok=True)

ROMAWI = re.compile(r"^[IVXLC]+$")

def bab(x):
    b = str(x.get("bab") or "").strip()
    j = (x.get("judul_bab") or "").strip()
    return (f"Bab {b} – {j}" if b else j).strip(" –")

def tulis(nama, rows):
    p = out / nama
    p.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")))
    print(f"{nama}: {len(rows)} pasal, {p.stat().st_size // 1024} KB")

# ---------- KUHP baru & lama ----------
for src, dst in [("kuhp-baru.json", "kuhp-baru.json"), ("kuhp-lama.json", "kuhp-lama.json")]:
    rows = []
    for x in json.loads((banding / "data" / src).read_text()):
        teks = [t.strip() for t in (x.get("teks") or []) if t and t.strip()]
        if not teks:
            continue
        r = {"n": str(x["nomor"]), "k": x.get("buku"), "b": bab(x), "t": "\n".join(teks)}
        pj = [t.strip() for t in (x.get("penjelasan") or []) if t and t.strip()]
        if pj and not re.fullmatch(r"(Cukup jelas\.?\s*)+", " ".join(pj)):
            r["p"] = "\n".join(pj)
        if x.get("perubahan"):
            r["u"] = 1  # diubah/ditambah oleh UU 1/2026
        rows.append(r)
    tulis(dst, rows)

# ---------- KUHAP 2025 ----------
md = (kuhapdir / "official" / "kuhap-uu-no-20-tahun-2025.md").read_text()
batang, penjelasan = md.split("## Penjelasan / Official Explanation", 1)
batang = batang.split("Disahkan di", 1)[0]

SAMPAH_BARIS = re.compile(r"^(\d{1,3}|-\s*\d+\s*-|BLIK IN|PRESIDEN|REPUBLIK INDONESIA,?|PRESIDEN REPUBLIK INDONESIA,?|ttd\.?|SK No.*)$")
SAMPAH_EKOR = re.compile(r"(?:(?<=[.;:,])\s+\S*[a-z][A-Z]\S*|\s+\S*(?:EtrN|FITil|IJTE)\S*|\s+Bagian)$")

def bersih(lines):
    keep = []
    for ln in lines:
        s = ln.strip()
        if not s or SAMPAH_BARIS.match(s):
            continue
        s = SAMPAH_EKOR.sub("", s)
        keep.append(s)
    return keep

def urai(teks, dengan_bab):
    hasil, bab_now, judul_next = {}, "", False
    cur, buf = None, []
    def simpan():
        if cur and buf:
            hasil.setdefault(cur, {"b": bab_now, "t": bersih(buf)})
    for ln in teks.splitlines():
        m = re.match(r"^#{6}\s*Pasal\s+(\d+[A-Z]?)\s*$", ln)
        if m:
            simpan(); cur, buf = m.group(1), []
            continue
        m = re.match(r"^###\s*BAB\s+([IVXLC]+)\s*$", ln)
        if m and dengan_bab:
            simpan(); cur, buf = None, []
            bab_now, judul_next = f"Bab {m.group(1)}", True
            continue
        if ln.startswith("#"):
            simpan(); cur, buf = None, []
            continue
        if judul_next and ln.strip():
            bab_now += " – " + ln.strip().title()
            judul_next = False
            continue
        if cur:
            buf.append(ln)
    simpan()
    return hasil

pasal = urai(batang, True)
pj = urai(penjelasan, False)
rows = []
for n, v in pasal.items():
    if not v["t"]:
        continue
    r = {"n": n, "b": v["b"], "t": "\n".join(v["t"])}
    p = " ".join(pj.get(n, {}).get("t", []))
    if p and not re.fullmatch(r"(Cukup jelas\.?\s*)+", p):
        r["p"] = "\n".join(pj[n]["t"])
    rows.append(r)
tulis("kuhap-2025.json", rows)
