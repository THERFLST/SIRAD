/* operan-export.js — gambar kartu stok dan laporan operan (cetak, PDF, Word, salin) */
(function () {
  'use strict';
  var HOSPITAL = 'Rumah Sakit Setia Mitra';
  var ADDRESS = 'Jl. RS. Fatmawati No. 80-82 Jakarta Selatan';
  var PHONE = '(T) 021-765 6000  (F) 021-765 6875';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  /* ---------- kartu stok sebagai gambar ---------- */
  // card: { name, code, awal, rows: [[tgl, uraian, masuk, keluar, sisa, paraf]] }
  var W = 600, ROW = 26, HEAD = 200, PAD = 16;
  var COLS = [62, 186, 62, 62, 62, 134];
  function cardHeight(c) { return HEAD + ROW * (Math.max(c.rows.length, 12) + 1) + PAD; }
  function drawCard(x, c) {
    var h = cardHeight(c);
    function text(s, px, py, size, bold, align, max, color) {
      x.font = (bold ? 'bold ' : '') + size + 'px Arial, sans-serif';
      x.textAlign = align || 'left'; x.fillStyle = color || '#3d0f22';
      x.fillText(String(s), px, py, max);
    }
    function line(y) { x.beginPath(); x.moveTo(PAD, y); x.lineTo(W - PAD, y); x.stroke(); }
    x.textBaseline = 'middle';
    x.fillStyle = '#ffd9e6'; x.fillRect(0, 0, W, h);
    x.strokeStyle = '#c2497a'; x.lineWidth = 2; x.strokeRect(1, 1, W - 2, h - 2);
    x.lineWidth = 1;
    text(HOSPITAL, PAD, 22, 16, true);
    text(ADDRESS, PAD, 41, 12);
    text(PHONE, PAD, 57, 12);
    text('KARTU PERSEDIAAN', W / 2, 86, 19, true, 'center', W - 2 * PAD, '#8c1d4b');
    [['NAMA', c.name], ['NO. KODE', c.code], ['STOK AWAL', c.awal]].forEach(function (f, i) {
      var y = 120 + i * 26;
      text(f[0], PAD, y, 13);
      text(f[1], PAD + 100, y, 13, true, 'left', W - 2 * PAD - 100);
      line(y + 12.5);
    });
    var rows = c.rows.slice();
    while (rows.length < 12) rows.push(['', '', '', '', '', '']);
    [['Tgl.', 'Uraian', 'Masuk', 'Keluar', 'Sisa', 'Paraf']].concat(rows).forEach(function (r, n) {
      var y = HEAD + n * ROW, px = PAD;
      x.fillStyle = n ? '#ffe8f0' : '#f7a8c4'; x.fillRect(PAD, y, W - 2 * PAD, ROW);
      r.forEach(function (v, i) {
        var minus = n && i === 4 && v < 0; // sisa minus diberi warna merah
        if (minus) { x.fillStyle = '#c62828'; x.fillRect(px, y, COLS[i], ROW); }
        x.strokeRect(px + .5, y + .5, COLS[i], ROW);
        text(v, px + COLS[i] / 2, y + ROW / 2 + 1, 12, !n || minus, 'center', COLS[i] - 8, minus ? '#fff' : undefined);
        px += COLS[i];
      });
    });
  }
  // Satu kartu atau banyak kartu dalam satu gambar (disusun berkolom).
  function cardsBlob(cards) {
    var gap = 16;
    var n = Math.min(cards.length, cards.length < 5 ? 2 : cards.length < 13 ? 3 : 4);
    var heights = [], placed = [];
    for (var i = 0; i < n; i++) heights.push(0);
    cards.forEach(function (c) {
      var col = heights.indexOf(Math.min.apply(null, heights));
      placed.push({ c: c, x: col * (W + gap), y: heights[col] });
      heights[col] += cardHeight(c) + gap;
    });
    var width = n * W + (n - 1) * gap + 2 * gap, height = Math.max.apply(null, heights) + gap;
    // Batasi ukuran kanvas supaya tetap bisa dibuat di HP.
    var scale = Math.min(2, Math.sqrt(16000000 / (width * height)));
    var cv = document.createElement('canvas');
    cv.width = Math.floor(width * scale); cv.height = Math.floor(height * scale);
    var x = cv.getContext('2d');
    x.scale(scale, scale);
    x.fillStyle = '#fff'; x.fillRect(0, 0, width, height);
    placed.forEach(function (p) { x.save(); x.translate(p.x + gap, p.y + gap); drawCard(x, p.c); x.restore(); });
    return new Promise(function (ok, no) { cv.toBlob(function (b) { if (b) ok(b); else no(new Error('Gambar gagal dibuat')); }, 'image/png'); });
  }
  /* ---------- laporan operan sebagai gambar (susunan sama dengan PDF) ---------- */
  function reportBlob(r) {
    var W = 794, M = 48, IN = W - 2 * M, LH = 19;
    var cv = document.createElement('canvas'), x = cv.getContext('2d');
    var font = function (size, bold) { x.font = (bold ? 'bold ' : '') + size + 'px Arial, sans-serif'; };
    // Pecah teks supaya muat selebar max; baris baru dari petugas dipertahankan.
    function wrap(s, max, bold) {
      font(14, bold);
      var out = [];
      String(s == null ? '' : s).split(/\r?\n/).forEach(function (p) {
        var line = '';
        p.split(/\s+/).filter(Boolean).forEach(function (w) {
          var t = line ? line + ' ' + w : w;
          if (x.measureText(t).width <= max) { line = t; return; }
          if (line) out.push(line);
          line = '';
          Array.from(w).forEach(function (ch) {
            if (x.measureText(line + ch).width > max) { out.push(line); line = ''; }
            line += ch;
          });
        });
        out.push(line);
      });
      return out;
    }
    var ops = [], y = 30;
    function text(s, px, py, size, bold, center) {
      ops.push(function () { font(size, bold); x.fillStyle = '#000'; x.textAlign = center ? 'center' : 'left'; x.fillText(String(s), px, py, IN); });
    }
    function rect(px, py, w, h, fill) {
      ops.push(function () {
        if (fill) { x.fillStyle = fill; x.fillRect(px, py, w, h); }
        x.strokeStyle = '#555'; x.lineWidth = 1; x.strokeRect(px + .5, py + .5, w, h);
      });
    }
    function table(rows, widths, head, centerFrom) {
      (head ? [head].concat(rows) : rows).forEach(function (row, n) {
        var th = head && n === 0;
        var cells = row.map(function (v, i) { return wrap(v, widths[i] - 18, th); });
        var h = Math.max.apply(null, cells.map(function (c) { return c.length; })) * LH + 11;
        var px = M;
        cells.forEach(function (c, i) {
          rect(px, y, widths[i], h, th ? '#dcefec' : null);
          var mid = centerFrom !== undefined && i >= centerFrom;
          c.forEach(function (l, j) { text(l, mid ? px + widths[i] / 2 : px + 9, y + 15 + j * LH, 14, th, mid); });
          px += widths[i];
        });
        y += h;
      });
    }
    function heading(t) { y += 26; text(t, M, y, 15, true); y += 14; }

    text(HOSPITAL, W / 2, y, 20, true, true); y += 23;
    text('Instalasi Radiologi', W / 2, y, 15, false, true); y += 19;
    text(ADDRESS, W / 2, y, 12, false, true); y += 17;
    text(PHONE, W / 2, y, 12, false, true); y += 14;
    var line = y;
    ops.push(function () { x.fillStyle = '#000'; x.fillRect(M, line, IN, 2); x.fillRect(M, line + 4, IN, 1); });
    y += 32;
    text('LAPORAN OPERAN SIF', W / 2, y, 18, true, true); y += 22;
    table(info(r), [260, IN - 260]);
    heading('1. Kunjungan, film, dan jaminan');
    table(angka(r), [IN - 180, 180], ['Keterangan', 'Jumlah'], 1);
    heading('2. Isi operan');
    var isi = wrap(r.isi, IN - 18), isiH = Math.max(isi.length * LH + 14, 80);
    rect(M, y, IN, isiH);
    isi.forEach(function (l, i) { text(l, M + 9, y + 17 + i * LH, 14); });
    y += isiH;
    var no = 3;
    if (r.catatan.length) {
      heading(no++ + '. Catatan dari sif sebelumnya');
      r.catatan.forEach(function (c) { table([[c[1]]], [IN], [c[0]]); });
    }
    heading(no + '. ' + r.stokTitle);
    var k = r.stokHead.length - 1;
    if (r.stok.length) table(r.stok, [IN - 62 * k].concat(Array(k).fill(62)), r.stokHead, 1);
    else table([[stokNote(r)]], [IN]);
    if (r.stokCatat) { y += 16; text(r.stokCatat, M, y, 12, false); }
    y += 44;
    text('Yang menyerahkan', M + IN / 4, y, 14, false, true);
    text('Yang menerima', M + IN * 3 / 4, y, 14, false, true);
    y += 84;
    text('( ' + r.petugas + ' )', M + IN / 4, y, 14, false, true);
    text('( ........................ )', M + IN * 3 / 4, y, 14, false, true);

    var H = y + 40, scale = Math.min(2, Math.sqrt(16000000 / (W * H)), 16000 / H);
    cv.width = Math.floor(W * scale); cv.height = Math.floor(H * scale);
    x.scale(scale, scale);
    x.textBaseline = 'middle';
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    ops.forEach(function (draw) { draw(); });
    return new Promise(function (ok, no) { cv.toBlob(function (b) { if (b) ok(b); else no(new Error('Gambar gagal dibuat')); }, 'image/png'); });
  }

  // Mengembalikan 'salin' atau 'unduh' (jika browser tidak mengizinkan salin gambar).
  function copyBlob(blob, filename) {
    var fallback = function () { return blob.then(function (b) { download(b, filename); return 'unduh'; }); };
    if (!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) return fallback();
    try {
      // ClipboardItem menerima Promise agar tetap diizinkan Safari/iOS.
      return navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(function () { return 'salin'; }, fallback);
    } catch (e) { return fallback(); }
  }
  function copyImage(cards, filename) { return copyBlob(cardsBlob(cards), filename); }
  function copyReportImage(r) { return copyBlob(reportBlob(r), r.file + '.png'); }
  function saveImage(cards, filename) { return cardsBlob(cards).then(function (b) { download(b, filename); }); }

  /* ---------- laporan operan ---------- */
  // r: { tanggal, sif, jam, petugas, kunjungan, film, bpjs, umum, asuransi, isi, stok: null | [[nama, dipakai, masuk, satuan]], file }
  function info(r) { return [['Tanggal', r.tanggal], ['Sif', r.sif + ' (' + r.jam + ')'], ['Petugas radiografer', r.petugas]]; }
  function angka(r) {
    return [['Jumlah kunjungan pasien', r.kunjungan], ['Pemakaian film DI HL (lembar)', r.film],
      ['Jaminan BPJS', r.bpjs], ['Jaminan Umum', r.umum], ['Jaminan Asuransi', r.asuransi]];
  }
  function stokNote() { return 'Tidak ada pemakaian atau barang masuk.'; }

  function pdf(r) {
    if (!window.jspdf) throw new Error('Pustaka PDF belum termuat. Periksa koneksi internet.');
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), y = 16, M = 18, W2 = 210 - 2 * M;
    // Font bawaan PDF tidak mendukung emoji / simbol khusus.
    var clean = function (s) { return String(s).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/→/g, '->').replace(/[^\n\x20-\x7E\u00A0-\u00FF]/g, ''); };
    var put = function (s, size, bold, center) {
      doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size);
      doc.text(clean(s), center ? 105 : M, y, center ? { align: 'center' } : undefined);
    };
    var room = function (need) { if (y + need > 282) { doc.addPage(); y = 18; } };
    var table = function (body, head, first) {
      var opt = {
        startY: y, margin: { left: M, right: M }, theme: 'grid',
        body: body.map(function (row) { return row.map(clean); }),
        styles: { fontSize: 10, textColor: 0, lineColor: 90, lineWidth: .2 },
        headStyles: { fillColor: [220, 239, 236], textColor: 0 },
        columnStyles: first ? { 0: { cellWidth: first } } : {}
      };
      if (head) opt.head = [head];
      doc.autoTable(opt); y = doc.lastAutoTable.finalY + 8;
    };
    put(HOSPITAL, 14, true, true); y += 6;
    put('Instalasi Radiologi', 11, false, true); y += 5;
    put(ADDRESS, 9, false, true); y += 4;
    put(PHONE, 9, false, true); y += 3;
    doc.setLineWidth(.8); doc.line(M, y, 210 - M, y); y += 9;
    put('LAPORAN OPERAN SIF', 13, true, true); y += 5;
    table(info(r), null, 65);
    put('1. Kunjungan, film, dan jaminan', 11, true); y += 3;
    table(angka(r), null, 105);
    room(20); put('2. Isi operan', 11, true); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.splitTextToSize(clean(r.isi), W2).forEach(function (l) { room(5); doc.text(l, M, y); y += 5; });
    y += 5;
    var no = 3;
    if (r.catatan.length) {
      room(25); put(no++ + '. Catatan dari sif sebelumnya', 11, true); y += 3;
      r.catatan.forEach(function (c) { table([[c[1]]], [c[0]]); });
    }
    room(25); put(no + '. ' + r.stokTitle, 11, true); y += 3;
    if (r.stok.length) table(r.stok.map(function (s) { return s.map(String); }), r.stokHead, 62);
    else { y += 3; put(stokNote(r), 10); y += 8; }
    if (r.stokCatat) { room(6); put(r.stokCatat, 9); y += 6; }
    room(36); y += 6; doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text('Yang menyerahkan', 60, y, { align: 'center' }); doc.text('Yang menerima', 150, y, { align: 'center' });
    doc.text(clean('( ' + r.petugas + ' )'), 60, y + 24, { align: 'center' }); doc.text('( ........................ )', 150, y + 24, { align: 'center' });
    doc.save(r.file + '.pdf');
  }

  window.OperanExport = {
    copyImage: copyImage, copyReportImage: copyReportImage, saveImage: saveImage, pdf: pdf
  };
})();
