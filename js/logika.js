/**
 * ============================================================================
 * SIM-HUMAS & SARPRAS — Logika Bisnis Murni (Pure Business Logic)
 * ============================================================================
 * Arsitektur: gas-scale-turbo2 (CC.A + CC.env adapter)
 * File ini identik antara server (backend/Logika.gs) dan browser demo (frontend/js/logika.js)
 * sehingga aturan RBAC, Anti-Double Booking, Integrasi Lintas Divisi, dan KPI
 * berjalan konsisten di GAS, Demo Mode, maupun Simulator Node.js.
 */

(function (root) {
  'use strict';

  var CC = root.CC || (root.CC = {});
  CC.A = CC.A || {};
  CC.env = CC.env || {};

  // ==========================================================================
  // KONSTANTA PERAN & MENU (RBAC)
  // ==========================================================================
  var ROLES = {
    MANAJERIAL: 'Manajerial',
    ADMIN_MEDIA: 'Admin_Media',
    ADMIN_SARPRAS: 'Admin_Sarpras',
    TIM_MEDIA: 'Tim_Media',
    USER: 'User'
  };

  var ALL_ROLES = [ROLES.MANAJERIAL, ROLES.ADMIN_MEDIA, ROLES.ADMIN_SARPRAS, ROLES.TIM_MEDIA, ROLES.USER];
  var STAFF_ROLES = [ROLES.MANAJERIAL, ROLES.ADMIN_MEDIA, ROLES.ADMIN_SARPRAS, ROLES.TIM_MEDIA];
  var MEDIA_ROLES = [ROLES.MANAJERIAL, ROLES.ADMIN_MEDIA, ROLES.TIM_MEDIA];
  var HUMAS_ROLES = [ROLES.MANAJERIAL, ROLES.ADMIN_MEDIA];
  var SARPRAS_ROLES = [ROLES.MANAJERIAL, ROLES.ADMIN_SARPRAS];

  var MENU_MASTER = [
    { id: 'portal', label: 'Portal Utama', grup: 'portal', ikon: 'home', roles: ALL_ROLES },
    { id: 'servicedesk', label: 'Servicedesk & FAQ', grup: 'portal', ikon: 'life-buoy', roles: ALL_ROLES },
    { id: 'ajukan', label: 'Ajukan Layanan', grup: 'portal', ikon: 'file-plus', roles: ALL_ROLES },
    { id: 'tiket', label: 'Pelacakan Tiket', grup: 'portal', ikon: 'ticket', roles: ALL_ROLES },
    { id: 'jadwal', label: 'Jadwal Fasilitas', grup: 'sarpras', ikon: 'calendar', roles: ALL_ROLES },
    { id: 'media-planner', label: 'Media & Content Plan', grup: 'media', ikon: 'clapperboard', roles: MEDIA_ROLES },
    { id: 'dam', label: 'Digital Asset (DAM)', grup: 'media', ikon: 'folder-image', roles: MEDIA_ROLES },
    { id: 'media-analytics', label: 'Media Analytics & KPI', grup: 'media', ikon: 'bar-chart', roles: MEDIA_ROLES },
    { id: 'humas', label: 'Humas & Agenda', grup: 'media', ikon: 'megaphone', roles: HUMAS_ROLES },
    { id: 'inventaris', label: 'Inventaris & Aset QR', grup: 'sarpras', ikon: 'qr-code', roles: SARPRAS_ROLES },
    { id: 'pemeliharaan', label: 'Papan Pemeliharaan', grup: 'sarpras', ikon: 'wrench', roles: SARPRAS_ROLES },
    { id: 'pengadaan', label: 'Procurement (6 Tahap)', grup: 'sarpras', ikon: 'shopping-bag', roles: SARPRAS_ROLES },
    { id: 'eksekutif', label: 'Executive Summary', grup: 'manajerial', ikon: 'shield-check', roles: [ROLES.MANAJERIAL] }
  ];

  // ==========================================================================
  // HELPER UTILITAS
  // ==========================================================================
  function galat(code, message, fields) {
    var e = new Error(message || 'Terjadi kesalahan.');
    e.code = code || 'SERVER';
    if (fields) e.fields = fields;
    return e;
  }

  function normEmail(s) {
    return String(s || '').trim().toLowerCase();
  }

  function formatTgl(iso) {
    if (!iso) return '';
    return String(iso).slice(0, 10);
  }

  function parseMs(str) {
    if (!str) return 0;
    var s = String(str).replace(' ', 'T');
    var d = new Date(s);
    return isNaN(d.getTime()) ? 0 : d.getTime();
  }

  function daftarAksi(nama, spec) {
    CC.A[nama] = spec;
  }

  function buatId(prefix, tabel, kolomId) {
    var rows = CC.env.db.all(tabel);
    var tahun = new Date().getFullYear();
    var seq = CC.env.nextSeq ? CC.env.nextSeq(prefix + '_' + tahun, rows.length) : (rows.length + 1);
    var pad = String(seq);
    while (pad.length < 3) pad = '0' + pad;
    return prefix + '-' + tahun + '-' + pad;
  }

  // ==========================================================================
  // VERIFIKASI TOKEN & DISPATCHER
  // ==========================================================================
  CC.verifikasiToken = function (token, sesiOut) {
    if (!token || !CC.env.verifyToken) return null;
    var u = CC.env.verifyToken(token);
    if (!u) return null;
    // Sliding session: perbarui token jika sudah melewati 50% masa berlaku
    if (sesiOut && u.exp && u.iat && CC.env.buatSesi) {
      var durasi = u.exp - u.iat;
      if (Date.now() - u.iat > durasi * 0.5) {
        sesiOut.tokenBaru = CC.env.buatSesi(u.id, u.email, u.role, u.nama, u.unit, u.darurat);
      }
    }
    return u;
  };

  CC.handle = function (req) {
    try {
      var action = req.action;
      var spec = CC.A[action];
      if (!spec) {
        return { ok: false, error: { code: 'NOT_FOUND', message: 'Aksi tidak dikenal: ' + action } };
      }

      var sesiOut = {};
      var user = null;
      if (!spec.publik) {
        user = CC.verifikasiToken(req.token, sesiOut);
        if (!user) {
          return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir atau belum masuk. Silakan login kembali.' } };
        }
        if (spec.roles && spec.roles.indexOf(user.role) === -1) {
          return { ok: false, error: { code: 'FORBIDDEN', message: 'Akses ditolak untuk peran ' + user.role + '.' } };
        }
      } else if (req.token) {
        user = CC.verifikasiToken(req.token, sesiOut);
      }

      var ctx = { user: user, now: CC.env.now(), env: CC.env };
      var runFn = function () { return spec.fn(ctx, req.payload || {}); };
      var data = spec.tulis ? CC.env.lock(runFn) : runFn();

      var res = { ok: true, data: data };
      if (sesiOut.tokenBaru) res.tokenBaru = sesiOut.tokenBaru;
      return res;
    } catch (err) {
      return {
        ok: false,
        error: {
          code: err.code || 'SERVER',
          message: err.message || 'Terjadi kesalahan pada server.',
          fields: err.fields || null
        }
      };
    }
  };

  // ==========================================================================
  // VALIDASI ANTI-DOUBLE BOOKING (FITUR KUNCI #2)
  // ==========================================================================
  function cekBentrokJadwal(asetId, tglMulai, tglSelesai, abaikanTiketId) {
    if (!asetId || !tglMulai || !tglSelesai) return null;
    var m1 = parseMs(tglMulai);
    var s1 = parseMs(tglSelesai);
    if (!m1 || !s1 || s1 <= m1) {
      throw galat('VALIDATION', 'Tanggal/jam selesai harus lebih besar dari waktu mulai.', { Tgl_Selesai: 'Waktu selesai tidak valid.' });
    }
    var tiket = CC.env.db.all('Tiket_Layanan');
    for (var i = 0; i < tiket.length; i++) {
      var t = tiket[i];
      if (abaikanTiketId && t.ID_Tiket === abaikanTiketId) continue;
      if (t.Kategori !== 'Peminjaman') continue;
      if (t.Status !== 'Disetujui') continue;
      if (String(t.ID_Aset_Terkait) !== String(asetId)) continue;
      var m2 = parseMs(t.Tgl_Mulai);
      var s2 = parseMs(t.Tgl_Selesai);
      if (m1 < s2 && s1 > m2) {
        return t;
      }
    }
    return null;
  }

  // ==========================================================================
  // 1. AUTENTIKASI & BOOT (1 PANGGILAN)
  // ==========================================================================
  daftarAksi('auth.login', {
    publik: true,
    tulis: false,
    fn: function (ctx, p) {
      var email = normEmail(p.email || p.username);
      var pin = String(p.pin || p.password || '').trim();
      if (!email) throw galat('VALIDATION', 'Email atau username wajib diisi.');

      // Akses darurat berbasis Script Properties (gas-rahasia-script-properties)
      if (CC.env.cekDarurat && email === CC.env.daruratUser()) {
        var hasilDarurat = CC.env.cekDarurat(pin);
        if (!hasilDarurat.ok) throw galat('AUTH_FAILED', hasilDarurat.message);
        var tokD = CC.env.buatSesi('USR-DARURAT', 'darurat@kampus.ac.id', ROLES.MANAJERIAL, 'Super Admin (Darurat)', 'Unit Media, Humas & Sarpras', true);
        return {
          token: tokD,
          me: { id: 'USR-DARURAT', email: 'darurat@kampus.ac.id', nama: 'Super Admin (Darurat)', role: ROLES.MANAJERIAL, unit: 'Unit Media, Humas & Sarpras', darurat: true }
        };
      }

      // Login Google ID Token (jika dikirim)
      if (p.googleIdToken && CC.env.verifikasiGoogle) {
        var gInfo = CC.env.verifikasiGoogle(p.googleIdToken);
        if (!gInfo || !gInfo.email) throw galat('AUTH_FAILED', 'Verifikasi Google OAuth gagal.');
        email = normEmail(gInfo.email);
      }

      var users = CC.env.db.all('Users_RBAC');
      var found = null;
      for (var i = 0; i < users.length; i++) {
        if (normEmail(users[i].Email) === email || String(users[i].User_ID).toLowerCase() === email) {
          found = users[i];
          break;
        }
      }
      if (!found) throw galat('AUTH_FAILED', 'Akun tidak ditemukan di Users_RBAC. Hubungi Admin Unit.');
      if (String(found.Status_Aktif).toLowerCase() === 'nonaktif' || found.Status_Aktif === false) {
        throw galat('AUTH_FAILED', 'Akun Anda berstatus nonaktif.');
      }

      // Verifikasi PIN/Password (jika tidak via Google OAuth)
      if (!p.googleIdToken && CC.env.verifikasiPin) {
        if (!CC.env.verifikasiPin(found, pin)) {
          throw galat('AUTH_FAILED', 'Kata sandi / PIN tidak sesuai.');
        }
      }

      var token = CC.env.buatSesi(found.User_ID, found.Email, found.Peran, found.Nama, found.Unit_Or_Ormawa, false);
      return {
        token: token,
        me: {
          id: found.User_ID,
          email: found.Email,
          nama: found.Nama,
          role: found.Peran,
          unit: found.Unit_Or_Ormawa
        }
      };
    }
  });

  daftarAksi('auth.boot', {
    publik: true,
    tulis: false,
    fn: function (ctx) {
      var u = ctx.user;
      var role = u ? u.role : ROLES.USER;
      var menu = MENU_MASTER.filter(function (m) {
        return m.roles.indexOf(role) !== -1;
      });

      var tiket = CC.env.db.all('Tiket_Layanan');
      var konten = CC.env.db.all('Media_ContentPlan');
      var maint = CC.env.db.all('Sarpras_Pemeliharaan');
      var pengadaan = CC.env.db.all('Sarpras_Pengadaan');
      var inventaris = CC.env.db.all('Sarpras_Inventaris');

      var menungguTiket = tiket.filter(function (t) { return t.Status === 'Menunggu' || t.Status === 'Diproses'; }).length;
      var reviewKonten = konten.filter(function (k) { return k.Status_Approval === 'Review' || k.Status_Approval === 'Revisi'; }).length;
      var antreMaint = maint.filter(function (m) { return m.Status_Kanban !== 'Selesai'; }).length;
      var pendingProc = pengadaan.filter(function (p) { return p.Status_Approval === 'Menunggu'; }).length;

      return {
        me: u || { id: 'GUEST', email: '', nama: 'Pengunjung Kampus', role: ROLES.USER, unit: 'Publik', guest: true },
        menu: menu,
        badge: {
          tiket: menungguTiket,
          'media-planner': reviewKonten,
          pemeliharaan: antreMaint,
          pengadaan: pendingProc,
          eksekutif: menungguTiket + reviewKonten + pendingProc
        },
        branding: {
          nama: 'SIM-HUMAS & SARPRAS',
          subjudul: 'Portal Layanan Terpadu Media, Humas, dan Sarana Prasarana',
          kampus: 'Portal Layanan Administrasi & Media Kampus'
        },
        ringkasan: {
          tiketAktif: menungguTiket,
          asetTersedia: inventaris.filter(function (a) { return a.Status_Pinjam === 'Tersedia'; }).length,
          totalAset: inventaris.length,
          kontenBulanIni: konten.length,
          agendaAktif: CC.env.db.all('Humas_Berita_Agenda').filter(function (h) { return h.Tipe !== 'Berita_Jembatan'; }).length
        },
        googleClientId: CC.env.prop ? CC.env.prop('GOOGLE_CLIENT_ID', '') : ''
      };
    }
  });

  // ==========================================================================
  // 2. PORTAL UTAMA & SERVICEDESK (MODUL 1 & 2)
  // ==========================================================================
  daftarAksi('portal.data', {
    publik: true,
    tulis: false,
    fn: function () {
      var humas = CC.env.db.all('Humas_Berita_Agenda');
      var berita = humas.filter(function (h) { return h.Tipe === 'Berita_Jembatan'; }).slice(0, 8);
      var agenda = humas.filter(function (h) { return h.Tipe === 'Agenda_Rektor' || h.Tipe === 'Agenda_Kampus'; }).slice(0, 6);
      var tiket = CC.env.db.all('Tiket_Layanan');
      var inventaris = CC.env.db.all('Sarpras_Inventaris');
      var konten = CC.env.db.all('Media_ContentPlan');

      // Agregasi tren tiket per bulan (6 bulan terakhir)
      var perBulan = {};
      var perKategori = {};
      tiket.forEach(function (t) {
        var bln = String(t.Tanggal_Masuk || '').slice(0, 7) || '2026-12';
        perBulan[bln] = (perBulan[bln] || 0) + 1;
        var kat = t.Kategori || 'Lainnya';
        if (!perKategori[kat]) perKategori[kat] = { total: 0, selesai: 0 };
        perKategori[kat].total++;
        if (t.Status === 'Selesai' || t.Status === 'Disetujui') perKategori[kat].selesai++;
      });

      return {
        stats: {
          tiketAktif: tiket.filter(function (t) { return t.Status === 'Menunggu' || t.Status === 'Diproses'; }).length,
          tiketSelesai: tiket.filter(function (t) { return t.Status === 'Selesai' || t.Status === 'Disetujui'; }).length,
          asetTersedia: inventaris.filter(function (a) { return a.Status_Pinjam === 'Tersedia'; }).length,
          totalAset: inventaris.length,
          kontenTotal: konten.length,
          agendaTotal: agenda.length
        },
        berita: berita,
        agenda: agenda,
        grafik: {
          perBulan: perBulan,
          perKategori: perKategori
        }
      };
    }
  });

  // Lacak tiket cepat (publik berdasarkan ID Tiket)
  daftarAksi('tiket.lacak', {
    publik: true,
    tulis: false,
    fn: function (ctx, p) {
      var id = String(p.id || '').trim().toUpperCase();
      if (!id) throw galat('VALIDATION', 'Masukkan nomor tiket (contoh: TKT-2026-001).');
      var all = CC.env.db.all('Tiket_Layanan');
      var found = null;
      for (var i = 0; i < all.length; i++) {
        if (String(all[i].ID_Tiket).toUpperCase() === id) { found = all[i]; break; }
      }
      if (!found) throw galat('NOT_FOUND', 'Tiket ' + id + ' tidak ditemukan.');
      var komentar = CC.env.db.all('Komentar_SatuPintu').filter(function (k) { return k.Ref_ID === found.ID_Tiket; });
      return { tiket: found, komentar: komentar };
    }
  });

  // ==========================================================================
  // 3. AJUKAN LAYANAN & PELACAKAN TIKET (MODUL 3 & 4)
  // ==========================================================================
  daftarAksi('tiket.list', {
    publik: true,
    tulis: false,
    fn: function (ctx, p) {
      var rows = CC.env.db.all('Tiket_Layanan');
      // Jika user umum login, tetap tampilkan miliknya + tiket publik ringkas jika diminta
      if (ctx.user && ctx.user.role === ROLES.USER && !p.semua) {
        rows = rows.filter(function (r) {
          return r.ID_Pengaju === ctx.user.id || normEmail(r.Email_Pengaju) === normEmail(ctx.user.email);
        });
      }
      if (p.kategori && p.kategori !== 'Semua') {
        rows = rows.filter(function (r) { return r.Kategori === p.kategori; });
      }
      if (p.status && p.status !== 'Semua') {
        rows = rows.filter(function (r) { return r.Status === p.status; });
      }
      if (p.q) {
        var q = String(p.q).toLowerCase();
        rows = rows.filter(function (r) {
          return (String(r.ID_Tiket) + ' ' + String(r.Judul_Kebutuhan) + ' ' + String(r.Nama_Pengaju || '') + ' ' + String(r.Kategori)).toLowerCase().indexOf(q) !== -1;
        });
      }
      rows = rows.slice().sort(function (a, b) { return String(b.Tanggal_Masuk).localeCompare(String(a.Tanggal_Masuk)); });
      var aset = CC.env.db.all('Sarpras_Inventaris');
      return { items: rows, aset: aset };
    }
  });

  daftarAksi('tiket.cekBentrok', {
    publik: true,
    tulis: false,
    fn: function (ctx, p) {
      var bentrok = cekBentrokJadwal(p.ID_Aset_Terkait, p.Tgl_Mulai, p.Tgl_Selesai, p.abaikan);
      return {
        tersedia: !bentrok,
        bentrok: bentrok ? { ID_Tiket: bentrok.ID_Tiket, Judul: bentrok.Judul_Kebutuhan, Tgl_Mulai: bentrok.Tgl_Mulai, Tgl_Selesai: bentrok.Tgl_Selesai } : null
      };
    }
  });

  daftarAksi('tiket.buat', {
    publik: true,
    tulis: true,
    fn: function (ctx, p) {
      if (!p.Kategori || !p.Judul_Kebutuhan) {
        throw galat('VALIDATION', 'Kategori dan Judul Kebutuhan wajib diisi.');
      }

      // Validasi Anti-Double Booking di dalam Lock!
      if (p.Kategori === 'Peminjaman' && p.ID_Aset_Terkait) {
        var bentrok = cekBentrokJadwal(p.ID_Aset_Terkait, p.Tgl_Mulai, p.Tgl_Selesai, null);
        if (bentrok) {
          throw galat('CONFLICT', 'Jadwal bentrok dengan peminjaman disetujui (' + bentrok.ID_Tiket + ': ' + bentrok.Judul_Kebutuhan + ' pada ' + bentrok.Tgl_Mulai + ' s.d. ' + bentrok.Tgl_Selesai + ').');
        }
      }

      var idTiket = buatId('TKT', 'Tiket_Layanan', 'ID_Tiket');
      var urlLampiran = p.URL_Lampiran_Drive || '';
      if (p.fileBase64 && p.fileName && CC.env.simpanDrive) {
        urlLampiran = CC.env.simpanDrive('01_Surat_Peminjaman_Eksternal', p.fileName, p.fileBase64, p.fileMime);
      }

      var picDefault = p.Kategori === 'Liputan' || p.Kategori === 'Surat_Eksternal' ? 'Admin Media & Humas' : 'Admin Sarpras';
      var row = {
        id: idTiket,
        ID_Tiket: idTiket,
        Tanggal_Masuk: ctx.now,
        Kategori: p.Kategori,
        ID_Pengaju: ctx.user ? ctx.user.id : (p.ID_Pengaju || 'PUB'),
        Nama_Pengaju: ctx.user ? ctx.user.nama : (p.Nama_Pengaju || 'Pengguna Kampus'),
        Email_Pengaju: ctx.user ? ctx.user.email : (p.Email_Pengaju || ''),
        Unit_Pengaju: ctx.user ? ctx.user.unit : (p.Unit_Pengaju || 'Umum'),
        Judul_Kebutuhan: String(p.Judul_Kebutuhan).trim(),
        Detail_Deskripsi: String(p.Detail_Deskripsi || '').trim(),
        ID_Aset_Terkait: p.ID_Aset_Terkait || '',
        Tgl_Mulai: p.Tgl_Mulai || '',
        Tgl_Selesai: p.Tgl_Selesai || '',
        Butuh_Liputan: p.Butuh_Liputan ? 'TRUE' : 'FALSE',
        URL_Lampiran_Drive: urlLampiran,
        Status: 'Menunggu',
        PIC: picDefault,
        URL_Bukti_Selesai: ''
      };
      CC.env.db.insert('Tiket_Layanan', [row]);

      // Otomatis buat kartu Pemeliharaan jika kategori = Kerusakan
      if (p.Kategori === 'Kerusakan') {
        var idMaint = buatId('MNT', 'Sarpras_Pemeliharaan', 'ID_Maint');
        CC.env.db.insert('Sarpras_Pemeliharaan', [{
          id: idMaint,
          ID_Maint: idMaint,
          Kode_Aset: p.ID_Aset_Terkait || 'UMUM',
          Laporan_Kerusakan: row.Judul_Kebutuhan + ' — ' + row.Detail_Deskripsi,
          Pelapor: row.Nama_Pengaju,
          Prioritas: p.Prioritas || 'Sedang',
          Status_Kanban: 'Antrean',
          Teknisi: 'Belum Ditugaskan',
          Biaya_Perbaikan: 0,
          Foto_Sebelum: urlLampiran,
          Foto_Sesudah: ''
        }]);
      }

      // Otomatis buat usulan Pengadaan jika kategori = Pengadaan
      if (p.Kategori === 'Pengadaan') {
        var idProc = buatId('PRC', 'Sarpras_Pengadaan', 'ID_Pengadaan');
        CC.env.db.insert('Sarpras_Pengadaan', [{
          id: idProc,
          ID_Pengadaan: idProc,
          Pengaju: row.Nama_Pengaju + ' (' + row.Unit_Pengaju + ')',
          Nama_Barang: row.Judul_Kebutuhan,
          Spesifikasi: row.Detail_Deskripsi,
          Qty: Number(p.Qty) || 1,
          Alasan_Kebutuhan: row.Detail_Deskripsi,
          Vendor_1_Harga: 0,
          Vendor_2_Harga: 0,
          Vendor_Terpilih: '-',
          Tahap: '1_Usulan',
          Status_Approval: 'Menunggu'
        }]);
      }

      // Otomatis catat ke Humas jika Surat_Eksternal
      if (p.Kategori === 'Surat_Eksternal') {
        var idHms = buatId('HMS', 'Humas_Berita_Agenda', 'ID_Item');
        CC.env.db.insert('Humas_Berita_Agenda', [{
          id: idHms,
          ID_Item: idHms,
          Tipe: 'Surat_Eksternal',
          Judul: row.Judul_Kebutuhan,
          Ringkasan: row.Detail_Deskripsi,
          Thumbnail_URL: '',
          Link_Web_Resmi: urlLampiran,
          Tanggal_Kegiatan: formatTgl(p.Tgl_Mulai || ctx.now),
          Lokasi: p.Lokasi || 'Kampus',
          Instansi_Eksternal: p.Instansi_Eksternal || row.Unit_Pengaju,
          Status: 'Diterima'
        }]);
      }

      // Masukkan notifikasi ke antrean (di luar jalur respons!)
      if (CC.env.antreNotif && row.Email_Pengaju) {
        CC.env.antreNotif('EMAIL', row.Email_Pengaju, 'Tiket Baru ' + idTiket + ': ' + row.Judul_Kebutuhan, 'Pengajuan Anda telah diterima dengan nomor tiket ' + idTiket + '.');
      }

      return { tiket: row };
    }
  });

  // Update Status Tiket + INTEGRASI LINTAS DIVISI OTOMATIS (FITUR KUNCI #1)
  daftarAksi('tiket.ubahStatus', {
    roles: [ROLES.MANAJERIAL, ROLES.ADMIN_MEDIA, ROLES.ADMIN_SARPRAS],
    tulis: true,
    fn: function (ctx, p) {
      var id = p.ID_Tiket;
      var t = CC.env.db.get('Tiket_Layanan', id);
      if (!t) throw galat('NOT_FOUND', 'Tiket tidak ditemukan.');

      var statusBaru = p.Status || t.Status;
      if (statusBaru === 'Disetujui' && t.Kategori === 'Peminjaman' && t.ID_Aset_Terkait) {
        var bentrok = cekBentrokJadwal(t.ID_Aset_Terkait, t.Tgl_Mulai, t.Tgl_Selesai, t.ID_Tiket);
        if (bentrok) {
          throw galat('CONFLICT', 'Tidak bisa disetujui: jadwal bentrok dengan ' + bentrok.ID_Tiket + '.');
        }
      }

      var patch = { Status: statusBaru };
      if (p.PIC) patch.PIC = p.PIC;
      if (p.URL_Bukti_Selesai) patch.URL_Bukti_Selesai = p.URL_Bukti_Selesai;
      CC.env.db.update('Tiket_Layanan', id, patch);

      var autoSync = [];
      // FITUR KUNCI #1: Peminjaman disetujui + Butuh_Liputan == TRUE -> Auto Humas Agenda + Media Content Plan!
      var butuhLiputan = String(t.Butuh_Liputan).toUpperCase() === 'TRUE' || t.Butuh_Liputan === true;
      if (statusBaru === 'Disetujui' && t.Kategori === 'Peminjaman' && butuhLiputan) {
        var idAgenda = buatId('HMS', 'Humas_Berita_Agenda', 'ID_Item');
        CC.env.db.insert('Humas_Berita_Agenda', [{
          id: idAgenda,
          ID_Item: idAgenda,
          Tipe: 'Agenda_Kampus',
          Judul: '[Auto-Sarpras] ' + t.Judul_Kebutuhan,
          Ringkasan: 'Otomatis dari persetujuan peminjaman ' + t.ID_Tiket + ' (' + (t.Nama_Pengaju || '') + '). ' + (t.Detail_Deskripsi || ''),
          Thumbnail_URL: '',
          Link_Web_Resmi: '',
          Tanggal_Kegiatan: t.Tgl_Mulai || formatTgl(ctx.now),
          Lokasi: t.ID_Aset_Terkait || 'Kampus',
          Instansi_Eksternal: t.Unit_Pengaju || 'Internal Kampus',
          Status: 'Terjadwal'
        }]);
        autoSync.push('Agenda Humas (' + idAgenda + ')');

        var idKonten = buatId('CNT', 'Media_ContentPlan', 'ID_Konten');
        CC.env.db.insert('Media_ContentPlan', [{
          id: idKonten,
          ID_Konten: idKonten,
          Kanal: 'IG',
          Judul_Konten: '[Auto-Liputan] ' + t.Judul_Kebutuhan,
          Brief_Arahan: 'Liputan & publikasi acara dari tiket ' + t.ID_Tiket + ' di ' + (t.ID_Aset_Terkait || 'Kampus') + ' (' + t.Tgl_Mulai + ').',
          Tanggal_Tayang: formatTgl(t.Tgl_Mulai || ctx.now),
          PIC_Tim_Media: 'Belum Ditugaskan',
          Status_Approval: 'Draft',
          Link_Asset_Drive: '',
          Link_Postingan: '',
          Skor_Evaluasi: 0
        }]);
        autoSync.push('Draft Content Plan (' + idKonten + ')');
      }

      // Sinkronisasi ke antrean Google Calendar & Email
      if (statusBaru === 'Disetujui' && CC.env.antreNotif) {
        if (t.Tgl_Mulai) {
          CC.env.antreNotif('GCAL', t.ID_Aset_Terkait || 'Kampus', t.Judul_Kebutuhan, JSON.stringify({ mulai: t.Tgl_Mulai, selesai: t.Tgl_Selesai || t.Tgl_Mulai, desc: t.Detail_Deskripsi }));
        }
        if (t.Email_Pengaju) {
          CC.env.antreNotif('EMAIL', t.Email_Pengaju, 'Tiket Disetujui: ' + t.ID_Tiket, 'Pengajuan "' + t.Judul_Kebutuhan + '" telah DISETUJUI.');
        }
      }

      // Catat di thread satu pintu jika ada catatan
      if (p.catatan) {
        var idK = buatId('KMT', 'Komentar_SatuPintu', 'ID_Komentar');
        CC.env.db.insert('Komentar_SatuPintu', [{
          id: idK,
          ID_Komentar: idK,
          Ref_ID: id,
          Pengirim: ctx.user.nama,
          Peran: ctx.user.role,
          Pesan: '[Status -> ' + statusBaru + '] ' + p.catatan,
          Timestamp: ctx.now
        }]);
      }

      return { ID_Tiket: id, Status: statusBaru, autoSync: autoSync };
    }
  });

  // ==========================================================================
  // 4. KOMUNIKASI SATU PINTU BERBASIS KONTEKS (FITUR KUNCI #4)
  // ==========================================================================
  daftarAksi('komentar.list', {
    publik: true,
    tulis: false,
    fn: function (ctx, p) {
      var ref = String(p.Ref_ID || '').trim();
      var rows = CC.env.db.all('Komentar_SatuPintu').filter(function (k) { return k.Ref_ID === ref; });
      return { items: rows };
    }
  });

  daftarAksi('komentar.kirim', {
    roles: ALL_ROLES,
    tulis: true,
    fn: function (ctx, p) {
      if (!p.Ref_ID || !String(p.Pesan || '').trim()) {
        throw galat('VALIDATION', 'Ref_ID dan pesan wajib diisi.');
      }
      var idK = buatId('KMT', 'Komentar_SatuPintu', 'ID_Komentar');
      var row = {
        id: idK,
        ID_Komentar: idK,
        Ref_ID: String(p.Ref_ID).trim(),
        Pengirim: ctx.user.nama,
        Peran: ctx.user.role,
        Pesan: String(p.Pesan).trim(),
        Timestamp: ctx.now
      };
      CC.env.db.insert('Komentar_SatuPintu', [row]);
      return { item: row };
    }
  });

  // ==========================================================================
  // 5. MEDIA CENTER & CONTENT PLANNER (MODUL 5)
  // ==========================================================================
  daftarAksi('media.planner.list', {
    roles: MEDIA_ROLES,
    tulis: false,
    fn: function (ctx, p) {
      var rows = CC.env.db.all('Media_ContentPlan');
      if (p.kanal && p.kanal !== 'Semua') rows = rows.filter(function (r) { return r.Kanal === p.kanal; });
      if (p.status && p.status !== 'Semua') rows = rows.filter(function (r) { return r.Status_Approval === p.status; });
      var tim = CC.env.db.all('Users_RBAC').filter(function (u) {
        return u.Peran === ROLES.TIM_MEDIA || u.Peran === ROLES.ADMIN_MEDIA;
      });
      return { items: rows, timMedia: tim };
    }
  });

  daftarAksi('media.planner.simpan', {
    roles: MEDIA_ROLES,
    tulis: true,
    fn: function (ctx, p) {
      if (!p.Judul_Konten) throw galat('VALIDATION', 'Judul Konten wajib diisi.');
      if (p.ID_Konten) {
        var existing = CC.env.db.get('Media_ContentPlan', p.ID_Konten);
        if (!existing) throw galat('NOT_FOUND', 'Item konten tidak ditemukan.');
        // Hanya Manajerial / Admin_Media yang boleh mengubah ke Approved
        if (p.Status_Approval === 'Approved' && ctx.user.role === ROLES.TIM_MEDIA) {
          throw galat('FORBIDDEN', 'Persetujuan akhir (Approved) hanya oleh Kepala Unit atau Admin Media.');
        }
        CC.env.db.update('Media_ContentPlan', p.ID_Konten, {
          Kanal: p.Kanal || existing.Kanal,
          Judul_Konten: p.Judul_Konten,
          Brief_Arahan: p.Brief_Arahan !== undefined ? p.Brief_Arahan : existing.Brief_Arahan,
          Tanggal_Tayang: p.Tanggal_Tayang || existing.Tanggal_Tayang,
          PIC_Tim_Media: p.PIC_Tim_Media || existing.PIC_Tim_Media,
          Status_Approval: p.Status_Approval || existing.Status_Approval,
          Link_Asset_Drive: p.Link_Asset_Drive !== undefined ? p.Link_Asset_Drive : existing.Link_Asset_Drive,
          Link_Postingan: p.Link_Postingan !== undefined ? p.Link_Postingan : existing.Link_Postingan,
          Skor_Evaluasi: p.Skor_Evaluasi !== undefined ? Number(p.Skor_Evaluasi) : existing.Skor_Evaluasi
        });
        return { ID_Konten: p.ID_Konten, updated: true };
      }

      var idC = buatId('CNT', 'Media_ContentPlan', 'ID_Konten');
      var row = {
        id: idC,
        ID_Konten: idC,
        Kanal: p.Kanal || 'IG',
        Judul_Konten: String(p.Judul_Konten).trim(),
        Brief_Arahan: String(p.Brief_Arahan || '').trim(),
        Tanggal_Tayang: p.Tanggal_Tayang || formatTgl(ctx.now),
        PIC_Tim_Media: p.PIC_Tim_Media || ctx.user.nama,
        Status_Approval: p.Status_Approval || 'Draft',
        Link_Asset_Drive: p.Link_Asset_Drive || '',
        Link_Postingan: p.Link_Postingan || '',
        Skor_Evaluasi: Number(p.Skor_Evaluasi) || 0
      };
      CC.env.db.insert('Media_ContentPlan', [row]);
      return { item: row };
    }
  });

  // ==========================================================================
  // 6. DIGITAL ASSET MANAGEMENT — DAM (MODUL 6)
  // ==========================================================================
  daftarAksi('media.dam.list', {
    roles: MEDIA_ROLES,
    tulis: false,
    fn: function (ctx, p) {
      var rows = CC.env.db.all('Media_DAM');
      if (p.folder && p.folder !== 'Semua') rows = rows.filter(function (r) { return r.Folder === p.folder; });
      if (p.tipe && p.tipe !== 'Semua') rows = rows.filter(function (r) { return r.Tipe === p.tipe; });
      return { items: rows };
    }
  });

  daftarAksi('media.dam.tambah', {
    roles: MEDIA_ROLES,
    tulis: true,
    fn: function (ctx, p) {
      if (!p.Nama_Aset) throw galat('VALIDATION', 'Nama aset wajib diisi.');
      var url = p.URL_Drive || '';
      if (p.fileBase64 && p.fileName && CC.env.simpanDrive) {
        url = CC.env.simpanDrive('02_DAM_Media_Kampus', p.fileName, p.fileBase64, p.fileMime);
      }
      var idA = buatId('DAM', 'Media_DAM', 'ID_Asset');
      var row = {
        id: idA,
        ID_Asset: idA,
        Nama_Aset: String(p.Nama_Aset).trim(),
        Tipe: p.Tipe || 'Foto Liputan',
        Folder: p.Folder || '02_DAM_Media_Kampus',
        Ukuran: p.Ukuran || (p.fileBase64 ? 'Upload <10MB' : 'Direct Drive Link'),
        URL_Drive: url,
        Pengunggah: ctx.user.nama,
        Tanggal: formatTgl(ctx.now)
      };
      CC.env.db.insert('Media_DAM', [row]);
      return { item: row };
    }
  });

  // ==========================================================================
  // 7. MEDIA ANALYTICS & KPI (MODUL 7)
  // ==========================================================================
  daftarAksi('media.analytics.list', {
    roles: MEDIA_ROLES,
    tulis: false,
    fn: function () {
      var logs = CC.env.db.all('Media_Analytics');
      var konten = CC.env.db.all('Media_ContentPlan');
      // Hitung produktivitas per anggota tim media
      var prod = {};
      konten.forEach(function (k) {
        var pic = k.PIC_Tim_Media || 'Belum Ditugaskan';
        prod[pic] = (prod[pic] || 0) + 1;
      });
      return { items: logs, produktivitas: prod };
    }
  });

  daftarAksi('media.analytics.simpan', {
    roles: MEDIA_ROLES,
    tulis: true,
    fn: function (ctx, p) {
      if (!p.Periode_Bulan || !p.Kanal) throw galat('VALIDATION', 'Periode dan Kanal wajib diisi.');
      var idL = buatId('ANL', 'Media_Analytics', 'ID_Log');
      var target = Number(p.Target_KPI) || 100;
      var jml = Number(p.Jumlah_Konten) || 0;
      var realisasi = p.Realisasi_Persen ? Number(p.Realisasi_Persen) : Math.min(150, Math.round((jml / Math.max(1, target)) * 100));
      var row = {
        id: idL,
        ID_Log: idL,
        Periode_Bulan: p.Periode_Bulan,
        Kanal: p.Kanal,
        Followers: Number(p.Followers) || 0,
        Reach_Views: Number(p.Reach_Views) || 0,
        Engagement_Rate: Number(p.Engagement_Rate) || 0,
        Jumlah_Konten: jml,
        Target_KPI: target,
        Realisasi_Persen: realisasi
      };
      CC.env.db.insert('Media_Analytics', [row]);
      return { item: row };
    }
  });

  // ==========================================================================
  // 8. HUMAS CENTER, AGENDA & BERITA JEMBATAN (MODUL 8)
  // ==========================================================================
  daftarAksi('humas.list', {
    roles: HUMAS_ROLES,
    tulis: false,
    fn: function (ctx, p) {
      var rows = CC.env.db.all('Humas_Berita_Agenda');
      if (p.tipe && p.tipe !== 'Semua') rows = rows.filter(function (r) { return r.Tipe === p.tipe; });
      return { items: rows };
    }
  });

  daftarAksi('humas.simpan', {
    roles: HUMAS_ROLES,
    tulis: true,
    fn: function (ctx, p) {
      if (!p.Judul || !p.Tipe) throw galat('VALIDATION', 'Tipe dan Judul wajib diisi.');
      if (p.ID_Item) {
        CC.env.db.update('Humas_Berita_Agenda', p.ID_Item, {
          Tipe: p.Tipe,
          Judul: p.Judul,
          Ringkasan: p.Ringkasan || '',
          Thumbnail_URL: p.Thumbnail_URL || '',
          Link_Web_Resmi: p.Link_Web_Resmi || '',
          Tanggal_Kegiatan: p.Tanggal_Kegiatan || formatTgl(ctx.now),
          Lokasi: p.Lokasi || '',
          Instansi_Eksternal: p.Instansi_Eksternal || '',
          Status: p.Status || 'Aktif'
        });
        return { ID_Item: p.ID_Item, updated: true };
      }
      var idH = buatId('HMS', 'Humas_Berita_Agenda', 'ID_Item');
      var row = {
        id: idH,
        ID_Item: idH,
        Tipe: p.Tipe,
        Judul: String(p.Judul).trim(),
        Ringkasan: String(p.Ringkasan || '').trim(),
        Thumbnail_URL: p.Thumbnail_URL || '',
        Link_Web_Resmi: p.Link_Web_Resmi || '',
        Tanggal_Kegiatan: p.Tanggal_Kegiatan || formatTgl(ctx.now),
        Lokasi: p.Lokasi || 'Kampus',
        Instansi_Eksternal: p.Instansi_Eksternal || 'Internal',
        Status: p.Status || (p.Tipe === 'Surat_Eksternal' ? 'Diterima' : 'Terjadwal')
      };
      CC.env.db.insert('Humas_Berita_Agenda', [row]);
      if ((p.Tipe === 'Agenda_Rektor' || p.Tipe === 'Agenda_Kampus') && CC.env.antreNotif) {
        CC.env.antreNotif('GCAL', row.Lokasi, row.Judul, JSON.stringify({ mulai: row.Tanggal_Kegiatan, selesai: row.Tanggal_Kegiatan, desc: row.Ringkasan }));
      }
      return { item: row };
    }
  });

  // ==========================================================================
  // 9. INVENTARIS & ASET QR (MODUL 9)
  // ==========================================================================
  daftarAksi('sarpras.inventaris.list', {
    publik: true,
    tulis: false,
    fn: function (ctx, p) {
      var rows = CC.env.db.all('Sarpras_Inventaris');
      if (p.kategori && p.kategori !== 'Semua') rows = rows.filter(function (r) { return r.Kategori === p.kategori; });
      if (p.kondisi && p.kondisi !== 'Semua') rows = rows.filter(function (r) { return r.Kondisi === p.kondisi; });
      return { items: rows };
    }
  });

  daftarAksi('sarpras.inventaris.simpan', {
    roles: SARPRAS_ROLES,
    tulis: true,
    fn: function (ctx, p) {
      if (!p.Nama_Aset) throw galat('VALIDATION', 'Nama Aset wajib diisi.');
      if (p.Kode_Aset && CC.env.db.get('Sarpras_Inventaris', p.Kode_Aset)) {
        CC.env.db.update('Sarpras_Inventaris', p.Kode_Aset, {
          Nama_Aset: p.Nama_Aset,
          Kategori: p.Kategori || 'Lainnya',
          Lokasi: p.Lokasi || '',
          Kondisi: p.Kondisi || 'Baik',
          Status_Pinjam: p.Status_Pinjam || 'Tersedia',
          Terakhir_Dicek: formatTgl(ctx.now)
        });
        return { Kode_Aset: p.Kode_Aset, updated: true };
      }
      var kode = p.Kode_Aset || buatId('AST', 'Sarpras_Inventaris', 'Kode_Aset');
      var qrHash = CC.env.hmacPendek ? CC.env.hmacPendek(kode) : ('QR-' + kode);
      var row = {
        id: kode,
        Kode_Aset: kode,
        QR_Hash: qrHash,
        Nama_Aset: String(p.Nama_Aset).trim(),
        Kategori: p.Kategori || 'Elektronik',
        Lokasi: p.Lokasi || 'Gudang Sarpras',
        Kondisi: p.Kondisi || 'Baik',
        Status_Pinjam: p.Status_Pinjam || 'Tersedia',
        Terakhir_Dicek: formatTgl(ctx.now)
      };
      CC.env.db.insert('Sarpras_Inventaris', [row]);
      return { item: row };
    }
  });

  // ==========================================================================
  // 10. PAPAN PEMELIHARAAN KANBAN (MODUL 10)
  // ==========================================================================
  daftarAksi('sarpras.maint.list', {
    roles: SARPRAS_ROLES,
    tulis: false,
    fn: function () {
      return { items: CC.env.db.all('Sarpras_Pemeliharaan') };
    }
  });

  daftarAksi('sarpras.maint.simpan', {
    roles: SARPRAS_ROLES,
    tulis: true,
    fn: function (ctx, p) {
      if (p.ID_Maint && CC.env.db.get('Sarpras_Pemeliharaan', p.ID_Maint)) {
        var patch = {};
        ['Status_Kanban', 'Prioritas', 'Teknisi', 'Biaya_Perbaikan', 'Foto_Sesudah', 'Laporan_Kerusakan'].forEach(function (k) {
          if (p[k] !== undefined) patch[k] = k === 'Biaya_Perbaikan' ? Number(p[k]) : p[k];
        });
        CC.env.db.update('Sarpras_Pemeliharaan', p.ID_Maint, patch);
        // Sinkronkan kondisi aset di Inventaris
        var m = CC.env.db.get('Sarpras_Pemeliharaan', p.ID_Maint);
        if (m && m.Kode_Aset && CC.env.db.get('Sarpras_Inventaris', m.Kode_Aset)) {
          CC.env.db.update('Sarpras_Inventaris', m.Kode_Aset, {
            Kondisi: patch.Status_Kanban === 'Selesai' ? 'Baik' : 'Maintenance'
          });
        }
        return { ID_Maint: p.ID_Maint, updated: true };
      }
      var idM = buatId('MNT', 'Sarpras_Pemeliharaan', 'ID_Maint');
      var row = {
        id: idM,
        ID_Maint: idM,
        Kode_Aset: p.Kode_Aset || 'UMUM',
        Laporan_Kerusakan: String(p.Laporan_Kerusakan || '').trim(),
        Pelapor: p.Pelapor || ctx.user.nama,
        Prioritas: p.Prioritas || 'Sedang',
        Status_Kanban: p.Status_Kanban || 'Antrean',
        Teknisi: p.Teknisi || 'Tim Teknisi Sarpras',
        Biaya_Perbaikan: Number(p.Biaya_Perbaikan) || 0,
        Foto_Sebelum: p.Foto_Sebelum || '',
        Foto_Sesudah: ''
      };
      CC.env.db.insert('Sarpras_Pemeliharaan', [row]);
      return { item: row };
    }
  });

  // ==========================================================================
  // 11. JADWAL & BOOKING FASILITAS (MODUL 11)
  // ==========================================================================
  daftarAksi('sarpras.jadwal.list', {
    publik: true,
    tulis: false,
    fn: function () {
      var bookings = CC.env.db.all('Tiket_Layanan').filter(function (t) {
        return t.Kategori === 'Peminjaman' && t.Status !== 'Ditolak';
      });
      var aset = CC.env.db.all('Sarpras_Inventaris');
      return { bookings: bookings, aset: aset };
    }
  });

  // ==========================================================================
  // 12. PROCUREMENT MANAGEMENT — 6 TAHAP (MODUL 12)
  // ==========================================================================
  daftarAksi('sarpras.proc.list', {
    roles: SARPRAS_ROLES,
    tulis: false,
    fn: function () {
      return { items: CC.env.db.all('Sarpras_Pengadaan') };
    }
  });

  daftarAksi('sarpras.proc.simpan', {
    roles: SARPRAS_ROLES,
    tulis: true,
    fn: function (ctx, p) {
      if (p.ID_Pengadaan && CC.env.db.get('Sarpras_Pengadaan', p.ID_Pengadaan)) {
        if (p.Status_Approval === 'Disetujui' && ctx.user.role !== ROLES.MANAJERIAL) {
          throw galat('FORBIDDEN', 'Persetujuan akhir pengadaan hanya oleh Kepala Unit (Manajerial).');
        }
        var patch = {};
        ['Nama_Barang', 'Spesifikasi', 'Qty', 'Alasan_Kebutuhan', 'Vendor_1_Harga', 'Vendor_2_Harga', 'Vendor_Terpilih', 'Tahap', 'Status_Approval'].forEach(function (k) {
          if (p[k] !== undefined) patch[k] = (k === 'Qty' || k === 'Vendor_1_Harga' || k === 'Vendor_2_Harga') ? Number(p[k]) : p[k];
        });
        CC.env.db.update('Sarpras_Pengadaan', p.ID_Pengadaan, patch);
        return { ID_Pengadaan: p.ID_Pengadaan, updated: true };
      }
      var idP = buatId('PRC', 'Sarpras_Pengadaan', 'ID_Pengadaan');
      var row = {
        id: idP,
        ID_Pengadaan: idP,
        Pengaju: p.Pengaju || ctx.user.nama,
        Nama_Barang: String(p.Nama_Barang || '').trim(),
        Spesifikasi: String(p.Spesifikasi || '').trim(),
        Qty: Number(p.Qty) || 1,
        Alasan_Kebutuhan: String(p.Alasan_Kebutuhan || '').trim(),
        Vendor_1_Harga: Number(p.Vendor_1_Harga) || 0,
        Vendor_2_Harga: Number(p.Vendor_2_Harga) || 0,
        Vendor_Terpilih: p.Vendor_Terpilih || '-',
        Tahap: p.Tahap || '1_Usulan',
        Status_Approval: 'Menunggu'
      };
      CC.env.db.insert('Sarpras_Pengadaan', [row]);
      return { item: row };
    }
  });

  // ==========================================================================
  // 13. EXECUTIVE SUMMARY, RBAC, RAHASIA & MIGRASI (MANAJERIAL)
  // ==========================================================================
  daftarAksi('eksekutif.data', {
    roles: [ROLES.MANAJERIAL],
    tulis: false,
    fn: function () {
      var tiket = CC.env.db.all('Tiket_Layanan');
      var konten = CC.env.db.all('Media_ContentPlan');
      var analytics = CC.env.db.all('Media_Analytics');
      var inventaris = CC.env.db.all('Sarpras_Inventaris');
      var maint = CC.env.db.all('Sarpras_Pemeliharaan');
      var proc = CC.env.db.all('Sarpras_Pengadaan');
      var users = CC.env.db.all('Users_RBAC');

      var selesaiTiket = tiket.filter(function (t) { return t.Status === 'Selesai' || t.Status === 'Disetujui'; }).length;
      var sla = tiket.length ? Math.round((selesaiTiket / tiket.length) * 100) : 100;
      var avgKpi = analytics.length ? Math.round(analytics.reduce(function (a, b) { return a + (Number(b.Realisasi_Persen) || 0); }, 0) / analytics.length) : 0;
      var asetBaik = inventaris.filter(function (a) { return a.Kondisi === 'Baik'; }).length;
      var kesiapanAset = inventaris.length ? Math.round((asetBaik / inventaris.length) * 100) : 100;
      var totalMaintBiaya = maint.reduce(function (a, b) { return a + (Number(b.Biaya_Perbaikan) || 0); }, 0);
      var totalProcBiaya = proc.reduce(function (a, b) {
        var h = Math.min(Number(b.Vendor_1_Harga) || 9e12, Number(b.Vendor_2_Harga) || 9e12);
        return a + (h < 9e12 ? h * (Number(b.Qty) || 1) : 0);
      }, 0);

      var antreanApproval = [];
      tiket.filter(function (t) { return t.Status === 'Menunggu'; }).forEach(function (t) {
        antreanApproval.push({ jenis: 'Tiket', id: t.ID_Tiket, judul: t.Judul_Kebutuhan, pengaju: t.Nama_Pengaju || t.ID_Pengaju, kategori: t.Kategori, tanggal: t.Tanggal_Masuk });
      });
      konten.filter(function (k) { return k.Status_Approval === 'Review'; }).forEach(function (k) {
        antreanApproval.push({ jenis: 'Konten', id: k.ID_Konten, judul: k.Judul_Konten, pengaju: k.PIC_Tim_Media, kategori: k.Kanal, tanggal: k.Tanggal_Tayang });
      });
      proc.filter(function (p) { return p.Status_Approval === 'Menunggu'; }).forEach(function (p) {
        antreanApproval.push({ jenis: 'Pengadaan', id: p.ID_Pengadaan, judul: p.Nama_Barang + ' (x' + p.Qty + ')', pengaju: p.Pengaju, kategori: p.Tahap, tanggal: '-' });
      });

      return {
        kpi: {
          slaTiket: sla,
          kpiMedia: avgKpi,
          kesiapanAset: kesiapanAset,
          totalBiayaMaint: totalMaintBiaya,
          totalAnggaranProc: totalProcBiaya,
          totalUsers: users.length
        },
        antreanApproval: antreanApproval,
        users: users,
        rahasiaStatus: CC.env.statusRahasia ? CC.env.statusRahasia() : []
      };
    }
  });

  daftarAksi('rbac.simpan', {
    roles: [ROLES.MANAJERIAL],
    tulis: true,
    fn: function (ctx, p) {
      if (!p.Nama || !p.Email || !p.Peran) throw galat('VALIDATION', 'Nama, Email, dan Peran wajib diisi.');
      if (p.User_ID && CC.env.db.get('Users_RBAC', p.User_ID)) {
        CC.env.db.update('Users_RBAC', p.User_ID, {
          Nama: p.Nama,
          Email: normEmail(p.Email),
          Peran: p.Peran,
          Unit_Or_Ormawa: p.Unit_Or_Ormawa || '',
          Status_Aktif: p.Status_Aktif || 'Aktif'
        });
        return { User_ID: p.User_ID, updated: true };
      }
      var idU = buatId('USR', 'Users_RBAC', 'User_ID');
      var row = {
        id: idU,
        User_ID: idU,
        Nama: String(p.Nama).trim(),
        Email: normEmail(p.Email),
        Peran: p.Peran,
        Unit_Or_Ormawa: p.Unit_Or_Ormawa || 'Umum',
        Status_Aktif: p.Status_Aktif || 'Aktif'
      };
      CC.env.db.insert('Users_RBAC', [row]);
      return { item: row };
    }
  });

  daftarAksi('admin.simpanRahasia', {
    roles: [ROLES.MANAJERIAL],
    tulis: true,
    fn: function (ctx, p) {
      if (!CC.env.simpanRahasia) throw galat('SERVER', 'Pengelolaan Script Properties hanya aktif di backend GAS.');
      return CC.env.simpanRahasia(p);
    }
  });

  daftarAksi('admin.migrasi', {
    roles: [ROLES.MANAJERIAL],
    tulis: true,
    fn: function (ctx, p) {
      if (!CC.env.jalankanMigrasi) throw galat('SERVER', 'Utilitas migrasi hanya aktif di backend GAS.');
      return CC.env.jalankanMigrasi(p.sourceIdOrUrl, p.dryRun !== false);
    }
  });

  daftarAksi('notif.kuras', {
    publik: true,
    tulis: false,
    fn: function () {
      if (CC.env.prosesAntrean) return CC.env.prosesAntrean();
      return { diproses: 0 };
    }
  });

  // Expose helper
  CC.ROLES = ROLES;
  CC.MENU_MASTER = MENU_MASTER;

})(typeof globalThis !== 'undefined' ? globalThis : this);
