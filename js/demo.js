/**
 * ============================================================================
 * Adaptor Browser Demo / Cadangan Offline (gas-scale-turbo2 §3.11)
 * ============================================================================
 * Menjalankan CC.handle dari logika.js secara identik di browser dengan data
 * contoh kampus realistis (9 tabel PRD + DAM + Antrean) di sessionStorage.
 */
window.DemoBackend = (function () {
  var STORE_KEY = 'sim_humas_demo_db_v2';
  var _mem = null;

  function seed() {
    return {
      Users_RBAC: [
        { id: 'USR-001', User_ID: 'USR-001', Nama: 'Dr. Ahmad Fauzi', Email: 'kepala@kampus.ac.id', Peran: 'Manajerial', Unit_Or_Ormawa: 'Kepala Unit Media, Humas & Sarpras', Status_Aktif: 'Aktif' },
        { id: 'USR-002', User_ID: 'USR-002', Nama: 'Rina Kartika', Email: 'media@kampus.ac.id', Peran: 'Admin_Media', Unit_Or_Ormawa: 'Divisi Media & Humas', Status_Aktif: 'Aktif' },
        { id: 'USR-003', User_ID: 'USR-003', Nama: 'Budi Santoso', Email: 'sarpras@kampus.ac.id', Peran: 'Admin_Sarpras', Unit_Or_Ormawa: 'Divisi Sarana Prasarana', Status_Aktif: 'Aktif' },
        { id: 'USR-004', User_ID: 'USR-004', Nama: 'Dimas Pratama', Email: 'timmedia@kampus.ac.id', Peran: 'Tim_Media', Unit_Or_Ormawa: 'Tim Kreatif & Liputan', Status_Aktif: 'Aktif' },
        { id: 'USR-005', User_ID: 'USR-005', Nama: 'Nadia Putri', Email: 'nadia.media@kampus.ac.id', Peran: 'Tim_Media', Unit_Or_Ormawa: 'Tim Desain & Video', Status_Aktif: 'Aktif' },
        { id: 'USR-006', User_ID: 'USR-006', Nama: 'Siti Aminah', Email: 'mahasiswa@kampus.ac.id', Peran: 'User', Unit_Or_Ormawa: 'BEM / Ormawa Kampus', Status_Aktif: 'Aktif' }
      ],
      Tiket_Layanan: [
        { id: 'TKT-2026-001', ID_Tiket: 'TKT-2026-001', Tanggal_Masuk: '2026-11-20 09:15', Kategori: 'Peminjaman', ID_Pengaju: 'USR-006', Nama_Pengaju: 'Siti Aminah', Email_Pengaju: 'mahasiswa@kampus.ac.id', Unit_Pengaju: 'BEM Kampus', Judul_Kebutuhan: 'Seminar Nasional Kepemimpinan Digital', Detail_Deskripsi: 'Peminjaman Aula Utama + sound system untuk 300 peserta.', ID_Aset_Terkait: 'AST-RG-001', Tgl_Mulai: '2026-12-10 08:00', Tgl_Selesai: '2026-12-10 15:00', Butuh_Liputan: 'TRUE', URL_Lampiran_Drive: '', Status: 'Disetujui', PIC: 'Budi Santoso', URL_Bukti_Selesai: '' },
        { id: 'TKT-2026-002', ID_Tiket: 'TKT-2026-002', Tanggal_Masuk: '2026-12-01 10:30', Kategori: 'Peminjaman', ID_Pengaju: 'USR-006', Nama_Pengaju: 'Siti Aminah', Email_Pengaju: 'mahasiswa@kampus.ac.id', Unit_Pengaju: 'HIMA Informatika', Judul_Kebutuhan: 'Workshop AI & Web Development', Detail_Deskripsi: 'Pinjam Ruang Seminar Lt.2 dan Proyektor Laser. Butuh publikasi IG.', ID_Aset_Terkait: 'AST-RG-002', Tgl_Mulai: '2026-12-14 09:00', Tgl_Selesai: '2026-12-14 14:00', Butuh_Liputan: 'TRUE', URL_Lampiran_Drive: '', Status: 'Menunggu', PIC: 'Admin Sarpras', URL_Bukti_Selesai: '' },
        { id: 'TKT-2026-003', ID_Tiket: 'TKT-2026-003', Tanggal_Masuk: '2026-12-02 13:05', Kategori: 'Liputan', ID_Pengaju: 'USR-006', Nama_Pengaju: 'Dr. Hendra Wijaya', Email_Pengaju: 'hendra@kampus.ac.id', Unit_Pengaju: 'Fakultas Ekonomi', Judul_Kebutuhan: 'Liputan MoU Kerjasama Industri', Detail_Deskripsi: 'Dokumentasi foto, video reels, dan rilis berita web resmi.', ID_Aset_Terkait: '', Tgl_Mulai: '2026-12-12 10:00', Tgl_Selesai: '2026-12-12 12:00', Butuh_Liputan: 'TRUE', URL_Lampiran_Drive: '', Status: 'Diproses', PIC: 'Rina Kartika', URL_Bukti_Selesai: '' },
        { id: 'TKT-2026-004', ID_Tiket: 'TKT-2026-004', Tanggal_Masuk: '2026-12-03 14:20', Kategori: 'Kerusakan', ID_Pengaju: 'USR-003', Nama_Pengaju: 'Staf Akademik', Email_Pengaju: 'akademik@kampus.ac.id', Unit_Pengaju: 'BAAK', Judul_Kebutuhan: 'AC Ruang Rapat Rektorat Tidak Dingin', Detail_Deskripsi: 'Suhu ruang naik, indikator berkedip.', ID_Aset_Terkait: 'AST-EL-004', Tgl_Mulai: '2026-12-03', Tgl_Selesai: '', Butuh_Liputan: 'FALSE', URL_Lampiran_Drive: '', Status: 'Diproses', PIC: 'Budi Santoso', URL_Bukti_Selesai: '' },
        { id: 'TKT-2026-005', ID_Tiket: 'TKT-2026-005', Tanggal_Masuk: '2026-12-04 08:45', Kategori: 'Pengadaan', ID_Pengaju: 'USR-002', Nama_Pengaju: 'Rina Kartika', Email_Pengaju: 'media@kampus.ac.id', Unit_Pengaju: 'Divisi Media', Judul_Kebutuhan: 'Pengadaan Wireless Mic Lavalier 2 Set', Detail_Deskripsi: 'Untuk liputan lapangan dan podcast kampus.', ID_Aset_Terkait: '', Tgl_Mulai: '', Tgl_Selesai: '', Butuh_Liputan: 'FALSE', URL_Lampiran_Drive: '', Status: 'Menunggu', PIC: 'Admin Sarpras', URL_Bukti_Selesai: '' }
      ],
      Komentar_SatuPintu: [
        { id: 'KMT-2026-001', ID_Komentar: 'KMT-2026-001', Ref_ID: 'TKT-2026-001', Pengirim: 'Budi Santoso', Peran: 'Admin_Sarpras', Pesan: 'Aula Utama sudah dicek, sound system siap H-1. Jadwal terkunci anti-double booking.', Timestamp: '2026-11-21 10:00' },
        { id: 'KMT-2026-002', ID_Komentar: 'KMT-2026-002', Ref_ID: 'TKT-2026-001', Pengirim: 'Rina Kartika', Peran: 'Admin_Media', Pesan: 'Siap, Dimas & Nadia dijadwalkan liputan foto + reels.', Timestamp: '2026-11-21 11:20' },
        { id: 'KMT-2026-003', ID_Komentar: 'KMT-2026-003', Ref_ID: 'CNT-2026-001', Pengirim: 'Dr. Ahmad Fauzi', Peran: 'Manajerial', Pesan: 'Tambahkan logo kampus versi terbaru di bumper akhir ya.', Timestamp: '2026-12-04 16:00' }
      ],
      Media_ContentPlan: [
        { id: 'CNT-2026-001', ID_Konten: 'CNT-2026-001', Kanal: 'IG', Judul_Konten: 'Reels Highlight Seminar Nasional Digital', Brief_Arahan: 'Durasi 45 detik, testimoni narasumber & mahasiswa.', Tanggal_Tayang: '2026-12-11', PIC_Tim_Media: 'Dimas Pratama', Status_Approval: 'Review', Link_Asset_Drive: 'https://drive.google.com', Link_Postingan: '', Skor_Evaluasi: 90 },
        { id: 'CNT-2026-002', ID_Konten: 'CNT-2026-002', Kanal: 'TikTok', Judul_Konten: 'A Day in My Life Mahasiswa Kampus', Brief_Arahan: 'Gaya santai, transisi cepat, musik tren.', Tanggal_Tayang: '2026-12-13', PIC_Tim_Media: 'Nadia Putri', Status_Approval: 'Approved', Link_Asset_Drive: 'https://drive.google.com', Link_Postingan: '', Skor_Evaluasi: 94 },
        { id: 'CNT-2026-003', ID_Konten: 'CNT-2026-003', Kanal: 'YouTube', Judul_Konten: 'Podcast Rektor: Inovasi Kampus 2027', Brief_Arahan: 'Full episode 20 menit + 3 klip Shorts.', Tanggal_Tayang: '2026-12-16', PIC_Tim_Media: 'Dimas Pratama', Status_Approval: 'Draft', Link_Asset_Drive: '', Link_Postingan: '', Skor_Evaluasi: 0 },
        { id: 'CNT-2026-004', ID_Konten: 'CNT-2026-004', Kanal: 'Threads', Judul_Konten: 'Infografis Jadwal Layanan Libur Semester', Brief_Arahan: 'Utas 4 slide ringkas info layanan.', Tanggal_Tayang: '2026-12-08', PIC_Tim_Media: 'Nadia Putri', Status_Approval: 'Published', Link_Asset_Drive: 'https://drive.google.com', Link_Postingan: 'https://threads.net', Skor_Evaluasi: 88 }
      ],
      Media_DAM: [
        { id: 'DAM-2026-001', ID_Asset: 'DAM-2026-001', Nama_Aset: 'Logo Resmi Kampus (PNG + SVG)', Tipe: 'Logo Resmi', Folder: '02_DAM_Media_Kampus', Ukuran: '2.4 MB', URL_Drive: 'https://drive.google.com', Pengunggah: 'Rina Kartika', Tanggal: '2026-11-15' },
        { id: 'DAM-2026-002', ID_Asset: 'DAM-2026-002', Nama_Aset: 'Foto Wisuda Angkatan 2026 (RAW & JPG)', Tipe: 'Foto Liputan', Folder: '02_DAM_Media_Kampus', Ukuran: 'Direct Drive Link', URL_Drive: 'https://drive.google.com', Pengunggah: 'Dimas Pratama', Tanggal: '2026-11-28' },
        { id: 'DAM-2026-003', ID_Asset: 'DAM-2026-003', Nama_Aset: 'Template Feed & Story Instagram 2026', Tipe: 'Template Desain', Folder: '02_DAM_Media_Kampus', Ukuran: '6.8 MB', URL_Drive: 'https://drive.google.com', Pengunggah: 'Nadia Putri', Tanggal: '2026-12-01' },
        { id: 'DAM-2026-004', ID_Asset: 'DAM-2026-004', Nama_Aset: 'Video Profil Kampus 4K Master', Tipe: 'Video Mentah/Jadi', Folder: '02_DAM_Media_Kampus', Ukuran: 'Direct Drive Link', URL_Drive: 'https://drive.google.com', Pengunggah: 'Dimas Pratama', Tanggal: '2026-12-03' }
      ],
      Media_Analytics: [
        { id: 'ANL-2026-001', ID_Log: 'ANL-2026-001', Periode_Bulan: '2026-11', Kanal: 'IG', Followers: 18400, Reach_Views: 124000, Engagement_Rate: 5.4, Jumlah_Konten: 28, Target_KPI: 30, Realisasi_Persen: 93 },
        { id: 'ANL-2026-002', ID_Log: 'ANL-2026-002', Periode_Bulan: '2026-11', Kanal: 'TikTok', Followers: 14200, Reach_Views: 198000, Engagement_Rate: 7.2, Jumlah_Konten: 22, Target_KPI: 20, Realisasi_Persen: 110 },
        { id: 'ANL-2026-003', ID_Log: 'ANL-2026-003', Periode_Bulan: '2026-11', Kanal: 'YouTube', Followers: 6850, Reach_Views: 41200, Engagement_Rate: 3.9, Jumlah_Konten: 8, Target_KPI: 10, Realisasi_Persen: 80 },
        { id: 'ANL-2026-004', ID_Log: 'ANL-2026-004', Periode_Bulan: '2026-11', Kanal: 'Threads', Followers: 4100, Reach_Views: 26500, Engagement_Rate: 4.5, Jumlah_Konten: 18, Target_KPI: 20, Realisasi_Persen: 90 }
      ],
      Humas_Berita_Agenda: [
        { id: 'HMS-2026-001', ID_Item: 'HMS-2026-001', Tipe: 'Berita_Jembatan', Judul: 'Kampus Luncurkan Portal Terpadu SIM-HUMAS & SARPRAS Berbasis Cloud', Ringkasan: 'Transformasi digital layanan mahasiswa, dosen, dan manajemen aset kampus dalam satu pintu.', Thumbnail_URL: '', Link_Web_Resmi: 'https://kampus.ac.id/berita/sim-humas-sarpras', Tanggal_Kegiatan: '2026-12-05', Lokasi: 'Web Resmi Kampus', Instansi_Eksternal: 'Humas Kampus', Status: 'Aktif' },
        { id: 'HMS-2026-002', ID_Item: 'HMS-2026-002', Tipe: 'Berita_Jembatan', Judul: 'Tim Riset Mahasiswa Raih Juara Nasional Inovasi Teknologi Pendidikan', Ringkasan: 'Prestasi membanggakan delegasi kampus pada kompetisi inovasi perguruan tinggi 2026.', Thumbnail_URL: '', Link_Web_Resmi: 'https://kampus.ac.id/berita/juara-inovasi-2026', Tanggal_Kegiatan: '2026-12-02', Lokasi: 'Web Resmi Kampus', Instansi_Eksternal: 'Kemahasiswaan', Status: 'Aktif' },
        { id: 'HMS-2026-003', ID_Item: 'HMS-2026-003', Tipe: 'Berita_Jembatan', Judul: 'Penandatanganan Kerjasama Beasiswa & Magang Industri Regional', Ringkasan: 'Membuka akses 150 kuota magang bersertifikat bagi mahasiswa semester akhir.', Thumbnail_URL: '', Link_Web_Resmi: 'https://kampus.ac.id/berita/kerjasama-industri', Tanggal_Kegiatan: '2026-11-29', Lokasi: 'Web Resmi Kampus', Instansi_Eksternal: 'Rektorat', Status: 'Aktif' },
        { id: 'HMS-2026-004', ID_Item: 'HMS-2026-004', Tipe: 'Agenda_Rektor', Judul: 'Rapat Koordinasi Pimpinan & Evaluasi KPI Akhir Tahun', Ringkasan: 'Paparan capaian unit kerja dan rencana strategis 2027.', Thumbnail_URL: '', Link_Web_Resmi: '', Tanggal_Kegiatan: '2026-12-11 09:00', Lokasi: 'Ruang Rapat Rektorat', Instansi_Eksternal: 'Rektorat', Status: 'Terjadwal' },
        { id: 'HMS-2026-005', ID_Item: 'HMS-2026-005', Tipe: 'Agenda_Kampus', Judul: 'Seminar Nasional Kepemimpinan Digital', Ringkasan: 'Terintegrasi dari peminjaman Aula Utama (TKT-2026-001).', Thumbnail_URL: '', Link_Web_Resmi: '', Tanggal_Kegiatan: '2026-12-10 08:00', Lokasi: 'Aula Utama', Instansi_Eksternal: 'BEM Kampus', Status: 'Terjadwal' },
        { id: 'HMS-2026-006', ID_Item: 'HMS-2026-006', Tipe: 'Surat_Eksternal', Judul: 'Penawaran Kerjasama Media Partner Festival Pendidikan', Ringkasan: 'Permohonan publikasi bersama dan pertukaran logo sponsor.', Thumbnail_URL: '', Link_Web_Resmi: '', Tanggal_Kegiatan: '2026-12-04', Lokasi: 'Humas', Instansi_Eksternal: 'Asosiasi Media Edukasi', Status: 'Ditindaklanjuti' }
      ],
      Sarpras_Inventaris: [
        { id: 'AST-RG-001', Kode_Aset: 'AST-RG-001', QR_Hash: 'QR-AULA-8F21A9', Nama_Aset: 'Aula Utama Kampus (Kap. 350)', Kategori: 'Ruangan', Lokasi: 'Gedung A Lt. 1', Kondisi: 'Baik', Status_Pinjam: 'Dipinjam', Terakhir_Dicek: '2026-12-01' },
        { id: 'AST-RG-002', Kode_Aset: 'AST-RG-002', QR_Hash: 'QR-SEMINAR-4C12', Nama_Aset: 'Ruang Seminar Multimedia', Kategori: 'Ruangan', Lokasi: 'Gedung B Lt. 2', Kondisi: 'Baik', Status_Pinjam: 'Tersedia', Terakhir_Dicek: '2026-12-01' },
        { id: 'AST-MM-003', Kode_Aset: 'AST-MM-003', QR_Hash: 'QR-SONY-9B40D2', Nama_Aset: 'Kamera Sony A7 IV + Lensa 24-70mm', Kategori: 'Multimedia', Lokasi: 'Studio Media', Kondisi: 'Baik', Status_Pinjam: 'Tersedia', Terakhir_Dicek: '2026-12-03' },
        { id: 'AST-EL-004', Kode_Aset: 'AST-EL-004', QR_Hash: 'QR-ACREK-7E11C0', Nama_Aset: 'AC Split Duct Ruang Rektorat', Kategori: 'Elektronik', Lokasi: 'Gedung Rektorat', Kondisi: 'Maintenance', Status_Pinjam: 'Tersedia', Terakhir_Dicek: '2026-12-03' },
        { id: 'AST-MM-005', Kode_Aset: 'AST-MM-005', QR_Hash: 'QR-SOUND-2D88A1', Nama_Aset: 'Sound System Portable 1000W', Kategori: 'Multimedia', Lokasi: 'Gudang Sarpras', Kondisi: 'Rusak_Ringan', Status_Pinjam: 'Tersedia', Terakhir_Dicek: '2026-11-29' }
      ],
      Sarpras_Pemeliharaan: [
        { id: 'MNT-2026-001', ID_Maint: 'MNT-2026-001', Kode_Aset: 'AST-EL-004', Laporan_Kerusakan: 'AC Ruang Rapat Rektorat tidak dingin, kode error E4', Pelapor: 'Staf Akademik', Prioritas: 'Tinggi', Status_Kanban: 'Dikerjakan', Teknisi: 'Pak Agus (Teknisi HVAC)', Biaya_Perbaikan: 650000, Foto_Sebelum: '', Foto_Sesudah: '' },
        { id: 'MNT-2026-002', ID_Maint: 'MNT-2026-002', Kode_Aset: 'AST-MM-005', Laporan_Kerusakan: 'Kabel mixer sound portable putus pada channel 2', Pelapor: 'Budi Santoso', Prioritas: 'Sedang', Status_Kanban: 'Menunggu_Sparepart', Teknisi: 'Tim Audio', Biaya_Perbaikan: 280000, Foto_Sebelum: '', Foto_Sesudah: '' },
        { id: 'MNT-2026-003', ID_Maint: 'MNT-2026-003', Kode_Aset: 'AST-RG-002', Laporan_Kerusakan: 'Ganti lampu proyektor ruang seminar', Pelapor: 'Admin Sarpras', Prioritas: 'Rendah', Status_Kanban: 'Selesai', Teknisi: 'Pak Hendri', Biaya_Perbaikan: 950000, Foto_Sebelum: '', Foto_Sesudah: '' }
      ],
      Sarpras_Pengadaan: [
        { id: 'PRC-2026-001', ID_Pengadaan: 'PRC-2026-001', Pengaju: 'Rina Kartika (Divisi Media)', Nama_Barang: 'Wireless Mic Lavalier Pro (2 Set)', Spesifikasi: 'Dual channel, USB-C & TRS, noise cancelling', Qty: 2, Alasan_Kebutuhan: 'Kebutuhan liputan outdoor & podcast rektorat', Vendor_1_Harga: 3450000, Vendor_2_Harga: 3180000, Vendor_Terpilih: 'Vendor 2 (CV Media Nusantara)', Tahap: '4_Persetujuan_Kepala', Status_Approval: 'Menunggu' },
        { id: 'PRC-2026-002', ID_Pengadaan: 'PRC-2026-002', Pengaju: 'Budi Santoso (Sarpras)', Nama_Barang: 'Kursi Lipat Aula Stainless', Spesifikasi: 'Bantalan busa tebal, rangka chrome', Qty: 50, Alasan_Kebutuhan: 'Penggantian kursi rusak untuk wisuda', Vendor_1_Harga: 285000, Vendor_2_Harga: 295000, Vendor_Terpilih: 'Vendor 1 (PT Mebel Jaya)', Tahap: '5_Pembelian', Status_Approval: 'Disetujui' }
      ],
      ANTRIAN_NOTIF: []
    };
  }

  function load() {
    if (_mem) return _mem;
    try {
      var raw = sessionStorage.getItem(STORE_KEY);
      _mem = raw ? JSON.parse(raw) : seed();
    } catch (e) { _mem = seed(); }
    return _mem;
  }

  function save() {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(_mem)); } catch (e) {}
  }

  var pkMap = {
    Users_RBAC: 'User_ID', Tiket_Layanan: 'ID_Tiket', Komentar_SatuPintu: 'ID_Komentar',
    Media_ContentPlan: 'ID_Konten', Media_DAM: 'ID_Asset', Media_Analytics: 'ID_Log',
    Humas_Berita_Agenda: 'ID_Item', Sarpras_Inventaris: 'Kode_Aset',
    Sarpras_Pemeliharaan: 'ID_Maint', Sarpras_Pengadaan: 'ID_Pengadaan', ANTRIAN_NOTIF: 'id'
  };

  var demoDB = {
    all: function (t) { return (load()[t] || []).slice(); },
    get: function (t, id) {
      var rows = load()[t] || [], pk = pkMap[t] || 'id';
      for (var i = 0; i < rows.length; i++) if (rows[i][pk] === id || rows[i].id === id) return rows[i];
      return null;
    },
    insert: function (t, rows) {
      var db = load(); db[t] = db[t] || [];
      rows.forEach(function (r) { db[t].push(r); });
      save();
    },
    update: function (t, id, patch) {
      var rows = load()[t] || [], pk = pkMap[t] || 'id';
      for (var i = 0; i < rows.length; i++) {
        if (rows[i][pk] === id || rows[i].id === id) {
          Object.keys(patch).forEach(function (k) { rows[i][k] = patch[k]; });
          save();
          return;
        }
      }
    }
  };

  function pasangEnvDemo() {
    CC.env = {
      db: demoDB,
      lock: function (fn) { return fn(); },
      now: function () { return new Date().toISOString().slice(0, 16).replace('T', ' '); },
      uuid: function () { return Math.random().toString(36).slice(2, 10); },
      prop: function () { return ''; },
      hmacPendek: function (s) { return 'QR-' + String(s).replace(/[^A-Z0-9]/g, '') + '-DEMO'; },
      buatSesi: function (id, email, role, nama, unit, darurat) {
        return btoa(unescape(encodeURIComponent(JSON.stringify({ id: id, email: email, role: role, nama: nama, unit: unit, iat: Date.now(), exp: Date.now() + 12 * 3600e3, darurat: !!darurat })))) + '.demosig';
      },
      verifyToken: function (t) {
        try {
          var p = JSON.parse(decodeURIComponent(escape(atob(String(t).split('.')[0]))));
          return p.exp > Date.now() ? p : null;
        } catch (e) { return null; }
      },
      daruratUser: function () { return 'darurat'; },
      cekDarurat: function (pin) { return pin === 'darurat123' ? { ok: true } : { ok: false, message: 'Di mode demo, sandi darurat adalah darurat123' }; },
      verifikasiPin: function (u, pin) { return !pin || pin === '123456' || pin.length >= 4; },
      antreNotif: function () {},
      statusRahasia: function () {
        return [
          { key: 'GOOGLE_CLIENT_ID', label: 'Google OAuth Client ID', ada: false, preview: '' },
          { key: 'GCAL_ID', label: 'ID Google Calendar Tim', ada: true, preview: 'c_8a••••••cal' },
          { key: 'FONNTE_TOKEN', label: 'Token WhatsApp Fonnte', ada: false, preview: '' },
          { key: 'KEEP_WARM', label: 'Pemicu Hangatkan Cache (on/off)', ada: true, preview: 'on' }
        ];
      },
      simpanRahasia: function (p) { return { tersimpan: Object.keys(p || {}) }; },
      jalankanMigrasi: function (src, dryRun) {
        return {
          mode: dryRun ? 'DRY_RUN (Simulasi Demo)' : 'EKSEKUSI (Simulasi Demo)',
          sumberNama: 'Spreadsheet Lama (' + String(src || 'Demo').slice(0, 24) + ')',
          laporan: [
            { sheet: 'Users_RBAC', inserted: 2, updated: 1, skipped: 4 },
            { sheet: 'Tiket_Layanan', inserted: 5, updated: 0, skipped: 5 },
            { sheet: 'Sarpras_Inventaris', inserted: 8, updated: 2, skipped: 5 }
          ]
        };
      }
    };
  }

  function handle(req) {
    pasangEnvDemo();
    var t0 = performance.now();
    var res;
    if (req.action === 'batch') {
      var calls = (req.payload && req.payload.calls) || [];
      res = {
        ok: true,
        data: calls.slice(0, 10).map(function (c) {
          return CC.handle({ action: c.action, token: req.token, payload: c.payload || {} });
        })
      };
    } else {
      var sesudah = req.payload && req.payload._sesudah;
      if (sesudah) {
        var cleanPayload = Object.assign({}, req.payload);
        delete cleanPayload._sesudah;
        res = CC.handle({ action: req.action, token: req.token, payload: cleanPayload });
        if (res.ok) {
          var tok = (res.data && res.data.token) || req.token;
          res.sesudah = sesudah.map(function (c) {
            return CC.handle({ action: c[0], token: tok, payload: c[1] || {} });
          });
        }
      } else {
        res = CC.handle(req);
      }
    }
    res.ms = Math.max(1, Math.round(performance.now() - t0));
    res.v = (window.CONFIG && window.CONFIG.APP_VERSION) || '2.0.0-demo';
    return Promise.resolve(res);
  }

  function resetDemo() {
    _mem = seed();
    save();
  }

  return { handle: handle, resetDemo: resetDemo };
})();
