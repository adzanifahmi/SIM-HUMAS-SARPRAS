/**
 * ============================================================================
 * MODUL 9–12 + EXECUTIVE SUMMARY:
 * Inventaris QR, Kanban Pemeliharaan, Jadwal Fasilitas, Procurement 6 Tahap,
 * Executive Summary & RBAC + Pengaturan Rahasia + Migrasi Database
 * ============================================================================
 */
(function () {
  'use strict';

  var E = Grafik.esc;

  // --------------------------------------------------------------------------
  // 9. MODUL 9: INVENTARIS & ASET QR + CETAK LABEL QR
  // --------------------------------------------------------------------------
  Router.daftar('inventaris', {
    judul: 'Inventaris & Aset QR',
    muat: function () { return [['sarpras.inventaris.list', {}]]; },
    render: function (ctx) {
      var st = Router.state('inventaris', { kategori: 'Semua', kondisi: 'Semua', q: '' });
      return Q('sarpras.inventaris.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var all = d.items || [];
        var filtered = all.filter(function (a) {
          if (st.kategori !== 'Semua' && a.Kategori !== st.kategori) return false;
          if (st.kondisi !== 'Semua' && a.Kondisi !== st.kondisi) return false;
          if (st.q && (a.Kode_Aset + ' ' + a.Nama_Aset + ' ' + a.Lokasi).toLowerCase().indexOf(st.q.toLowerCase()) === -1) return false;
          return true;
        });

        var countKond = function (k) { return all.filter(function (x) { return x.Kondisi === k; }).length; };
        var katList = ['Ruangan', 'Elektronik', 'Multimedia', 'Mebel', 'Lainnya'];

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>Inventaris &amp; Aset Sarpras Ber-QR Code</h1><p class="muted caption">Database aset kampus, grafik kondisi inventaris, dan generator label QR siap cetak</p></div>' +
              '<div class="page-actions">' +
                '<button class="btn btn-outline btn-sm" id="btn-csv-inv"><span data-ikon="download" data-sz="15"></span> Excel</button>' +
                '<button class="btn btn-outline btn-sm" id="btn-pdf-inv"><span data-ikon="printer" data-sz="15"></span> PDF</button>' +
                '<button class="btn btn-teal btn-sm" id="btn-add-inv">+ Tambah Aset</button>' +
              '</div>' +
            '</div>' +

            '<div class="grid-2" style="margin-bottom:18px">' +
              '<div class="card"><h3 style="margin-bottom:10px">Persentase Kondisi Aset</h3>' + Grafik.donut([
                { label: 'Baik', val: countKond('Baik'), warna: '#10B981' },
                { label: 'Rusak Ringan', val: countKond('Rusak_Ringan'), warna: '#D97706' },
                { label: 'Maintenance', val: countKond('Maintenance'), warna: '#2563EB' },
                { label: 'Rusak Berat', val: countKond('Rusak_Berat'), warna: '#EF4444' }
              ]) + '</div>' +
              '<div class="card"><h3 style="margin-bottom:10px">Jumlah Aset per Kategori</h3>' + Grafik.bar(katList, katList.map(function (k) { return all.filter(function (x) { return x.Kategori === k; }).length; }), { warna: '#0F2942' }) + '</div>' +
            '</div>' +

            '<div class="filter-bar">' +
              '<input class="input" id="flt-inv-q" placeholder="Cari kode / nama aset / lokasi..." value="' + E(st.q) + '">' +
              '<select class="select" id="flt-inv-kat">' + ['Semua'].concat(katList).map(function (k) { return '<option ' + (st.kategori === k ? 'selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' +
              '<select class="select" id="flt-inv-kond">' + ['Semua', 'Baik', 'Rusak_Ringan', 'Rusak_Berat', 'Maintenance'].map(function (k) { return '<option ' + (st.kondisi === k ? 'selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' +
            '</div>' +

            '<div class="table-wrap"><table><thead><tr><th>Kode Aset</th><th>Nama Aset &amp; Lokasi</th><th>Kategori</th><th>Kondisi</th><th>Status Pinjam</th><th>Aksi</th></tr></thead><tbody>' +
              filtered.map(function (a) {
                return '<tr>' +
                  '<td class="tabular"><strong>' + E(a.Kode_Aset) + '</strong><br><span class="caption muted">' + E(a.Terakhir_Dicek) + '</span></td>' +
                  '<td><strong>' + E(a.Nama_Aset) + '</strong><br><span class="caption muted">' + E(a.Lokasi) + '</span></td>' +
                  '<td>' + E(a.Kategori) + '</td>' +
                  '<td>' + UI.pill(a.Kondisi) + '</td>' +
                  '<td>' + UI.pill(a.Status_Pinjam) + '</td>' +
                  '<td><button class="btn btn-primary btn-sm" data-qr="' + E(a.Kode_Aset) + '"><span data-ikon="qr-code" data-sz="14"></span> Label QR</button></td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>';

        ctx.nanti(function (box) {
          box.querySelector('#btn-csv-inv').addEventListener('click', function () { Grafik.eksporCSV('Sarpras_Inventaris', filtered); });
          box.querySelector('#btn-pdf-inv').addEventListener('click', Grafik.eksporPDF);
          box.querySelector('#flt-inv-q').addEventListener('input', debounce(function (e) { st.q = e.target.value; Router.tampilkan({ diam: true }); }, 200));
          box.querySelector('#flt-inv-kat').addEventListener('change', function (e) { st.kategori = e.target.value; Router.tampilkan({ diam: true }); });
          box.querySelector('#flt-inv-kond').addEventListener('change', function (e) { st.kondisi = e.target.value; Router.tampilkan({ diam: true }); });

          box.querySelectorAll('[data-qr]').forEach(function (b) {
            b.addEventListener('click', function () {
              var a = all.find(function (x) { return x.Kode_Aset === b.getAttribute('data-qr'); });
              if (!a) return;
              UI.modal('Label QR Aset — ' + a.Kode_Aset,
                '<div class="qr-card">' +
                  '<div style="background:var(--navy-deep);color:#FFF;padding:6px;border-radius:8px;font-weight:700;font-size:12px;margin-bottom:12px">INVENTARIS SARPRAS KAMPUS</div>' +
                  Grafik.qrSvg(a.Kode_Aset + '|' + a.QR_Hash, 168) +
                  '<h3 style="margin-top:12px;font-size:16px">' + E(a.Nama_Aset) + '</h3>' +
                  '<p class="tabular" style="font-weight:700;color:var(--teal);margin:4px 0">' + E(a.Kode_Aset) + '</p>' +
                  '<p class="caption muted">' + E(a.Lokasi) + ' • Hash: ' + E(a.QR_Hash) + '</p>' +
                '</div>' +
                '<div style="display:flex;justify-content:center;gap:10px;margin-top:16px">' +
                  '<button class="btn btn-primary" onclick="window.print()">Cetak Label / PDF</button>' +
                  '<button class="btn btn-outline" onclick="UI.tutupModal()">Tutup</button>' +
                '</div>'
              );
            });
          });

          box.querySelector('#btn-add-inv').addEventListener('click', function () {
            UI.modal('Tambah Aset Inventaris Baru',
              '<form id="form-inv">' +
                '<div class="field"><label>Nama Aset *</label><input class="input" name="Nama_Aset" required placeholder="Contoh: Proyektor Epson EB-X500"></div>' +
                '<div class="grid-2"><div class="field"><label>Kategori</label><select class="select" name="Kategori">' + katList.map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></div><div class="field"><label>Lokasi *</label><input class="input" name="Lokasi" required placeholder="Gedung A Lt. 2"></div></div>' +
                '<div class="grid-2"><div class="field"><label>Kondisi</label><select class="select" name="Kondisi"><option>Baik</option><option>Rusak_Ringan</option><option>Rusak_Berat</option><option>Maintenance</option></select></div><div class="field"><label>Status Pinjam</label><select class="select" name="Status_Pinjam"><option>Tersedia</option><option>Dipinjam</option></select></div></div>' +
                '<button type="submit" class="btn btn-teal" style="width:100%">Simpan &amp; Generate QR</button>' +
              '</form>'
            );
            document.getElementById('form-inv').addEventListener('submit', function (e) {
              e.preventDefault();
              T('sarpras.inventaris.simpan', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['sarpras.inventaris.list', {}]] })
                .then(function () { UI.tutupModal(); UI.toast('Aset baru + QR Hash berhasil dibuat!', 'ok'); Router.muatUlang(); })
                .catch(function (err) { UI.toast(err.message, 'err'); });
            });
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // 10. MODUL 10: PAPAN PEMELIHARAAN (KANBAN 4 KOLOM)
  // --------------------------------------------------------------------------
  Router.daftar('pemeliharaan', {
    judul: 'Papan Pemeliharaan (Kanban)',
    muat: function () { return [['sarpras.maint.list', {}]]; },
    render: function (ctx) {
      return Q('sarpras.maint.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var items = d.items || [];
        var cols = ['Antrean', 'Dikerjakan', 'Menunggu_Sparepart', 'Selesai'];

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>Papan Pemeliharaan &amp; Perbaikan Aset</h1><p class="muted caption">Kanban teknisi Sarpras dari antrean kerusakan hingga selesai beserta biaya &amp; thread</p></div>' +
              '<div class="page-actions">' +
                '<button class="btn btn-outline btn-sm" id="btn-csv-mnt"><span data-ikon="download" data-sz="15"></span> Excel</button>' +
                '<button class="btn btn-outline btn-sm" id="btn-pdf-mnt"><span data-ikon="printer" data-sz="15"></span> PDF</button>' +
                '<a href="#/ajukan?kat=Kerusakan" class="btn btn-teal btn-sm">+ Lapor Kerusakan</a>' +
              '</div>' +
            '</div>' +

            '<div class="grid-2" style="margin-bottom:18px">' +
              '<div class="card"><h3 style="margin-bottom:10px">Distribusi Status Kanban Perbaikan</h3>' + Grafik.bar(cols.map(function (c) { return c.replace('_', ' '); }), cols.map(function (c) { return items.filter(function (x) { return x.Status_Kanban === c; }).length; }), { warna: ['#D97706', '#2563EB', '#4F46E5', '#10B981'] }) + '</div>' +
              '<div class="card"><h3 style="margin-bottom:10px">Estimasi Biaya Perbaikan per Kartu (Ribu Rp)</h3>' + Grafik.bar(items.map(function (i) { return i.ID_Maint; }), items.map(function (i) { return Math.round((Number(i.Biaya_Perbaikan) || 0) / 1000); }), { warna: '#0F2942' }) + '</div>' +
            '</div>' +

            '<div class="kanban">' +
              cols.map(function (col) {
                var list = items.filter(function (i) { return i.Status_Kanban === col; });
                return '<div class="kanban-col">' +
                  '<div class="kanban-head"><span>' + col.replace(/_/g, ' ') + '</span><span class="pill pill-draft">' + list.length + '</span></div>' +
                  (list.length ? list.map(function (m) {
                    return '<div class="kanban-card">' +
                      '<div style="display:flex;justify-content:space-between;align-items:center"><strong class="tabular">' + E(m.ID_Maint) + '</strong>' + UI.pill(m.Prioritas) + '</div>' +
                      '<div style="font-weight:600">' + E(m.Kode_Aset) + '</div>' +
                      '<p class="caption muted">' + E(m.Laporan_Kerusakan) + '</p>' +
                      '<div class="caption">Teknisi: <b>' + E(m.Teknisi) + '</b> • ' + UI.rupiah(m.Biaya_Perbaikan) + '</div>' +
                      '<div style="display:flex;gap:6px;flex-wrap:wrap;padding-top:6px;border-top:1px solid var(--border-light)">' +
                        '<select class="select" data-move-mnt="' + E(m.ID_Maint) + '" style="min-height:30px;padding:2px 6px;font-size:12px">' +
                          cols.map(function (c) { return '<option value="' + c + '" ' + (m.Status_Kanban === c ? 'selected' : '') + '>' + c.replace(/_/g, ' ') + '</option>'; }).join('') +
                        '</select>' +
                      '</div>' +
                    '</div>';
                  }).join('') : '<p class="caption muted" style="text-align:center;padding:20px 0">Kosong</p>') +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';

        ctx.nanti(function (box) {
          box.querySelector('#btn-csv-mnt').addEventListener('click', function () { Grafik.eksporCSV('Sarpras_Pemeliharaan', items); });
          box.querySelector('#btn-pdf-mnt').addEventListener('click', Grafik.eksporPDF);
          box.querySelectorAll('[data-move-mnt]').forEach(function (sel) {
            sel.addEventListener('change', function () {
              var id = sel.getAttribute('data-move-mnt');
              T('sarpras.maint.simpan', { ID_Maint: id, Status_Kanban: sel.value }, { sesudah: [['sarpras.maint.list', {}], ['sarpras.inventaris.list', {}]] })
                .then(function () { UI.toast('Status Kanban ' + id + ' dipindah ke ' + sel.value.replace(/_/g, ' '), 'ok'); Router.muatUlang(); })
                .catch(function (err) { UI.toast(err.message, 'err'); });
            });
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // 11. MODUL 11: JADWAL & BOOKING FASILITAS (VISUAL ANTI-DOUBLE BOOKING)
  // --------------------------------------------------------------------------
  Router.daftar('jadwal', {
    judul: 'Jadwal & Booking Fasilitas',
    muat: function () { return [['sarpras.jadwal.list', {}]]; },
    render: function (ctx) {
      var st = Router.state('jadwal', { aset: 'Semua' });
      return Q('sarpras.jadwal.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var aset = d.aset || [];
        var bookings = (d.bookings || []).filter(function (b) {
          return st.aset === 'Semua' || b.ID_Aset_Terkait === st.aset;
        });

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>Jadwal &amp; Ketersediaan Fasilitas Kampus</h1><p class="muted caption">Terhubung langsung dengan validasi Anti-Double Booking &amp; Google Calendar</p></div>' +
              '<div class="page-actions">' +
                '<a href="#/ajukan?kat=Peminjaman" class="btn btn-teal btn-sm">+ Ajukan Peminjaman Ruang/Alat</a>' +
              '</div>' +
            '</div>' +

            '<div class="filter-bar">' +
              '<select class="select" id="flt-jdw-aset" style="max-width:340px">' +
                '<option value="Semua">Semua Ruangan &amp; Peralatan</option>' +
                aset.map(function (a) { return '<option value="' + E(a.Kode_Aset) + '" ' + (st.aset === a.Kode_Aset ? 'selected' : '') + '>' + E(a.Kode_Aset) + ' — ' + E(a.Nama_Aset) + '</option>'; }).join('') +
              '</select>' +
            '</div>' +

            '<div class="grid-3">' +
              (bookings.length ? bookings.map(function (b) {
                var asetObj = aset.find(function (a) { return a.Kode_Aset === b.ID_Aset_Terkait; });
                return '<div class="card card-hover">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
                    '<strong class="tabular">' + E(b.ID_Tiket) + '</strong>' + UI.pill(b.Status) +
                  '</div>' +
                  '<h3 style="font-size:15.5px;margin-bottom:6px">' + E(b.Judul_Kebutuhan) + '</h3>' +
                  '<p class="caption"><b>Fasilitas:</b> ' + E(asetObj ? asetObj.Nama_Aset : (b.ID_Aset_Terkait || '-')) + '</p>' +
                  '<p class="caption"><b>Waktu:</b> ' + E(b.Tgl_Mulai) + ' s.d. ' + E(b.Tgl_Selesai) + '</p>' +
                  '<p class="caption muted" style="margin-top:4px">Pengaju: ' + E(b.Nama_Pengaju || b.ID_Pengaju) + ' (' + E(b.Unit_Pengaju || '') + ')</p>' +
                  (b.Status === 'Disetujui' ? '<div class="pill pill-info" style="margin-top:10px">Terkunci Anti-Double Booking</div>' : '') +
                '</div>';
              }).join('') : '<div class="card" style="grid-column:1/-1;text-align:center;padding:36px"><p class="muted">Belum ada jadwal peminjaman pada filter ini. Slot tersedia!</p><a href="#/ajukan?kat=Peminjaman" class="btn btn-teal btn-sm" style="margin-top:12px">Booking Sekarang</a></div>') +
            '</div>' +
          '</div>';

        ctx.nanti(function (box) {
          box.querySelector('#flt-jdw-aset').addEventListener('change', function (e) { st.aset = e.target.value; Router.tampilkan({ diam: true }); });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // 12. MODUL 12: PROCUREMENT MANAGEMENT (6 TAHAP & KOMPARASI VENDOR)
  // --------------------------------------------------------------------------
  Router.daftar('pengadaan', {
    judul: 'Procurement Management',
    muat: function () { return [['sarpras.proc.list', {}]]; },
    render: function (ctx) {
      return Q('sarpras.proc.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var items = d.items || [];
        var tahapan = ['1_Usulan', '2_Verifikasi', '3_Komparasi_Vendor', '4_Persetujuan_Kepala', '5_Pembelian', '6_Serah_Terima'];
        var isKepala = Sesi.me && Sesi.me.role === 'Manajerial';

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>Procurement Management (Pengadaan 6 Tahap)</h1><p class="muted caption">Pelacakan usulan barang, komparasi harga 2 vendor, persetujuan Kepala Unit, dan serapan anggaran</p></div>' +
              '<div class="page-actions">' +
                '<button class="btn btn-outline btn-sm" id="btn-csv-prc"><span data-ikon="download" data-sz="15"></span> Excel</button>' +
                '<button class="btn btn-outline btn-sm" id="btn-pdf-prc"><span data-ikon="printer" data-sz="15"></span> PDF</button>' +
                '<button class="btn btn-teal btn-sm" id="btn-add-prc">+ Usulan Pengadaan</button>' +
              '</div>' +
            '</div>' +

            '<div class="stepper">' +
              tahapan.map(function (t) {
                var c = items.filter(function (x) { return x.Tahap === t; }).length;
                return '<div class="step-item ' + (c ? 'active' : '') + '">' + t.replace(/_/g, ' ') + '<br><span class="tabular">(' + c + ')</span></div>';
              }).join('') +
            '</div>' +

            '<div class="table-wrap"><table><thead><tr><th>ID &amp; Barang</th><th>Pengaju</th><th>Vendor 1 vs Vendor 2</th><th>Vendor Terpilih</th><th>Tahap</th><th>Approval</th><th>Aksi</th></tr></thead><tbody>' +
              items.map(function (p) {
                var v1 = Number(p.Vendor_1_Harga) || 0, v2 = Number(p.Vendor_2_Harga) || 0;
                return '<tr>' +
                  '<td><strong>' + E(p.ID_Pengadaan) + '</strong><br>' + E(p.Nama_Barang) + ' (x' + E(p.Qty) + ')</td>' +
                  '<td>' + E(p.Pengaju) + '</td>' +
                  '<td class="tabular">V1: <b style="' + (v1 && (!v2 || v1 <= v2) ? 'color:var(--ok)' : '') + '">' + UI.rupiah(v1) + '</b><br>V2: <b style="' + (v2 && v2 < v1 ? 'color:var(--ok)' : '') + '">' + UI.rupiah(v2) + '</b></td>' +
                  '<td>' + E(p.Vendor_Terpilih) + '</td>' +
                  '<td><select class="select" data-tahap-prc="' + E(p.ID_Pengadaan) + '" style="min-height:30px;padding:2px 6px;font-size:12px">' +
                    tahapan.map(function (t) { return '<option value="' + t + '" ' + (p.Tahap === t ? 'selected' : '') + '>' + t.replace(/_/g, ' ') + '</option>'; }).join('') +
                  '</select></td>' +
                  '<td>' + UI.pill(p.Status_Approval) + '</td>' +
                  '<td>' + (isKepala && p.Status_Approval !== 'Disetujui' ? '<button class="btn btn-teal btn-sm" data-app-prc="' + E(p.ID_Pengadaan) + '">Approve Kepala</button>' : '<span class="caption muted">—</span>') + '</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>';

        ctx.nanti(function (box) {
          box.querySelector('#btn-csv-prc').addEventListener('click', function () { Grafik.eksporCSV('Sarpras_Pengadaan', items); });
          box.querySelector('#btn-pdf-prc').addEventListener('click', Grafik.eksporPDF);
          box.querySelectorAll('[data-tahap-prc]').forEach(function (sel) {
            sel.addEventListener('change', function () {
              T('sarpras.proc.simpan', { ID_Pengadaan: sel.getAttribute('data-tahap-prc'), Tahap: sel.value }, { sesudah: [['sarpras.proc.list', {}]] })
                .then(function () { UI.toast('Tahap pengadaan diperbarui.', 'ok'); Router.muatUlang(); })
                .catch(function (err) { UI.toast(err.message, 'err'); });
            });
          });
          box.querySelectorAll('[data-app-prc]').forEach(function (b) {
            b.addEventListener('click', function () {
              T('sarpras.proc.simpan', { ID_Pengadaan: b.getAttribute('data-app-prc'), Status_Approval: 'Disetujui', Tahap: '5_Pembelian' }, { sesudah: [['sarpras.proc.list', {}]] })
                .then(function () { UI.toast('Pengadaan disetujui Kepala Unit!', 'ok'); Router.muatUlang(); })
                .catch(function (err) { UI.toast(err.message, 'err'); });
            });
          });
          box.querySelector('#btn-add-prc').addEventListener('click', function () {
            UI.modal('Usulan Pengadaan Barang Baru',
              '<form id="form-prc">' +
                '<div class="field"><label>Nama Barang *</label><input class="input" name="Nama_Barang" required></div>' +
                '<div class="grid-2"><div class="field"><label>Qty</label><input class="input" type="number" name="Qty" value="1" required></div><div class="field"><label>Vendor Terpilih</label><input class="input" name="Vendor_Terpilih" placeholder="Opsional"></div></div>' +
                '<div class="grid-2"><div class="field"><label>Harga Vendor 1 (Rp)</label><input class="input" type="number" name="Vendor_1_Harga" value="0"></div><div class="field"><label>Harga Vendor 2 (Rp)</label><input class="input" type="number" name="Vendor_2_Harga" value="0"></div></div>' +
                '<div class="field"><label>Spesifikasi &amp; Alasan</label><textarea class="textarea" name="Spesifikasi"></textarea></div>' +
                '<button type="submit" class="btn btn-teal" style="width:100%">Simpan Usulan</button>' +
              '</form>'
            );
            document.getElementById('form-prc').addEventListener('submit', function (e) {
              e.preventDefault();
              T('sarpras.proc.simpan', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['sarpras.proc.list', {}]] })
                .then(function () { UI.tutupModal(); UI.toast('Usulan pengadaan tersimpan!', 'ok'); Router.muatUlang(); })
                .catch(function (err) { UI.toast(err.message, 'err'); });
            });
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // 13. EXECUTIVE SUMMARY, RBAC, SCRIPT PROPERTIES RAHASIA & MIGRASI DATABASE
  // --------------------------------------------------------------------------
  Router.daftar('eksekutif', {
    judul: 'Executive Summary & Rapor KPI',
    muat: function () { return [['eksekutif.data', {}]]; },
    render: function (ctx) {
      var st = Router.state('eksekutif', { tab: 'kpi' });
      return Q('eksekutif.data', {}).then(function (d) {
        if (ctx.basi()) return;
        var k = d.kpi || {};
        var antre = d.antreanApproval || [];
        var users = d.users || [];
        var rahasia = d.rahasiaStatus || [];

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>Executive Summary &amp; Rapor KPI Manajerial</h1><p class="muted caption">Pusat kendali Kepala Unit: KPI lintas divisi, persetujuan 1-klik, RBAC, Script Properties, dan Migrasi Database</p></div>' +
              '<div class="page-actions">' +
                '<button class="btn btn-outline btn-sm" id="btn-csv-eks"><span data-ikon="download" data-sz="15"></span> Ekspor RBAC CSV</button>' +
                '<button class="btn btn-primary btn-sm" id="btn-pdf-eks"><span data-ikon="printer" data-sz="15"></span> Unduh Rapor PDF</button>' +
              '</div>' +
            '</div>' +

            '<div class="grid-4" style="margin-bottom:18px">' +
              '<div class="card"><span class="caption muted">SLA Penyelesaian Tiket</span><div class="stat-val" style="color:var(--teal)">' + (k.slaTiket || 0) + '%</div></div>' +
              '<div class="card"><span class="caption muted">Realisasi KPI Media</span><div class="stat-val" style="color:var(--indigo)">' + (k.kpiMedia || 0) + '%</div></div>' +
              '<div class="card"><span class="caption muted">Kesiapan Aset Sarpras</span><div class="stat-val">' + (k.kesiapanAset || 0) + '%</div></div>' +
              '<div class="card"><span class="caption muted">Anggaran Maint &amp; Proc</span><div class="stat-val" style="font-size:18px">' + UI.rupiah((k.totalBiayaMaint || 0) + (k.totalAnggaranProc || 0)) + '</div></div>' +
            '</div>' +

            '<div class="tabs">' +
              '<button class="tab-btn ' + (st.tab === 'kpi' ? 'active' : '') + '" data-eks-tab="kpi">KPI &amp; Antrean Approval (' + antre.length + ')</button>' +
              '<button class="tab-btn ' + (st.tab === 'rbac' ? 'active' : '') + '" data-eks-tab="rbac">Kelola Users_RBAC (' + users.length + ')</button>' +
              '<button class="tab-btn ' + (st.tab === 'rahasia' ? 'active' : '') + '" data-eks-tab="rahasia">Script Properties (Rahasia)</button>' +
              '<button class="tab-btn ' + (st.tab === 'migrasi' ? 'active' : '') + '" data-eks-tab="migrasi">Migrasi Database Aman</button>' +
            '</div>' +

            (st.tab === 'kpi' ? (
              '<div class="grid-2" style="margin-bottom:18px">' +
                '<div class="card"><h3 style="margin-bottom:10px">Skor Performa Lintas Divisi (%)</h3>' + Grafik.bar(['SLA Tiket', 'KPI Media', 'Kesiapan Aset'], [k.slaTiket || 0, k.kpiMedia || 0, k.kesiapanAset || 0], { warna: ['#0D9488', '#4F46E5', '#0F2942'] }) + '</div>' +
                '<div class="card"><h3 style="margin-bottom:10px">Antrean Persetujuan Akhir Kepala Unit</h3>' +
                  (antre.length ? '<div style="display:flex;flex-direction:column;gap:8px">' + antre.map(function (a) {
                    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border:1px solid var(--border);border-radius:8px"><div><span class="pill pill-info">' + E(a.jenis) + '</span> <strong>' + E(a.judul) + '</strong><br><span class="caption muted">' + E(a.id) + ' • ' + E(a.pengaju) + '</span></div><a href="#/' + (a.jenis === 'Tiket' ? 'tiket?id=' + E(a.id) : a.jenis === 'Konten' ? 'media-planner' : 'pengadaan') + '" class="btn btn-teal btn-sm">Tinjau</a></div>';
                  }).join('') + '</div>' : '<p class="muted">Semua persetujuan telah tuntas!</p>') +
                '</div>' +
              '</div>'
            ) : st.tab === 'rbac' ? (
              '<div class="card">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h3>Daftar Pengguna &amp; Hak Akses (Users_RBAC)</h3><button class="btn btn-teal btn-sm" id="btn-add-user">+ Tambah Pengguna</button></div>' +
                '<div class="table-wrap"><table><thead><tr><th>User ID</th><th>Nama &amp; Email</th><th>Peran</th><th>Unit / Ormawa</th><th>Status</th></tr></thead><tbody>' +
                  users.map(function (u) {
                    return '<tr><td class="tabular">' + E(u.User_ID) + '</td><td><strong>' + E(u.Nama) + '</strong><br><span class="caption muted">' + E(u.Email) + '</span></td><td>' + UI.pill(u.Peran) + '</td><td>' + E(u.Unit_Or_Ormawa) + '</td><td>' + UI.pill(u.Status_Aktif) + '</td></tr>';
                  }).join('') +
                '</tbody></table></div>' +
              '</div>'
            ) : st.tab === 'rahasia' ? (
              '<div class="card">' +
                '<h3 style="margin-bottom:6px">Pengaturan Rahasia via Script Properties (Zero Literal Secrets)</h3>' +
                '<p class="caption muted" style="margin-bottom:14px">Token tersimpan aman di Google Apps Script Properties dan hanya ditampilkan tersamar. Kosongkan input jika tidak ingin mengubah; ketik <code>__HAPUS__</code> untuk menghapus.</p>' +
                '<form id="form-rahasia">' +
                  rahasia.map(function (r) {
                    return '<div class="field"><label>' + E(r.label) + ' ' + (r.ada ? '<span class="pill pill-ok">Terpasang: ' + E(r.preview) + '</span>' : '<span class="pill pill-draft">Belum Diatur</span>') + '</label><input class="input" name="' + E(r.key) + '" placeholder="Masukkan nilai baru atau kosongkan..."></div>';
                  }).join('') +
                  '<button type="submit" class="btn btn-primary">Simpan ke Script Properties</button>' +
                '</form>' +
              '</div>'
            ) : (
              '<div class="card">' +
                '<h3 style="margin-bottom:6px">Migrasi &amp; Sinkronisasi Database Spreadsheet (gas-migrasi-database)</h3>' +
                '<p class="caption muted" style="margin-bottom:14px">Spreadsheet lama hanya dibaca (read-only), dicocokkan berbasis nama header, upsert idempoten, dan aman diulang untuk delta-sync sebelum cutover.</p>' +
                '<form id="form-migrasi">' +
                  '<div class="field"><label>ID atau URL Spreadsheet Sumber Lama *</label><input class="input" name="source" required placeholder="https://docs.google.com/spreadsheets/d/..."></div>' +
                  '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
                    '<button type="button" class="btn btn-outline" id="btn-mig-dry">1. Pindai Dulu (Dry-Run)</button>' +
                    '<button type="button" class="btn btn-teal" id="btn-mig-run">2. Eksekusi Upsert Nyata</button>' +
                  '</div>' +
                '</form>' +
                '<div id="hasil-migrasi" style="margin-top:16px"></div>' +
              '</div>'
            )) +
          '</div>';

        ctx.nanti(function (box) {
          box.querySelector('#btn-csv-eks').addEventListener('click', function () { Grafik.eksporCSV('Users_RBAC', users); });
          box.querySelector('#btn-pdf-eks').addEventListener('click', Grafik.eksporPDF);
          box.querySelectorAll('[data-eks-tab]').forEach(function (b) { b.addEventListener('click', function () { st.tab = b.getAttribute('data-eks-tab'); Router.tampilkan({ diam: true }); }); });

          var btnU = box.querySelector('#btn-add-user');
          if (btnU) btnU.addEventListener('click', function () {
            UI.modal('Tambah Pengguna RBAC',
              '<form id="form-rbac">' +
                '<div class="field"><label>Nama Lengkap *</label><input class="input" name="Nama" required></div>' +
                '<div class="field"><label>Email Kampus *</label><input class="input" type="email" name="Email" required></div>' +
                '<div class="grid-2"><div class="field"><label>Peran</label><select class="select" name="Peran"><option>User</option><option>Tim_Media</option><option>Admin_Media</option><option>Admin_Sarpras</option><option>Manajerial</option></select></div><div class="field"><label>Unit / Ormawa</label><input class="input" name="Unit_Or_Ormawa"></div></div>' +
                '<button type="submit" class="btn btn-teal" style="width:100%">Simpan Pengguna</button>' +
              '</form>'
            );
            document.getElementById('form-rbac').addEventListener('submit', function (e) {
              e.preventDefault();
              T('rbac.simpan', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['eksekutif.data', {}]] })
                .then(function () { UI.tutupModal(); UI.toast('Pengguna RBAC ditambahkan!', 'ok'); Router.muatUlang(); })
                .catch(function (err) { UI.toast(err.message, 'err'); });
            });
          });

          var fRah = box.querySelector('#form-rahasia');
          if (fRah) fRah.addEventListener('submit', function (e) {
            e.preventDefault();
            T('admin.simpanRahasia', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['eksekutif.data', {}]] })
              .then(function (r) { UI.toast('Script Properties diperbarui: ' + (r.tersimpan || []).join(', '), 'ok'); Router.muatUlang(); })
              .catch(function (err) { UI.toast(err.message, 'err'); });
          });

          var jalankanMig = function (dryRun) {
            var src = box.querySelector('#form-migrasi [name="source"]').value.trim();
            if (!src) return UI.toast('Masukkan ID atau URL Spreadsheet lama.', 'warn');
            T('admin.migrasi', { sourceIdOrUrl: src, dryRun: dryRun }).then(function (r) {
              box.querySelector('#hasil-migrasi').innerHTML =
                '<div class="alert alert-ok"><strong>' + E(r.mode) + '</strong> — Sumber: ' + E(r.sumberNama) + '</div>' +
                '<div class="table-wrap"><table><thead><tr><th>Sheet</th><th>Baru (Insert)</th><th>Diperbarui (Update)</th><th>Dilewati</th></tr></thead><tbody>' +
                (r.laporan || []).map(function (l) {
                  return '<tr><td><b>' + E(l.sheet) + '</b></td><td class="tabular">' + l.inserted + '</td><td class="tabular">' + l.updated + '</td><td class="tabular">' + l.skipped + '</td></tr>';
                }).join('') + '</tbody></table></div>';
            }).catch(function (err) { UI.toast(err.message, 'err'); });
          };
          var bDry = box.querySelector('#btn-mig-dry');
          var bRun = box.querySelector('#btn-mig-run');
          if (bDry) bDry.addEventListener('click', function () { jalankanMig(true); });
          if (bRun) bRun.addEventListener('click', function () { jalankanMig(false); });
        });
      });
    }
  });
})();
