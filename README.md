# Ruang Gelar Perkara

Web untuk memimpin gelar perkara dalam satu layar bersama:

- **Ikhtisar kasus**: identitas perkara, para pihak, kronologi, saksi dan barang bukti.
- **Pasal disangkakan**: pustaka pasal ringkas (KUHP lama + padanan UU 1/2023, UU Narkotika, PKDRT, LLAJ, Tipikor), pasal manual, saran pasal dari AI, dan penilaian tiap unsur (terpenuhi / perlu pendalaman / belum terpenuhi).
- **Rekomendasi AI**: langkah penyidikan berurutan beserta dasar hukum, penilaian unsur, kecukupan alat bukti, opsi keputusan dan risiko, serta kotak tanya-jawab.
- **Notulen & keputusan**: peserta, pendapat peserta, keputusan gelar dan rencana tindak lanjut.
- **Riwayat gelar**: setiap hasil gelar tersimpan; tombol **Gelar ulang** membuka sesi baru dengan data gelar sebelumnya.
- **Mode layar ruangan**: tampilan layar penuh berhuruf besar untuk proyektor.

## Menjalankan

Seluruh aplikasi ada di satu berkas `index.html`.

- **Di claude.ai (versi lengkap):** halaman ini dibuat sebagai artifact Claude. Di sana penyimpanan bersama (semua peserta melihat data yang sama) dan fitur AI aktif.
- **Dibuka langsung / di-hosting sendiri** (mis. GitHub Pages): halaman tetap berjalan, tetapi data hanya tersimpan di browser yang membukanya (localStorage) dan fitur AI tidak tersedia. Untuk AI dan penyimpanan bersama di luar claude.ai diperlukan backend sendiri (mis. API Claude + basis data).

## Catatan

- Rekomendasi AI adalah bahan pertimbangan; keputusan tetap pada forum gelar dan penyidik.
- Pustaka pasal adalah rujukan cepat. KUHP UU 1/2023 berlaku sejak 2 Januari 2026 — tentukan aturan yang berlaku menurut waktu kejadian dan cocokkan selalu dengan naskah resmi.
- Data penyidikan bersifat sensitif; jangan simpan data perkara nyata di repositori publik.
