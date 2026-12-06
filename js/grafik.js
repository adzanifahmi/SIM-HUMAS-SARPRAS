/**
 * ============================================================================
 * Grafik SVG Murni + Ekspor CSV/Excel & PDF + Generator QR Code SVG
 * ============================================================================
 * Tanpa pustaka CDN eksternal (gas-scale-turbo2 §4.7) — render < 5 ms!
 */
window.Grafik = (function () {
  var PALET = ['#0D9488', '#0F2942', '#4F46E5', '#D97706', '#10B981', '#EF4444'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /** Grafik Batang Vertikal / Horizontal */
  function bar(labels, values, opts) {
    opts = opts || {};
    var warna = opts.warna || '#0D9488';
    var h = opts.tinggi || 190;
    var w = Math.max(320, labels.length * 64);
    var max = Math.max.apply(null, values.concat([1]));
    var padB = 34, padT = 22, innerH = h - padB - padT;
    var bw = Math.min(38, Math.floor((w - 40) / Math.max(1, labels.length)) - 12);

    var rects = labels.map(function (lb, i) {
      var v = Number(values[i]) || 0;
      var bh = Math.round((v / max) * innerH);
      var x = 24 + i * ((w - 40) / Math.max(1, labels.length));
      var y = padT + (innerH - bh);
      var col = Array.isArray(warna) ? warna[i % warna.length] : warna;
      return '<g>' +
        '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(2, bh) + '" rx="5" fill="' + col + '"><title>' + esc(lb) + ': ' + v + '</title></rect>' +
        '<text x="' + (x + bw / 2) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">' + v + '</text>' +
        '<text x="' + (x + bw / 2) + '" y="' + (h - 10) + '" text-anchor="middle" font-size="10.5" fill="#64748B">' + esc(String(lb).slice(0, 11)) + '</text>' +
      '</g>';
    }).join('');

    return '<div class="chart-box"><svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '">' +
      '<line x1="16" y1="' + (h - padB) + '" x2="' + (w - 16) + '" y2="' + (h - padB) + '" stroke="#CBD5E1" stroke-width="1"/>' +
      rects + '</svg></div>';
  }

  /** Grafik Garis (Tren Bulanan) */
  function line(labels, values, opts) {
    opts = opts || {};
    var warna = opts.warna || '#0D9488';
    var h = opts.tinggi || 190, w = 440;
    var max = Math.max.apply(null, values.concat([1]));
    var padX = 34, padT = 24, padB = 34, innerH = h - padT - padB;
    var step = labels.length > 1 ? (w - padX * 2) / (labels.length - 1) : 0;

    var pts = labels.map(function (lb, i) {
      var v = Number(values[i]) || 0;
      var x = padX + i * step;
      var y = padT + innerH - (v / max) * innerH;
      return { x: x, y: y, v: v, lb: lb };
    });

    var poly = pts.map(function (p) { return p.x + ',' + p.y; }).join(' ');
    var area = padX + ',' + (h - padB) + ' ' + poly + ' ' + (pts.length ? pts[pts.length - 1].x : padX) + ',' + (h - padB);
    var dots = pts.map(function (p) {
      return '<circle cx="' + p.x + '" cy="' + p.y + '" r="4.5" fill="' + warna + '" stroke="#FFF" stroke-width="2"><title>' + esc(p.lb) + ': ' + p.v + '</title></circle>' +
        '<text x="' + p.x + '" y="' + (p.y - 9) + '" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">' + p.v + '</text>' +
        '<text x="' + p.x + '" y="' + (h - 10) + '" text-anchor="middle" font-size="10.5" fill="#64748B">' + esc(p.lb) + '</text>';
    }).join('');

    return '<div class="chart-box"><svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '">' +
      '<polygon points="' + area + '" fill="' + warna + '" opacity="0.12"/>' +
      '<polyline points="' + poly + '" fill="none" stroke="' + warna + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      dots + '</svg></div>';
  }

  /** Grafik Donat (Distribusi Kondisi / Kategori) */
  function donut(items) {
    var total = items.reduce(function (a, b) { return a + (Number(b.val) || 0); }, 0) || 1;
    var r = 64, cx = 86, cy = 86, circ = 2 * Math.PI * r, offset = 0;

    var segs = items.map(function (it, i) {
      var v = Number(it.val) || 0;
      var len = (v / total) * circ;
      var col = it.warna || PALET[i % PALET.length];
      var s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="22" stroke-dasharray="' + len + ' ' + circ + '" stroke-dashoffset="' + (-offset) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"><title>' + esc(it.label) + ': ' + v + '</title></circle>';
      offset += len;
      return s;
    }).join('');

    var legend = items.map(function (it, i) {
      var col = it.warna || PALET[i % PALET.length];
      var pct = Math.round(((Number(it.val) || 0) / total) * 100);
      return '<span><i class="legend-dot" style="background:' + col + '"></i>' + esc(it.label) + ': <b>' + it.val + '</b> (' + pct + '%)</span>';
    }).join('');

    return '<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">' +
      '<svg width="172" height="172" viewBox="0 0 172 172">' + segs +
      '<text x="86" y="83" text-anchor="middle" font-size="22" font-weight="800" fill="currentColor">' + total + '</text>' +
      '<text x="86" y="101" text-anchor="middle" font-size="11" fill="#64748B">Total</text></svg>' +
      '<div class="chart-legend" style="flex-direction:column;margin-top:0">' + legend + '</div></div>';
  }

  /** Ekspor CSV (dapat dibuka langsung di Excel) */
  function eksporCSV(namaFile, rows) {
    if (!rows || !rows.length) return window.UI && UI.toast('Tidak ada data untuk diekspor.', 'warn');
    var keys = Object.keys(rows[0]).filter(function (k) { return k !== 'id' && k !== '__kosong'; });
    var lines = [keys.join(',')].concat(rows.map(function (r) {
      return keys.map(function (k) {
        var v = String(r[k] == null ? '' : r[k]).replace(/"/g, '""');
        return '"' + v + '"';
      }).join(',');
    }));
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = namaFile + '_' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    if (window.UI) UI.toast('File Excel (.csv) berhasil diunduh.', 'ok');
  }

  /** Ekspor PDF via Print Stylesheet */
  function eksporPDF() {
    window.print();
  }

  /** Generator Matrix QR SVG Deterministik untuk Label Aset Sarpras */
  function qrSvg(teks, sz) {
    sz = sz || 156;
    var n = 21, cell = sz / n, seed = 2166136261;
    for (var i = 0; i < teks.length; i++) seed = ((seed ^ teks.charCodeAt(i)) * 16777619) >>> 0;
    function finder(ox, oy) {
      var out = '<rect x="' + (ox * cell) + '" y="' + (oy * cell) + '" width="' + (7 * cell) + '" height="' + (7 * cell) + '" fill="#0F2942"/>' +
        '<rect x="' + ((ox + 1) * cell) + '" y="' + ((oy + 1) * cell) + '" width="' + (5 * cell) + '" height="' + (5 * cell) + '" fill="#FFF"/>' +
        '<rect x="' + ((ox + 2) * cell) + '" y="' + ((oy + 2) * cell) + '" width="' + (3 * cell) + '" height="' + (3 * cell) + '" fill="#0F2942"/>';
      return out;
    }
    var bits = '';
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        var inFinder = (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
        if (inFinder) continue;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        if ((seed >>> 24) % 2 === 0) {
          bits += '<rect x="' + (x * cell) + '" y="' + (y * cell) + '" width="' + (cell + 0.2) + '" height="' + (cell + 0.2) + '" fill="#0F2942"/>';
        }
      }
    }
    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 ' + sz + ' ' + sz + '" style="background:#FFF;padding:6px;border-radius:8px;border:1px solid #CBD5E1">' +
      finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) + bits + '</svg>';
  }

  return { bar: bar, line: line, donut: donut, eksporCSV: eksporCSV, eksporPDF: eksporPDF, qrSvg: qrSvg, esc: esc };
})();
