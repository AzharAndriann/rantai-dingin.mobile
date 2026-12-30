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

## Membuka lewat browser komputer

Dukungan Expo Web memakai dependensi sesuai SDK proyek, mengikuti
[panduan web Expo](https://docs.expo.dev/workflow/web/). Dari root mobile:

```sh
bun run web
```

Buka `http://localhost:3001`. Isi `EXPO_PUBLIC_API_URL` sendiri dengan alamat
backend yang dapat dijangkau browser. Backend perlu mengizinkan origin
`http://localhost:3001` lewat `CORS_ORIGIN`; beberapa origin dapat dipisahkan
koma. Restart server development setelah mengubah konfigurasi. Nilai konfigurasi
lokal tidak dimasukkan ke Git.

Web memakai sessionStorage per tab untuk sesi login; refresh tetap mempertahankan
sesi pada tab tersebut, sedangkan native tetap memakai SecureStore. FCM Android
tidak didaftarkan oleh browser. Hanya nilai publik boleh masuk EXPO_PUBLIC_*.

Untuk menyiapkan situs produksi:

```sh
bun run build:web
```

Hasil web SPA berada di `dist/`. Hosting statis harus mengarahkan route aplikasi
yang bukan file aset ke `index.html` supaya refresh URL langsung tetap berfungsi.
Atur EXPO_PUBLIC_API_URL ke backend HTTPS saat build dan tambahkan origin situs
ke CORS_ORIGIN backend. Proyek belum dipublikasikan ke hosting oleh perubahan ini.
Build dan pengujian browser tetap mengikuti jadwal pengujian terpisah.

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
- Push FCM Android langsung ke backend: registrasi setelah login, pembaruan token, dan pelepasan perangkat saat logout.

## Kontrak backend

Respons dan payload mengikuti **snake_case**, termasuk `weight_kg`, `remaining_hours`, dan `impact_rp`.
Suhu terbaru diambil dari `room.readings[0].temp_c`, bukan field `lastTempC` pada contoh setup.

| Kebutuhan            | Endpoint                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------- |
| Login                | `POST /api/auth/login` → `{ token, user: { id, name, role, coop_id } }`                  |
| Ruang                | `GET /api/rooms`                                                                         |
| Grafik               | `GET /api/rooms/:id/readings?take=2000` (default 24 jam)                                 |
| Daftar batch         | `GET /api/batches?page=1&page_size=100&search=...`                                       |
| Referensi jenis ikan | `GET /api/batches/species`                                                               |
| Tambah batch         | `POST /api/batches`                                                                      |
| Foto                 | `POST /api/batches/photo-upload`, `PUT` ke URL penyimpanan, `GET /api/batches/:id/photo` |
| Persetujuan          | `GET /api/approvals?page=1&page_size=20&search=PENDING`, `GET /api/approvals/:id`        |
| Keputusan            | `POST /api/approvals/:id/approve` atau `/:id/reject`                                     |
| Aktivitas            | `GET /api/activity?page=1&page_size=100&search=...`                                      |
| Chat                 | `GET /api/chat?page=1&page_size=50`, `POST /api/chat` dengan `{ message, async: true }`  |
| Pekerjaan chat       | `GET /api/agent-jobs/:id`, `POST /api/agent-jobs/:id/cancel`                             |
| Realtime             | `GET /api/events` menggunakan header Bearer                                              |

Daftar bertahap menyediakan tombol **Muat lebih banyak**. Grafik dibatasi 2.000 pembacaan pertama dan
menampilkan informasi bila masih ada data lain. SSE mengikuti event `temperature`, `notification`,
`batch.created`, `approval.*`, dan `agent.*`; polling 30 detik menjadi cadangan.

## Dashboard MANAGER

Setelah login MANAGER, halaman awal mengarah ke `/dashboard`; STAFF tidak
mendapat akses route maupun request dashboard. Modul `api/dashboard/index.ts`
dan `types.ts` menyediakan `useDashboardModule()` dengan data dari
`GET /api/dashboard`, Bearer token, dan cache per pengguna.

Dashboard menampilkan total stok, batch aktif, usulan PENDING, batch tanpa
estimasi, lima prioritas risiko, komposisi stok per ikan, serta kondisi ruang.
Angka berasal dari backend; kondisi kosong dan kegagalan awal ditampilkan
tersendiri. Refresh gagal tetap menampilkan hasil terakhir dengan pemberitahuan.
Waktu pembaruan dan catatan estimasi backend tetap terlihat. Bacaan sensor yang
lebih dari 15 menit atau belum ada diberi penanda.

Layout responsif memakai sidebar di browser mulai lebar 1024 px; layar lebih
kecil memakai navigasi bawah. Kartu ringkasan menjadi empat kolom mulai 1280 px,
dua kolom mulai 600 px, dan satu kolom di bawahnya. Panel utama berdampingan
mulai 1180 px dan bertumpuk di bawahnya. Lebar konten dibatasi 1440 px agar
tetap nyaman di monitor besar. Baris batch berubah lebih ringkas pada HP dan
teks panjang dibatasi atau dibungkus agar tidak mendorong halaman melebar.

Pembaruan memakai polling 30 detik saat layar aktif, SSE, dan invalidasi
sesudah perubahan batch/persetujuan/hasil agen. Tombol Perbarui dan tarik untuk
refresh tersedia. Akses cepat mengarah ke batch, pembeli, persetujuan, chat,
dan aktivitas. Kartu ruang membuka riwayat suhu; pembacaan riwayat sudah
menggunakan page/page_size serta respons data/meta terbaru dari backend.

Jalankan `bun run web`, buka `http://localhost:3001/dashboard`, lalu login
MANAGER. Panduan konfigurasi API/CORS dan build ada di bagian browser di atas.
Typecheck dan lint file perubahan diperiksa; pengujian visual browser,
perangkat, integrasi API nyata, dan build web belum dijalankan.

## Pencarian dan filter stok

Issue #10 melengkapi tab Batch dengan pencarian kode/nelayan/jenis ikan/ruang,
status Semua/IN_STORAGE/SOLD/DISCARDED, pilihan ruang serta jenis ikan dari
referensi API, dan urutan prioritas, penerimaan terlama/terbaru, umur simpan
terpendek, berat terbesar/terkecil, atau kode A–Z. Default adalah IN_STORAGE
dengan prioritas tertinggi. Tekan **Terapkan** atau tombol pencarian keyboard
setelah mengisi filter; **Reset** mengembalikan pilihan awal. Ringkasan filter
aktif tetap terlihat ketika panel tambahan ditutup.

Penggantian filter dan urutan mereset halaman ke 1. Ukuran halaman tetap
10/20/50/100 dengan meta total/total_page/page/page_size dari hasil filter.
Halaman kosong memberi arahan untuk mengubah atau mereset filter. Kartu batch
menampilkan status dan waktu penerimaan; batch terjual/dibuang tidak diberi
peringatan umur simpan aktif.

API backend hanya menerima page/page_size/search. Modul
`api/batch/stock.ts` memuat seluruh halaman hasil pencarian sebelum filter dan
sort di `lib/batchFilters.ts`; pagination tampilan dilakukan sesudahnya.
Filter tidak diterapkan hanya pada halaman pertama. Token pencarian persis
IN_STORAGE/SOLD/DISCARDED tetap dicocokkan sebagai teks pada kode/nama di FE
agar tidak tertukar dengan perlakuan status khusus pada search backend.
Pilihan ruang dan spesies juga dimuat sampai halaman terakhir.

Maksimal 10.000 data per pencarian. Jika lebih, persempit teks pencarian.
Halaman yang tidak lengkap, ID duplikat, atau perubahan total saat pemuatan
ditampilkan sebagai kegagalan yang dapat dimuat ulang. Jika refresh gagal
setelah data lengkap pernah dimuat, hasil lama diberi penanda. Nilai prioritas
dan umur simpan yang belum dihitung ditempatkan terakhir; tie-break memakai
waktu penerimaan dan ID agar pagination stabil. Cache mengikuti pengguna,
memakai pembaruan batch yang sudah tersedia, dan pemuatan dibatalkan saat
meninggalkan tab. Pengujian runtime/perangkat masih ditunda.

## Persetujuan

Issue #14 memakai modul `api/approval/index.ts` dan `types.ts` dengan hooks
`useApprovalModule()`. Daftar mendukung Semua/PENDING/APPROVED/REJECTED/EXECUTED/FAILED
melalui query `search` dan pagination `page`/`page_size`; mengganti filter mereset
halaman ke 1. Route `/approval/detail/:id` menampilkan parameter, alasan, dampak,
alternatif, konteks batch/penawaran, pengambil keputusan, hasil, kegagalan,
eskalasi, dan recovery. Data JSON sensitif disamarkan pada tampilan.
MANAGER dan STAFF dapat membaca sesuai izin API; keputusan khusus MANAGER.
Status APPROVED dimuat ulang setiap 2 detik sampai server memperbarui hasilnya.

Issue #15 memindahkan keputusan ke detail dan menampilkan konfirmasi sebelum
approve/reject. Penolakan memerlukan alasan 3–2000 karakter. Klik ganda dibatasi
selama request berjalan dan mutasi tidak di-retry otomatis. HTTP 409 memuat ulang
detail/daftar; kegagalan jaringan yang membuat hasil tidak pasti meminta cek
status sebelum keputusan bisa dicoba lagi. Setelah keputusan, cache persetujuan,
batch, stok, ruang, aktivitas, penawaran, dan pengiriman diinvalida­si. EXECUTED
untuk kirim_penawaran dijelaskan sebagai pekerjaan email tersimpan, bukan bukti
email sudah diterima pembeli. STAFF tetap hanya membaca detail dan hasil.

## Chat AI untuk MANAGER

Struktur fitur mengikuti modul buyer/batch dari ehancup:

- `api/chat/types.ts`: DTO pesan, pagination, pekerjaan agen, dan payload kirim.
- `api/chat/index.ts`: fungsi Axios dan hooks melalui `useChatModule()`.
- `app/(app)/(manager)/chat.tsx`: route chat MANAGER; URL layar tetap `/chat`.
- `hooks/useLiveEvents.ts`: memperbarui cache chat melalui event backend.

Route diproteksi untuk MANAGER, dan setiap API tetap memakai Bearer token sesi
dari `axiosClient`. STAFF tidak mendapatkan tab chat dan diarahkan ke halaman
utama jika membuka route secara langsung. Pergantian sesi menghapus cache melalui
QueryClient yang sudah tersedia pada layout utama.

Riwayat memakai `{ data, meta }` dengan `page`, `page_size`, dan `search` sesuai
kontrak backend. Hook menambah halaman lama selama `meta.page < meta.total_page`.
Pesan tidak lagi mengambil array langsung atau memakai `take`/`skip`.

Pengiriman memakai `async: true` dan `Idempotency-Key` unik per pesan. HTTP 202
berarti masuk antrean; aplikasi memantau `job_id` setiap 2 detik sampai
`COMPLETED`, `FAILED`, atau `CANCELLED`. Hasil tampil dari `result.summary` dan
disinkronkan dengan riwayat. Respons langsung HTTP 200 juga didukung. Jika status
hasil `step_limit`, aplikasi meminta pengguna meninjau ringkasan/aktivitas.
Pesan dalam antrean dapat dibatalkan; pekerjaan RUNNING tidak dapat dibatalkan.

Saat membuka layar kembali, aplikasi memuat 20 pekerjaan CHAT terbaru milik user
untuk melanjutkan pemantauan dan menampilkan kegagalan terakhir. Pekerjaan SYSTEM
tidak ditampilkan dalam percakapan. Daftar pekerjaan dimuat ulang saat layar dibuka
dan setiap 2 detik saat ada antrean; polling berhenti saat semuanya terminal. Polling aktif
hanya pada layar chat, berhenti saat aplikasi di background, dan dilengkapi SSE
`agent.job_updated`, `agent.finished`, dan `agent.failed`.

Jika koneksi putus saat mengirim, tombol ulang memakai payload dan idempotency
key yang sama; aplikasi tidak otomatis membuat permintaan AI baru. Setelah
pesan diterima, kegagalan mengambil status menyediakan tombol **Periksa status
lagi**. Retry status tidak mengirim ulang pesan. Pekerjaan FAILED ditampilkan
sebagai error dan tidak otomatis dieksekusi ulang. Status 401 mengakhiri sesi.

Issue #16 juga memvalidasi bentuk respons langsung, job_id, identitas pekerjaan,
status, dan hasil terminal sebelum ditampilkan. Respons rusak dianggap hasil
belum pasti sehingga retry tetap memakai pesan dan kunci yang sama. Klik kirim
ganda ditahan langsung sebelum render berikutnya. Pembaruan hasil agen turut
menyegarkan modul persetujuan dan penawaran.

Backend perlu `GEMINI_API_KEY`, `GEMINI_MODEL` yang tersedia untuk akun, dan
`AGENT_ENABLED=true`; key Gemini tetap di backend. Mobile hanya membutuhkan
`EXPO_PUBLIC_API_URL` seperti modul API lainnya. Tidak ada dependensi atau
kredensial AI baru pada mobile.

Tombol ikon tempat sampah di header chat membuka konfirmasi **Hapus riwayat**.
Setelah dikonfirmasi, `DELETE /api/chat` menghapus pesan akun MANAGER tersebut;
data batch, usulan, dan audit tindakan tetap tersimpan. Penghapusan ditolak HTTP
409 jika ada pekerjaan CHAT milik akun yang masih QUEUED/RUNNING. Tunggu selesai
atau batalkan antrean terlebih dahulu. Tombol juga dinonaktifkan ketika status
pengiriman belum pasti. Backend mengarsipkan job percakapan lama sehingga hasil
lama tidak muncul lagi setelah layar dibuka ulang. Cache dan draft dibersihkan
setelah server mengonfirmasi penghapusan; event `chat.cleared` menyegarkan sesi
akun yang sama di perangkat lain. Deploy backend beserta migrasi
`20261223000000_archive_cleared_chat_jobs` sebelum memakai tombol ini.

Untuk verifikasi manual, login MANAGER lalu kirim pertanyaan tentang stok,
amati antrean sampai jawaban muncul, muat riwayat lama, buka ulang tab saat job
berjalan, dan coba penanganan koneksi terputus. Login STAFF untuk memeriksa
pembatasan route. Pengujian runtime/perangkat dan panggilan AI nyata belum
dijalankan dalam perubahan ini.

## Aktivitas untuk MANAGER

Issue #17 mengikuti pola modul `api/activity/index.ts`, `types.ts`, dan
`useActivityModule()`. Tab dan route detail `/activity/detail/:id` dilindungi
untuk MANAGER; STAFF diarahkan ke halaman utama tanpa memuat audit.

Filter mencakup rentang tanggal (YYYY-MM-DD, WIB, kedua tanggal inklusif), jenis
dan ID pelaku, tindakan, ID batch, serta ID ruang. Tombol Terapkan menerapkan
filter dan kembali ke halaman pertama; Reset mengosongkan semua filter.
Pagination hasil memakai `total`, `total_page`, `page`, dan `page_size`.

Backend saat ini hanya menerima `page`, `page_size`, dan `search` pada
`/api/activity`; search mencari tindakan/alasan/alat. Karena itu FE memuat
seluruh halaman hasil search sebelum menerapkan filter tambahan dan pagination
lokal. Respons yang tidak lengkap atau total yang berubah ditolak dengan pesan
untuk memperbarui. Maksimal 10.000 baris per pencarian; jika lebih, persempit
search terlebih dahulu. Hasil lama yang lengkap diberi penanda jika refresh
gagal. Tidak ada perubahan endpoint backend pada issue ini.

Detail memakai baris lengkap dari daftar dan cache per pengguna, termasuk
alasan, waktu, pelaku, alat, konteks batch/ruang, serta input/output dengan
penyamaran kunci sensitif. Membuka URL detail langsung mencari ID melalui
halaman daftar karena backend belum menyediakan GET detail audit. ID yang
tidak ditemukan menghasilkan tampilan kosong/error, bukan data buatan.
SSE dan keputusan persetujuan menyegarkan cache audit. Pemuatan dapat
dibatalkan ketika berpindah dari tab aktivitas.

## Build Android dan push FCM

Push Android memakai token FCM native melalui `getDevicePushTokenAsync()` dan dikirim langsung
oleh `firebase-admin` di backend. Aplikasi tidak memakai Expo Push Service untuk alur ini.
Panduan [Expo FCM langsung](https://docs.expo.dev/push-notifications/sending-notifications-custom/)
menjelaskan perbedaan token native dengan Expo Push Token.

### 1. Daftarkan aplikasi Android di Firebase

Di **project Firebase yang sama dengan service account backend**, buka Project Settings → General →
Your apps → Add app → Android. Gunakan package persis:

```text
id.segarlaut.app
```

Unduh **`google-services.json`** untuk aplikasi Android tersebut. Untuk build lokal, simpan di root
proyek mobile, berdampingan dengan `app.config.ts`. File ini diabaikan Git dan dibaca lewat
`android.googleServicesFile`. Jangan mengisi file ini dengan JSON service account backend.

| Konfigurasi            | Lokasi                                  | Fungsi                                             |
| ---------------------- | --------------------------------------- | -------------------------------------------------- |
| JSON service account   | Railway `FIREBASE_SERVICE_ACCOUNT_JSON` | Kredensial backend mengirim lewat FCM              |
| `google-services.json` | Proyek/build Android                    | Menghubungkan aplikasi Android ke project Firebase |
| EAS project ID         | `EXPO_PUBLIC_EAS_PROJECT_ID`            | Identitas proyek Expo/EAS untuk build cloud        |

EAS project ID berbeda dari Firebase project ID. Public VAPID key dan service worker web tidak
dibutuhkan untuk aplikasi Android native ini. Kredensial admin tetap berada di backend.
Pastikan Firebase Cloud Messaging API HTTP v1 aktif untuk project tersebut.

### 2. Isi konfigurasi mobile

Untuk Metro/development lokal, isi konfigurasi sendiri tanpa menyimpan rahasia backend:

```dotenv
EXPO_PUBLIC_API_URL=https://alamat-backend-anda
EXPO_PUBLIC_PUSH_ENABLED=true
```

Semua variabel `EXPO_PUBLIC_*` masuk ke aplikasi dan hanya boleh berisi nilai publik. Restart Metro
setelah mengganti nilainya. Jika flag push tidak `true`, aplikasi tetap dapat digunakan tetapi tidak
mendaftarkan push.

### 3. Siapkan build cloud EAS

Profil `development` dan `preview` tersedia di `eas.json`; keduanya menghasilkan APK Android.

```sh
bunx eas-cli login
bunx eas-cli project:info
```

Proyek ini sudah terhubung melalui `extra.eas.projectId` di `app.config.ts` dengan UUID
`285db37d-08a0-40ef-930a-7e7bc07ca2e9`. `project:info` memeriksa proyek yang terhubung; tidak perlu
menjalankan `init` lagi. Untuk memakai proyek EAS lain, isi `EXPO_PUBLIC_EAS_PROJECT_ID` sebagai
override dengan UUID proyek tersebut. ID ini bersifat publik dan berbeda dari ID project Firebase.

Di dashboard Expo, buka proyek → **Project settings → Environment variables → Add Variables**.
Pada environment EAS **development** dan **preview**, sediakan `EXPO_PUBLIC_API_URL` dan
`EXPO_PUBLIC_PUSH_ENABLED=true` sebagai string dengan visibility **Plain text**.
`EXPO_PUBLIC_EAS_PROJECT_ID` hanya diperlukan jika ingin mengganti proyek EAS bawaan.
Untuk file Firebase, buat variable **bertipe file** bernama `GOOGLE_SERVICES_JSON` dengan mengunggah
file Android `google-services.json`. EAS menyediakan path file tersebut saat build, dan konfigurasi
aplikasi membacanya. File lokal yang diabaikan Git tidak otomatis tersedia di server build.

Jika APK menampilkan `Default FirebaseApp is not initialized`, Firebase Android belum terpasang
pada APK tersebut. Di Firebase Console → Project settings → Your apps, pilih aplikasi Android
berpackage `id.segarlaut.app` lalu unduh `google-services.json`. Di dashboard Expo, unggah file
tersebut sebagai variable **File** `GOOGLE_SERVICES_JSON` dengan visibility **Secret** dan pilih
environment **preview** untuk APK standalone, atau **development** untuk development build.
File service account admin backend tidak dapat menggantikan file Android ini.

Build EAS Android akan berhenti jika file konfigurasi Firebase tidak tersedia, agar APK tidak
berhasil dibuat dengan konfigurasi push yang terlewat. Menambahkan variable setelah APK dibuat
tidak memperbaiki APK lama; buat dan pasang APK baru:

```sh
bunx eas-cli build --platform android --profile preview --clear-cache
```

APK preview dapat dibuka tanpa Metro. Login, izinkan notifikasi Android, lalu coba tombol tes push.

Pengiriman saat ini dilakukan langsung oleh backend. Langkah upload service account FCM ke Expo
Push Service tidak diperlukan untuk jalur pengiriman ini; kredensial pengirim sudah berada pada
backend. EAS tetap dipakai untuk build/signing APK.

### 4. Buat dan pasang development build

```sh
bunx eas-cli build --profile development --platform android
```

Pasang APK hasil build ke HP Android fisik, lalu jalankan Metro:

```sh
bun run start:dev --clear
```

Buka aplikasi **SegarLaut development build** yang sudah dipasang dan scan QR Metro. Untuk jaringan
lokal, HP dan komputer perlu saling terhubung. **Expo Go bukan aplikasi untuk menguji push ini**;
hook sengaja melewati Expo Go. Android Emulator juga dilewati oleh guard perangkat fisik.

Mengubah `google-services.json`, plugin, atau konfigurasi native memerlukan build APK baru.
Untuk APK preview yang berjalan tanpa Metro:

```sh
bunx eas-cli build --profile preview --platform android
```

Gunakan backend HTTPS pada preview. HTTP lokal hanya diizinkan pada development Android.

### 5. Login dan izinkan notifikasi

Setelah login, aplikasi menyiapkan channel Android `default`, meminta izin notifikasi, mengambil
token FCM native, lalu otomatis memanggil:

```http
POST /api/notifications/devices
Authorization: Bearer <JWT_LOGIN>
Content-Type: application/json
```

```json
{
  "token": "FCM_NATIVE_TOKEN",
  "platform": "android"
}
```

Token perangkat berasal dari SDK pada HP; bukan dari isi JSON, bukan JWT login, dan bukan
`ExpoPushToken[...]`. Registrasi tidak memerlukan EAS project ID pada runtime ketika memakai FCM
langsung. Respons backend menyertakan ID perangkat, yang disimpan di SecureStore untuk logout.

Token yang berputar dikirim ulang tanpa memanggil pengambilan token dari dalam listener token,
agar tidak membuat loop. Saat aplikasi kembali aktif, izin dan registrasi dicoba kembali.
Ketukan peringatan suhu membuka riwayat ruang untuk manajer dan daftar ruang untuk staf.
Notifikasi lain membuka Persetujuan untuk manajer. Data koperasi pada payload diperiksa jika ada.

Saat logout, aplikasi mencoba `DELETE /api/notifications/devices/:id` sebelum menghapus sesi.
Panggilan registrasi dan pelepasan perangkat diserialkan agar pergantian akun tidak menghapus
registrasi baru. Jika sedang offline, logout tetap berlangsung dan pelepasan server bersifat best
effort; notifikasi lama masih mungkin diterima sampai perangkat berhasil dilepas atau token terikat
ke akun yang login berikutnya. OS juga dapat menampilkan pesan yang sudah berada dalam antreannya.

### Fitur operasional lanjutan

Menu tambahan dapat diakses dari dashboard MANAGER atau halaman Profil:

| Fitur                        | Route FE                          | Akses          |
| ---------------------------- | --------------------------------- | -------------- |
| Draf dan detail penawaran    | /offers, /offers/new, /offers/:id | MANAGER        |
| Pemantauan email             | /email, /email/:id                | MANAGER        |
| Harga KKP dan acuan per ikan | /market-prices                    | MANAGER, STAFF |
| Pengguna dan peran           | /manage/users                     | MANAGER        |
| Ruang dan batas suhu         | /manage/rooms                     | MANAGER        |
| Master jenis ikan            | /manage/species                   | MANAGER        |
| Suhu manual                  | /temperature/new                  | MANAGER, STAFF |
| Ubah password                | /ubah-password, melalui Profil    | MANAGER, STAFF |

Penawaran memakai POST /api/offers untuk menyimpan draf. Pengajuan pengiriman
memakai /api/offers/:id/request-send, lalu membuka detail persetujuan; langkah
ini belum mengirim email. Pengiriman baru dibuat setelah persetujuan dieksekusi.
Halaman email membaca status, penerima, subjek, percobaan, dan kegagalan.
Retry hanya ditawarkan untuk FAILED dengan sisa percobaan serta jendela yang
masih berlaku; pembatalan hanya untuk QUEUED. Backend tetap memeriksa stok dan
persetujuan. REVIEW_REQUIRED dan penerimaan tidak pasti meminta peninjauan;
ACCEPTED tidak dipresentasikan sebagai email telah dibaca/diterima pembeli.

Harga pasar menampilkan sumber KKP, tanggal, lokasi, harga produsen, dan
penanda data lama. Pilihan jenis ikan dapat menampilkan kutipan nama persis
atau kelompok nama beserta peringatan backend. Harga referensi master diberi
label tersendiri dan tidak digunakan sebagai pengganti harga pasar secara diam-diam.

Pengelolaan data memakai modul API per fitur dan komponen formulir bersama,
dengan pencarian, pagination, detail sebelum edit, batas nilai sesuai backend,
dan konfirmasi sebelum hapus/nonaktifkan. Akun sendiri tidak dapat dinonaktifkan
melalui tombol daftar. Perubahan akses/password akun sendiri mengakhiri sesi;
penolakan pengelola terakhir atau data yang masih digunakan ditampilkan dari
server. Perubahan master spesies dapat mengosongkan estimasi batch aktif.

Buyer kini memakai error API yang dinormalisasi, pencarian nama/kontak/channel,
pilihan spesies sampai seluruh halaman termuat, dan konfirmasi hapus yang
bekerja di browser maupun native. Harga buyer boleh kosong sesuai kontrak BE.
Form edit diinisialisasi saat data siap agar refresh tidak menimpa isian pengguna.
Penilaian ulang foto tersedia di detail batch aktif yang mempunyai foto dan
memerlukan konfirmasi karena memakai kuota layanan AI.

Form suhu manual membutuhkan endpoint BE POST /api/rooms/:id/readings versi
terbaru. Request menggunakan sesi akun, bukan kunci perangkat. Server menetapkan
waktu/sumber, membatasi koperasi ruang, menyimpan audit, dan memproses peringatan
jika status berubah. Klien menahan pengiriman ulang ketika hasil POST belum
pasti dan menyediakan pemeriksaan bacaan terbaru. Tidak diperlukan migrasi baru.

Untuk CRUD dari browser, deploy juga perubahan metode CORS backend yang
mengizinkan PATCH dan DELETE pada origin yang sudah dikonfigurasi. Form foto
batch memakai File browser untuk multipart web dan descriptor URI pada native.
Dialog pemilihan foto/sukses web tidak bergantung pada Alert native.

Jika Metro menampilkan 500 saat memuat bundle, tslib sudah ditambahkan sebagai
dependensi library grafik. Konfigurasi NativeWind memakai darkMode class agar
pengaturan tema Expo Web tidak berbenturan. Setelah mengambil perubahan:

```sh
bun install --frozen-lockfile
bun run web --clear
```

Dokumentasi ini tidak menandakan pengiriman email, push, panggilan AI, perubahan
DB, atau deployment sudah diuji/dijalankan. Pengujian integrasi nyata tetap
ditunda. Issue laporan, penggantian data dummy staf, filter grafik suhu, dan
finalisasi FCM dikerjakan terpisah dari penambahan fitur di bagian ini.

## Tombol tes push notifikasi

Buka **Profil → Pengaturan notifikasi → Tes push notifikasi** pada APK Android.
Sebelum meminta tes, aplikasi memeriksa izin dan kanal notifikasi, memperoleh
token FCM native, dan memaksa registrasi ulang perangkat agar ID perangkat di BE
terbaru. Browser, iOS, Expo Go, build dengan push nonaktif, dan perangkat yang
dilewati guard fisik menampilkan alasan fitur belum tersedia.

Setelah BE menerima jadwal, muncul pemberitahuan dan hitung mundur sekitar
30 detik. Aplikasi boleh diminimalkan/ditutup: waktu pengiriman diatur worker
BE dengan jadwal tersimpan di database. Tes hanya mengirim ke HP akun yang
menekan tombol. Mengetuk notifikasi tes membuka Profil; payload user_id dan
coop_id diperiksa sebelum menampilkan/navigasi pada sesi lain.

Modul api/push-test memakai POST /api/notifications/push-test dengan device_id
dan Idempotency-Key, lalu GET /api/notifications/push-test/:id. Bila hasil POST
belum pasti, tombol periksa memakai payload/kunci yang sama sehingga tidak
menjadwalkan tes kedua. Status dipantau saat tab Profil aktif dan berhenti pada
hasil terminal. Status sent dijelaskan sebagai FCM menerima pengiriman; failed,
no_devices, not_configured, unknown, dan cancelled ditampilkan sebagai hasil
yang perlu diperiksa, bukan notifikasi yang sudah muncul di HP.

**BE harus dimigrasikan terlebih dahulu** dengan migrasi
20261224000100_schedule_push_tests, lalu dijalankan/deploy kembali. Dari repo BE:

```sh
bun run db:deploy
bun run db:generate
```

Tes ini memakai APK development dengan konfigurasi Firebase yang sesuai.
[Dokumentasi Expo](https://docs.expo.dev/versions/latest/sdk/notifications/)
menjelaskan kebutuhan development build untuk remote push Android.
Implementasi tombol dan pemeriksaan statis selesai; pengujian nyata pada HP
(foreground/background, ketukan, logout) tetap harus dilakukan dan belum
dinyatakan lulus.

## Pemeriksaan saat pengujian nanti

- `GET /api/notifications/devices` dengan JWT pengguna harus menampilkan perangkat Android.
- Upload suhu tetap melalui backend `POST /api/ingest/temperature` memakai `x-device-key`.
- Backend membuat peringatan saat status ruang berubah ke kuning/merah; bacaan dengan status sama
  tidak membuat peringatan suhu baru.
- Riwayat `GET /api/notifications` menyediakan `delivery_status`: `no_devices` menunjukkan token
  penerima belum tersedia; `failed` menunjukkan kegagalan pengiriman/configuration.
- Status `sent` berarti FCM menerima pesan, belum membuktikan OS menampilkan notifikasi.
- Backend dan APK harus memakai kode terbaru serta project Firebase yang sama.

Konfigurasi backend dan format payload dijelaskan di
[`../rantai-dingin.be/docs/push-notifications.md`](../rantai-dingin.be/docs/push-notifications.md).
Pengiriman pada HP, kredensial Firebase, build APK, serta foreground/background belum diuji pada
perubahan ini. iOS belum didaftarkan ke backend melalui hook ini; token native iOS adalah APNs dan
tidak boleh diperlakukan sebagai token FCM Android.

## Fitur operasional lanjutan

Menu tambahan dapat diakses dari dashboard MANAGER atau halaman Profil:

| Fitur                        | Route FE                          | Akses          |
| ---------------------------- | --------------------------------- | -------------- |
| Draf dan detail penawaran    | /offers, /offers/new, /offers/:id | MANAGER        |
| Pemantauan email             | /email, /email/:id                | MANAGER        |
| Harga KKP dan acuan per ikan | /market-prices                    | MANAGER, STAFF |
| Pengguna dan peran           | /manage/users                     | MANAGER        |
| Ruang dan batas suhu         | /manage/rooms                     | MANAGER        |
| Master jenis ikan            | /manage/species                   | MANAGER        |
| Suhu manual                  | /temperature/new                  | MANAGER, STAFF |
| Ubah password                | /ubah-password, melalui Profil    | MANAGER, STAFF |

Penawaran memakai POST /api/offers untuk menyimpan draf. Pengajuan pengiriman
memakai /api/offers/:id/request-send, lalu membuka detail persetujuan; langkah
ini belum mengirim email. Pengiriman baru dibuat setelah persetujuan dieksekusi.
Halaman email membaca status, penerima, subjek, percobaan, dan kegagalan.
Retry hanya ditawarkan untuk FAILED dengan sisa percobaan serta jendela yang
masih berlaku; pembatalan hanya untuk QUEUED. Backend tetap memeriksa stok dan
persetujuan. REVIEW_REQUIRED dan penerimaan tidak pasti meminta peninjauan;
ACCEPTED tidak dipresentasikan sebagai email telah dibaca/diterima pembeli.

Harga pasar menampilkan sumber KKP, tanggal, lokasi, harga produsen, dan
penanda data lama. Pilihan jenis ikan dapat menampilkan kutipan nama persis
atau kelompok nama beserta peringatan backend. Harga referensi master diberi
label tersendiri dan tidak digunakan sebagai pengganti harga pasar secara diam-diam.

Pengelolaan data memakai modul API per fitur dan komponen formulir bersama,
dengan pencarian, pagination, detail sebelum edit, batas nilai sesuai backend,
dan konfirmasi sebelum hapus/nonaktifkan. Akun sendiri tidak dapat dinonaktifkan
melalui tombol daftar. Perubahan akses/password akun sendiri mengakhiri sesi;
penolakan pengelola terakhir atau data yang masih digunakan ditampilkan dari
server. Perubahan master spesies dapat mengosongkan estimasi batch aktif.

Buyer kini memakai error API yang dinormalisasi, pencarian nama/kontak/channel,
pilihan spesies sampai seluruh halaman termuat, dan konfirmasi hapus yang
bekerja di browser maupun native. Harga buyer boleh kosong sesuai kontrak BE.
Form edit diinisialisasi saat data siap agar refresh tidak menimpa isian pengguna.
Penilaian ulang foto tersedia di detail batch aktif yang mempunyai foto dan
memerlukan konfirmasi karena memakai kuota layanan AI.

Form suhu manual membutuhkan endpoint BE POST /api/rooms/:id/readings versi
terbaru. Request menggunakan sesi akun, bukan kunci perangkat. Server menetapkan
waktu/sumber, membatasi koperasi ruang, menyimpan audit, dan memproses peringatan
jika status berubah. Klien menahan pengiriman ulang ketika hasil POST belum
pasti dan menyediakan pemeriksaan bacaan terbaru. Tidak diperlukan migrasi baru.

Untuk CRUD dari browser, deploy juga perubahan metode CORS backend yang
mengizinkan PATCH dan DELETE pada origin yang sudah dikonfigurasi. Form foto
batch memakai File browser untuk multipart web dan descriptor URI pada native.
Dialog pemilihan foto/sukses web tidak bergantung pada Alert native.

Jika Metro menampilkan 500 saat memuat bundle, tslib sudah ditambahkan sebagai
dependensi library grafik. Konfigurasi NativeWind memakai darkMode class agar
pengaturan tema Expo Web tidak berbenturan. Setelah mengambil perubahan:

```sh
bun install --frozen-lockfile
bun run web --clear
```

Dokumentasi ini tidak menandakan pengiriman email, push, panggilan AI, perubahan
DB, atau deployment sudah diuji/dijalankan. Pengujian integrasi nyata tetap
ditunda. Issue laporan, penggantian data dummy staf, filter grafik suhu, dan
finalisasi FCM dikerjakan terpisah dari penambahan fitur di bagian ini.

## Tombol tes push notifikasi

Buka **Profil → Pengaturan notifikasi → Tes push notifikasi** pada APK Android.
Sebelum meminta tes, aplikasi memeriksa izin dan kanal notifikasi, memperoleh
token FCM native, dan memaksa registrasi ulang perangkat agar ID perangkat di BE
terbaru. Browser, iOS, Expo Go, build dengan push nonaktif, dan perangkat yang
dilewati guard fisik menampilkan alasan fitur belum tersedia.

Setelah BE menerima jadwal, muncul pemberitahuan dan hitung mundur sekitar
30 detik. Aplikasi boleh diminimalkan/ditutup: waktu pengiriman diatur worker
BE dengan jadwal tersimpan di database. Tes hanya mengirim ke HP akun yang
menekan tombol. Mengetuk notifikasi tes membuka Profil; payload user_id dan
coop_id diperiksa sebelum menampilkan/navigasi pada sesi lain.

Modul api/push-test memakai POST /api/notifications/push-test dengan device_id
dan Idempotency-Key, lalu GET /api/notifications/push-test/:id. Bila hasil POST
belum pasti, tombol periksa memakai payload/kunci yang sama sehingga tidak
menjadwalkan tes kedua. Status dipantau saat tab Profil aktif dan berhenti pada
hasil terminal. Status sent dijelaskan sebagai FCM menerima pengiriman; failed,
no_devices, not_configured, unknown, dan cancelled ditampilkan sebagai hasil
yang perlu diperiksa, bukan notifikasi yang sudah muncul di HP.

**BE harus dimigrasikan terlebih dahulu** dengan migrasi
20261224000100_schedule_push_tests, lalu dijalankan/deploy kembali. Dari repo BE:

```sh
bun run db:deploy
bun run db:generate
```

Tes ini memakai APK development dengan konfigurasi Firebase yang sesuai.
[Dokumentasi Expo](https://docs.expo.dev/versions/latest/sdk/notifications/)
menjelaskan kebutuhan development build untuk remote push Android.
Implementasi tombol dan pemeriksaan statis selesai; pengujian nyata pada HP
(foreground/background, ketukan, logout) tetap harus dilakukan dan belum
dinyatakan lulus.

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

## Responsivitas dan navigasi

Halaman daftar dan detail memiliki batas lebar konten pada desktop; formulir batch dibatasi
760 px agar kolom mudah dibaca. Kartu, filter, tombol dan pagination dapat turun baris pada
layar sempit. Teks email, URL dan ID panjang dapat membungkus pada browser.

Modal konfirmasi/editor memakai `ModalSheet`: lebar terbatas, safe area, isi dapat digulir,
dan penghindaran keyboard iOS. Android memakai resize bawaan jendela. Formulir memiliki
ukuran teks input 16 px, tombol sentuh minimal 44–48 px, dan pencarian dapat menutup keyboard.
Grafik suhu mengikuti lebar panel yang diukur, termasuk ketika sidebar desktop terlihat.

Navigasi bawah menyembunyikan tab saat keyboard aktif dan memakai label ringkas di HP.
Halaman terpisah menyediakan tombol kembali beserta tujuan cadangan saat dibuka langsung.
Konfirmasi bantuan login tersedia di browser dan perangkat. Chat kosong tidak dibalik,
dan kolom pesan multiline tetap dibatasi tingginya.

Pemeriksaan visual saat perangkat/browser tersedia: lebar 320/375/768/1440 px, landscape,
keyboard di isian terakhir dan modal penolakan, email/kode batch panjang, ukuran font besar,
serta buka detail langsung lalu kembali. Typecheck/lint tidak menggantikan pemeriksaan ini.

## Validasi kondisi aplikasi dan alur utama

Request Axios dan fetch menangani koneksi gagal, timeout, 401/403/404/409/429, serta respons server
yang tidak sesuai kontrak. Respons 401 mengakhiri sesi token yang dikirim, sehingga respons lama
tidak menghapus akun baru. Penyimpanan sesi diserialkan agar cleanup lama tidak menimpa login.
Banner gangguan koneksi hanya memuat ulang query aktif; tidak mengulang tindakan simpan/kirim.
Mutasi gagal saat offline tidak diantrekan untuk otomatis terkirim setelah koneksi kembali.

Struktur mengikuti modul fitur: fungsi request dan `use...Module` di `api/<fitur>/index.ts`, tipe
payload/response di `types.ts`, dan validasi kontrak di `validation.ts` pada folder fitur yang sama.
Batch memakai `operations.ts` untuk alur upload-lalu-simpan yang dapat diuji secara terpisah.

Pengujian lokal memakai adapter HTTP simulasi, tanpa kredensial atau layanan eksternal:

```sh
bun --no-env-file test tests
bun --no-env-file run typecheck
bun --no-env-file run lint
```

Cakupan: batch dengan/tanpa foto, perubahan metadata tanpa mengganti foto, klik ganda,
upload gagal, simpan timeout, pergantian akun, buyer CRUD dan input invalid, akses manager/staf,
persetujuan approve/reject, idempotensi chat, draf penawaran, usulan email, retry/cancel email,
data kosong dan respons daftar rusak, serta request offline tanpa pengiriman ulang otomatis.

Validasi ini memeriksa request/kontrak dan kebijakan klien. Pengujian APK/browser dengan backend,
DB/storage sebenarnya, balasan AI, email yang diterima dan push FCM pada HP tetap memerlukan
pemeriksaan integrasi nyata. Hasil pengujian simulasi bukan bukti keberhasilan layanan tersebut.

## Filter riwayat suhu

Manajer membuka **Riwayat suhu** dari kartu ruang, lalu memilih 6 jam, 24 jam,
atau 7 hari. Mobile dan web mengirim `from`/`to` ISO UTC ke
`GET /api/rooms/:id/readings`; label waktu ditampilkan dalam WIB.
Rentang ditahan saat pindah halaman (250 pembacaan per halaman, urutan paling awal),
dengan tombol Pertama/Sebelumnya/Berikutnya/Terakhir untuk mengakses seluruh data.
**Perbarui** atau tarik untuk memperbarui menghitung rentang baru dan kembali ke halaman pertama.
Loading, error dengan coba lagi, dan hasil kosong ditampilkan sesuai filter aktif.

Struktur mengikuti modul fitur: request dan hook pada `api/room/index.ts`, kontrak
pada `types.ts`, serta rentang/validasi pada `history.ts`. Backend harus sudah
mendukung parameter `from`/`to`; pembaruan ini tidak memerlukan migrasi database.
Pengujian otomatis memakai adapter HTTP tiruan tanpa menghubungi layanan produksi.

## Stack trace error channel push Android

Plugin lokal `plugins/withPushChannelDiagnostics.js` menambahkan pencatatan exception
pada modul channel Android. Expo SDK yang terpasang hanya meneruskan kode dan pesan
exception ke JavaScript, sehingga peringatan aplikasi lama tidak menyertakan stack
trace Java/Kotlin. Plugin mencetak exception lengkap dengan tag `SegarLautPush`, lalu
meneruskan penolakan asli tanpa mengulang atau menganggap channel berhasil.
Perubahan ini memerlukan APK baru; restart Metro saja tidak memasang kode native.

Setelah APK terbaru terpasang, buka aplikasi lalu jalankan:

```bash
adb logcat -v threadtime --pid="$(adb shell pidof -s id.segarlaut.app)" > /tmp/segarlaut-log.txt
```

Tekan Tes push notifikasi sampai error muncul, lalu hentikan perekaman dengan
Control+C. Cari tag `SegarLautPush` dan bagian `Caused by` pada file tersebut.
Pencatatan ini membantu diagnosis; belum merupakan perbaikan bug channel maupun
bukti bahwa notifikasi berhasil diterima HP. Pesan/stack JavaScript juga dicatat
pada kegagalan setup, registrasi ulang, dan tombol tes tanpa menyalin objek request.

## Pengingat catat suhu untuk staf

Backend menjadwalkan pengingat pada menit 00 setiap jam WIB khusus STAFF aktif,
selama koperasi memiliki ruang pendingin. Manager tidak menerima pengingat ini.
Ketukan push `temperature_reminder` di APK terbaru membuka `/temperature/new`;
payload akun/koperasi lain diabaikan. Firebase dan izin notifikasi Android tetap
harus aktif. Pengingat dijalankan backend, sehingga tidak bergantung pada aplikasi
terbuka. Jadwal mengikuti jam, bukan satu jam setelah login atau pencatatan terakhir.

## Pengaturan aplikasi

Buka Profil → Pengaturan. Layar memakai daftar menu ringkas dengan palet hijau
SegarLaut, ikon, pemisah baris, serta konfirmasi keluar. Pengaturan berisi akses
Notifikasi, Ubah kata sandi, Catat suhu, dan Harga pasar; Laporan dan Kelola data
hanya tampil untuk manager. Tombol tes push kini berada di Pengaturan → Notifikasi.
Halaman notifikasi membaca izin Android yang sebenarnya dan membuka pengaturan
sistem untuk mengubah izin. Status diperiksa ulang ketika kembali ke aplikasi.
Ketukan notifikasi tes membuka halaman ini; pengingat staf tetap membuka form suhu.
