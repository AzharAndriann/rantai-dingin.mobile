# SegarLaut Mobile

Aplikasi Android dan iOS untuk pengawasan rantai dingin koperasi nelayan. Implementasi mengikuti
`setup-doc.md` lokal dan kontrak API backend `../rantai-dingin.be`. Dokumentasi setup lokal tetap
diabaikan Git sesuai konfigurasi awal repositori.

Stack: Expo SDK **58** (Expo **58.1.4**, React Native **0.88.2**), TypeScript, Expo Router,
NativeWind **4.2.7** dengan Tailwind **3.4**,
TanStack Query, Zustand, dan Bun. Konfigurasi Expo ada di `app.config.ts`.

## Menjalankan proyek

Gunakan Bun dan Node.js **22.13+**, **24.3+**, atau **26+** pada jalur rilis genap. Android lokal
memerlukan Android Studio/Android SDK; iOS simulator memerlukan macOS dan Xcode yang kompatibel
dengan SDK 58.

```sh
bun install --frozen-lockfile
cp .env.example .env
```

Sesuaikan `EXPO_PUBLIC_API_URL` di `.env`:

| Perangkat        | Alamat backend lokal                                 |
| ---------------- | ---------------------------------------------------- |
| Emulator Android | `http://10.0.2.2:3000`                               |
| Simulator iOS    | `http://localhost:3000`                              |
| HP fisik         | IP LAN komputer, misalnya `http://192.168.1.10:3000` |

Backend harus aktif dan dapat dijangkau perangkat. Untuk HP fisik, gunakan jaringan yang sama dan
pastikan server menerima koneksi dari jaringan tersebut. Masuk menggunakan akun yang telah dibuat
atau di-seed pada backend; aplikasi tidak menyimpan kredensial demo.

Untuk membuka proyek dengan **Expo Go yang mendukung SDK 58**:

```sh
bun run start --clear
```

Scan QR dari Expo Go dan hubungkan HP serta komputer ke Wi-Fi yang sama. Gunakan IP LAN komputer
untuk backend pada HP fisik. Perintah ini tidak memerlukan build Android/iOS lokal. Jika versi Expo Go
tidak cocok, pilih versi yang sesuai di [halaman Expo Go](https://expo.dev/go?sdkVersion=58).
Push tetap nonaktif saat berjalan di Expo Go.
`bun run start:go --clear` juga tersedia sebagai alias yang secara eksplisit memilih Expo Go.

Jika menggunakan development build, buat dan pasang build lokal terlebih dahulu:

```sh
bun run android
# Atau, di macOS dengan Xcode:
bun run ios
```

Development build dari SDK 57 harus dibuat ulang setelah upgrade ini. Setelah development build
SDK 58 terpasang, jalankan Metro untuk penggunaan harian:

```sh
bun run start:dev --clear
```

Mulai ulang Metro setelah mengubah `.env` atau konfigurasi NativeWind. Expo Go bukan jalur pengujian
push Android; gunakan development build pada HP fisik.

Upgrade mengikuti [panduan Expo SDK 58](https://expo.dev/blog/how-to-upgrade-to-sdk-58) dan
[migrasi Expo Router](https://docs.expo.dev/router/migrate/sdk-57-to-58/).

## Jika anggota tim masih mendapat error Expo Go

Hentikan Metro lama dengan `Ctrl+C` di setiap terminal yang menjalankannya. Dari folder proyek yang
benar, ambil commit terbaru lalu pasang ulang dependency sesuai lockfile:

```sh
git pull --ff-only origin main
bun install --frozen-lockfile
bun run start:go --clear --port 8082
```

Port 8082 membantu menghindari server lama di port 8081. Scan **QR yang baru**; jangan membuka entri
lama dari riwayat Expo Go. HP dan komputer harus berada pada Wi-Fi yang sama.

- URL `exp+segarlaut://...` ditujukan untuk development build. Untuk Expo Go, terminal harus
  menampilkan **Using Expo Go** dan alamat Metro `exp://...`.
- Pesan bahwa proyek menggunakan **SDK 57** berarti manifest yang diterima masih berasal dari
  instalasi/server lama. Setelah pull dan install, cek `bun -p "require('expo/package.json').version"`;
  lockfile saat ini memasang **58.1.4**. Jalankan ulang Metro dari folder tersebut.

`bun run start` kini selalu memilih Expo Go. Development build menggunakan `bun run start:dev`.

## Fitur

- Login, penyimpanan sesi di SecureStore, navigasi terlindungi, penanganan HTTP 401, dan cache terpisah
  untuk setiap sesi.
- Ruang: status aman/waspada/bahaya, pembacaan suhu terbaru, dan grafik riwayat 24 jam untuk manajer.
- Batch: daftar prioritas dan umur simpan, pagination, tambah batch, foto kamera/galeri, unggah melalui
  presigned URL, dan tampilan foto melalui URL baca sementara. Maksimal foto 5 MB.
- Persetujuan: daftar usulan, setujui atau tolak dengan alasan minimal tiga karakter oleh manajer.
- Aktivitas dan Chat agen: tersedia untuk manajer sesuai aturan backend. Chat membutuhkan agen aktif
  di backend (`AGENT_ENABLED` dan kredensial model).
- SSE saat aplikasi aktif, penyambungan ulang, dan pembaruan cache setelah kejadian backend.
- Integrasi Expo Push yang dapat diaktifkan setelah prasyarat backend dan kredensial tersedia.

## Kontrak backend

Respons dan payload mengikuti **snake_case**, termasuk `weight_kg`, `remaining_hours`, dan `impact_rp`.
Suhu terbaru diambil dari `room.readings[0].temp_c`, bukan field `lastTempC` pada contoh setup.

| Kebutuhan            | Endpoint                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------- |
| Login                | `POST /api/auth/login` → `{ token, user: { id, name, role, coop_id } }`                  |
| Ruang                | `GET /api/rooms`                                                                         |
| Grafik               | `GET /api/rooms/:id/readings?take=2000` (default 24 jam)                                 |
| Batch tersimpan      | `GET /api/batches?status=IN_STORAGE&take=50&skip=0`                                      |
| Referensi jenis ikan | `GET /api/batches/species`                                                               |
| Tambah batch         | `POST /api/batches`                                                                      |
| Foto                 | `POST /api/batches/photo-upload`, `PUT` ke URL penyimpanan, `GET /api/batches/:id/photo` |
| Persetujuan          | `GET /api/approvals?status=PENDING&take=50&skip=0`                                       |
| Keputusan            | `POST /api/approvals/:id/approve` atau `/:id/reject`                                     |
| Aktivitas            | `GET /api/activity?take=50&skip=0`                                                       |
| Chat                 | `GET /api/chat?take=50&skip=0`, `POST /api/chat` dengan `{ message }`                    |
| Realtime             | `GET /api/events` menggunakan header Bearer                                              |

Daftar bertahap menyediakan tombol **Muat lebih banyak**. Grafik dibatasi 2.000 pembacaan pertama dan
menampilkan informasi bila masih ada data lain. SSE mengikuti event `temperature`, `notification`,
`batch.created`, `approval.*`, dan `agent.*`; polling 30 detik menjadi cadangan.

## EAS dan push notification

Profil `development` dan `preview` tersedia di `eas.json`. Keduanya menghasilkan APK Android;
profil development memuat dev client. Environment EAS masing-masing menggunakan nama profilnya.

```sh
bunx eas-cli login
bunx eas-cli init
```

Isi `EXPO_PUBLIC_EAS_PROJECT_ID` dengan UUID proyek Anda. Jika EAS meminta pembaruan konfigurasi
dinamis secara manual, gunakan ID tersebut pada variabel ini atau pada `extra.eas.projectId` di
`app.config.ts`. Sediakan `EXPO_PUBLIC_API_URL` dan project ID pada environment EAS `development`
dan `preview`; nilai `.env` lokal yang diabaikan Git tidak boleh menjadi satu-satunya konfigurasi
untuk build cloud. Semua variabel `EXPO_PUBLIC_*` akan masuk ke aplikasi dan harus berisi nilai publik.

Untuk Android push:

1. Daftarkan aplikasi Firebase dengan package `id.segarlaut.app`.
2. Sediakan `google-services.json` lokal, atau environment file EAS bernama `GOOGLE_SERVICES_JSON`.
   Konfigurasi memuat file hanya bila tersedia.
3. Upload kredensial FCM V1 lewat `bunx eas-cli credentials`.
4. Lengkapi backend dengan penyimpanan token, `POST /api/auth/device-token` yang diautentikasi,
   pengelolaan kepemilikan token saat sesi berubah, dan pengiriman lewat Expo Push Service.
5. Aktifkan `EXPO_PUBLIC_PUSH_ENABLED=true`, buat ulang development build, lalu uji di HP fisik.

Backend yang diperiksa saat setup masih menggunakan `firebase-admin` dan belum mempunyai endpoint
token Expo maupun tabel `DeviceToken`. Karena itu push **nonaktif secara default**. Integrasi mobile
siap mendaftarkan token ketika backend mendukungnya; push end-to-end belum dapat dianggap selesai.
Saat aktif, ketukan notifikasi membuka tab Persetujuan, termasuk ketika aplikasi dibuka dari kondisi
tertutup.

```sh
bunx eas-cli build --profile development --platform android
bunx eas-cli build --profile preview --platform android
```

Gunakan backend **HTTPS** pada preview. HTTP lokal diizinkan untuk development Android; preview
memblokir cleartext. Build cloud dan push memerlukan akun serta kredensial milik Anda; keduanya tidak
dijalankan dalam setup ini. Build iOS untuk perangkat juga memerlukan konfigurasi signing Apple.

## Pemeriksaan

```sh
bun run typecheck
bun run lint
bun run test
bun run format:check
bun run doctor
bunx expo export --platform all
```

Tes mencakup autentikasi request, penanganan error dan timeout, respons kosong, serta unggah foto
tanpa meneruskan token ke penyimpanan. Export memeriksa bundling JavaScript/Hermes untuk Android dan
iOS; ini belum menggantikan pengujian aplikasi pada perangkat atau build APK native.

Setiap fitur dan perbaikan dibuatkan commit terpisah. `.env`, kredensial Firebase, dependensi, folder
native hasil generate, dan output build tidak dimasukkan ke Git.
