# Ruang Gelar Perkara

Web untuk memimpin gelar perkara dalam satu layar bersama:

- **Ikhtisar kasus**: identitas perkara, para pihak, kronologi, saksi dan barang bukti.
- **Pustaka KUHP & KUHAP**: naskah lengkap KUHP baru (UU 1/2023 jo. UU 1/2026, 625 pasal), KUHP lama (WvS, 588 pasal) dan KUHAP baru (UU 20/2025, 369 pasal), bisa dicari per kata atau nomor pasal dan ditambahkan ke pasal disangkakan.
- **Pasal disangkakan**: saran pasal dari AI yang dipilih dari naskah pustaka (bukan dari ingatan AI), tombol **Uraikan unsur** untuk memecah pasal menjadi unsur, dan penilaian tiap unsur (terpenuhi / perlu pendalaman / belum terpenuhi).
- **Rekomendasi AI**: langkah penyidikan berurutan dengan dasar hukum KUHAP 2025, penilaian unsur, kecukupan alat bukti, opsi keputusan dan risiko.
- **Berkas perkara (tab Rekomendasi AI)**: unggah berkas lengkap — PDF (termasuk hasil scan), foto halaman, DOCX, atau TXT. AI membaca setiap halaman dan mencatat isi per dokumen (LP, BAP, surat perintah, berita acara, visum, dll.), lalu **Analisa berkas dengan AI** menguji fakta terhadap unsur pasal, menilai alat bukti, menemukan keterangan yang tidak konsisten, kekurangan berkas, saran langkah, dan pertanyaan pendalaman. Hasilnya bisa mengisi ikhtisar kasus, penilaian unsur, dan tindak lanjut. File asli tidak disimpan; hanya catatan hasil baca AI yang tersimpan di perkara, dan catatan itu ikut dibaca oleh Rekomendasi AI serta Asisten AI rapat.
- **Asisten AI rapat**: panel percakapan yang ikut "hadir" dalam gelar. Peserta bertanya tentang perkara yang sedang dibuka (atau memakai pertanyaan cepat: analisa kasus, langkah berikutnya, kelemahan pembuktian, dsb.). Jawaban bisa dimasukkan ke notulen sebagai pendapat "Asisten AI", dan percakapan ikut tersimpan di riwayat gelar.
- **Notulen & keputusan**: peserta, pendapat peserta, keputusan gelar dan rencana tindak lanjut.
- **Riwayat gelar**: setiap hasil gelar tersimpan; tombol **Gelar ulang** membuka sesi baru dengan data gelar sebelumnya.
- **Mode layar ruangan**: tampilan layar penuh berhuruf besar untuk proyektor.

## Menjalankan

- **Di claude.ai:** halaman ini juga tersedia sebagai artifact Claude, dengan AI dan penyimpanan bersama bawaan.
- **Di GitHub Pages:** `https://albert2k19.github.io/gelar-perkara-/`. Setelah server dipasang (lihat di bawah) dan diisi lewat tombol **Pengaturan server**, fitur AI aktif dan data perkara tersimpan bersama sehingga semua peserta melihat perkara yang sama. Tanpa server, data hanya tersimpan di browser masing-masing.

## Memasang server (Vercel)

Server terdiri dari dua bagian:
- `api/ai.js`: meneruskan permintaan AI dari web ke API Claude, sehingga kunci API tidak pernah sampai ke browser.
- `api/perkara.js`: menyimpan perkara di database Upstash Redis agar bisa dilihat bersama. Web memeriksa perubahan setiap 8 detik. Bila dua orang menyimpan perkara yang sama hampir bersamaan, orang kedua ditanya apakah ingin menimpa atau memuat versi terbaru.

1. **Buat kunci API Claude** di https://platform.claude.com (menu *API Keys*). Pemakaian API ditagih per pemakaian dan terpisah dari langganan claude.ai.
2. **Masuk ke https://vercel.com** dengan akun GitHub, lalu klik **Add New → Project** dan pilih repo `gelar-perkara-`. Pengaturan build dibiarkan bawaan.
3. Sebelum **Deploy**, buka **Environment Variables** dan isi:
   | Nama | Isi |
   |---|---|
   | `ANTHROPIC_API_KEY` | kunci API dari langkah 1 |
   | `KODE_AKSES` | kode rahasia buatan Anda, dibagikan hanya kepada peserta gelar |
   | `ALLOWED_ORIGINS` | *(opsional)* asal web yang boleh memakai server, bawaan `https://albert2k19.github.io` |
4. Klik **Deploy**. Alamat server menjadi `https://NAMA-PROYEK.vercel.app`.
5. **Pasang database:** di proyek Vercel, buka tab **Storage → Create Database** (atau **Marketplace**), pilih **Upstash → Redis**, beri nama, pilih wilayah terdekat (mis. Singapura), lalu **Connect** ke proyek ini. Vercel otomatis mengisi variabel koneksinya. Setelah itu buka **Deployments → ⋯ → Redeploy** agar server membaca variabel baru.
6. Buka web di GitHub Pages, klik **Pengaturan server**, lalu isi alamat server (`https://NAMA-PROYEK.vercel.app`) dan kode akses. Pengaturan ini tersimpan di browser tersebut saja, jadi setiap peserta mengisinya sekali di perangkatnya.
7. Bila sebelumnya sudah ada perkara yang tersimpan di browser, muncul tombol **Unggah N perkara dari browser ini** di bawah daftar perkara untuk memindahkannya ke server.

Web juga bisa dibuka langsung di `https://NAMA-PROYEK.vercel.app`. Di sana alamat server terisi otomatis; cukup isi kode akses.

**Keamanan server:** permintaan hanya diterima dari asal web yang diizinkan dan dengan kode akses yang benar. Siapa pun yang memegang kode akses dapat membaca, mengubah dan menghapus semua perkara, jadi bagikan hanya kepada peserta gelar. Ganti `KODE_AKSES` di Vercel (lalu *Redeploy*) bila kode tersebar. Pantau dan batasi biaya di platform.claude.com (*Limits*).

Model yang dipakai: Claude Opus 5.5 (`claude-opus-5-5`), dengan *fallback* otomatis bila permintaan ditolak oleh pengaman model.

## Catatan

- Rekomendasi AI adalah bahan pertimbangan; keputusan tetap pada forum gelar dan penyidik.
- Pustaka pasal adalah transkripsi tidak resmi; cocokkan selalu dengan naskah resmi (peraturan.bpk.go.id). KUHP UU 1/2023 dan KUHAP UU 20/2025 berlaku sejak 2 Januari 2026 — tentukan aturan yang berlaku menurut waktu kejadian. Bila tempus sebelum 2026, AI juga memakai KUHP lama.
- Naskah 14 pasal KUHP lama tidak tersedia di sumber (143, 371, 406–412, 486–488, 499, 535). KUHAP lama (UU 8/1981) dan undang-undang di luar KUHP (Narkotika, Tipikor, ITE, dll.) belum dimuat.
- Isi berkas yang diunggah dikirim ke layanan AI (Anthropic) untuk dibaca. Pastikan penggunaan ini sesuai ketentuan pengamanan data di satuan Anda.
- Pembaca PDF memakai [PDF.js](https://github.com/mozilla/pdf.js) (Apache-2.0) di `vendor/pdfjs`.
- Sumber data: [banding-kuhp](https://github.com/banding-kuhp/banding-kuhp) (MIT) untuk KUHP baru dan lama; [kuhap_kuhp](https://github.com/bangaiptop/kuhap_kuhp) (CC0, dari PDF resmi UU 20/2025) untuk KUHAP. Bangun ulang dengan `python3 tools/bangun_data.py <folder banding-kuhp> <folder kuhap_kuhp>`.
- Data penyidikan bersifat sensitif; jangan simpan data perkara nyata di repositori publik.
