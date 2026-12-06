/**
 * ============================================================================
 * MODUL 5–8: Media Content Planner, DAM, Media Analytics & KPI, Humas Center
 * ============================================================================
 */
(function () {
  'use strict';

  var E = Grafik.esc;

  // --------------------------------------------------------------------------
  // 5. MODUL 5: MEDIA CENTER & CONTENT PLANNER (IG/TikTok/YouTube/Threads)
  // --------------------------------------------------------------------------
  Router.daftar('media-planner', {
    judul: 'Media Center & Content Planner',
    muat: function () { return [['media.planner.list', {}]]; },
    render: function (ctx) {
      var st = Router.state('media-planner', { kanal: 'Semua', status: 'Semua' });
      return Q('media.planner.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var items = (d.items || []).filter(function (k) {
          if (st.kanal !== 'Semua' && k.Kanal !== st.kanal) return false;
          if (st.status !== 'Semua' && k.Status_Approval !== st.status) return false;
          return true;
        });
        var tim = d.timMedia || [];

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>Media Center &amp; Content Planner</h1><p class="muted caption">Kalender editorial IG, TikTok, YouTube &amp; Threads, alur persetujuan, dan koordinasi 10+ Tim Media</p></div>' +
              '<div class="page-actions">' +
                '<button class="btn btn-outline btn-sm" id="btn-csv-mp"><span data-ikon="download" data-sz="15"></span> Excel</button>' +
                '<button class="btn btn-outline btn-sm" id="btn-pdf-mp"><span data-ikon="printer" data-sz="15"></span> PDF</button>' +
                '<button class="btn btn-indigo btn-sm" id="btn-add-mp">+ Tambah Content Plan</button>' +
              '</div>' +
            '</div>' +

            '<div class="filter-bar">' +
              ['Semua', 'IG', 'TikTok', 'YouTube', 'Threads'].map(function (k) {
                return '<button type="button" class="btn btn-sm ' + (st.kanal === k ? 'btn-indigo' : 'btn-outline') + '" data-kanal="' + k + '">' + k + '</button>';
              }).join('') +
              '<select class="select" id="flt-mp-st" style="max-width:200px">' +
                ['Semua', 'Draft', 'Review', 'Revisi', 'Approved', 'Published'].map(function (s) { return '<option ' + (st.status === s ? 'selected' : '') + '>' + s + '</option>'; }).join('') +
              '</select>' +
            '</div>' +

            '<div class="table-wrap"><table><thead><tr><th>ID &amp; Kanal</th><th>Judul Konten &amp; Brief</th><th>Tgl Tayang</th><th>PIC Tim Media</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
              items.map(function (k) {
                return '<tr>' +
                  '<td><strong>' + E(k.ID_Konten) + '</strong><br><span class="pill pill-indigo">' + E(k.Kanal) + '</span></td>' +
                  '<td><strong>' + E(k.Judul_Konten) + '</strong><br><span class="caption muted">' + E(k.Brief_Arahan) + '</span></td>' +
                  '<td class="tabular">' + E(k.Tanggal_Tayang) + '</td>' +
                  '<td>' + E(k.PIC_Tim_Media) + '</td>' +
                  '<td>' + UI.pill(k.Status_Approval) + '</td>' +
                  '<td><button class="btn btn-outline btn-sm" data-edit-mp="' + E(k.ID_Konten) + '">Kelola &amp; Thread</button></td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>';

        function bukaModalKonten(item) {
          var isEdit = !!item;
          item = item || { Kanal: 'IG', Status_Approval: 'Draft', Tanggal_Tayang: new Date().toISOString().slice(0, 10) };
          UI.drawer(isEdit ? 'Kelola Konten ' + item.ID_Konten : 'Tambah Content Plan Baru',
            '<form id="form-mp">' +
              (isEdit ? '<input type="hidden" name="ID_Konten" value="' + E(item.ID_Konten) + '">' : '') +
              '<div class="grid-2">' +
                '<div class="field"><label>Kanal</label><select class="select" name="Kanal">' + ['IG', 'TikTok', 'YouTube', 'Threads'].map(function (k) { return '<option ' + (item.Kanal === k ? 'selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div>' +
                '<div class="field"><label>Tanggal Tayang</label><input class="input" type="date" name="Tanggal_Tayang" value="' + E(String(item.Tanggal_Tayang || '').slice(0, 10)) + '"></div>' +
              '</div>' +
              '<div class="field"><label>Judul Konten *</label><input class="input" name="Judul_Konten" required value="' + E(item.Judul_Konten || '') + '"></div>' +
              '<div class="field"><label>Brief / Arahan</label><textarea class="textarea" name="Brief_Arahan">' + E(item.Brief_Arahan || '') + '</textarea></div>' +
              '<div class="grid-2">' +
                '<div class="field"><label>PIC Tim Media</label><input class="input" name="PIC_Tim_Media" list="list-tim-media" value="' + E(item.PIC_Tim_Media || '') + '"><datalist id="list-tim-media">' + tim.map(function (t) { return '<option value="' + E(t.Nama) + '">'; }).join('') + '</datalist></div>' +
                '<div class="field"><label>Status Approval</label><select class="select" name="Status_Approval">' + ['Draft', 'Review', 'Revisi', 'Approved', 'Published'].map(function (s) { return '<option ' + (item.Status_Approval === s ? 'selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
              '</div>' +
              '<div class="field"><label>Link Asset Google Drive</label><input class="input" name="Link_Asset_Drive" value="' + E(item.Link_Asset_Drive || '') + '" placeholder="https://drive.google.com/..."></div>' +
              '<div class="field"><label>Link Postingan Live</label><input class="input" name="Link_Postingan" value="' + E(item.Link_Postingan || '') + '"></div>' +
              '<button type="submit" class="btn btn-indigo" style="width:100%">Simpan Content Plan</button>' +
            '</form>' +
            (isEdit ? '<div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border)"><h4 style="margin-bottom:8px">Thread Komunikasi Satu Pintu (' + E(item.ID_Konten) + ')</h4><div id="mp-thread" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px"></div><form id="form-mp-kmt" style="display:flex;gap:8px"><input class="input" name="pesan" placeholder="Tulis catatan revisi / arahan..."><button class="btn btn-teal btn-sm" type="submit">Kirim</button></form></div>' : '')
          );

          document.getElementById('form-mp').addEventListener('submit', function (e) {
            e.preventDefault();
            var p = Object.fromEntries(new FormData(e.target).entries());
            T('media.planner.simpan', p, { sesudah: [['media.planner.list', {}]] })
              .then(function () { UI.tutupDrawer(); UI.toast('Content Plan tersimpan!', 'ok'); Router.muatUlang(); })
              .catch(function (err) { UI.toast(err.message, 'err'); });
          });

          if (isEdit) {
            var loadKmt = function () {
              Q('komentar.list', { Ref_ID: item.ID_Konten }, { paksa: true }).then(function (kr) {
                var box = document.getElementById('mp-thread');
                if (!box) return;
                box.innerHTML = (kr.items || []).map(function (k) {
                  return '<div class="bubble"><div class="bubble-meta"><strong>' + E(k.Pengirim) + '</strong><span class="muted">' + E(k.Timestamp) + '</span></div><div>' + E(k.Pesan) + '</div></div>';
                }).join('') || '<span class="caption muted">Belum ada komentar revisi.</span>';
              });
            };
            loadKmt();
            document.getElementById('form-mp-kmt').addEventListener('submit', function (e) {
              e.preventDefault();
              var inp = e.target.querySelector('[name="pesan"]');
              if (!inp.value.trim()) return;
              T('komentar.kirim', { Ref_ID: item.ID_Konten, Pesan: inp.value.trim() }).then(function () { inp.value = ''; loadKmt(); });
            });
          }
        }

        ctx.nanti(function (box) {
          box.querySelector('#btn-csv-mp').addEventListener('click', function () { Grafik.eksporCSV('Media_ContentPlan', items); });
          box.querySelector('#btn-pdf-mp').addEventListener('click', Grafik.eksporPDF);
          box.querySelector('#btn-add-mp').addEventListener('click', function () { bukaModalKonten(null); });
          box.querySelectorAll('[data-kanal]').forEach(function (b) { b.addEventListener('click', function () { st.kanal = b.getAttribute('data-kanal'); Router.tampilkan({ diam: true }); }); });
          box.querySelector('#flt-mp-st').addEventListener('change', function (e) { st.status = e.target.value; Router.tampilkan({ diam: true }); });
          box.querySelectorAll('[data-edit-mp]').forEach(function (b) {
            b.addEventListener('click', function () {
              var id = b.getAttribute('data-edit-mp');
              bukaModalKonten(items.find(function (x) { return x.ID_Konten === id; }));
            });
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // 6. MODUL 6: DIGITAL ASSET MANAGEMENT (DAM)
  // --------------------------------------------------------------------------
  Router.daftar('dam', {
    judul: 'Digital Asset Management',
    muat: function () { return [['media.dam.list', {}]]; },
    render: function (ctx) {
      var st = Router.state('dam', { tipe: 'Semua', q: '' });
      return Q('media.dam.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var items = (d.items || []).filter(function (a) {
          if (st.tipe !== 'Semua' && a.Tipe !== st.tipe) return false;
          if (st.q && a.Nama_Aset.toLowerCase().indexOf(st.q.toLowerCase()) === -1) return false;
          return true;
        });

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>Digital Asset Management (DAM)</h1><p class="muted caption">Galeri foto liputan, video mentah/jadi (Direct Drive Link), logo resmi, dan template desain</p></div>' +
              '<div class="page-actions">' +
                '<button class="btn btn-indigo btn-sm" id="btn-add-dam">+ Tambah Aset / Link Drive</button>' +
              '</div>' +
            '</div>' +
            '<div class="filter-bar">' +
              '<input class="input" id="flt-dam-q" placeholder="Cari aset media..." value="' + E(st.q) + '">' +
              ['Semua', 'Foto Liputan', 'Video Mentah/Jadi', 'Logo Resmi', 'Template Desain'].map(function (t) {
                return '<button type="button" class="btn btn-sm ' + (st.tipe === t ? 'btn-indigo' : 'btn-outline') + '" data-dam-tipe="' + t + '">' + t + '</button>';
              }).join('') +
            '</div>' +
            '<div class="grid-4">' +
              items.map(function (a) {
                return '<div class="card card-hover" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px">' +
                  '<div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span class="pill pill-indigo">' + E(a.Tipe) + '</span><span class="caption muted">' + E(a.Ukuran) + '</span></div>' +
                    '<strong>' + E(a.Nama_Aset) + '</strong>' +
                    '<p class="caption muted" style="margin-top:4px">Oleh ' + E(a.Pengunggah) + ' • ' + E(a.Tanggal) + '</p>' +
                  '</div>' +
                  '<a href="' + E(a.URL_Drive || '#') + '" target="_blank" rel="noopener" class="btn btn-outline btn-sm" style="width:100%">Buka di Google Drive <span data-ikon="external-link" data-sz="14"></span></a>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';

        ctx.nanti(function (box) {
          box.querySelector('#flt-dam-q').addEventListener('input', debounce(function (e) { st.q = e.target.value; Router.tampilkan({ diam: true }); }, 200));
          box.querySelectorAll('[data-dam-tipe]').forEach(function (b) { b.addEventListener('click', function () { st.tipe = b.getAttribute('data-dam-tipe'); Router.tampilkan({ diam: true }); }); });
          box.querySelector('#btn-add-dam').addEventListener('click', function () {
            UI.modal('Tambah Aset Digital (DAM)',
              '<form id="form-dam">' +
                '<div class="field"><label>Nama Aset *</label><input class="input" name="Nama_Aset" required placeholder="Contoh: Video Liputan Dies Natalis"></div>' +
                '<div class="field"><label>Tipe Aset</label><select class="select" name="Tipe"><option>Foto Liputan</option><option>Video Mentah/Jadi</option><option>Logo Resmi</option><option>Template Desain</option></select></div>' +
                '<div class="field"><label>Direct Google Drive Link (Wajib untuk Video Besar)</label><input class="input" name="URL_Drive" required placeholder="https://drive.google.com/drive/folders/..."></div>' +
                '<button type="submit" class="btn btn-indigo" style="width:100%">Simpan ke DAM</button>' +
              '</form>'
            );
            document.getElementById('form-dam').addEventListener('submit', function (e) {
              e.preventDefault();
              var p = Object.fromEntries(new FormData(e.target).entries());
              T('media.dam.tambah', p, { sesudah: [['media.dam.list', {}]] })
                .then(function () { UI.tutupModal(); UI.toast('Aset DAM tersimpan!', 'ok'); Router.muatUlang(); })
                .catch(function (err) { UI.toast(err.message, 'err'); });
            });
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // 7. MODUL 7: MEDIA ANALYTICS & KPI EVALUATION
  // --------------------------------------------------------------------------
  Router.daftar('media-analytics', {
    judul: 'Media Analytics & KPI',
    muat: function () { return [['media.analytics.list', {}]]; },
    render: function (ctx) {
      return Q('media.analytics.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var items = d.items || [];
        var prod = d.produktivitas || {};
        var totFol = items.reduce(function (a, b) { return a + (Number(b.Followers) || 0); }, 0);
        var totReach = items.reduce(function (a, b) { return a + (Number(b.Reach_Views) || 0); }, 0);
        var avgEr = items.length ? (items.reduce(function (a, b) { return a + (Number(b.Engagement_Rate) || 0); }, 0) / items.length).toFixed(1) : '0';
        var avgKpi = items.length ? Math.round(items.reduce(function (a, b) { return a + (Number(b.Realisasi_Persen) || 0); }, 0) / items.length) : 0;

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>Zona Media Analytics &amp; Evaluasi KPI</h1><p class="muted caption">Perbandingan performa kanal sosial media, pencapaian KPI bulanan, dan produktivitas tim media</p></div>' +
              '<div class="page-actions">' +
                '<button class="btn btn-outline btn-sm" id="btn-csv-ma"><span data-ikon="download" data-sz="15"></span> Excel</button>' +
                '<button class="btn btn-outline btn-sm" id="btn-pdf-ma"><span data-ikon="printer" data-sz="15"></span> PDF</button>' +
                '<button class="btn btn-indigo btn-sm" id="btn-add-ma">+ Input Metrik</button>' +
              '</div>' +
            '</div>' +

            '<div class="grid-4" style="margin-bottom:18px">' +
              '<div class="card"><span class="caption muted">Total Followers</span><div class="stat-val">' + totFol.toLocaleString('id-ID') + '</div></div>' +
              '<div class="card"><span class="caption muted">Total Reach / Views</span><div class="stat-val">' + totReach.toLocaleString('id-ID') + '</div></div>' +
              '<div class="card"><span class="caption muted">Avg Engagement Rate</span><div class="stat-val">' + avgEr + '%</div></div>' +
              '<div class="card"><span class="caption muted">Realisasi Target KPI</span><div class="stat-val" style="color:var(--teal)">' + avgKpi + '%</div></div>' +
            '</div>' +

            '<div class="grid-3" style="margin-bottom:18px">' +
              '<div class="card"><h3 style="margin-bottom:10px">Engagement Rate (%) per Kanal</h3>' + Grafik.bar(items.map(function (i) { return i.Kanal; }), items.map(function (i) { return i.Engagement_Rate; }), { warna: ['#4F46E5', '#0F2942', '#DC2626', '#0D9488'] }) + '</div>' +
              '<div class="card"><h3 style="margin-bottom:10px">Pencapaian Target KPI (%)</h3>' + Grafik.bar(items.map(function (i) { return i.Kanal; }), items.map(function (i) { return i.Realisasi_Persen; }), { warna: '#0D9488' }) + '</div>' +
              '<div class="card"><h3 style="margin-bottom:10px">Produktivitas Konten per Tim</h3>' + Grafik.bar(Object.keys(prod), Object.values(prod), { warna: '#4F46E5' }) + '</div>' +
            '</div>' +

            '<div class="table-wrap"><table><thead><tr><th>Periode</th><th>Kanal</th><th>Followers</th><th>Reach/Views</th><th>ER %</th><th>Konten / Target</th><th>Realisasi KPI</th></tr></thead><tbody>' +
              items.map(function (i) {
                return '<tr><td class="tabular">' + E(i.Periode_Bulan) + '</td><td><span class="pill pill-indigo">' + E(i.Kanal) + '</span></td><td class="tabular">' + Number(i.Followers).toLocaleString('id-ID') + '</td><td class="tabular">' + Number(i.Reach_Views).toLocaleString('id-ID') + '</td><td class="tabular"><b>' + E(i.Engagement_Rate) + '%</b></td><td class="tabular">' + E(i.Jumlah_Konten) + ' / ' + E(i.Target_KPI) + '</td><td>' + UI.pill(Number(i.Realisasi_Persen) >= 90 ? 'Disetujui' : 'Menunggu') + ' <b class="tabular">' + E(i.Realisasi_Persen) + '%</b></td></tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>';

        ctx.nanti(function (box) {
          box.querySelector('#btn-csv-ma').addEventListener('click', function () { Grafik.eksporCSV('Media_Analytics', items); });
          box.querySelector('#btn-pdf-ma').addEventListener('click', Grafik.eksporPDF);
          box.querySelector('#btn-add-ma').addEventListener('click', function () {
            UI.modal('Input Metrik Bulanan Media',
              '<form id="form-ma">' +
                '<div class="grid-2"><div class="field"><label>Periode (YYYY-MM)</label><input class="input" name="Periode_Bulan" value="2026-12" required></div><div class="field"><label>Kanal</label><select class="select" name="Kanal"><option>IG</option><option>TikTok</option><option>YouTube</option><option>Threads</option></select></div></div>' +
                '<div class="grid-2"><div class="field"><label>Followers</label><input class="input" type="number" name="Followers" required></div><div class="field"><label>Reach / Views</label><input class="input" type="number" name="Reach_Views" required></div></div>' +
                '<div class="grid-3"><div class="field"><label>ER (%)</label><input class="input" type="number" step="0.1" name="Engagement_Rate" required></div><div class="field"><label>Jml Konten</label><input class="input" type="number" name="Jumlah_Konten" required></div><div class="field"><label>Target KPI</label><input class="input" type="number" name="Target_KPI" value="25" required></div></div>' +
                '<button type="submit" class="btn btn-indigo" style="width:100%">Simpan Metrik</button>' +
              '</form>'
            );
            document.getElementById('form-ma').addEventListener('submit', function (e) {
              e.preventDefault();
              T('media.analytics.simpan', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['media.analytics.list', {}]] })
                .then(function () { UI.tutupModal(); UI.toast('Metrik analytics tersimpan!', 'ok'); Router.muatUlang(); })
                .catch(function (err) { UI.toast(err.message, 'err'); });
            });
          });
        });
      });
    }
  });

  // --------------------------------------------------------------------------
  // 8. MODUL 8: HUMAS CENTER, AGENDA, SURAT EKSTERNAL & BERITA JEMBATAN
  // --------------------------------------------------------------------------
  Router.daftar('humas', {
    judul: 'Humas Center & Agenda',
    muat: function () { return [['humas.list', {}]]; },
    render: function (ctx) {
      var st = Router.state('humas', { tab: 'Semua' });
      return Q('humas.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var all = d.items || [];
        var filtered = st.tab === 'Semua' ? all : all.filter(function (h) { return h.Tipe === st.tab; });

        var countBy = function (t) { return all.filter(function (x) { return x.Tipe === t; }).length; };

        ctx.el.innerHTML =
          '<div class="container">' +
            '<div class="page-head">' +
              '<div><h1>Humas Center, Agenda &amp; Berita Jembatan</h1><p class="muted caption">Kelola jadwal Rektor &amp; kampus, arsip surat eksternal, serta tautan Berita Jembatan web resmi</p></div>' +
              '<div class="page-actions">' +
                '<button class="btn btn-outline btn-sm" id="btn-csv-hms"><span data-ikon="download" data-sz="15"></span> Excel</button>' +
                '<button class="btn btn-outline btn-sm" id="btn-pdf-hms"><span data-ikon="printer" data-sz="15"></span> PDF</button>' +
                '<button class="btn btn-teal btn-sm" id="btn-add-hms">+ Tambah Item Humas</button>' +
              '</div>' +
            '</div>' +

            '<div class="grid-2" style="margin-bottom:18px">' +
              '<div class="card"><h3 style="margin-bottom:10px">Distribusi Item &amp; Agenda Humas</h3>' + Grafik.donut([
                { label: 'Agenda Rektor', val: countBy('Agenda_Rektor'), warna: '#0F2942' },
                { label: 'Agenda Kampus', val: countBy('Agenda_Kampus'), warna: '#0D9488' },
                { label: 'Berita Jembatan', val: countBy('Berita_Jembatan'), warna: '#4F46E5' },
                { label: 'Surat Eksternal', val: countBy('Surat_Eksternal'), warna: '#D97706' }
              ]) + '</div>' +
              '<div class="card"><h3 style="margin-bottom:10px">Statistik Status Tindak Lanjut</h3>' + Grafik.bar(
                ['Aktif', 'Terjadwal', 'Diterima', 'Ditindaklanjuti'],
                ['Aktif', 'Terjadwal', 'Diterima', 'Ditindaklanjuti'].map(function (s) { return all.filter(function (x) { return x.Status === s; }).length; }),
                { warna: '#0D9488' }
              ) + '</div>' +
            '</div>' +

            '<div class="tabs">' +
              ['Semua', 'Agenda_Rektor', 'Agenda_Kampus', 'Surat_Eksternal', 'Berita_Jembatan'].map(function (t) {
                return '<button type="button" class="tab-btn ' + (st.tab === t ? 'active' : '') + '" data-hms-tab="' + t + '">' + t.replace(/_/g, ' ') + '</button>';
              }).join('') +
            '</div>' +

            '<div class="table-wrap"><table><thead><tr><th>Tipe &amp; Tanggal</th><th>Judul &amp; Ringkasan</th><th>Lokasi / Instansi</th><th>Status</th></tr></thead><tbody>' +
              filtered.map(function (h) {
                return '<tr>' +
                  '<td><span class="pill pill-info">' + E(h.Tipe.replace(/_/g, ' ')) + '</span><br><span class="caption muted">' + E(h.Tanggal_Kegiatan) + '</span></td>' +
                  '<td><strong>' + E(h.Judul) + '</strong><br><span class="caption muted">' + E(h.Ringkasan) + '</span>' + (h.Link_Web_Resmi ? '<br><a href="' + E(h.Link_Web_Resmi) + '" target="_blank" style="color:var(--teal);font-size:12px">Buka Tautan Web Resmi</a>' : '') + '</td>' +
                  '<td>' + E(h.Lokasi) + '<br><span class="caption muted">' + E(h.Instansi_Eksternal) + '</span></td>' +
                  '<td>' + UI.pill(h.Status) + '</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' +
          '</div>';

        ctx.nanti(function (box) {
          box.querySelector('#btn-csv-hms').addEventListener('click', function () { Grafik.eksporCSV('Humas_Berita_Agenda', filtered); });
          box.querySelector('#btn-pdf-hms').addEventListener('click', Grafik.eksporPDF);
          box.querySelectorAll('[data-hms-tab]').forEach(function (b) { b.addEventListener('click', function () { st.tab = b.getAttribute('data-hms-tab'); Router.tampilkan({ diam: true }); }); });
          box.querySelector('#btn-add-hms').addEventListener('click', function () {
            UI.modal('Tambah Agenda / Berita Jembatan / Surat Eksternal',
              '<form id="form-hms">' +
                '<div class="grid-2"><div class="field"><label>Tipe</label><select class="select" name="Tipe"><option value="Berita_Jembatan">Berita Jembatan</option><option value="Agenda_Rektor">Agenda Rektor</option><option value="Agenda_Kampus">Agenda Kampus</option><option value="Surat_Eksternal">Surat Eksternal</option></select></div><div class="field"><label>Tanggal</label><input class="input" type="date" name="Tanggal_Kegiatan" value="' + new Date().toISOString().slice(0, 10) + '"></div></div>' +
                '<div class="field"><label>Judul *</label><input class="input" name="Judul" required></div>' +
                '<div class="field"><label>Ringkasan</label><textarea class="textarea" name="Ringkasan"></textarea></div>' +
                '<div class="grid-2"><div class="field"><label>Lokasi</label><input class="input" name="Lokasi" value="Kampus"></div><div class="field"><label>Instansi / Unit</label><input class="input" name="Instansi_Eksternal" value="Humas Kampus"></div></div>' +
                '<div class="field"><label>Link Web Resmi (Khusus Berita Jembatan)</label><input class="input" name="Link_Web_Resmi" placeholder="https://kampus.ac.id/berita/..."></div>' +
                '<button type="submit" class="btn btn-teal" style="width:100%">Simpan &amp; Sync</button>' +
              '</form>'
            );
            document.getElementById('form-hms').addEventListener('submit', function (e) {
              e.preventDefault();
              T('humas.simpan', Object.fromEntries(new FormData(e.target).entries()), { sesudah: [['humas.list', {}], ['portal.data', {}]] })
                .then(function () { UI.tutupModal(); UI.toast('Item Humas berhasil disimpan!', 'ok'); Router.muatUlang(); })
                .catch(function (err) { UI.toast(err.message, 'err'); });
            });
          });
        });
      });
    }
  });
})();
