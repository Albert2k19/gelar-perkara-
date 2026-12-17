# Ruang Gelar Perkara

Web untuk memimpin gelar perkara dalam satu layar bersama:

- **Ikhtisar kasus**: identitas perkara, para pihak, kronologi, saksi dan barang bukti.
- **Pasal disangkakan**: pustaka pasal ringkas (KUHP lama + padanan UU 1/2023, UU Narkotika, PKDRT, LLAJ, Tipikor), pasal manual, saran pasal dari AI, dan penilaian tiap unsur (terpenuhi / perlu pendalaman / belum terpenuhi).
- **Rekomendasi AI**: langkah penyidikan berurutan beserta dasar hukum, penilaian unsur, kecukupan alat bukti, opsi keputusan dan risiko, serta kotak tanya-jawab.
- **Notulen & keputusan**: peserta, pendapat peserta, keputusan gelar dan rencana tindak lanjut.
- **Riwayat gelar**: setiap hasil gelar tersimpan; tombol **Gelar ulang** membuka sesi baru dengan data gelar sebelumnya.
- **Mode layar ruangan**: tampilan layar penuh berhuruf besar untuk proyektor.

## Menjalankan

- **Di claude.ai:** halaman ini juga tersedia sebagai artifact Claude, dengan AI dan penyimpanan bersama bawaan.
- **Di GitHub Pages:** `https://albert2k19.github.io/gelar-perkara-/`. Data tersimpan di browser masing-masing pengguna. Fitur AI aktif setelah server AI dipasang (lihat di bawah) dan diisi lewat tombol **Pengaturan AI**.

## Memasang server AI (Vercel)

Server AI ada di `api/ai.js`. Server ini meneruskan permintaan dari web ke API Claude, sehingga kunci API tidak pernah sampai ke browser.

1. **Buat kunci API Claude** di https://platform.claude.com (menu *API Keys*). Pemakaian API ditagih per pemakaian dan terpisah dari langganan claude.ai.
2. **Masuk ke https://vercel.com** dengan akun GitHub, lalu klik **Add New → Project** dan pilih repo `gelar-perkara-`. Pengaturan build dibiarkan bawaan.
3. Sebelum **Deploy**, buka **Environment Variables** dan isi:
   | Nama | Isi |
   |---|---|
   | `ANTHROPIC_API_KEY` | kunci API dari langkah 1 |
   | `KODE_AKSES` | kode rahasia buatan Anda, dibagikan hanya kepada peserta gelar |
   | `ALLOWED_ORIGINS` | *(opsional)* asal web yang boleh memakai server, bawaan `https://albert2k19.github.io` |
4. Klik **Deploy**. Alamat server menjadi `https://NAMA-PROYEK.vercel.app/api/ai`.
5. Buka web di GitHub Pages, klik **Pengaturan AI**, lalu isi alamat server dan kode akses. Pengaturan ini tersimpan di browser tersebut saja.

Web juga bisa dibuka langsung di `https://NAMA-PROYEK.vercel.app`. Di sana alamat server terisi otomatis; cukup isi kode akses.

**Keamanan server:** permintaan hanya diterima dari asal web yang diizinkan dan dengan kode akses yang benar. Ganti `KODE_AKSES` di Vercel (lalu *Redeploy*) bila kode tersebar. Pantau dan batasi biaya di platform.claude.com (*Limits*).

Model yang dipakai: Claude Opus 5.5 (`claude-opus-5-5`), dengan *fallback* otomatis bila permintaan ditolak oleh pengaman model.

## Catatan

- Rekomendasi AI adalah bahan pertimbangan; keputusan tetap pada forum gelar dan penyidik.
- Pustaka pasal adalah rujukan cepat. KUHP UU 1/2023 berlaku sejak 2 Januari 2026 — tentukan aturan yang berlaku menurut waktu kejadian dan cocokkan selalu dengan naskah resmi.
- Data penyidikan bersifat sensitif; jangan simpan data perkara nyata di repositori publik.
