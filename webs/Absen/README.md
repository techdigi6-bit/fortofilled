# AbsenKu - Aplikasi Mobile Absensi Karyawan (PWA) & Dashboard Admin HRD

Sistem absensi karyawan berbasis **Mobile Progressive Web App (PWA)** dan **Dashboard Admin HRD** menggunakan Python Flask dan SQLite. Aplikasi ini siap dijalankan secara lokal maupun di jaringan kantor (LAN/HTTPS) dan dapat di-install langsung ke layar utama HP Android/iOS.

## Fitur Utama

### 1. Aplikasi Mobile Karyawan (`/m`)
- **Check-in & Check-out Real-time**: Jam digital langsung dan ringkasan status kehadiran hari ini.
- **GPS Geofencing**: Menghitung jarak koordinat GPS karyawan terhadap radius kantor menggunakan rumus Haversine, dilengkapi opsi **Mode WFH / Dinas Luar**.
- **Foto Selfie Kehadiran**: Mengambil foto langsung melalui kamera depan (`getUserMedia`) atau unggah kamera HP (`capture="user"`).
- **Riwayat Kehadiran Bulanan**: Filter per bulan, statistik tepat waktu/terlambat/total jam kerja, serta preview foto selfie.
- **Pengajuan Cuti, Izin & Sakit**: Cek sisa kuota cuti tahunan, kirim formulir pengajuan, dan pantau status persetujuan HRD.
- **Installable PWA**: Mendukung `manifest.json` dan Service Worker (`sw.js`) untuk di-install di smartphone.

### 2. Dashboard Admin HRD (`/admin`)
- **Ringkasan Real-time**: KPI total karyawan, hadir, terlambat, WFH/cuti, belum absen, grafik tren 7 hari terakhir, dan persentase kehadiran per departemen.
- **Monitoring & Laporan Absensi**: Filter berdasarkan tanggal, departemen, status, dan pencarian nama/NIP; preview foto selfie beserta link koordinat Google Maps; koreksi status manual oleh HRD.
- **Export CSV (Excel)**: Ekspor laporan rekap absensi dengan UTF-8 BOM agar terbuka rapi di Microsoft Excel.
- **Approval Cuti & Izin**: Setujui atau tolak pengajuan dengan catatan HRD. Pengajuan yang disetujui otomatis tercatat di log absensi karyawan.
- **Manajemen Karyawan, Shift & Lokasi Kantor**: Tambah/edit karyawan, atur jam kerja & toleransi keterlambatan, serta kelola titik koordinat dan radius geofence kantor.

## Cara Menjalankan Aplikasi

1. Pastikan Python 3.10+ dan dependensi terpasang (`Flask`, `Werkzeug`, `pytest`):
   ```powershell
   python -m pip install -r requirements.txt
   ```
2. Jalankan server:
   ```powershell
   python run.py
   ```
3. Buka di browser:
   - Halaman Login: `http://127.0.0.1:5000/login`
   - Aplikasi Mobile Karyawan: `http://127.0.0.1:5000/m`
   - Dashboard Admin HRD: `http://127.0.0.1:5000/admin`

> **Catatan Kamera & GPS di HP:** Browser modern mewajibkan **HTTPS** untuk akses kamera & GPS di luar `localhost`. Untuk pengujian di HP melalui jaringan LAN, gunakan reverse proxy HTTPS (seperti Caddy/Nginx/ngrok) atau uji langsung di `localhost` / `127.0.0.1`. Tersedia juga tombol **Simulasi GPS Kantor** pada mode mobile untuk pengujian di desktop.

## Akun Demo Bawaan

| Role | Email | Kata Sandi |
| :--- | :--- | :--- |
| **Admin HRD** | `hrd@perusahaan.id` | `hrd12345` |
| **Karyawan** | `budi@perusahaan.id` | `karyawan123` |
| **Karyawan** | `siti@perusahaan.id` | `karyawan123` |

## Menjalankan Pengujian Otomatis

```powershell
python -m pytest -v
```

## Deploy Demo ke GitHub & Vercel

Proyek ini sudah dilengkapi `.gitignore`, `vercel.json`, dan `api/index.py` untuk deploy langsung ke Vercel.

1. **Push ke GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: AbsenKu Mobile PWA & HRD Dashboard"
   git branch -M main
   git remote add origin https://github.com/<username>/<nama-repo>.git
   git push -u origin main
   ```
2. **Deploy di Vercel:**
   - Buka [vercel.com](https://vercel.com) &rarr; **Add New Project** &rarr; Import repository GitHub Anda.
   - Framework Preset biarkan **Other** (deteksi otomatis Python Serverless via `vercel.json` & `api/index.py`).
   - *(Opsional)* Tambahkan Environment Variable `SECRET_KEY` dengan string acak agar sesi login aman.
   - Klik **Deploy**.

> **Catatan Mode Demo Vercel:** Saat berjalan di Vercel (`VERCEL=1`), database SQLite dan folder upload foto selfie otomatis diarahkan ke `/tmp` karena filesystem Vercel bersifat *ephemeral*. Data demo otomatis di-seed saat container aktif, dan perubahan data selama demo akan ter-reset apabila serverless instance restart.

