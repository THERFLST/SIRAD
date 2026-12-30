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
  /* ---------- laporan operan sebagai gambar ---------- */
  function reportBlob(r) {
    var W = 720, P = 32, IN = W - 2 * P;
    var cv = document.createElement('canvas'), x = cv.getContext('2d');
    var font = function (size, bold) { x.font = (bold ? 'bold ' : '') + size + 'px Arial, sans-serif'; };
    // Pecah teks supaya muat selebar max; baris baru dari petugas dipertahankan.
    function wrap(s, max, size, bold) {
      font(size, bold);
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
    var isi = wrap(r.isi, IN - 36, 17);
    var stok = (r.stok || []).map(function (s) { return { name: wrap(s[0], IN - 260, 15), pakai: s[1], masuk: s[2], unit: s[3] }; });
    var isiH = isi.length * 26 + 30;
    var stokH = !r.stok || !stok.length ? 44 : 34 + stok.reduce(function (n, s) { return n + s.name.length * 20 + 16; }, 0);
    var H = 156 + 100 + 136 + 44 + isiH + 62 + stokH + 64;
    var scale = Math.min(2, Math.sqrt(16000000 / (W * H)), 16000 / H);
    cv.width = Math.floor(W * scale); cv.height = Math.floor(H * scale);
    x.scale(scale, scale);
    x.textBaseline = 'middle';
    function text(s, px, py, size, color, bold, align, max) {
      font(size, bold); x.fillStyle = color; x.textAlign = align || 'left';
      x.fillText(String(s), px, py, max);
    }
    function box(px, py, w, h, color, rad) {
      var q = Math.min(rad, w / 2, h / 2);
      x.beginPath(); x.moveTo(px + q, py);
      x.arcTo(px + w, py, px + w, py + h, q); x.arcTo(px + w, py + h, px, py + h, q);
      x.arcTo(px, py + h, px, py, q); x.arcTo(px, py, px + w, py, q);
      x.closePath(); x.fillStyle = color; x.fill();
    }
    function title(s, py) { box(P, py - 9, 5, 18, '#0f766e', 2); text(s, P + 14, py, 16, '#134e4a', true); }

    x.fillStyle = '#f4f8f8'; x.fillRect(0, 0, W, H);
    var g = x.createLinearGradient(0, 0, W, 156); g.addColorStop(0, '#115e59'); g.addColorStop(1, '#0d9488');
    x.fillStyle = g; x.fillRect(0, 0, W, 156);
    text(HOSPITAL, P, 34, 15, '#ccfbf1', true);
    text('Laporan Operan Sif ' + r.sif, P, 76, 32, '#ffffff', true, 'left', IN);
    text('Instalasi Radiologi  •  ' + r.tanggal + '  •  ' + r.jam, P, 118, 16, '#ccfbf1', false, 'left', IN);

    var y = 172;
    box(P, y, IN, 68, '#ffffff', 14);
    box(P + 14, y + 12, 44, 44, '#ccfbf1', 22);
    text(String(r.petugas || '?').charAt(0).toUpperCase(), P + 36, y + 35, 20, '#115e59', true, 'center');
    text('Petugas radiografer', P + 74, y + 23, 13, '#64748b');
    text(r.petugas, P + 74, y + 46, 19, '#0f172a', true, 'left', IN - 90);
    y += 84;

    var tile = function (px, py, w, label, v, bg, fg) {
      box(px, py, w, 60, bg, 14);
      text(v, px + w / 2, py + 23, 24, fg, true, 'center', w - 12);
      text(label, px + w / 2, py + 46, 12, '#475569', false, 'center', w - 12);
    };
    var half = (IN - 10) / 2, third = (IN - 20) / 3;
    tile(P, y, half, 'Kunjungan pasien', r.kunjungan, '#e0f2fe', '#075985');
    tile(P + half + 10, y, half, 'Film DI HL (lembar)', r.film, '#ede9fe', '#5b21b6');
    y += 70;
    [['BPJS', r.bpjs], ['Umum', r.umum], ['Asuransi', r.asuransi]].forEach(function (a, i) {
      tile(P + i * (third + 10), y, third, 'Jaminan ' + a[0], a[1], '#ffffff', '#115e59');
    });
    y += 66 + 24;

    title('Isi operan', y); y += 20;
    box(P, y, IN, isiH, '#ffffff', 14);
    isi.forEach(function (l, i) { text(l, P + 18, y + 28 + i * 26, 17, '#1e293b'); });
    y += isiH + 32;

    title('Stok sif ini', y); y += 20;
    box(P, y, IN, stokH, '#ffffff', 14);
    if (!stok.length) text(r.stok ? 'Tidak ada pemakaian / barang masuk.' : 'Stok sif ini belum divalidasi.', P + 18, y + 22, 15, '#64748b');
    else {
      var c1 = P + IN - 190, c2 = P + IN - 112, c3 = P + IN - 44;
      text('Nama item', P + 18, y + 20, 13, '#64748b', true);
      text('Dipakai', c1, y + 20, 13, '#64748b', true, 'center');
      text('Masuk', c2, y + 20, 13, '#64748b', true, 'center');
      text('Satuan', c3, y + 20, 13, '#64748b', true, 'center');
      var ry = y + 34;
      stok.forEach(function (s) {
        var h = s.name.length * 20 + 16;
        x.fillStyle = '#e2e8f0'; x.fillRect(P + 14, ry, IN - 28, 1);
        s.name.forEach(function (l, i) { text(l, P + 18, ry + 18 + i * 20, 15, '#0f172a'); });
        text(s.pakai, c1, ry + h / 2, 16, '#0f172a', true, 'center');
        text(s.masuk, c2, ry + h / 2, 16, '#0f172a', true, 'center');
        text(s.unit, c3, ry + h / 2, 13, '#64748b', false, 'center', 70);
        ry += h;
      });
    }
    text('Rekap statistik radiologi', W / 2, H - 28, 12, '#94a3b8', false, 'center');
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
  var STOK_HEAD = ['Nama item', 'Dipakai', 'Masuk', 'Satuan'];
  function stokNote(r) { return r.stok === null ? 'Stok sif ini belum divalidasi.' : 'Tidak ada pemakaian atau barang masuk.'; }

  // Gaya ditulis inline agar tetap rapi saat ditempel ke Word atau email.
  function html(r) {
    var cell = 'border:1px solid #555;padding:5px 8px;vertical-align:top';
    var table = function (rows, head, widths) {
      return '<table style="border-collapse:collapse;width:100%">' +
        (head ? '<tr>' + head.map(function (h) { return '<th style="' + cell + ';background:#dcefec;text-align:left">' + h + '</th>'; }).join('') + '</tr>' : '') +
        rows.map(function (row) { return '<tr>' + row.map(function (v, i) { return '<td style="' + cell + (widths && widths[i] ? ';width:' + widths[i] : '') + '">' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    };
    var h = function (t) { return '<h3 style="font-size:12pt;margin:16px 0 6px">' + t + '</h3>'; };
    return '<div style="font-family:Arial,sans-serif;font-size:11pt;color:#000;background:#fff">' +
      '<div style="text-align:center;border-bottom:3px double #000;padding-bottom:8px"><b style="font-size:14pt">' + HOSPITAL + '</b><br>Instalasi Radiologi<br><span style="font-size:9pt">' + ADDRESS + '<br>' + PHONE + '</span></div>' +
      '<h2 style="text-align:center;font-size:14pt;margin:14px 0">LAPORAN OPERAN SIF</h2>' +
      table(info(r), null, ['38%']) +
      h('1. Kunjungan, film, dan jaminan') + table(angka(r), null, ['60%']) +
      h('2. Isi operan') + '<div style="border:1px solid #555;padding:8px 10px;min-height:80px">' + esc(r.isi).replace(/\r?\n/g, '<br>') + '</div>' +
      h('3. Pemakaian stok sif ini') + (r.stok && r.stok.length ? table(r.stok, STOK_HEAD) : '<p style="margin:0">' + stokNote(r) + '</p>') +
      '<table style="width:100%;margin-top:28px;text-align:center"><tr><td style="width:50%">Yang menyerahkan<br><br><br><br>( ' + esc(r.petugas) + ' )</td><td>Yang menerima<br><br><br><br>( ........................ )</td></tr></table></div>';
  }
  function plain(r) {
    var pair = function (p) { return p[0] + ': ' + p[1]; };
    return ['LAPORAN OPERAN SIF', 'Instalasi Radiologi ' + HOSPITAL, ''].concat(info(r).map(pair), [''], angka(r).map(pair),
      ['', 'Isi operan:', r.isi, '', 'Pemakaian stok:'],
      r.stok && r.stok.length ? r.stok.map(function (s) { return '- ' + s[0] + ': dipakai ' + s[1] + ', masuk ' + s[2] + ' ' + s[3]; }) : [stokNote(r)]).join('\n');
  }
  function copyReport(r) {
    var textOnly = function () { return navigator.clipboard.writeText(plain(r)); };
    if (!navigator.clipboard) return Promise.reject(new Error('Clipboard tidak tersedia'));
    if (!window.ClipboardItem || !navigator.clipboard.write) return textOnly();
    return navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob([html(r)], { type: 'text/html' }),
      'text/plain': new Blob([plain(r)], { type: 'text/plain' })
    })]).catch(textOnly);
  }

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
    y += 5; room(25); put('3. Pemakaian stok sif ini', 11, true); y += 3;
    if (r.stok && r.stok.length) table(r.stok.map(function (s) { return s.map(String); }), STOK_HEAD, 95);
    else { y += 3; put(stokNote(r), 10); y += 8; }
    room(36); y += 6; doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text('Yang menyerahkan', 60, y, { align: 'center' }); doc.text('Yang menerima', 150, y, { align: 'center' });
    doc.text(clean('( ' + r.petugas + ' )'), 60, y + 24, { align: 'center' }); doc.text('( ........................ )', 150, y + 24, { align: 'center' });
    doc.save(r.file + '.pdf');
  }

  /* ---------- Word (.docx) tanpa pustaka tambahan ---------- */
  var CRC = [];
  for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[i] = c >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), out = [], dir = [], offset = 0, dirSize = 0;
    function head(len) { var b = new Uint8Array(len); return { b: b, v: new DataView(b.buffer) }; }
    files.forEach(function (f) {
      var name = enc.encode(f[0]), data = enc.encode(f[1]), crc = 0xFFFFFFFF;
      for (var i = 0; i < data.length; i++) crc = CRC[(crc ^ data[i]) & 255] ^ (crc >>> 8);
      crc = (crc ^ 0xFFFFFFFF) >>> 0;
      var l = head(30); l.v.setUint32(0, 0x04034b50, true); l.v.setUint16(4, 20, true); l.v.setUint16(12, 33, true);
      l.v.setUint32(14, crc, true); l.v.setUint32(18, data.length, true); l.v.setUint32(22, data.length, true); l.v.setUint16(26, name.length, true);
      var d = head(46); d.v.setUint32(0, 0x02014b50, true); d.v.setUint16(4, 20, true); d.v.setUint16(6, 20, true); d.v.setUint16(14, 33, true);
      d.v.setUint32(16, crc, true); d.v.setUint32(20, data.length, true); d.v.setUint32(24, data.length, true); d.v.setUint16(28, name.length, true); d.v.setUint32(42, offset, true);
      out.push(l.b, name, data); dir.push(d.b, name);
      offset += 30 + name.length + data.length; dirSize += 46 + name.length;
    });
    var e = head(22); e.v.setUint32(0, 0x06054b50, true); e.v.setUint16(8, files.length, true); e.v.setUint16(10, files.length, true);
    e.v.setUint32(12, dirSize, true); e.v.setUint32(16, offset, true);
    return new Blob(out.concat(dir, [e.b]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  function xml(s) { return esc(String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')); }
  function para(text, o) {
    o = o || {};
    return '<w:p><w:pPr><w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after || 0) + '"/>' + (o.center ? '<w:jc w:val="center"/>' : '') + '</w:pPr><w:r><w:rPr>' +
      (o.bold ? '<w:b/>' : '') + '<w:sz w:val="' + (o.size || 11) * 2 + '"/></w:rPr><w:t xml:space="preserve">' + xml(text) + '</w:t></w:r></w:p>';
  }
  function wtable(rows, widths, opt) {
    opt = opt || {};
    var border = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (s) { return '<w:' + s + ' w:val="' + (opt.none ? 'nil' : 'single') + '" w:sz="4" w:color="555555"/>'; }).join('');
    return '<w:tbl><w:tblPr><w:tblW w:w="' + widths.reduce(function (a, b) { return a + b; }) + '" w:type="dxa"/><w:tblBorders>' + border + '</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      widths.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' +
      rows.map(function (row, n) {
        var header = opt.head && n === 0;
        return '<w:tr>' + row.map(function (v, i) {
          return '<w:tc><w:tcPr><w:tcW w:w="' + widths[i] + '" w:type="dxa"/>' + (header ? '<w:shd w:val="clear" w:fill="DCEFEC"/>' : '') + '</w:tcPr>' +
            String(v).split(/\r?\n/).map(function (l) { return para(l, { bold: header, center: opt.center, before: 40, after: 40 }); }).join('') + '</w:tc>';
        }).join('') + '</w:tr>';
      }).join('') + '</w:tbl>';
  }
  function docxBlob(r) {
    var h = function (t) { return para(t, { bold: true, size: 12, before: 240, after: 100 }); };
    var body = para(HOSPITAL, { center: true, bold: true, size: 14 }) + para('Instalasi Radiologi', { center: true }) +
      para(ADDRESS, { center: true, size: 9 }) + para(PHONE, { center: true, size: 9 }) +
      para('LAPORAN OPERAN SIF', { center: true, bold: true, size: 14, before: 240, after: 160 }) +
      wtable(info(r), [3400, 6200]) +
      h('1. Kunjungan, film, dan jaminan') + wtable(angka(r), [5800, 3800]) +
      h('2. Isi operan') + wtable([[r.isi]], [9600]) +
      h('3. Pemakaian stok sif ini') + (r.stok && r.stok.length ? wtable([STOK_HEAD].concat(r.stok), [5400, 1400, 1400, 1400], { head: true }) : para(stokNote(r))) +
      para('', { before: 360 }) + wtable([['Yang menyerahkan\n\n\n\n( ' + r.petugas + ' )', 'Yang menerima\n\n\n\n( ........................ )']], [4800, 4800], { none: true, center: true }) + para('');
    var NS = 'http://schemas.openxmlformats.org/';
    return zip([
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + NS + 'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="' + NS + 'wordprocessingml/2006/main"><w:body>' + body + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1150" w:bottom="1000" w:left="1150" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>']
    ]);
  }

  window.OperanExport = {
    copyImage: copyImage, copyReportImage: copyReportImage, saveImage: saveImage, html: html, copyReport: copyReport, pdf: pdf,
    docx: function (r) { download(docxBlob(r), r.file + '.docx'); }
  };
})();
