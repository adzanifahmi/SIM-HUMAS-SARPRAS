/**
 * ============================================================================
 * Mesin API & Lapisan Data SWR + Batcher + Prefetch (gas-scale-turbo2 §4.1–4.4)
 * ============================================================================
 * - POST Content-Type: text/plain;charset=utf-8 (NOL preflight CORS!)
 * - Cache SWR 30 detik + dedupe in-flight + epoch tulis + batcher per tik (<=10)
 * - Simpan boot & SWR di sessionStorage per pengguna (F5 = 0 ms menunggu!)
 * - _sesudah: Login -> Dashboard atau Simpan -> Daftar baru dalam 1 panggilan
 */
(function (win) {
  'use strict';

  var CFG = win.CONFIG || {};
  var BACA = {};

  function aksiBaca(daftar) {
    daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; });
  }

  aksiBaca(
    'auth.boot portal.data tiket.lacak tiket.list tiket.cekBentrok komentar.list ' +
    'media.planner.list media.dam.list media.analytics.list humas.list ' +
    'sarpras.inventaris.list sarpras.maint.list sarpras.jadwal.list sarpras.proc.list eksekutif.data'
  );

  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments, s = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(s, a); }, ms);
    };
  }

  function hashData(d) {
    var s = JSON.stringify(d || ''), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h;
  }

  function ApiError(code, message, fields) {
    this.code = code || 'SERVER';
    this.message = message || 'Terjadi kesalahan.';
    this.fields = fields || null;
  }
  ApiError.prototype = Object.create(Error.prototype);

  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  // Bilah progres non-blocking
  var Muat = {
    n: 0,
    mulai: function () {
      this.n++;
      var el = document.getElementById('bar-muat');
      if (el) { el.classList.remove('selesai'); el.classList.add('aktif'); }
    },
    selesai: function () {
      this.n = Math.max(0, this.n - 1);
      if (this.n === 0) {
        var el = document.getElementById('bar-muat');
        if (el) {
          el.classList.remove('aktif');
          el.classList.add('selesai');
          setTimeout(function () { el.classList.remove('selesai'); }, 260);
        }
      }
    }
  };

  // Manajemen Sesi (sessionStorage per tab — R8 & turbo2 §4.3)
  var Sesi = {
    uid: 'guest',
    me: null,
    boot: null,
    init: function () {
      try {
        var tok = sessionStorage.getItem('sim_token') || '';
        var me = JSON.parse(sessionStorage.getItem('sim_me') || 'null');
        if (tok && me) {
          API.token = tok;
          this.me = me;
          this.uid = me.id || 'user';
        }
      } catch (e) {}
    },
    simpan: function (token, me) {
      API.token = token;
      this.me = me;
      this.uid = (me && me.id) || 'user';
      try {
        sessionStorage.setItem('sim_token', token);
        sessionStorage.setItem('sim_me', JSON.stringify(me));
      } catch (e) {}
    },
    simpanToken: function (token) {
      API.token = token;
      try { sessionStorage.setItem('sim_token', token); } catch (e) {}
    },
    terapkanBoot: function (b) {
      this.boot = b;
      if (b && b.me) {
        this.me = b.me;
        this.uid = b.me.id || 'guest';
      }
      try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) {}
    },
    bootTersimpan: function () {
      try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; }
    },
    hapus: function () {
      var oldUid = this.uid;
      API.token = '';
      this.me = null;
      this.boot = null;
      this.uid = 'guest';
      Data.hapusSemua();
      try {
        sessionStorage.removeItem('sim_token');
        sessionStorage.removeItem('sim_me');
        sessionStorage.removeItem('boot_' + oldUid);
      } catch (e) {}
    },
    berakhir: function (pesan) {
      this.hapus();
      if (win.UI) UI.toast(pesan || 'Sesi berakhir. Silakan login kembali.', 'warn');
      if (win.Shell) Shell.gambar();
      location.hash = '#/login';
    }
  };

  function modeMockAktif() {
    return !!CFG.USE_MOCK || !CFG.GAS_API_URL || CFG.GAS_API_URL.indexOf('GANTI_DENGAN') !== -1;
  }

  var API = {
    token: '',
    putus: false,
    lastMs: 0,
    versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this;
      var req = { action: action, token: this.token, payload: Object.assign({}, payload || {}) };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();

      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) {
          self.lastMs = res.ms;
          var pb = document.getElementById('perf-badge');
          if (pb) pb.textContent = 'Respons: ' + res.ms + ' ms' + (res.cached ? ' (cache)' : '') + (modeMockAktif() ? ' • Demo' : ' • GAS');
        }
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      if (modeMockAktif()) {
        return win.DemoBackend.handle(req);
      }
      var self = this;
      var ctrl = win.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';

      return fetch(CFG.GAS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // WAJIB text/plain (tanpa preflight CORS)
        body: JSON.stringify(req),
        redirect: 'follow',
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec & akses "Anyone".'); } })
        .then(function (res) {
          self.putus = false;
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
            return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          }
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          if (bolehUlang && CFG.FALLBACK_MOCK && win.DemoBackend) {
            self.putus = true;
            return win.DemoBackend.handle(req);
          }
          self.putus = true;
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server GAS.');
        });
    },
    hangatkan: function (lingkup) {
      if (modeMockAktif()) return;
      try {
        var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0;
        if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, Date.now());
        fetch(CFG.GAS_API_URL + '?w=' + encodeURIComponent(lingkup), { mode: 'no-cors' }).catch(function () {});
      } catch (e) {}
    }
  };

  var kurasNotif = debounce(function () {
    API.panggil('notif.kuras', {}, { diam: true }).catch(function () {});
  }, 600);

  // Lapisan Data SWR + Dedupe + Epoch + Same-Tick Batcher + Prefetch
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {};
      var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    _jaringan: function (a, p, k, latar, fresh) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var payload = Object.assign({}, p || {});
      if (fresh) payload._fresh = true;
      var pr = this._antre(a, payload, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k] && win.Router) Router.segarkanDiam();
        return d;
      }, function (er) {
        delete self.inflight[k];
        if (latar) return null;
        throw er;
      });
      this.inflight[k] = pr;
      return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) {
          var j = paket[0];
          API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal);
          continue;
        }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = (hasil && hasil[i]) || {};
                if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
                if (r.ok) j.ok(r.data);
                else {
                  if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message);
                  j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message));
                }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++;
      var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
      });
      this.simpanSesi();
    },
    hapusSemua: function () {
      this.c = {}; this.inflight = {}; this.epoch++;
      try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) {}
    },
    prefetch: function (daftar, segera) {
      var self = this;
      var f = function () {
        (daftar || []).forEach(function (x) {
          var k = self.kunci(x[0], x[1]);
          if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true);
        });
      };
      if (segera) f();
      else if (win.requestIdleCallback) requestIdleCallback(f, { timeout: 2200 });
      else setTimeout(f, 700);
    },
    simpanSesi: debounce(function () {
      try {
        var o = {};
        Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; });
        sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o));
      } catch (e) {}
    }, 900),
    pulihkanSesi: function () {
      try {
        var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}');
        Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; });
      } catch (e) {}
    }
  };

  win.API = API;
  win.Data = Data;
  win.Sesi = Sesi;
  win.Q = function (a, p, o) { return Data.ambil(a, p, o); };
  win.T = function (a, p, o) { return API.panggil(a, p, o); };
  win.hashData = hashData;
  win.debounce = debounce;
  win.modeMockAktif = modeMockAktif;
})(window);
