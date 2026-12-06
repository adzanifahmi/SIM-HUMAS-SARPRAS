/**
 * ============================================================================
 * Router Instan + Komponen UI Global (gas-scale-turbo2 §4.5)
 * ============================================================================
 * - Skeleton tertunda 90 ms (NOL kedip saat data dari cache!)
 * - Penjaga seq mencegah respons lambat halaman lama menimpa halaman baru
 * - segarkanDiam() memperbarui DOM tanpa menggeser scroll
 * - HST[id] menyimpan filter & tab aktif per halaman
 */
(function (win) {
  'use strict';

  var Halaman = {};
  var HST = {};
  var _seq = 0;
  var _aktifId = 'portal';
  var _aktifQ = {};

  function parseHash() {
    var raw = (location.hash || '#/portal').replace(/^#\/?/, '');
    var parts = raw.split('?');
    var id = parts[0] || 'portal';
    var q = {};
    if (parts[1]) {
      parts[1].split('&').forEach(function (kv) {
        var p = kv.split('=');
        if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
      });
    }
    return { id: id, q: q };
  }

  function skeletonHTML() {
    return '<div class="container" style="padding-top:24px">' +
      '<div class="skel" style="height:34px;width:280px;margin-bottom:18px"></div>' +
      '<div class="grid-4" style="margin-bottom:18px">' +
        '<div class="skel" style="height:92px"></div><div class="skel" style="height:92px"></div>' +
        '<div class="skel" style="height:92px"></div><div class="skel" style="height:92px"></div>' +
      '</div>' +
      '<div class="skel" style="height:280px"></div></div>';
  }

  var Router = {
    daftar: function (id, spec) { Halaman[id] = spec; },
    get: function (id) { return Halaman[id]; },
    aktif: function () { return { id: _aktifId, q: _aktifQ }; },
    state: function (id, def) {
      if (!HST[id]) HST[id] = Object.assign({}, def || {});
      return HST[id];
    },
    resetState: function () { HST = {}; },
    tampilkan: function (opts) {
      opts = opts || {};
      var parsed = parseHash();
      var id = Halaman[parsed.id] ? parsed.id : 'portal';
      var spec = Halaman[id];
      _aktifId = id;
      _aktifQ = parsed.q;

      // Perbarui highlight nav
      if (win.Shell) Shell.tandaiAktif(id);

      var root = document.getElementById('isi');
      var mySeq = ++_seq;
      var selesai = false;
      var tSkel = null;

      if (opts.redup) {
        var cur = root.querySelector('.isi-hal');
        if (cur) cur.classList.add('memuat-ulang');
      } else if (!opts.diam) {
        tSkel = setTimeout(function () {
          if (!selesai && mySeq === _seq) root.innerHTML = skeletonHTML();
        }, 90); // Tunda 90ms: cache hit = 0 kedip!
      }

      Data.dipakai = {};
      var box = document.createElement('div');
      box.className = 'isi-hal';
      var laterFns = [];

      var ctx = {
        id: id,
        q: parsed.q,
        el: box,
        st: Router.state(id),
        basi: function () { return mySeq !== _seq; },
        nanti: function (fn) { laterFns.push(fn); }
      };

      var scrollY = opts.diam ? win.scrollY : 0;

      Promise.resolve().then(function () {
        return spec.render(ctx);
      }).then(function () {
        selesai = true;
        if (tSkel) clearTimeout(tSkel);
        if (mySeq !== _seq) return;
        root.innerHTML = '';
        root.appendChild(box);
        if (win.Ikon) Ikon.pasang(box);
        laterFns.forEach(function (fn) { try { fn(box); } catch (e) {} });
        if (opts.diam) win.scrollTo(0, scrollY);
        else if (!opts.redup) win.scrollTo(0, 0);
      }).catch(function (err) {
        selesai = true;
        if (tSkel) clearTimeout(tSkel);
        if (mySeq !== _seq) return;
        root.innerHTML = '<div class="container" style="padding-top:32px"><div class="card">' +
          '<h2>Terjadi Kendala Memuat Halaman</h2><p class="muted" style="margin:8px 0 16px">' + Grafik.esc(err && err.message || 'Gagal memuat data.') + '</p>' +
          '<button class="btn btn-primary" onclick="Router.muatUlang()">Coba Lagi</button></div></div>';
      });
    },
    muatUlang: function () { this.tampilkan({ redup: true }); },
    segarkanDiam: debounce(function () { Router.tampilkan({ diam: true }); }, 120)
  };

  // Helper UI Global: Toast, Modal, Drawer, Status Pill
  var UI = {
    toast: function (msg, tipe) {
      var root = document.getElementById('toast-root');
      if (!root) return;
      var el = document.createElement('div');
      el.className = 'toast toast-' + (tipe || 'info');
      el.textContent = msg;
      root.appendChild(el);
      setTimeout(function () { el.remove(); }, 3400);
    },
    modal: function (judul, bodyHtml) {
      var root = document.getElementById('modal-root');
      root.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true">' +
        '<div class="modal-head"><h3>' + Grafik.esc(judul) + '</h3>' +
        '<button type="button" class="icon-btn" onclick="UI.tutupModal()" aria-label="Tutup">' + Ikon.svg('x') + '</button></div>' +
        '<div class="modal-body">' + bodyHtml + '</div></div>';
      root.classList.add('open');
      Ikon.pasang(root);
    },
    tutupModal: function () {
      var root = document.getElementById('modal-root');
      if (root) { root.classList.remove('open'); root.innerHTML = ''; }
    },
    drawer: function (judul, bodyHtml) {
      var root = document.getElementById('drawer-root');
      root.innerHTML = '<div class="drawer-box" role="dialog" aria-modal="true">' +
        '<div class="modal-head"><h3>' + Grafik.esc(judul) + '</h3>' +
        '<button type="button" class="icon-btn" onclick="UI.tutupDrawer()" aria-label="Tutup">' + Ikon.svg('x') + '</button></div>' +
        '<div class="modal-body" style="flex:1">' + bodyHtml + '</div></div>';
      root.classList.add('open');
      Ikon.pasang(root);
    },
    tutupDrawer: function () {
      var root = document.getElementById('drawer-root');
      if (root) { root.classList.remove('open'); root.innerHTML = ''; }
    },
    pill: function (status) {
      var s = String(status || '-');
      var map = {
        Disetujui: 'ok', Selesai: 'ok', Approved: 'ok', Published: 'ok', Baik: 'ok', Tersedia: 'ok', Aktif: 'ok', Terjadwal: 'ok',
        Menunggu: 'warn', Review: 'warn', Revisi: 'warn', Antrean: 'warn', Menunggu_Sparepart: 'warn', Rusak_Ringan: 'warn', Sedang: 'warn', Maintenance: 'warn',
        Diproses: 'info', Dikerjakan: 'info', Dipinjam: 'info', Ditindaklanjuti: 'info', Diterima: 'info',
        Ditolak: 'err', Rusak_Berat: 'err', Tinggi: 'err', Nonaktif: 'err',
        Draft: 'draft', Rendah: 'draft'
      };
      return '<span class="pill pill-' + (map[s] || 'draft') + '">' + Grafik.esc(s.replace(/_/g, ' ')) + '</span>';
    },
    rupiah: function (n) {
      return 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');
    }
  };

  // Tutup modal/drawer klik backdrop
  document.addEventListener('click', function (e) {
    if (e.target && e.target.id === 'modal-root') UI.tutupModal();
    if (e.target && e.target.id === 'drawer-root') UI.tutupDrawer();
  });

  win.Halaman = Halaman;
  win.Router = Router;
  win.UI = UI;
})(window);
