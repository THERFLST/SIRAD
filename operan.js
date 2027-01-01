/* operan.js — Stok/CIU Harian, Kartu Stok, dan Operan Sif */
(function () {
  'use strict';
  var KEY = 'rekap-radiologi-operan-v1';
  // [kode, nama, satuan, stok awal] dari stok_status_report (kolom SISA STOK)
  var ITEMS = [["CAR00001","ALKOHOL 70 % 20 LITER","ML",0],["ALK00073","ALKOHOL SWAB AKSAMED","PCS",0],["CTM00004","Amplop Rontgen Sedang","LBR",0],["CTM00263","Amplop Rontgen Sedang Full Colour","LBR",103],["ALK00196","BARIUM SULFAT PULV","GR",0],["ALK00243","BLUE SENSOR R-00-S","PCS",0],["ATN00030","Buku Tulis Folio RIA @ 100 lbr","BK",1],["ATN00032","Buku Tulis Qwarto RIA @ 100 lbr","BK",0],["ALK00677","DI HL 26 X36 CM ( 150 )","PCS",66],["ALK00706","DISPO ELEKTRODA DEWASA","PCS",0],["ALK00732","DS 1 CC","PCS",9],["ALK00736","DS 1 CC INSULIN TERUMO","PCS",0],["ALK00739","DS 1 CC TUBERCULIN TERUMO","PCS",0],["ALK00745","DS 20 CC","PCS",5],["ALK00747","DS 20 CC TERUMO","PCS",0],["ALK00968","FILM INJECT PRINTER CR","LBR",200],["OBG01215","GARAM INGGRIS 30 GR POT","POT",0],["CAR00031","GARAM INGGRIS POT /30 GR","POT",0],["ATN00044","Gunting Besar","PCS",1],["ALK02229","HANDGLOVES NON STERIL S","PSG",0],["BKN00016","Kamper Toilet Kecil @ 5 PCS","BKS",1],["ATM00007","Kertas Continuous Form 9 1/2 x 11 1ply polos","DUS",2],["ATM00013","Kertas HVS 70 gr A4 Natural","RIM",2],["ATM00014","Kertas HVS 70 gr F4 Natural","RIM",0],["CTM00161","Map USG","LBR",0],["CTM00267","Map USG Full Colour","LBR",30],["ALK01529","MASKER BEDAH (HIJAB)","PCS",0],["ALK01530","MASKER BEDAH (KARET)","PCS",63],["ALK01531","MASKER BEDAH (TALI)","PCS",0],["ALK01637","MICROPORE 1INC (BOX ISI 12)","PCS",0],["ALK01638","MICROPORE 2","PCS",2],["OBG01967","NARFOZ 4 MG INJ","AMP",0],["ALK01697","NEEDLE NO. 18","PCS",0],["ALK01740","NGT# 3,5 TERUMO","PCS",0],["ALK01777","NURSE CAP TRAMED","PCS",81],["ALK01921","PD PORE 2,5 CM X 9,1 M ( 1 INC )","PCS",0],["ATM00026","Pita Printer EPSON 8750 / LX-300","PCS",3],["ALK02041","POT PLASTIK 50 ML","PCS",0],["ALK02042","POT PLASTIK 75 ML","PCS",0],["BKN00058","Sabun Yuri Handsoap @ 375 ml refill *","POUCH",4],["ALK02227","SENSIGLOVES L","PSG",0],["ALK02228","SENSIGLOVES M","PSG",46],["OBG02617","SENSIGLOVES XS","PSG",0],["ALK02288","SKYMED VIDEO PRINTER PAPER 110 MM X 18 M","ROLL",1],["ATM00034","Spidol ARTLINE 70 hitam","PCS",2],["ATN00101","Staples No. 10 MAX","PCS",3],["ALK02427","SURGICAL GLOVE STERIL NO. 7","PSG",1],["BKN00080","Tissue LIVI Interfold @ 24 PAK","PCS",1],["BKN00082","Tissue LIVI Kitchen Towel @ 12 Roll","ROLL",2],["CAR00099","ULTRASOUND GEL 5 LITER","ML",5000],["ALK02606","USG PAPER UPP-110HG (10 ROLL)","ROLL",0],["ALK02676","WING NEEDLE 23","PCS",4],["ALK02677","WING NEEDLE 25","PCS",0]];
  var SHIFTS = ['Pagi', 'Sore', 'Malam'];
  var PETUGAS = ['Eni', 'Novi', 'Septiani', 'Fitri', 'Sinta Nadeak', 'Rafli'];
  var FILM = 'ALK00677'; // DI HL 26 X36 CM
  var $ = function (id) { return document.getElementById(id); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tgl(k) { var p = k.split('-'); return p[2] + '/' + p[1] + '/' + p[0].slice(2); }
  // Baca tanggal ketikan bebas (1 januari 2026, 01.01.2026, 01-01-26, 1/1/2026) menjadi 2026-01-01.
  var BULAN = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
  var NAMA_BULAN = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember', 'pebruari', 'agt', 'ags', 'nop', 'nopember', 'sept'];
  var ALIAS = { pebruari: 2, agt: 8, ags: 8, nop: 11, nopember: 11, sept: 9 };
  function bacaTanggal(teks) {
    var m = String(teks || '').trim().toLowerCase().match(/^(\d{1,2})(?:\s*[.\/-]\s*|\s+)?(\d{1,2}|[a-z]+)(?:\s*[.\/-]\s*|\s+|(?<=[a-z]))(\d{4}|\d{2})$/);
    if (!m) return null;
    var b = m[2];
    if (/^\d/.test(b)) b = +b;
    else if (BULAN.indexOf(b) >= 0) b = BULAN.indexOf(b) + 1;
    else if (ALIAS[b]) b = ALIAS[b];
    else b = NAMA_BULAN.indexOf(b) >= 0 && NAMA_BULAN.indexOf(b) < 12 ? NAMA_BULAN.indexOf(b) + 1 : 0;
    var h = +m[1], t = m[3].length === 2 ? 2000 + +m[3] : +m[3], d = new Date(t, b - 1, h);
    if (b < 1 || b > 12 || d.getDate() !== h || d.getMonth() !== b - 1) return null;
    return t + '-' + pad(b) + '-' + pad(h);
  }
  var BY = {}; ITEMS.forEach(function (i) { BY[i[0]] = { code: i[0], name: i[1], unit: i[2], start: i[3] }; });

  // Isi kolom Uraian: tanggal, boleh diikuti sif. Contoh: "24/12/26" atau "24 desember 2026 (pagi)".
  function bacaUraian(teks) {
    var m = String(teks || '').trim().match(/^(.*?)\s*\(?\s*(pagi|sore|malam)?\s*\)?$/i);
    var shift = m && m[2] ? m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase() : '';
    return { date: bacaTanggal(m ? m[1] : ''), shift: shift };
  }
  function load() {
    var d = {}; try { d = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
    ['trx', 'manual', 'valid', 'operan', 'awal', 'draft', 'odraft', 'koreksi'].forEach(function (k) { if (!d[k]) d[k] = k === 'trx' || k === 'manual' ? [] : {}; });
    return d;
  }
  var db = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch (e) { alert('Gagal menyimpan: penyimpanan browser penuh atau diblokir.'); return false; }
  }

  // Shift berjalan. Jam 00.00–06.59 masih terhitung sif malam tanggal sebelumnya.
  function now() {
    var d = new Date(), h = d.getHours();
    var shift = h >= 7 && h < 14 ? 'Pagi' : h >= 14 && h < 21 ? 'Sore' : 'Malam';
    if (h < 7) d.setDate(d.getDate() - 1);
    return { date: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), shift: shift };
  }
  var cur = now(), tab = 'stok', cardQuery = '';
  var key = function () { return cur.date + '|' + cur.shift; };
  var isAdmin = function () { return document.body.dataset.role === 'admin'; };

  function startOf(code) { return db.awal[code] != null ? db.awal[code] : BY[code].start; }
  // Satu hari ditutup setelah SO sif Malam divalidasi, atau setelah sif Malam lewat (07.00 besoknya).
  function ditutup(date) { return !!db.valid[date + '|Malam'] || date < now().date; }
  // Total pemakaian & barang masuk per hari dari SO. CIU tidak ikut masuk ke kartu.
  function harian(code) {
    var days = {};
    db.trx.filter(function (t) { return t.code === code && ditutup(t.date); })
      .sort(function (a, b) { return SHIFTS.indexOf(a.shift) - SHIFTS.indexOf(b.shift); })
      .forEach(function (t) {
        var d = days[t.date] || (days[t.date] = { code: code, date: t.date, shift: '', keluar: 0, masuk: 0, petugas: '', auto: true, ts: 0 });
        d.keluar += t.keluar; d.masuk += t.masuk; d.petugas = t.petugas;
      });
    return Object.keys(days).map(function (k) {
      var d = days[k], fix = db.koreksi[code + '|' + k];
      d.asli = d.keluar;
      if (fix) { d.keluar = fix.keluar; d.masuk = fix.masuk; d.ket = fix.ket; d.petugas = fix.petugas; d.koreksi = true; }
      return d;
    }).filter(function (d) { return d.keluar || d.masuk || d.koreksi; });
  }
  function ledger(code) {
    var list = harian(code).concat(db.manual.filter(function (t) { return t.code === code; }));
    list.sort(function (a, b) { return a.date.localeCompare(b.date) || SHIFTS.indexOf(a.shift) - SHIFTS.indexOf(b.shift) || a.ts - b.ts; });
    var bal = startOf(code);
    return list.map(function (t) { bal += t.masuk - t.keluar; return { t: t, sisa: bal, masukBal: bal + t.keluar }; });
  }
  function balance(code) { var l = ledger(code); return l.length ? l[l.length - 1].sisa : startOf(code); }
  function draft() { return db.draft[key()] || (db.draft[key()] = { petugas: '', items: [] }); }
  function opts(list, sel, blank) {
    return (blank ? '<option value="">' + blank + '</option>' : '') + list.map(function (v) { return '<option' + (v === sel ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('');
  }

  /* ---------- pilihan item yang bisa diketik ---------- */
  function combo(input, list, onPick) {
    var active = 0, found = [];
    function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    function show() {
      var words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      found = ITEMS.filter(function (i) { var s = (i[0] + ' ' + i[1]).toLowerCase(); return words.every(function (w) { return s.indexOf(w) >= 0; }); });
      active = Math.max(0, Math.min(active, found.length - 1));
      list.innerHTML = found.length ? found.map(function (i, n) {
        return '<li role="option" data-code="' + i[0] + '" class="' + (n === active ? 'on' : '') + '"><b>' + esc(i[1]) + '</b><small>' + i[0] + ' · ' + esc(i[2]) + '</small></li>';
      }).join('') : '<li class="muted">Item tidak ditemukan.</li>';
      list.hidden = false; input.setAttribute('aria-expanded', 'true');
      var el = list.querySelector('.on'); if (el) el.scrollIntoView({ block: 'nearest' });
    }
    input.addEventListener('focus', show);
    input.addEventListener('click', show);
    input.addEventListener('input', function () { active = 0; show(); });
    input.addEventListener('blur', function () { setTimeout(close, 150); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active += e.key === 'ArrowDown' ? 1 : -1; show(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (!list.hidden && found[active]) { close(); onPick(found[active][0]); } }
      else if (e.key === 'Escape') close();
    });
    list.addEventListener('mousedown', function (e) {
      e.preventDefault();
      var li = e.target.closest('[data-code]'); if (li) { close(); onPick(li.dataset.code); }
    });
  }
  var comboHtml = function (id, ph, val) {
    return '<div class="op-combo"><input id="' + id + '" type="text" role="combobox" aria-expanded="false" autocomplete="off" placeholder="' + ph + '" value="' + esc(val || '') + '"><ul id="' + id + 'List" role="listbox" hidden></ul></div>';
  };

  /* ---------- tampilan ---------- */
  function render() {
    var box = $('operanApp'); if (!box) return;
    var isSO = tab === 'stok' || tab === 'kartu';
    var sub = isSO ? [['stok', 'Isi SO'], ['kartu', 'Kartu Stok']] : [['operan', 'Isi Operan'], ['riwayat', 'Riwayat']];
    var today = cur.date === now().date;
    box.innerHTML = '<div class="op-dashhead"><div><h3>Status sif ' + (today ? 'hari ini' : tgl(cur.date)) + '</h3><p class="hint">Ketuk SO atau Operan untuk mengisi.</p></div><label>Tanggal<input type="date" id="opDate" value="' + cur.date + '"></label></div>' +
      '<div class="op-dash">' + SHIFTS.map(function (s, i) {
        var k = cur.date + '|' + s, a = db.valid[k], b = db.operan[k];
        var btn = function (t, label, x) {
          return '<button type="button" class="op-stat' + (x ? ' done' : '') + '" data-s="' + s + '" data-go-tab="' + t + '"><span>' + label + '</span><b>' + (x ? '✓ Sudah' : 'Belum') + '</b><small>' + (x ? esc(x.petugas) : '&nbsp;') + '</small></button>';
        };
        return '<article class="op-shift' + (a && b ? ' full' : '') + (s === cur.shift ? ' sel' : '') + '"><header><b>Sif ' + s + '</b><small>' + ['07.00–14.00', '14.00–21.00', '21.00–07.00'][i] + '</small></header><div>' + btn('stok', 'SO', a) + btn('operan', 'Operan', b) + '</div></article>';
      }).join('') + '</div>' +
      '<div class="op-main"><button type="button" data-tab="stok" class="' + (isSO ? 'on' : '') + '">SO Harian</button><button type="button" data-tab="operan" class="' + (isSO ? '' : 'on') + '">Operan</button></div>' +
      '<div class="op-tabs">' + sub.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div id="opPane"></div><p id="opMsg" role="status" aria-live="polite"></p>';
    $('opDate').onchange = function () { if (this.value) cur.date = this.value; render(); };
    box.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; render(); }; });
    box.querySelectorAll('[data-go-tab]').forEach(function (b) {
      b.onclick = function () { cur.shift = b.dataset.s; tab = b.dataset.goTab; render(); $('opPane').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    });
    ({ stok: viewStok, operan: viewOperan, kartu: viewKartu, riwayat: viewRiwayat })[tab]();
  }
  function say(text, bad) { var m = $('opMsg'); if (m) { m.textContent = text; m.className = bad ? 'bad' : 'good'; } }

  function viewStok() {
    var v = db.valid[key()], d = v ? null : draft(), pane = $('opPane');
    if (v) {
      var rows = db.trx.filter(function (t) { return t.date === cur.date && t.shift === cur.shift; });
      pane.innerHTML = '<p class="op-note">Stok sif ini sudah divalidasi oleh <b>' + esc(v.petugas) + '</b>.</p>' +
        (rows.length ? '<div class="op-wrap"><table><thead><tr><th>Nama item</th><th>Pemakaian</th><th>CIU</th><th>Masuk</th></tr></thead><tbody>' + rows.map(function (t) {
          return '<tr><td>' + esc(BY[t.code].name) + '</td><td>' + (t.keluar || '') + '</td><td>' + (t.ciu || '') + '</td><td>' + (t.masuk || '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<p>Tidak ada pemakaian.</p>') +
        '<button type="button" id="opUnvalid" class="danger">Batalkan validasi stok</button>';
      $('opUnvalid').onclick = function () {
        if (!confirm('Batalkan validasi? Catatan sif ini di Kartu Stok akan dihapus dan dikembalikan ke isian.')) return;
        var mine = function (t) { return t.date === cur.date && t.shift === cur.shift; };
        var nextDraft = { petugas: v.petugas, items: db.trx.filter(mine).map(function (t) { return { code: t.code, keluar: t.keluar, ciu: t.ciu || 0, masuk: t.masuk }; }) };
        var rest = db.trx.filter(function (t) { return !mine(t); });
        db.trx = rest; db.draft[key()] = nextDraft; delete db.valid[key()];
        if (save()) { render(); say('Validasi dibatalkan. Silakan perbaiki isian lalu validasi lagi.'); }
      };
      return;
    }
    pane.innerHTML = '<div class="op-grid"><label>Petugas<select id="opPet">' + opts(PETUGAS, d.petugas, '— pilih —') + '</select></label><label>Cari nama item' + comboHtml('opItem', 'Ketik nama / kode item, lalu pilih') + '</label></div>' +
      '<div class="op-wrap"><table><thead><tr><th>Nama item</th><th>Jumlah pemakaian</th><th>Jumlah CIU</th><th>Masuk (permintaan)</th><th></th></tr></thead><tbody>' +
      (d.items.length ? d.items.map(function (x, n) {
        var it = BY[x.code];
        return '<tr><td>' + esc(it.name) + '<small>' + x.code + ' · ' + esc(it.unit) + '</small></td>' +
          ['keluar', 'ciu', 'masuk'].map(function (f) { return '<td><input type="number" min="0" step="1" inputmode="numeric" data-n="' + n + '" data-f="' + f + '" value="' + (x[f] || '') + '" aria-label="' + ({ keluar: 'Jumlah pemakaian ', ciu: 'Jumlah CIU ', masuk: 'Jumlah masuk ' })[f] + esc(it.name) + '"></td>'; }).join('') +
          '<td><button type="button" class="op-x" data-del="' + n + '" aria-label="Hapus baris">×</button></td></tr>';
      }).join('') : '<tr><td colspan="5" class="muted">Belum ada item. Cari item di atas.</td></tr>') +
      '</tbody></table></div><p class="hint">CIU = BHP yang belum sempat diinput ke sistem RS. Yang masuk ke Kartu Stok hanya jumlah pemakaian, dijumlahkan per hari setelah SO sif Malam divalidasi.</p><label class="op-check"><input type="checkbox" id="opNone"> Tidak ada pemakaian / barang masuk pada sif ini</label><button type="button" id="opValid" class="primary-action">Validasi SO Sif ' + cur.shift + '</button>';
    $('opPet').onchange = function () { d.petugas = this.value; save(); };
    combo($('opItem'), $('opItemList'), function (code) {
      var n = d.items.map(function (x) { return x.code; }).indexOf(code);
      if (n < 0) { n = d.items.push({ code: code, keluar: 0, ciu: 0, masuk: 0 }) - 1; save(); }
      render(); var el = document.querySelector('#opPane input[data-n="' + n + '"][data-f="keluar"]'); if (el) el.focus();
    });
    pane.querySelectorAll('input[data-f]').forEach(function (el) { el.oninput = function () { d.items[el.dataset.n][el.dataset.f] = Number(el.value) || 0; save(); }; });
    pane.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { d.items.splice(+b.dataset.del, 1); save(); render(); }; });
    $('opValid').onclick = function () {
      db = load(); var x = draft(), none = $('opNone').checked;
      if (db.valid[key()]) return render();
      if (!x.petugas) return say('Pilih petugas dulu.', true);
      if (none && x.items.length) return say('Hapus baris item dulu jika tidak ada pemakaian.', true);
      if (!none && !x.items.length) return say('Tambahkan item, atau centang "Tidak ada pemakaian".', true);
      var ts = Date.now(), add = [];
      for (var i = 0; i < x.items.length; i++) {
        var r = x.items[i];
        if (![r.keluar, r.ciu || 0, r.masuk].every(function (q) { return Number.isInteger(q) && q >= 0; }) || !(r.keluar + (r.ciu || 0) + r.masuk)) return say('Isi jumlah (bilangan bulat) untuk ' + BY[r.code].name + '.', true);
        var t = { code: r.code, date: cur.date, shift: cur.shift, keluar: r.keluar, ciu: r.ciu || 0, masuk: r.masuk, petugas: x.petugas, ts: ts + i };
        add.push(t);
      }
      if (!confirm('Validasi stok sif ' + cur.shift + ' tanggal ' + tgl(cur.date) + '?' + (cur.shift === 'Malam' ? ' Total pemakaian hari ini masuk ke Kartu Stok.' : ''))) return;
      db.trx = db.trx.concat(add); db.valid[key()] = { petugas: x.petugas, ts: ts }; delete db.draft[key()];
      if (save()) { render(); say(ditutup(cur.date) ? 'Stok tervalidasi dan Kartu Stok diperbarui.' : 'Stok tervalidasi. Kartu Stok diperbarui setelah SO sif Malam divalidasi.'); }
    };
  }

  function viewOperan() {
    var done = db.operan[key()], o = done || db.odraft[key()] || (db.odraft[key()] = {}), pane = $('opPane');
    var used = db.trx.filter(function (t) { return t.code === FILM && t.date === cur.date && t.shift === cur.shift; }).reduce(function (s, t) { return s + t.keluar; }, 0);
    var num = function (f, label) { return '<label>' + label + '<input type="number" min="0" step="1" inputmode="numeric" data-o="' + f + '" value="' + esc(o[f]) + '"></label>'; };
    pane.innerHTML = (done ? '<p class="op-note">Operan sif ini sudah divalidasi oleh <b>' + esc(done.petugas) + '</b>.</p>' : '') +
      '<section class="op-sec" data-sec="1"><h3>1. Petugas</h3><div class="op-grid"><label>Petugas radiografer<select data-o="petugas">' + opts(PETUGAS, o.petugas, '— pilih —') + '</select></label></div></section>' +
      '<section class="op-sec" data-sec="2"><h3>2. Kunjungan, film &amp; jaminan</h3><div class="op-grid">' + num('kunjungan', 'Jumlah kunjungan pasien') + num('film', 'Pemakaian film DI HL (lembar)') + '</div>' +
      (db.valid[key()] ? '<p class="hint">Film DI HL pada stok sif ini: ' + used + ' lembar.</p>' : '') +
      '<h4>Jaminan pasien</h4><div class="op-grid">' + num('bpjs', 'BPJS') + num('umum', 'Umum') + num('asuransi', 'Asuransi') + '</div></section>' +
      '<section class="op-sec" data-sec="3"><h3>3. Isi operan</h3><label>Catatan untuk sif berikutnya<textarea data-o="isi" rows="8" placeholder="Pasien/pemeriksaan tertunda, hasil belum diambil, kondisi alat, pesan untuk sif berikutnya…">' + esc(o.isi) + '</textarea></label></section>' +
      (done ? reportActions(key()) : '') +
      (done ? '<button type="button" id="opEdit" class="danger">Batalkan validasi operan</button>' : '<button type="button" id="opSave" class="primary-action">Validasi Operan Sif ' + cur.shift + '</button>');
    pane.querySelectorAll('[data-o]').forEach(function (el) {
      if (done) el.disabled = true;
      el.oninput = el.onchange = function () { if (!done) { o[el.dataset.o] = el.value; save(); } };
    });
    bindReport(pane);
    if ($('opEdit')) $('opEdit').onclick = function () {
      if (!confirm('Batalkan validasi operan? Isian akan dibuka kembali untuk diperbaiki.')) return;
      db.odraft[key()] = done; delete db.operan[key()];
      if (save()) { render(); say('Validasi operan dibatalkan. Silakan perbaiki isian lalu validasi lagi.'); }
    };
    if ($('opSave')) $('opSave').onclick = function () {
      var fail = function (n, m) { var sec = pane.querySelector('[data-sec="' + n + '"]'); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); say(m, true); };
      if (!o.petugas) return fail(1, 'Pilih petugas radiografer.');
      var f = ['kunjungan', 'film', 'bpjs', 'umum', 'asuransi'];
      if (f.some(function (k) { var v = +(o[k] || 0); return !Number.isInteger(v) || v < 0; })) return fail(2, 'Angka harus bilangan bulat. Kosongkan jika tidak ada.');
      if (+(o.bpjs || 0) + +(o.umum || 0) + +(o.asuransi || 0) !== +(o.kunjungan || 0)) return fail(2, 'Total jaminan (BPJS + Umum + Asuransi) harus sama dengan jumlah kunjungan.');
      if (!(o.isi || '').trim()) return fail(3, 'Isi operan belum ditulis.');
      if (!confirm('Validasi operan sif ' + cur.shift + ' tanggal ' + tgl(cur.date) + '?')) return;
      f.forEach(function (k) { o[k] = isi(o[k]); });
      db.operan[key()] = o; delete db.odraft[key()];
      if (save()) { render(); say('Operan tervalidasi.'); }
    };
  }

  /* ---------- laporan operan ---------- */
  var JAM = { Pagi: '07.00–14.00', Sore: '14.00–21.00', Malam: '21.00–07.00' };
  // Angka kosong atau 0 tidak ditampilkan di laporan.
  function isi(v) { return +v ? v : ''; }
  function report(k) {
    var o = db.operan[k], p = k.split('|'), d = p[0].split('-');
    var ikut = SHIFTS.slice(0, SHIFTS.indexOf(p[1]) + 1), per = {}, urut = [];
    db.trx.filter(function (t) { return t.date === p[0] && ikut.indexOf(t.shift) >= 0; }).forEach(function (t) {
      var x = per[t.code] || (urut.push(t.code), per[t.code] = { sif: {}, total: 0, ciu: 0, masuk: 0 });
      x.sif[t.shift] = (x.sif[t.shift] || 0) + t.keluar; x.total += t.keluar; x.ciu += t.ciu || 0; x.masuk += t.masuk;
    });
    var stok = urut.map(function (c) {
      var x = per[c];
      return [BY[c].name].concat(ikut.map(function (n) { return isi(x.sif[n]); }), [isi(x.total), isi(x.ciu), isi(x.masuk), BY[c].unit]);
    });
    var belum = ikut.filter(function (n) { return !db.valid[p[0] + '|' + n]; });
    var catatan = ikut.slice(0, -1).filter(function (n) { return db.operan[p[0] + '|' + n]; }).map(function (n) {
      var q = db.operan[p[0] + '|' + n]; return ['Catatan sif ' + n + ' (' + q.petugas + ')', q.isi];
    });
    return { tanggal: d[2] + '/' + d[1] + '/' + d[0], sif: p[1], jam: JAM[p[1]], petugas: o.petugas, kunjungan: isi(o.kunjungan), film: isi(o.film),
      bpjs: isi(o.bpjs), umum: isi(o.umum), asuransi: isi(o.asuransi), isi: o.isi, stok: stok, catatan: catatan,
      stokHead: ['Nama item'].concat(ikut, ['Total', 'CIU', 'Masuk', 'Satuan']),
      stokTitle: p[1] === 'Pagi' ? 'Pemakaian BHP sif Pagi' : p[1] === 'Sore' ? 'Pemakaian BHP sif Pagi & Sore' : 'Total pemakaian BHP hari ini',
      stokCatat: belum.length ? 'SO belum divalidasi: sif ' + belum.join(', ') + '.' : '', file: 'Operan_' + p[0] + '_' + p[1] };
  }
  function reportActions(k) {
    return '<div class="op-actions" data-report="' + k + '">' + [['pdf', 'Unduh PDF'], ['img', 'Salin laporan']].map(function (b) {
      return '<button type="button" class="secondary" data-rpt="' + b[0] + '">' + b[1] + '</button>';
    }).join('') + '</div>';
  }
  function bindReport(root) {
    root.querySelectorAll('[data-rpt]').forEach(function (b) {
      b.onclick = function () {
        var X = window.OperanExport, r = report(b.closest('[data-report]').dataset.report), act = b.dataset.rpt;
        try {
          if (act === 'pdf') { X.pdf(r); say('PDF laporan operan diunduh.'); }
          if (act === 'img') {
            say('Membuat gambar…');
            X.copyReportImage(r).then(function (how) { say(how === 'salin' ? 'Laporan disalin sebagai gambar. Tinggal tempel di WhatsApp.' : 'Browser tidak mengizinkan salin gambar, jadi gambarnya diunduh.'); }, function () { say('Gambar gagal dibuat.', true); });
          }
        } catch (e) { say(e.message, true); }
      };
    });
  }

  function cardRows(code) {
    var out = [];
    ledger(code).forEach(function (l) {
      var t = l.t, d = tgl(t.date) + (t.shift ? ' (' + t.shift + ')' : '') + (t.ket ? ' ' + t.ket : '');
      out.push(['', d, t.masuk || '', t.keluar || '', l.sisa, t.petugas]);
    });
    return out;
  }
  // editable = true: tampilan layar (ada isian stok awal); false: untuk cetak.
  function cardHtml(code, editable) {
    var it = BY[code], rows = cardRows(code), min = editable ? 6 : 12;
    var baris = rows.map(function (r) {
      return '<tr>' + r.map(function (c, i) { return (i === 4 && c < 0 ? '<td class="op-minus">' : '<td>') + (c === '' ? '&nbsp;' : esc(c)) + '</td>'; }).join('') + '</tr>';
    });
    while (baris.length < min) baris.push('<tr>' + new Array(7).join('<td>&nbsp;</td>') + '</tr>');
    var field = function (l, v) { return '<div><span>' + l + '</span><b>' + v + '</b></div>'; };
    var awal = editable
      ? '<input type="number" min="0" step="1" inputmode="numeric" class="op-awal" data-awal="' + code + '" value="' + startOf(code) + '" aria-label="Stok awal ' + esc(it.name) + '"> ' + esc(it.unit)
      : esc(startOf(code) + ' ' + it.unit);
    var tombol = editable ? '<button type="button" class="op-manual-btn" data-manual="' + code + '">' + 'Isi manual</button>' : '';
    return '<div class="op-card"><div class="op-card-head"><div class="op-card-top"><b>Rumah Sakit Setia Mitra</b><small>Jl. RS. Fatmawati No. 80-82 Jakarta Selatan<br>(T) 021-765 6000 (F) 021-765 6875</small></div>' + tombol + '</div><h3>KARTU PERSEDIAAN</h3>' +
      '<div class="op-card-info">' + field('NAMA', esc(it.name)) + field('NO. KODE', esc(it.code)) + field('STOK AWAL', awal) + '</div>' +
      '<table><thead><tr><th>Tgl.</th><th>Uraian</th><th>Masuk</th><th>Keluar</th><th>Sisa</th><th>Paraf</th></tr></thead><tbody>' +
      baris.join('') + '</tbody></table>' +
      '</div>';
  }
  function cardItem(code) {
    return cardHtml(code, true) + '<div class="op-card-act"><button type="button" class="secondary" data-img="' + code + '">Salin gambar</button><button type="button" class="secondary" data-png="' + code + '">Unduh gambar</button><button type="button" class="secondary" data-print="' + code + '">Cetak / PDF</button><button type="button" class="secondary" data-xls="' + code + '">Unduh Excel</button></div>';
  }
  function cardData(code) { return { name: BY[code].name, code: code, awal: startOf(code) + ' ' + BY[code].unit, rows: cardRows(code) }; }
  function cardImage(codes, copy, filename) {
    if (!codes.length) return say('Belum ada kartu yang tampil.', true);
    var X = window.OperanExport, cards = codes.map(cardData);
    var fail = function () { say('Gambar gagal dibuat. Coba cari item agar kartunya lebih sedikit.', true); };
    say('Membuat gambar…');
    if (copy) X.copyImage(cards, filename).then(function (how) {
      say(how === 'salin' ? cards.length + ' kartu disalin sebagai gambar. Tinggal tempel.' : 'Browser tidak mengizinkan salin gambar, jadi gambarnya diunduh.');
    }, fail);
    else X.saveImage(cards, filename).then(function () { say(cards.length + ' kartu diunduh sebagai gambar.'); }, fail);
  }
  function cardXls(code) {
    if (!window.XLSX) return say('Pustaka Excel belum termuat. Periksa koneksi internet.', true);
    var it = BY[code];
    var ws = XLSX.utils.aoa_to_sheet([['Rumah Sakit Setia Mitra'], ['Jl. RS. Fatmawati No. 80-82 Jakarta Selatan'], ['KARTU PERSEDIAAN'], ['NAMA', it.name], ['NO. KODE', it.code], ['STOK AWAL', startOf(code)], [], ['Tgl.', 'Uraian', 'Masuk', 'Keluar', 'Sisa', 'Paraf']].concat(cardRows(code)));
    ws['!cols'] = [{ wch: 12 }, { wch: 28 }, { wch: 9 }, { wch: 9 }, { wch: 9 }, { wch: 14 }];
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Kartu Stok');
    XLSX.writeFile(wb, 'Kartu_Stok_' + it.code + '.xlsx');
  }
  /* ---------- layar isi / edit manual kartu stok ---------- */
  function bukaEditor(code, onTutup) {
    var it = BY[code], at = ledger(code).length, dirty = false, startX = null;
    var el = document.createElement('div'); el.className = 'op-ed';
    document.body.appendChild(el); document.body.classList.add('op-ed-open');
    var f = function (n) { return el.querySelector('[data-e="' + n + '"]'); };
    var say2 = function (m, bad) { var x = el.querySelector('.op-ed-msg'); x.textContent = m; x.className = 'op-ed-msg' + (bad ? ' bad' : ''); };
    function gambar() {
      var l = ledger(code); at = Math.max(0, Math.min(at, l.length));
      var row = l[at], t = row ? row.t : { date: '', ket: '', masuk: 0, keluar: 0, petugas: '' };
      var jenis = !row ? 'Baris baru' : t.auto ? (t.koreksi ? 'Dari SO (sudah disesuaikan)' : 'Otomatis dari SO') : 'Isian manual';
      var inp = function (n, label, val, attr, wide) { return '<label' + (wide ? ' class="wide"' : '') + '>' + label + '<input data-e="' + n + '" value="' + esc(val) + '" autocomplete="off" ' + attr + '></label>'; };
      var num = 'type="number" min="0" step="1" inputmode="numeric" placeholder="0"';
      var tunggu = db.trx.filter(function (x) { return x.code === code && !ditutup(x.date); }).reduce(function (a, x) { return a + x.keluar; }, 0);
      el.innerHTML = '<div class="op-ed-box" role="dialog" aria-modal="true" aria-label="Edit kartu stok">' +
        '<header><div><small>Kartu Stok · ' + it.code + '</small><b>' + esc(it.name) + '</b></div><button type="button" data-a="tutup" aria-label="Tutup">×</button></header>' +
        '<nav><button type="button" data-a="prev" aria-label="Baris sebelumnya"' + (at ? '' : ' disabled') + '>◀</button><div><b>' + (row ? 'Baris ' + (at + 1) + ' dari ' + l.length : 'Baris baru') + '</b><span class="op-ed-tag' + (row && t.auto ? ' auto' : '') + '">' + jenis + '</span></div><button type="button" data-a="next" aria-label="Baris berikutnya"' + (row ? '' : ' disabled') + '>▶</button></nav>' +
        '<div class="op-ed-form">' +
        inp('tgl', 'Tanggal', t.date ? tgl(t.date) + (t.shift ? ' (' + t.shift + ')' : '') : '', 'type="text" placeholder="1 januari 2026"' + (t.auto ? ' readonly' : ''), true) +
        inp('ket', 'Keterangan', t.ket || '', 'type="text" list="opEdKet" placeholder="Permintaan / Dilakukan SO"', true) + '<datalist id="opEdKet"><option value="Permintaan"></option><option value="Dilakukan SO"></option></datalist>' +
        inp('masuk', 'Masuk', t.masuk || '', num) + inp('keluar', 'Keluar', t.keluar || '', num) +
        '<label class="wide">Petugas<select data-e="paraf">' + opts(t.petugas && PETUGAS.indexOf(t.petugas) < 0 ? PETUGAS.concat(t.petugas) : PETUGAS, t.petugas, '— pilih —') + '</select></label></div>' +
        '<div class="op-ed-sisa"><span>Sisa setelah baris ini</span><b class="' + ((row ? row.sisa : balance(code)) < 0 ? 'minus' : '') + '">' + (row ? row.sisa : balance(code)) + ' ' + esc(it.unit) + '</b></div>' +
        (row && t.auto ? '<p class="op-ed-note">Total pemakaian SO hari itu: <b>' + t.asli + '</b>.</p>' : '') +
        (tunggu ? '<p class="op-ed-note">Pemakaian ' + tunggu + ' ' + esc(it.unit) + ' hari ini belum masuk kartu (menunggu SO sif Malam).</p>' : '') +
        '<p class="op-ed-msg" role="status"></p><footer>' +
        (row && !t.auto ? '<button type="button" data-a="hapus" class="del">Hapus</button>' : '') +
        (row && t.koreksi ? '<button type="button" data-a="reset">Kembali ke otomatis</button>' : '') +
        (row ? '<button type="button" data-a="baru">+ Baris baru</button>' : '') +
        '<button type="button" data-a="simpan" class="ok">Simpan</button></footer></div>';
      dirty = false;
    }
    function pindah(n) { if (dirty && !confirm('Perubahan belum disimpan. Tetap pindah?')) return; at = n; gambar(); }
    function tutup() {
      if (dirty && !confirm('Perubahan belum disimpan. Tetap tutup?')) return;
      document.removeEventListener('keydown', tombol); el.remove(); document.body.classList.remove('op-ed-open'); onTutup();
    }
    function simpan() {
      var row = ledger(code)[at], t = row && row.t;
      var masuk = Number(f('masuk').value || 0), keluar = Number(f('keluar').value || 0), ket = f('ket').value.trim(), paraf = f('paraf').value;
      if (![masuk, keluar].every(function (q) { return Number.isInteger(q) && q >= 0; })) return say2('Masuk dan Keluar harus bilangan bulat.', true);
      var u = t && t.auto ? null : bacaUraian(f('tgl').value);
      if (u && !u.date) return say2('Tanggal tidak terbaca. Contoh: 1 januari 2026 atau 01-01-2026.', true);
      if (!t && !masuk && !keluar && !ket && !paraf) return say2('Isi keterangan, Masuk, Keluar, atau Petugas.', true);
      db = load();
      var id = t && t.ts;
      if (t && t.auto) db.koreksi[code + '|' + t.date] = { masuk: masuk, keluar: keluar, ket: ket, petugas: paraf };
      else {
        var baru = { code: code, date: u.date, shift: u.shift, ket: ket, masuk: masuk, keluar: keluar, petugas: paraf, ts: id || Date.now() };
        db.manual = db.manual.filter(function (m) { return !(m.code === code && m.ts === id); }).concat(baru);
        id = baru.ts;
      }
      if (!save()) return;
      var date = t && t.auto ? t.date : u.date;
      ledger(code).forEach(function (l, i) { if (t && t.auto ? l.t.auto && l.t.date === date : l.t.ts === id) at = i; });
      gambar(); say2('Tersimpan: ' + tgl(date) + '.');
    }
    function tombol(e) {
      if (e.key === 'Escape') return tutup();
      if (/INPUT|SELECT/.test(e.target.tagName)) { if (e.key === 'Enter') { e.preventDefault(); simpan(); } return; }
      if (e.key === 'ArrowLeft' && at > 0) pindah(at - 1);
      if (e.key === 'ArrowRight' && at < ledger(code).length) pindah(at + 1);
    }
    el.onclick = function (e) {
      if (e.target === el) return tutup();
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.dataset.a, row = ledger(code)[at];
      if (a === 'tutup') tutup();
      if (a === 'prev') pindah(at - 1);
      if (a === 'next') pindah(at + 1);
      if (a === 'baru') pindah(ledger(code).length);
      if (a === 'simpan') simpan();
      if (a === 'hapus' && confirm('Hapus baris ini dari kartu?')) { db = load(); db.manual = db.manual.filter(function (m) { return !(m.code === code && m.ts === row.t.ts); }); if (save()) gambar(); }
      if (a === 'reset' && confirm('Kembalikan ke hitungan otomatis dari SO?')) { db = load(); delete db.koreksi[code + '|' + row.t.date]; if (save()) gambar(); }
    };
    el.oninput = function (e) {
      dirty = true;
      if (e.target.dataset.e === 'tgl') { var u = bacaUraian(e.target.value); say2(u.date ? 'Terbaca: ' + tgl(u.date) : 'Tulis tanggal lengkap dengan tahun.'); }
    };
    // Geser kiri/kanan di layar sentuh.
    el.ontouchstart = function (e) { startX = /INPUT|SELECT/.test(e.target.tagName) ? null : e.touches[0].clientX; };
    el.ontouchend = function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX; startX = null;
      if (dx > 60 && at > 0) pindah(at - 1);
      if (dx < -60 && at < ledger(code).length) pindah(at + 1);
    };
    document.addEventListener('keydown', tombol);
    gambar();
  }

  function viewKartu() {
    var pane = $('opPane');
    pane.innerHTML = '<div class="op-grid"><label>Cari kartu<input type="search" id="opCari" placeholder="Ketik nama / kode item" value="' + esc(cardQuery) + '"></label></div>' +
      '<p class="hint" id="opKartuInfo"></p><div class="op-actions"><button type="button" class="primary-action" id="opCopyAll">Salin semua kartu</button><button type="button" class="secondary" id="opSaveAll">Unduh semua kartu</button></div><div class="op-cards">' + ITEMS.map(function (i) { return '<article data-item="' + i[0] + '">' + cardItem(i[0]) + '</article>'; }).join('') + '</div>';
    var grid = pane.querySelector('.op-cards');
    // Tanpa pencarian: hanya item yang sudah diisi di SO harian. Item lain tetap tersimpan dan bisa dicari.
    function filter() {
      var words = cardQuery.toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
      grid.querySelectorAll('[data-item]').forEach(function (el) {
        var code = el.dataset.item, s = (code + ' ' + BY[code].name).toLowerCase();
        el.hidden = words.length ? !words.every(function (w) { return s.indexOf(w) >= 0; }) : !db.trx.concat(db.manual).some(function (t) { return t.code === code; });
        if (!el.hidden) shown++;
      });
      $('opKartuInfo').textContent = words.length ? shown + ' kartu ditemukan.' : shown ? shown + ' item sudah diisi harian. Item lain bisa dicari lewat kotak di atas.' : 'Belum ada stok harian yang divalidasi. Item lain bisa dicari lewat kotak di atas.';
    }
    var visible = function () { return Array.prototype.map.call(grid.querySelectorAll('[data-item]:not([hidden])'), function (el) { return el.dataset.item; }); };
    $('opCopyAll').onclick = function () { cardImage(visible(), true, 'Semua_Kartu_Stok_' + now().date + '.png'); };
    $('opSaveAll').onclick = function () { cardImage(visible(), false, 'Semua_Kartu_Stok_' + now().date + '.png'); };
    $('opCari').oninput = function () { cardQuery = this.value; filter(); };
    filter();
    grid.onchange = function (e) {
      var code = e.target.dataset.awal; if (!code) return;
      var n = Number(e.target.value);
      var redraw = function () { e.target.closest('[data-item]').innerHTML = cardItem(code); };
      if (e.target.value === '' || !Number.isInteger(n) || n < 0) { redraw(); return say('Stok awal harus bilangan bulat, minimal 0.', true); }
      db.awal[code] = n;
      if (save()) { redraw(); say('Stok awal ' + BY[code].name + ' tersimpan.'); }
    };
    grid.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var art = b.closest('[data-item]'), code = art && art.dataset.item;
      if (b.dataset.manual) bukaEditor(code, function () { art.innerHTML = cardItem(code); filter(); });
      if (b.dataset.print) { $('printArea').innerHTML = cardHtml(b.dataset.print, false); window.print(); }
      if (b.dataset.img) cardImage([b.dataset.img], true, 'Kartu_Stok_' + b.dataset.img + '.png');
      if (b.dataset.png) cardImage([b.dataset.png], false, 'Kartu_Stok_' + b.dataset.png + '.png');
      if (b.dataset.xls) cardXls(b.dataset.xls);
    };
  }

  function viewRiwayat() {
    var keys = Object.keys(db.operan).sort(function (a, b) {
      var x = a.split('|'), y = b.split('|'); return y[0].localeCompare(x[0]) || SHIFTS.indexOf(y[1]) - SHIFTS.indexOf(x[1]);
    }).slice(0, 60);
    $('opPane').innerHTML = (keys.length ? keys.map(function (k) {
      var o = db.operan[k], p = k.split('|');
      return '<article class="op-log"><b>' + tgl(p[0]) + ' · Sif ' + p[1] + ' · ' + esc(o.petugas) + '</b><small>' + [['Kunjungan', o.kunjungan], ['Film DI HL', o.film], ['BPJS', o.bpjs], ['Umum', o.umum], ['Asuransi', o.asuransi]].filter(function (a) { return isi(a[1]); }).map(function (a) { return a[0] + ' ' + esc(a[1]); }).join(' · ') + '</small><p>' + esc(o.isi) + '</p>' + reportActions(k) + '</article>';
    }).join('') : '<p class="empty-state">Belum ada operan tervalidasi.</p>') +
      '<div class="op-backup"><p class="hint">Data tersimpan di browser perangkat ini saja. Unduh cadangan secara berkala.</p><button type="button" id="opBackup" class="secondary">Unduh cadangan</button>' +
      (isAdmin() ? ' <label>Pulihkan dari cadangan<input type="file" id="opRestore" accept=".json"></label>' : '') + '</div>';
    bindReport($('opPane'));
    $('opBackup').onclick = function () {
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' }));
      a.download = 'cadangan_stok_operan_' + now().date + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    };
    if ($('opRestore')) $('opRestore').onchange = function () {
      var file = this.files[0]; if (!file || !confirm('Ganti seluruh data stok & operan di perangkat ini dengan isi cadangan?')) return;
      file.text().then(function (s) {
        var d = JSON.parse(s); if (!Array.isArray(d.trx) || !d.valid || !d.operan) throw 0;
        localStorage.setItem(KEY, JSON.stringify(d)); db = load(); render(); say('Cadangan dipulihkan.');
      }).catch(function () { say('File cadangan tidak valid.', true); });
    };
  }

  function init() {
    var v = $('v-operan'); if (!v) return;
    var shown = false;
    new MutationObserver(function () {
      var on = !v.hidden && v.classList.contains('on');
      if (on && !shown) { db = load(); cur = now(); render(); }
      shown = on;
    }).observe(v, { attributes: true, attributeFilter: ['hidden', 'class'] });
    // Ingatkan petugas sebelum keluar bila sif berjalan belum lengkap
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#logoutButton')) return;
      db = load(); var n = now(), k = n.date + '|' + n.shift;
      if (db.valid[k] && db.operan[k]) return;
      var kurang = [!db.valid[k] && 'validasi stok', !db.operan[k] && 'operan sif'].filter(Boolean).join(' dan ');
      if (!confirm('Sif ' + n.shift + ' belum mengisi ' + kurang + '. Wajib diisi sebelum akhir sif. Tetap keluar?')) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    if (v.classList.contains('on') && !v.hidden) { shown = true; render(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
