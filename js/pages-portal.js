/**
 * ============================================================================
 * MODUL 1–4 + LOGIN: Portal Utama, Servicedesk, Ajukan Layanan, Pelacakan Tiket
 * ============================================================================
 */
(function () {
  'use strict';

  var E = Grafik.esc;

  // --------------------------------------------------------------------------
  // 0. HALAMAN LOGIN & ROLE ACCESS GATE (1 Panggilan Login + Boot + Portal!)
  // --------------------------------------------------------------------------
  Router.daftar('login', {
    judul: 'Masuk Portal',
    render: function (ctx) {
      var akunDemo = [
        { email: 'kepala@kampus.ac.id', label: 'Kepala Unit (Manajerial)' },
        { email: 'media@kampus.ac.id', label: 'Staf Media & Humas' },
        { email: 'sarpras@kampus.ac.id', label: 'Staf Sarpras' },
        { email: 'timmedia@kampus.ac.id', label: 'Tim Media Kampus' },
        { email: 'mahasiswa@kampus.ac.id', label: 'Mahasiswa / Ormawa' }
      ];
      ctx.el.innerHTML =
        '<div class="container" style="padding:40px 20px;max-width:480px">' +
          '<div class="card">' +
            '<div style="text-align:center;margin-bottom:20px">' +
              '<div class="brand-mark" style="margin:0 auto 10px;width:48px;height:48px" data-ikon="shield-check" data-sz="24"></div>' +
              '<h1 style="font-size:22px;color:var(--navy-deep)">Masuk SIM-HUMAS &amp; SARPRAS</h1>' +
              '<p class="muted caption" style="margin-top:4px">Hak akses menu disesuaikan otomatis berdasarkan tabel Users_RBAC.</p>' +
            '</div>' +
            '<form id="form-login">' +
              '<div class="field"><label>Email Kampus / Username</label><input class="input" name="email" required placeholder="contoh: kepala@kampus.ac.id"></div>' +
              '<div class="field"><label>PIN / Kata Sandi</label><input class="input" type="password" name="pin" value="123456" required placeholder="Masukkan PIN akses"></div>' +
              '<button type="submit" class="btn btn-primary" style="width:100%;margin-top:4px">Masuk Portal (1-Call Turbo)</button>' +
            '</form>' +
            '<div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border)">' +
              '<p class="caption muted" style="margin-bottom:8px;font-weight:600">Pilih Cepat Peran (Demo / Pengujian RBAC):</p>' +
              '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
                akunDemo.map(function (a) {
                  return '<button type="button" class="btn btn-outline btn-sm" data-quick-login="' + a.email + '">' + E(a.label) + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      function doLogin(email, pin) {
        Data.hapusSemua();
        T('auth.login', { email: email, pin: pin }, {
          lengkap: true,
          sesudah: [['auth.boot', {}], ['portal.data', {}]]
        }).then(function (res) {
          Sesi.simpan(res.data.token, res.data.me);
          var bootRes = res.sesudah && res.sesudah[0];
          if (bootRes && bootRes.ok) {
            Sesi.terapkanBoot(bootRes.data);
          }
          if (winShellReady()) Shell.gambar();
          UI.toast('Selamat datang, ' + res.data.me.nama + ' (' + res.data.me.role + ')', 'ok');
          location.hash = '#/portal';
        }).catch(function (err) {
          UI.toast(err.message || 'Gagal masuk.', 'err');
        });
      }

      ctx.nanti(function (box) {
        box.querySelector('#form-login').addEventListener('submit', function (e) {
          e.preventDefault();
          var fd = new FormData(e.target);
          doLogin(fd.get('email'), fd.get('pin'));
        });
        box.querySelectorAll('[data-quick-login]').forEach(function (b) {
          b.addEventListener('click', function () { doLogin(b.getAttribute('data-quick-login'), '123456'); });
        });
      });
    }
  });

  function winShellReady() { return typeof window.Shell !== 'undefined'; }

  // --------------------------------------------------------------------------
  // 1. MODUL 1: PORTAL UTAMA (APP LAUNCHER & JEMBATAN BERITA KAMPUS)
  // --------------------------------------------------------------------------
  Router.daftar('portal', {
    judul: 'Portal Utama',
    muat: function () { return [['portal.data', {}]]; },
    render: function (ctx) {
      return Q('portal.data', {}).then(function (d) {
        if (ctx.basi()) return;
        var st = d.stats || {};
        var menu = (Sesi.boot && Sesi.boot.menu) || [];

        ctx.el.innerHTML =
          '<section class="hero">' +
            '<div class="container">' +
              '<div class="hero-badge"><span class="hero-dot"></span><span>Portal Layanan Satu Pintu • Media, Humas &amp; Sarpras</span></div>' +
              '<h1>Portal Layanan Terpadu Kampus</h1>' +
              '<p>Ajukan peminjaman ruang &amp; alat, permohonan liputan media, laporan kerusakan, hingga usulan pengadaan barang dalam satu sistem transparan tanpa delay.</p>' +
              '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px">' +
                '<a href="#/ajukan" class="btn btn-gold"><span data-ikon="file-plus"></span><span>Ajukan Layanan / Surat</span></a>' +
                '<a href="#/jadwal" class="btn btn-outline" style="background:rgba(255,255,255,0.12);color:#FFF;border-color:rgba(255,255,255,0.28)"><span data-ikon="calendar"></span><span>Cek Ketersediaan Fasilitas</span></a>' +
              '</div>' +
            '</div>' +
          '</section>' +

          '<div class="container">' +
            // Kartu Putih Melayang: Lacak Tiket Cepat
            '<div class="floating-card">' +
              '<form id="form-quick-track" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">' +
                '<div style="flex:1;min-width:220px">' +
                  '<strong style="display:block;font-size:13px;margin-bottom:4px">Pelacakan Tiket Cepat (Real-Time)</strong>' +
                  '<input class="input" name="id" placeholder="Masukkan Nomor Tiket, misal: TKT-2026-001">' +
                '</div>' +
                '<button type="submit" class="btn btn-teal" style="align-self:flex-end"><span data-ikon="search"></span><span>Lacak Status</span></button>' +
                '<a href="#/tiket" class="btn btn-outline" style="align-self:flex-end">Lihat Semua Tiket</a>' +
              '</form>' +
              '<div id="hasil-lacak-cepat" style="margin-top:10px"></div>' +
            '</div>' +

            // Strip 5 Layanan Utama
            '<div class="sec-head"><div class="sec-title-wrap"><span class="sec-bar"></span><div><h2 class="sec-title">Akses Layanan Satu Pintu</h2><p class="muted caption">Klik jenis layanan untuk membuka formulir dinamis secara instan</p></div></div></div>' +
            '<div class="grid-5">' +
              [
                { kat: 'Peminjaman', label: 'Pinjam Ruang/Alat', desc: 'Anti-double booking & sync kalender', ikon: 'calendar' },
                { kat: 'Liputan', label: 'Request Liputan', desc: 'Dokumentasi foto, reels & rilis', ikon: 'clapperboard' },
                { kat: 'Kerusakan', label: 'Lapor Kerusakan', desc: 'Langsung masuk Kanban teknisi', ikon: 'wrench' },
                { kat: 'Pengadaan', label: 'Usul Pengadaan', desc: 'Pelacakan 6 tahap & vendor', ikon: 'shopping-bag' },
                { kat: 'Surat_Eksternal', label: 'Surat Eksternal', desc: 'Arsip & tindak lanjut Humas', ikon: 'megaphone' }
              ].map(function (s) {
                return '<a href="#/ajukan?kat=' + encodeURIComponent(s.kat) + '" class="card card-hover" style="display:flex;flex-direction:column;gap:8px">' +
                  '<div class="stat-icon teal"><span data-ikon="' + s.ikon + '"></span></div>' +
                  '<strong>' + s.label + '</strong><span class="caption muted">' + s.desc + '</span></a>';
              }).join('') +
            '</div>' +

            // Blok Statistik Cepat
            '<div class="grid-4" style="margin-top:18px">' +
              '<div class="card stat-card"><div><span class="caption muted">Tiket Aktif</span><div class="stat-val">' + (st.tiketAktif || 0) + '</div></div><div class="stat-icon navy"><span data-ikon="ticket"></span></div></div>' +
              '<div class="card stat-card"><div><span class="caption muted">Aset Tersedia</span><div class="stat-val">' + (st.asetTersedia || 0) + '/' + (st.totalAset || 0) + '</div></div><div class="stat-icon teal"><span data-ikon="qr-code"></span></div></div>' +
              '<div class="card stat-card"><div><span class="caption muted">Content Plan</span><div class="stat-val">' + (st.kontenTotal || 0) + '</div></div><div class="stat-icon indigo"><span data-ikon="clapperboard"></span></div></div>' +
              '<div class="card stat-card"><div><span class="caption muted">Agenda Kampus</span><div class="stat-val">' + (st.agendaTotal || 0) + '</div></div><div class="stat-icon gold"><span data-ikon="megaphone"></span></div></div>' +
            '</div>' +

            // Jembatan Berita Kampus (Link Eksternal ke Web Resmi)
            '<div class="sec-head">' +
              '<div class="sec-title-wrap"><span class="sec-bar teal"></span><div><h2 class="sec-title">Jembatan Berita Kampus</h2><p class="muted caption">Highlight berita terbaru — klik kartu untuk membaca artikel asli di web resmi kampus</p></div></div>' +
              '<a href="https://kampus.ac.id" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Web Resmi Kampus <span data-ikon="external-link" data-sz="14"></span></a>' +
            '</div>' +
            '<div class="grid-3">' +
              (d.berita || []).map(function (b) {
                return '<a href="' + E(b.Link_Web_Resmi || '#') + '" target="_blank" rel="noopener" class="card card-hover" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px">' +
                  '<div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span class="pill pill-info">' + E(b.Instansi_Eksternal || 'Berita Kampus') + '</span><span class="caption muted">' + E(b.Tanggal_Kegiatan) + '</span></div>' +
                    '<h3 style="font-size:15.5px;margin-bottom:6px;color:var(--navy-deep)">' + E(b.Judul) + '</h3>' +
                    '<p class="caption muted">' + E(b.Ringkasan) + '</p>' +
                  '</div>' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;padding-top:8px;border-top:1px solid var(--border-light);color:var(--teal);font-weight:600;font-size:12.5px"><span>Baca di Web Resmi</span><span data-ikon="external-link" data-sz="15"></span></div>' +
                '</a>';
              }).join('') +
            '</div>' +

            // App Launcher Modul Sesuai Peran
            '<div class="sec-head"><div class="sec-title-wrap"><span class="sec-bar indigo"></span><div><h2 class="sec-title">App Launcher Modul Anda</h2><p class="muted caption">Modul aktif sesuai hak akses peran: <b>' + E((Sesi.me && Sesi.me.role) || 'User') + '</b></p></div></div></div>' +
            '<div class="grid-4">' +
              menu.filter(function (m) { return m.id !== 'portal'; }).map(function (m) {
                var bdg = (Sesi.boot && Sesi.boot.badge && Sesi.boot.badge[m.id]) || 0;
                return '<a href="#/' + m.id + '" class="card card-hover" style="display:flex;align-items:center;justify-content:space-between;gap:10px">' +
                  '<div style="display:flex;align-items:center;gap:10px"><div class="stat-icon ' + (m.grup === 'media' ? 'indigo' : m.grup === 'manajerial' ? 'gold' : 'navy') + '"><span data-ikon="' + m.ikon + '"></span></div><strong>' + E(m.label) + '</strong></div>' +
                  (bdg ? '<span class="badge-count">' + bdg + '</span>' : '') +
                '</a>';
              }).join('') +
            '</div>' +
          '</div>';

        ctx.nanti(function (box) {
          var f = box.querySelector('#form-quick-track');
          if (!f) return;
          f.addEventListener('submit', function (e) {
            e.preventDefault();
            var id = f.querySelector('[name="id"]').value.trim();
            if (!id) return UI.toast('Masukkan nomor tiket terlebih dahulu.', 'warn');
            Q('tiket.lacak', { id: id }, { paksa: true }).then(function (res) {
              var t = res.tiket;
              box.querySelector('#hasil-lacak-cepat').innerHTML =
                '<div class="alert alert-ok" style="justify-content:space-between;align-items:center;flex-wrap:wrap">' +
                  '<div><strong>' + E(t.ID_Tiket) + ' — ' + E(t.Judul_Kebutuhan) + '</strong><br><span class="caption">Kategori: ' + E(t.Kategori) + ' • PIC: ' + E(t.PIC) + '</span></div>' +
                  '<div style="display:flex;gap:8px;align-items:center">' + UI.pill(t.Status) + '<a href="#/tiket?id=' + E(t.ID_Tiket) + '" class="btn btn-primary btn-sm">Buka Detail</a></div>' +
                '</div>';
            }).catch(function (err) {
              box.querySelector('#hasil-lacak-cepat').innerHTML = '<div class="alert alert-err">' + E(err.message) + '</div>';
            });
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // 2. MODUL 2: SIM-HUMAS SERVICEDESK & FAQ + GRAFIK EVALUASI
  // --------------------------------------------------------------------------
  Router.daftar('servicedesk', {
    judul: 'SIM-HUMAS Servicedesk',
    muat: function () { return [['portal.data', {}]]; },
    render: function (ctx) {
      return Q('portal.data', {}).then(function (d) {
        if (ctx.basi()) return;
        var blnKeys = Object.keys((d.grafik && d.grafik.perBulan) || {}).sort();
        var blnVals = blnKeys.map(function (k) { return d.grafik.perBulan[k]; });
        var katObj = (d.grafik && d.grafik.perKategori) || {};
        var katKeys = Object.keys(katObj);
        var katVals = katKeys.map(function (k) { return katObj[k].total; });

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>SIM-HUMAS Servicedesk &amp; Panduan Layanan</h1><p class="muted caption">Pusat informasi alur pengajuan satu pintu, grafik performa layanan, dan FAQ kampus</p></div>' +
              '<div class="page-actions">' +
                '<button class="btn btn-outline btn-sm" id="btn-pdf-sd"><span data-ikon="printer" data-sz="15"></span> Ekspor PDF</button>' +
                '<a href="#/ajukan" class="btn btn-teal btn-sm"><span data-ikon="file-plus" data-sz="15"></span> Ajukan Layanan</a>' +
              '</div>' +
            '</div>' +

            '<div class="grid-2" style="margin-bottom:18px">' +
              '<div class="card"><h3 style="margin-bottom:10px">Tren Jumlah Tiket Masuk per Bulan</h3>' + Grafik.line(blnKeys.length ? blnKeys : ['2026-11', '2026-12'], blnVals.length ? blnVals : [0, 0]) + '</div>' +
              '<div class="card"><h3 style="margin-bottom:10px">Distribusi Tiket per Kategori Layanan</h3>' + Grafik.bar(katKeys.length ? katKeys : ['Peminjaman'], katVals.length ? katVals : [0], { warna: ['#0F2942', '#0D9488', '#4F46E5', '#D97706', '#10B981'] }) + '</div>' +
            '</div>' +

            '<div class="card" style="margin-bottom:18px">' +
              '<h3 style="margin-bottom:12px">Alur Pengajuan Layanan Satu Pintu</h3>' +
              '<div class="stepper">' +
                '<div class="step-item active">1. Isi Formulir<br><span class="caption muted">Pilih 1 dari 5 kategori</span></div>' +
                '<div class="step-item">2. Validasi Otomatis<br><span class="caption muted">Anti-double booking &amp; tiket</span></div>' +
                '<div class="step-item">3. Proses &amp; Thread<br><span class="caption muted">Koordinasi lintas divisi</span></div>' +
                '<div class="step-item">4. Selesai &amp; Bukti<br><span class="caption muted">Sync GCal &amp; notifikasi</span></div>' +
              '</div>' +
            '</div>' +

            '<div class="card">' +
              '<h3 style="margin-bottom:12px">Pertanyaan Umum (FAQ)</h3>' +
              [
                ['Bagaimana mencegah jadwal peminjaman ruang bentrok?', 'Sistem memeriksa seluruh jadwal berstatus Disetujui di dalam LockService sebelum menyimpan tiket. Jika bertabrakan, tombol pengajuan otomatis memberi peringatan.'],
                ['Apa fungsi opsi "Butuh Liputan / Publikasi Media"?', 'Saat peminjaman ruangan Anda disetujui Admin Sarpras, sistem otomatis meneruskan acara ke Agenda Humas dan membuat draft Content Plan di Media Center tanpa input ulang.'],
                ['Berapa ukuran maksimal unggahan surat atau foto?', 'Maksimal 10 MB per berkas via unggah langsung ke Google Drive. Untuk video besar di Digital Asset Management, gunakan tautan Direct Google Drive Link.']
              ].map(function (f) {
                return '<details style="padding:10px 0;border-bottom:1px solid var(--border-light)"><summary style="font-weight:700;cursor:pointer">' + f[0] + '</summary><p class="muted" style="margin-top:6px">' + f[1] + '</p></details>';
              }).join('') +
            '</div>' +
          '</div>';

        ctx.nanti(function (box) {
          box.querySelector('#btn-pdf-sd').addEventListener('click', Grafik.eksporPDF);
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // 3. MODUL 3: AJUKAN LAYANAN / SURAT (FORM DINAMIS + ANTI-DOUBLE BOOKING)
  // --------------------------------------------------------------------------
  Router.daftar('ajukan', {
    judul: 'Ajukan Layanan / Surat',
    muat: function () { return [['sarpras.inventaris.list', {}]]; },
    render: function (ctx) {
      return Q('sarpras.inventaris.list', {}).then(function (inv) {
        if (ctx.basi()) return;
        var katAwal = ctx.q.kat || 'Peminjaman';
        var asetAwal = ctx.q.aset || '';
        var tglAwal = ctx.q.tgl || new Date().toISOString().slice(0, 10) + 'T09:00';
        var asetList = inv.items || [];

        ctx.el.innerHTML =
          '<div class="container" style="max-width:840px">' +
            '<div class="page-head">' +
              '<div><h1>Ajukan Layanan / Surat Satu Pintu</h1><p class="muted caption">Terhubung otomatis ke Sarpras, Humas, dan Media Center</p></div>' +
              '<a href="#/tiket" class="btn btn-outline btn-sm">Lihat Daftar Tiket</a>' +
            '</div>' +
            '<form id="form-ajukan" class="card">' +
              '<div class="field"><label>Kategori Layanan *</label>' +
                '<select class="select" name="Kategori" id="sel-kategori">' +
                  ['Peminjaman', 'Liputan', 'Kerusakan', 'Pengadaan', 'Surat_Eksternal'].map(function (k) {
                    return '<option value="' + k + '" ' + (k === katAwal ? 'selected' : '') + '>' + k.replace(/_/g, ' ') + '</option>';
                  }).join('') +
                '</select></div>' +
              '<div class="grid-2">' +
                '<div class="field"><label>Nama Pengaju *</label><input class="input" name="Nama_Pengaju" required value="' + E((Sesi.me && !Sesi.me.guest && Sesi.me.nama) || '') + '" placeholder="Nama lengkap Anda"></div>' +
                '<div class="field"><label>Unit / Ormawa / Instansi *</label><input class="input" name="Unit_Pengaju" required value="' + E((Sesi.me && !Sesi.me.guest && Sesi.me.unit) || '') + '" placeholder="Misal: BEM / Fakultas / Instansi"></div>' +
              '</div>' +
              '<div class="field"><label>Email Notifikasi</label><input class="input" type="email" name="Email_Pengaju" value="' + E((Sesi.me && !Sesi.me.guest && Sesi.me.email) || '') + '" placeholder="email@kampus.ac.id"></div>' +
              '<div class="field"><label>Judul Kebutuhan / Acara *</label><input class="input" name="Judul_Kebutuhan" required placeholder="Contoh: Peminjaman Aula Utama untuk Seminar Nasional"></div>' +
              '<div class="field"><label>Detail Deskripsi / Spesifikasi</label><textarea class="textarea" name="Detail_Deskripsi" placeholder="Jelaskan detail kegiatan, jumlah peserta, spesifikasi barang, atau gejala kerusakan..."></textarea></div>' +

              // Blok Kondisional Peminjaman & Aset
              '<div id="blok-aset">' +
                '<div class="field"><label>Pilih Ruangan / Aset Sarpras</label>' +
                  '<select class="select" name="ID_Aset_Terkait" id="sel-aset">' +
                    '<option value="">-- Pilih Ruangan / Peralatan --</option>' +
                    asetList.map(function (a) {
                      return '<option value="' + E(a.Kode_Aset) + '" ' + (a.Kode_Aset === asetAwal ? 'selected' : '') + '>' + E(a.Kode_Aset) + ' — ' + E(a.Nama_Aset) + ' (' + E(a.Lokasi) + ')</option>';
                    }).join('') +
                  '</select></div>' +
                '<div class="grid-2">' +
                  '<div class="field"><label>Tanggal &amp; Jam Mulai</label><input class="input" type="datetime-local" name="Tgl_Mulai" id="inp-mulai" value="' + E(tglAwal) + '"></div>' +
                  '<div class="field"><label>Tanggal &amp; Jam Selesai</label><input class="input" type="datetime-local" name="Tgl_Selesai" id="inp-selesai"></div>' +
                '</div>' +
                '<div id="banner-bentrok"></div>' +
              '</div>' +

              // Integrasi Lintas Divisi Kunci #1
              '<div class="alert alert-info" id="blok-liputan">' +
                '<input type="checkbox" id="chk-liputan" name="Butuh_Liputan" style="margin-top:3px;width:18px;height:18px">' +
                '<label for="chk-liputan" style="cursor:pointer"><strong>Butuh Liputan / Publikasi Media &amp; Humas?</strong><br><span class="caption">Jika dicentang, persetujuan Admin Sarpras otomatis membuat entri di <b>Humas Center &amp; Agenda</b> dan draft tugas di <b>Media Center &amp; Planner</b>.</span></label>' +
              '</div>' +

              '<div class="field"><label>Lampiran Surat / Foto Bukti (Opsional, Maks 10 MB)</label><input class="input" type="file" id="inp-file" accept=".pdf,image/*"></div>' +

              '<div style="display:flex;justify-content:flex-end;gap:10px;padding-top:12px;border-top:1px solid var(--border)">' +
                '<a href="#/portal" class="btn btn-outline">Batal</a>' +
                '<button type="submit" class="btn btn-teal" id="btn-submit-tiket"><span data-ikon="send"></span><span>Kirim Pengajuan</span></button>' +
              '</div>' +
            '</form>' +
          '</div>';

        ctx.nanti(function (box) {
          var selKat = box.querySelector('#sel-kategori');
          var selAset = box.querySelector('#sel-aset');
          var inpMulai = box.querySelector('#inp-mulai');
          var inpSelesai = box.querySelector('#inp-selesai');
          var banner = box.querySelector('#banner-bentrok');
          var btnSubmit = box.querySelector('#btn-submit-tiket');
          var sedangBentrok = false;

          function cekJadwal() {
            if (selKat.value !== 'Peminjaman' || !selAset.value || !inpMulai.value || !inpSelesai.value) {
              banner.innerHTML = '';
              sedangBentrok = false;
              btnSubmit.disabled = false;
              return;
            }
            Q('tiket.cekBentrok', {
              ID_Aset_Terkait: selAset.value,
              Tgl_Mulai: inpMulai.value.replace('T', ' '),
              Tgl_Selesai: inpSelesai.value.replace('T', ' ')
            }, { paksa: true }).then(function (r) {
              if (r.tersedia) {
                sedangBentrok = false;
                btnSubmit.disabled = false;
                banner.innerHTML = '<div class="alert alert-ok">Jadwal tersedia! Ruangan/alat siap diajukan.</div>';
              } else {
                sedangBentrok = true;
                btnSubmit.disabled = true;
                banner.innerHTML = '<div class="alert alert-err"><b>Validasi Anti-Double Booking:</b> Jadwal bentrok dengan tiket <b>' + E(r.bentrok.ID_Tiket) + '</b> (' + E(r.bentrok.Judul) + '). Pilih tanggal atau ruangan lain.</div>';
              }
            }).catch(function (err) {
              banner.innerHTML = '<div class="alert alert-err">' + E(err.message) + '</div>';
            });
          }

          [selKat, selAset, inpMulai, inpSelesai].forEach(function (el) { el.addEventListener('change', cekJadwal); });

          box.querySelector('#form-ajukan').addEventListener('submit', function (e) {
            e.preventDefault();
            if (sedangBentrok) return UI.toast('Jadwal bentrok, silakan ubah waktu peminjaman.', 'err');
            var fd = new FormData(e.target);
            var payload = {
              Kategori: fd.get('Kategori'),
              Nama_Pengaju: fd.get('Nama_Pengaju'),
              Unit_Pengaju: fd.get('Unit_Pengaju'),
              Email_Pengaju: fd.get('Email_Pengaju'),
              Judul_Kebutuhan: fd.get('Judul_Kebutuhan'),
              Detail_Deskripsi: fd.get('Detail_Deskripsi'),
              ID_Aset_Terkait: fd.get('ID_Aset_Terkait'),
              Tgl_Mulai: String(fd.get('Tgl_Mulai') || '').replace('T', ' '),
              Tgl_Selesai: String(fd.get('Tgl_Selesai') || '').replace('T', ' '),
              Butuh_Liputan: !!box.querySelector('#chk-liputan').checked
            };

            var file = box.querySelector('#inp-file').files[0];
            var kirim = function () {
              btnSubmit.disabled = true;
              T('tiket.buat', payload, { sesudah: [['tiket.list', {}], ['portal.data', {}]] })
                .then(function (res) {
                  UI.toast('Pengajuan berhasil! Nomor Tiket: ' + res.tiket.ID_Tiket, 'ok');
                  location.hash = '#/tiket?id=' + encodeURIComponent(res.tiket.ID_Tiket);
                })
                .catch(function (err) {
                  btnSubmit.disabled = false;
                  UI.toast(err.message, 'err');
                });
            };

            if (file) {
              if (file.size > 10 * 1024 * 1024) return UI.toast('Ukuran file maksimal 10 MB.', 'err');
              var reader = new FileReader();
              reader.onload = function () {
                payload.fileBase64 = reader.result;
                payload.fileName = file.name;
                payload.fileMime = file.type;
                kirim();
              };
              reader.readAsDataURL(file);
            } else {
              kirim();
            }
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // 4. MODUL 4: DAFTAR & PELACAKAN TIKET + THREAD KOMUNIKASI SATU PINTU
  // --------------------------------------------------------------------------
  Router.daftar('tiket', {
    judul: 'Daftar & Pelacakan Tiket',
    muat: function () { return [['tiket.list', {}]]; },
    render: function (ctx) {
      var st = Router.state('tiket', { kategori: 'Semua', status: 'Semua', q: '', pilih: ctx.q.id || '' });
      if (ctx.q.id) st.pilih = ctx.q.id;

      return Q('tiket.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var all = d.items || [];
        var filtered = all.filter(function (t) {
          if (st.kategori !== 'Semua' && t.Kategori !== st.kategori) return false;
          if (st.status !== 'Semua' && t.Status !== st.status) return false;
          if (st.q && (t.ID_Tiket + ' ' + t.Judul_Kebutuhan + ' ' + (t.Nama_Pengaju || '')).toLowerCase().indexOf(st.q.toLowerCase()) === -1) return false;
          return true;
        });

        var aktif = filtered.find(function (t) { return t.ID_Tiket === st.pilih; }) || filtered[0] || null;
        if (aktif) st.pilih = aktif.ID_Tiket;
        var role = (Sesi.me && Sesi.me.role) || 'User';
        var bisaApprove = ['Manajerial', 'Admin_Media', 'Admin_Sarpras'].indexOf(role) !== -1;

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>Daftar &amp; Pelacakan Tiket Layanan</h1><p class="muted caption">Klik baris tiket untuk melihat detail, persetujuan lintas divisi, dan Thread Komunikasi Satu Pintu</p></div>' +
              '<div class="page-actions">' +
                '<button class="btn btn-outline btn-sm" id="btn-csv-tkt"><span data-ikon="download" data-sz="15"></span> Ekspor Excel</button>' +
                '<button class="btn btn-outline btn-sm" id="btn-pdf-tkt"><span data-ikon="printer" data-sz="15"></span> Ekspor PDF</button>' +
                '<a href="#/ajukan" class="btn btn-teal btn-sm">+ Tiket Baru</a>' +
              '</div>' +
            '</div>' +

            '<div class="filter-bar">' +
              '<input class="input" id="flt-q" placeholder="Cari nomor tiket / judul / pengaju..." value="' + E(st.q) + '">' +
              '<select class="select" id="flt-kat">' + ['Semua', 'Peminjaman', 'Liputan', 'Kerusakan', 'Pengadaan', 'Surat_Eksternal'].map(function (k) { return '<option ' + (st.kategori === k ? 'selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' +
              '<select class="select" id="flt-st">' + ['Semua', 'Menunggu', 'Diproses', 'Disetujui', 'Ditolak', 'Selesai'].map(function (s) { return '<option ' + (st.status === s ? 'selected' : '') + '>' + s + '</option>'; }).join('') + '</select>' +
            '</div>' +

            '<div class="split-60-40">' +
              '<div style="display:flex;flex-direction:column;gap:14px">' +
                '<div class="table-wrap"><table><thead><tr><th>ID Tiket</th><th>Kategori</th><th>Judul &amp; Pengaju</th><th>Status</th></tr></thead><tbody>' +
                  (filtered.length ? filtered.map(function (t) {
                    return '<tr data-pilih-tkt="' + E(t.ID_Tiket) + '" class="' + (aktif && aktif.ID_Tiket === t.ID_Tiket ? 'selected' : '') + '" style="cursor:pointer">' +
                      '<td class="tabular"><strong>' + E(t.ID_Tiket) + '</strong><br><span class="caption muted">' + E(String(t.Tanggal_Masuk).slice(0, 10)) + '</span></td>' +
                      '<td>' + E(t.Kategori.replace(/_/g, ' ')) + (String(t.Butuh_Liputan).toUpperCase() === 'TRUE' ? '<br><span class="pill pill-indigo" style="margin-top:3px">Butuh Liputan</span>' : '') + '</td>' +
                      '<td><strong>' + E(t.Judul_Kebutuhan) + '</strong><br><span class="caption muted">' + E(t.Nama_Pengaju || t.ID_Pengaju) + ' • ' + E(t.Unit_Pengaju || '') + '</span></td>' +
                      '<td>' + UI.pill(t.Status) + '</td></tr>';
                  }).join('') : '<tr><td colspan="4" class="muted" style="text-align:center;padding:28px">Tidak ada tiket sesuai filter.</td></tr>') +
                '</tbody></table></div>' +

                (aktif ? (
                  '<div class="card">' +
                    '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:10px">' +
                      '<div><h3>' + E(aktif.ID_Tiket) + ' — ' + E(aktif.Judul_Kebutuhan) + '</h3><p class="caption muted">' + E(aktif.Detail_Deskripsi) + '</p></div>' +
                      UI.pill(aktif.Status) +
                    '</div>' +
                    '<div class="grid-2 caption" style="margin-bottom:12px">' +
                      '<div><b>Aset/Ruang:</b> ' + E(aktif.ID_Aset_Terkait || '-') + '</div>' +
                      '<div><b>Waktu:</b> ' + E(aktif.Tgl_Mulai || '-') + (aktif.Tgl_Selesai ? ' s.d. ' + E(aktif.Tgl_Selesai) : '') + '</div>' +
                      '<div><b>PIC:</b> ' + E(aktif.PIC || '-') + '</div>' +
                      '<div><b>Lampiran:</b> ' + (aktif.URL_Lampiran_Drive ? '<a href="' + E(aktif.URL_Lampiran_Drive) + '" target="_blank" style="color:var(--teal);text-decoration:underline">Buka Drive</a>' : '-') + '</div>' +
                    '</div>' +
                    (bisaApprove ? (
                      '<div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:10px;border-top:1px solid var(--border-light)">' +
                        '<button class="btn btn-teal btn-sm" data-set-st="Disetujui">Setujui (+ Auto Sync)</button>' +
                        '<button class="btn btn-primary btn-sm" data-set-st="Diproses">Tandai Diproses</button>' +
                        '<button class="btn btn-outline btn-sm" data-set-st="Selesai">Tandai Selesai</button>' +
                        '<button class="btn btn-danger btn-sm" data-set-st="Ditolak">Tolak</button>' +
                      '</div>'
                    ) : '') +
                  '</div>'
                ) : '') +
              '</div>' +

              // Panel Kanan: Thread Komunikasi Satu Pintu
              '<div class="card thread-box">' +
                '<div class="thread-head"><strong>Komunikasi Satu Pintu</strong><span class="caption">' + E(aktif ? aktif.ID_Tiket : '-') + '</span></div>' +
                '<div class="thread-list" id="thread-list"><p class="caption muted">Memuat diskusi...</p></div>' +
                '<form class="thread-form" id="form-thread">' +
                  '<input class="input" name="pesan" placeholder="Tulis arahan / koordinasi..." ' + (!aktif ? 'disabled' : '') + '>' +
                  '<button type="submit" class="btn btn-teal btn-sm" ' + (!aktif ? 'disabled' : '') + '><span data-ikon="send" data-sz="15"></span></button>' +
                '</form>' +
              '</div>' +
            '</div>' +
          '</div>';

        ctx.nanti(function (box) {
          box.querySelector('#btn-csv-tkt').addEventListener('click', function () { Grafik.eksporCSV('Tiket_Layanan', filtered); });
          box.querySelector('#btn-pdf-tkt').addEventListener('click', Grafik.eksporPDF);

          box.querySelector('#flt-q').addEventListener('input', debounce(function (e) { st.q = e.target.value; Router.tampilkan({ diam: true }); }, 200));
          box.querySelector('#flt-kat').addEventListener('change', function (e) { st.kategori = e.target.value; Router.tampilkan({ diam: true }); });
          box.querySelector('#flt-st').addEventListener('change', function (e) { st.status = e.target.value; Router.tampilkan({ diam: true }); });

          box.querySelectorAll('[data-pilih-tkt]').forEach(function (tr) {
            tr.addEventListener('click', function () {
              st.pilih = tr.getAttribute('data-pilih-tkt');
              Router.tampilkan({ diam: true });
            });
          });

          if (aktif) {
            Q('komentar.list', { Ref_ID: aktif.ID_Tiket }).then(function (kr) {
              var tl = box.querySelector('#thread-list');
              if (!tl) return;
              var items = kr.items || [];
              tl.innerHTML = items.length ? items.map(function (k) {
                return '<div class="bubble"><div class="bubble-meta"><strong>' + E(k.Pengirim) + ' ' + UI.pill(k.Peran) + '</strong><span class="muted">' + E(k.Timestamp) + '</span></div><div>' + E(k.Pesan) + '</div></div>';
              }).join('') : '<p class="caption muted" style="text-align:center;margin-top:24px">Belum ada diskusi pada tiket ini.</p>';
              tl.scrollTop = tl.scrollHeight;
            });

            box.querySelector('#form-thread').addEventListener('submit', function (e) {
              e.preventDefault();
              var inp = e.target.querySelector('[name="pesan"]');
              var pesan = inp.value.trim();
              if (!pesan) return;
              if (!Sesi.me || Sesi.me.guest) return UI.toast('Silakan masuk (Login) untuk mengirim komentar.', 'warn');
              T('komentar.kirim', { Ref_ID: aktif.ID_Tiket, Pesan: pesan }, { sesudah: [['komentar.list', { Ref_ID: aktif.ID_Tiket }]] })
                .then(function () { inp.value = ''; Router.tampilkan({ diam: true }); })
                .catch(function (err) { UI.toast(err.message, 'err'); });
            });

            box.querySelectorAll('[data-set-st]').forEach(function (btn) {
              btn.addEventListener('click', function () {
                var sb = btn.getAttribute('data-set-st');
                T('tiket.ubahStatus', { ID_Tiket: aktif.ID_Tiket, Status: sb, catatan: 'Diperbarui menjadi ' + sb }, {
                  sesudah: [['tiket.list', {}], ['portal.data', {}], ['komentar.list', { Ref_ID: aktif.ID_Tiket }]]
                }).then(function (r) {
                  var extra = (r.autoSync && r.autoSync.length) ? ' Otomatis dibuat: ' + r.autoSync.join(' & ') : '';
                  UI.toast('Status tiket diperbarui ke ' + sb + '.' + extra, 'ok');
                  Router.muatUlang();
                }).catch(function (err) { UI.toast(err.message, 'err'); });
              });
            });
          }
        });
      });
    }
  });
})();
