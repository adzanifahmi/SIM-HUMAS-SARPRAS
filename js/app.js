/**
 * ============================================================================
 * Bootstrapper Aplikasi & Shell Navigasi (gas-scale-turbo2 §4.3–4.7)
 * ============================================================================
 * - F5 tanpa menunggu (boot & SWR dipulihkan dari sessionStorage)
 * - Prefetch idle per peran + prefetch niat (mouseover/touchstart/focusin)
 * - Dark mode, Mobile drawer, Service Worker aset statis
 */
(function (win) {
  'use strict';

  var E = Grafik.esc;
  var niatTerakhir = {};

  var Shell = {
    gambar: function () {
      var boot = Sesi.boot || { menu: [], badge: {}, me: { nama: 'Pengunjung', role: 'User', guest: true } };
      var menu = boot.menu || [];
      var bdg = boot.badge || {};
      var me = boot.me || Sesi.me || { nama: 'Pengunjung', role: 'User', guest: true };

      // Pill mode status di utility bar
      var modePill = document.getElementById('status-mode-pill');
      if (modePill) modePill.textContent = modeMockAktif() ? 'Mode Demo Lokal' : 'Terhubung GAS REST';

      // Kelompokkan menu desktop ke dropdown sesuai PRD (Portal, Media & Humas, Sarpras, Manajerial)
      var grup = { portal: [], media: [], sarpras: [], manajerial: [] };
      menu.forEach(function (m) { if (grup[m.grup]) grup[m.grup].push(m); });

      function renderDrop(id, label, items) {
        if (!items.length) return '';
        var totBdg = items.reduce(function (a, m) { return a + (bdg[m.id] || 0); }, 0);
        return '<div class="nav-drop" data-drop="' + id + '">' +
          '<button type="button" class="nav-drop-btn">' + label +
            (totBdg ? ' <span class="badge-count">' + totBdg + '</span>' : '') +
            ' <span data-ikon="chevron" data-sz="14"></span></button>' +
          '<div class="nav-drop-menu">' +
            items.map(function (m) {
              return '<a href="#/' + m.id + '" class="nav-drop-item" data-nav-item="' + m.id + '">' +
                '<span class="nav-drop-item-left"><span data-ikon="' + m.ikon + '" data-sz="16"></span><span>' + E(m.label) + '</span></span>' +
                (bdg[m.id] ? '<span class="badge-count">' + bdg[m.id] + '</span>' : '') +
              '</a>';
            }).join('') +
          '</div></div>';
      }

      var navEl = document.getElementById('nav-desktop');
      navEl.innerHTML =
        '<a href="#/portal" class="nav-link" data-nav-item="portal">Portal Utama</a>' +
        renderDrop('portal', 'Layanan', grup.portal.filter(function (m) { return m.id !== 'portal'; })) +
        renderDrop('media', 'Media &amp; Humas', grup.media) +
        renderDrop('sarpras', 'Sarpras', grup.sarpras) +
        (grup.manajerial.length ? '<a href="#/eksekutif" class="nav-link" data-nav-item="eksekutif">Manajerial' + (bdg.eksekutif ? ' <span class="badge-count">' + bdg.eksekutif + '</span>' : '') + '</a>' : '');

      // Menu Mobile Drawer
      var mobList = document.getElementById('nav-mobile-list');
      mobList.innerHTML = menu.map(function (m) {
        return '<a href="#/' + m.id + '" class="nav-drop-item" data-close-drawer>' +
          '<span class="nav-drop-item-left"><span data-ikon="' + m.ikon + '" data-sz="16"></span><span>' + E(m.label) + '</span></span>' +
          (bdg[m.id] ? '<span class="badge-count">' + bdg[m.id] + '</span>' : '') +
        '</a>';
      }).join('');

      // Slot User / Login
      var uSlot = document.getElementById('user-menu-slot');
      if (me.guest || !API.token) {
        uSlot.innerHTML = '<a href="#/login" class="btn btn-gold btn-sm">Masuk</a>';
      } else {
        uSlot.innerHTML =
          '<div class="nav-drop" data-drop="user">' +
            '<button type="button" class="btn btn-outline btn-sm nav-drop-btn"><span data-ikon="user" data-sz="15"></span><span class="hide-sm">' + E(me.nama.split(' ')[0]) + '</span></button>' +
            '<div class="nav-drop-menu" style="right:0;left:auto">' +
              '<div style="padding:8px 12px;border-bottom:1px solid var(--border-light)"><strong>' + E(me.nama) + '</strong><br><span class="caption muted">' + E(me.role) + '</span></div>' +
              '<a href="#/login" class="nav-drop-item">Ganti Peran / Akun</a>' +
              '<button type="button" class="nav-drop-item" id="btn-logout" style="border:none;background:none;width:100%;color:var(--err);cursor:pointer">Keluar Sesi</button>' +
            '</div></div>';
        var btnOut = document.getElementById('btn-logout');
        if (btnOut) btnOut.addEventListener('click', function () {
          Sesi.hapus();
          Router.resetState();
          Shell.muatBootSegar();
          UI.toast('Anda telah keluar dari sesi.', 'info');
          location.hash = '#/portal';
        });
      }

      Ikon.pasang(document.getElementById('site-header'));
      Ikon.pasang(mobList);
      this.tandaiAktif(Router.aktif().id);
    },

    tandaiAktif: function (id) {
      document.querySelectorAll('[data-nav-item]').forEach(function (el) {
        el.classList.toggle('active', el.getAttribute('data-nav-item') === id);
      });
      document.querySelectorAll('.mobile-bottom-nav a').forEach(function (el) {
        el.classList.toggle('active', el.getAttribute('data-nav') === id);
      });
      document.querySelectorAll('.nav-drop.open').forEach(function (d) { d.classList.remove('open'); });
    },

    muatBootSegar: function () {
      return API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        Sesi.terapkanBoot(b);
        Shell.gambar();
        // Prefetch idle 4 menu teratas milik peran (gas-scale-turbo2 §4.4)
        var daftarPrefetch = (b.menu || []).slice(0, 4).reduce(function (acc, m) {
          var h = Router.get(m.id);
          return h && h.muat ? acc.concat(h.muat({})) : acc;
        }, []);
        Data.prefetch(daftarPrefetch, false);
        return b;
      });
    }
  };

  // Event Delegasi Dropdown, Mobile Drawer, Tema, & Segarkan
  document.addEventListener('click', function (e) {
    var dropBtn = e.target.closest('.nav-drop-btn');
    if (dropBtn) {
      var wrap = dropBtn.closest('.nav-drop');
      var wasOpen = wrap.classList.contains('open');
      document.querySelectorAll('.nav-drop.open').forEach(function (d) { d.classList.remove('open'); });
      if (!wasOpen) wrap.classList.add('open');
      return;
    }
    if (!e.target.closest('.nav-drop')) {
      document.querySelectorAll('.nav-drop.open').forEach(function (d) { d.classList.remove('open'); });
    }
    if (e.target.closest('[data-close-drawer]')) {
      document.getElementById('mobile-drawer').classList.remove('open');
    }
  });

  // Prefetch Niat (Hover / Touch / Focus pada tautan menu -> ambil 100-300ms sebelum klik!)
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
      var h = Router.get(id);
      if (!h || !h.muat || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
      niatTerakhir[id] = Date.now();
      Data.prefetch(h.muat({}), true);
    }, { passive: true });
  });

  function init() {
    Sesi.init();
    Ikon.pasang(document);

    // Tema Gelap / Terang
    if (localStorage.getItem('sim_tema') === 'dark') document.documentElement.classList.add('dark');
    document.getElementById('btn-tema').addEventListener('click', function () {
      var dark = document.documentElement.classList.toggle('dark');
      localStorage.setItem('sim_tema', dark ? 'dark' : 'light');
      document.getElementById('ikon-tema').innerHTML = Ikon.svg(dark ? 'sun' : 'moon');
    });

    document.getElementById('btn-menu-mobile').addEventListener('click', function () {
      document.getElementById('mobile-drawer').classList.add('open');
    });

    // Tombol Segarkan (_fresh: true ke server GAS)
    document.getElementById('btn-segarkan').addEventListener('click', function () {
      Data.hapusSemua();
      Shell.muatBootSegar().then(function () {
        Router.muatUlang();
        UI.toast('Data berhasil disegarkan dari server.', 'ok');
      });
    });

    // Hangatkan mesin GAS di latar (no-cors ping)
    API.hangatkan('portal');

    // F5 tanpa menunggu: pulihkan boot + SWR dari sessionStorage!
    var bootLama = Sesi.bootTersimpan();
    if (bootLama) {
      Sesi.terapkanBoot(bootLama);
      Data.pulihkanSesi();
      Shell.gambar();
      Router.tampilkan();
      // Validasi diam di latar
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        if (hashData(b) !== hashData(bootLama)) {
          Sesi.terapkanBoot(b);
          Shell.gambar();
        }
      }).catch(function () {});
    } else {
      Shell.muatBootSegar().then(function () {
        Router.tampilkan();
      });
    }

    win.addEventListener('hashchange', function () { Router.tampilkan(); });

    // Registrasi Service Worker (aset statis saja)
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  }

  win.Shell = Shell;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
