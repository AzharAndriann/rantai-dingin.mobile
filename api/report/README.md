# Integrasi laporan

Halaman `/reports` mengikuti pola dashboard (Axios, TanStack Query, akses pengelola)
dan dapat dibuka dari akses cepat dashboard atau profil.

Respons harian sudah dicocokkan dengan screenshot backend dari pengguna:
`received_kg_today`, `sold_kg_today`, `revenue_rp_today`, `discarded_kg_today`, dan
`temperature_incidents_today`. Field `stock_kg` adalah stok saat ini, bukan stok masuk harian.

Respons periode juga sudah dicocokkan dengan screenshot backend dari pengguna:
`totals` berisi ringkasan periode dan `daily` berisi rincian tanggal. Keduanya memakai
`received_kg`, `sold_kg`, `revenue_rp`, `discarded_kg`, dan `temperature_incidents`.
`current_inventory` tidak dijumlahkan sebagai aktivitas periode.

- `GET /api/reports/daily` memakai tanggal default server; pilihan tanggal memakai `date=YYYY-MM-DD`.
- `GET /api/reports` memakai `from`, `to`, `page`, dan `page_size`.
- Respons harian berbentuk objek dengan `date`, `timezone`, dan `summary`, atau metrik langsung di objek.
- Respons periode memakai `from`, `to`, `timezone`, `totals`, `daily`, `current_inventory`, dan `note`.
- Format alternatif `data` / `reports` dengan `summary` dan `meta` tetap didukung.
- Metadata halaman mengikuti `api/base.ts`: `page`, `page_size`, `total`, `total_page`.
- Metrik yang dipetakan: `stock_in_kg` / `incoming_kg`, `sold_kg` / `sales_kg`,
  `revenue_rp` / `revenue_idr`, `discarded_kg` / `stock_discarded_kg`,
  `temperature_events` / `temperature_incidents` (jumlah kejadian).

Pemetaan disatukan di `validation.ts` agar bisa disesuaikan setelah kontrak backend
tersedia. Field hilang tidak diubah menjadi nol. Respons kosong berupa array kosong
atau seluruh metrik nol menampilkan kondisi tanpa aktivitas. Respons yang tidak
dikenali atau nilai tidak valid menampilkan kesalahan.

Tanggal dikirim tanpa konversi UTC. Zona waktu berasal dari laporan, dengan fallback
ke respons dashboard backend. Tidak ada fallback ke zona waktu perangkat. Seluruh
halaman laporan dimuat sebelum agregasi; data terpotong tanpa halaman lanjutan tetap
diberi peringatan. Pengujian menggunakan fixture lokal yang mengikuti respons pada screenshot pengguna;
request berautentikasi belum dijalankan langsung oleh agen.
