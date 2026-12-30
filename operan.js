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
  function tgl(k) { var p = k.split('-'); return +p[2] + '/' + +p[1] + '/' + p[0].slice(2); }
  var BY = {}; ITEMS.forEach(function (i) { BY[i[0]] = { code: i[0], name: i[1], unit: i[2], start: i[3] }; });

  function load() {
    var d = {}; try { d = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
    ['trx', 'valid', 'operan', 'awal', 'draft', 'odraft'].forEach(function (k) { if (!d[k]) d[k] = k === 'trx' ? [] : {}; });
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
  function ledger(code, extra) {
    var list = db.trx.concat(extra || []).filter(function (t) { return t.code === code; });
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
        return '<li role="option" data-code="' + i[0] + '" class="' + (n === active ? 'on' : '') + '"><b>' + esc(i[1]) + '</b><small>' + i[0] + ' · sisa ' + balance(i[0]) + ' ' + esc(i[2]) + '</small></li>';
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
      (tab === 'stok' || tab === 'operan' ? '<div class="op-grid"><label>Sif yang diisi (' + tgl(cur.date) + ')<select id="opSif">' + opts(SHIFTS, cur.shift) + '</select></label></div>' : '') +
      '<div id="opPane"></div><p id="opMsg" role="status" aria-live="polite"></p>';
    $('opDate').onchange = function () { if (this.value) cur.date = this.value; render(); };
    box.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; render(); }; });
    box.querySelectorAll('[data-go-tab]').forEach(function (b) {
      b.onclick = function () { cur.shift = b.dataset.s; tab = b.dataset.goTab; render(); $('opPane').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    });
    if ($('opSif')) $('opSif').onchange = function () { pindahSif(this.value); render(); };
    ({ stok: viewStok, operan: viewOperan, kartu: viewKartu, riwayat: viewRiwayat })[tab]();
  }
  // Ganti sif dari isian: isian yang belum disimpan ikut pindah bila sif tujuan masih kosong.
  function pindahSif(shift) {
    var from = key(); cur.shift = shift; var to = key();
    var d = db.draft[from], t = db.draft[to], o = db.odraft[from], p = db.odraft[to];
    if (tab === 'stok' && d && d.items.length && !db.valid[to] && !(t && t.items.length)) { db.draft[to] = d; delete db.draft[from]; save(); }
    if (tab === 'operan' && o && Object.keys(o).length && !db.operan[to] && !(p && Object.keys(p).length)) { db.odraft[to] = o; delete db.odraft[from]; save(); }
  }
  function say(text, bad) { var m = $('opMsg'); if (m) { m.textContent = text; m.className = bad ? 'bad' : 'good'; } }

  function viewStok() {
    var v = db.valid[key()], d = v ? null : draft(), pane = $('opPane');
    if (v) {
      var rows = db.trx.filter(function (t) { return t.date === cur.date && t.shift === cur.shift; });
      pane.innerHTML = '<p class="op-note">Stok sif ini sudah divalidasi oleh <b>' + esc(v.petugas) + '</b>.</p>' +
        (rows.length ? '<div class="op-wrap"><table><thead><tr><th>Nama item</th><th>Dipakai</th><th>Masuk</th></tr></thead><tbody>' + rows.map(function (t) {
          return '<tr><td>' + esc(BY[t.code].name) + '</td><td>' + t.keluar + '</td><td>' + t.masuk + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<p>Tidak ada pemakaian.</p>') +
        '<button type="button" id="opUnvalid" class="danger">Batalkan validasi stok</button>';
      $('opUnvalid').onclick = function () {
        if (!confirm('Batalkan validasi? Catatan sif ini di Kartu Stok akan dihapus dan dikembalikan ke isian.')) return;
        var mine = function (t) { return t.date === cur.date && t.shift === cur.shift; };
        var nextDraft = { petugas: v.petugas, items: db.trx.filter(mine).map(function (t) { return { code: t.code, keluar: t.keluar, masuk: t.masuk }; }) };
        var rest = db.trx.filter(function (t) { return !mine(t); });
        var minus = nextDraft.items.some(function (x) {
          var old = db.trx; db.trx = rest; var bad = ledger(x.code).some(function (r) { return r.sisa < 0; }); db.trx = old; return bad;
        });
        if (minus) return say('Tidak bisa dibatalkan: stok masuk sif ini sudah dipakai di sif berikutnya.', true);
        db.trx = rest; db.draft[key()] = nextDraft; delete db.valid[key()];
        if (save()) { render(); say('Validasi dibatalkan. Silakan perbaiki isian lalu validasi lagi.'); }
      };
      return;
    }
    pane.innerHTML = '<div class="op-grid"><label>Petugas<select id="opPet">' + opts(PETUGAS, d.petugas, '— pilih —') + '</select></label><label>Cari nama item' + comboHtml('opItem', 'Ketik nama / kode item, lalu pilih') + '</label></div>' +
      '<div class="op-wrap"><table><thead><tr><th>Nama item</th><th>Jumlah dipakai</th><th>Masuk (permintaan)</th><th></th></tr></thead><tbody>' +
      (d.items.length ? d.items.map(function (x, n) {
        var it = BY[x.code];
        return '<tr><td>' + esc(it.name) + '<small>' + x.code + ' · ' + esc(it.unit) + '</small></td>' +
          ['keluar', 'masuk'].map(function (f) { return '<td><input type="number" min="0" step="1" inputmode="numeric" data-n="' + n + '" data-f="' + f + '" value="' + (x[f] || '') + '" aria-label="' + (f === 'keluar' ? 'Jumlah dipakai ' : 'Jumlah masuk ') + esc(it.name) + '"></td>'; }).join('') +
          '<td><button type="button" class="op-x" data-del="' + n + '" aria-label="Hapus baris">×</button></td></tr>';
      }).join('') : '<tr><td colspan="4" class="muted">Belum ada item. Cari item di atas.</td></tr>') +
      '</tbody></table></div><label class="op-check"><input type="checkbox" id="opNone"> Tidak ada pemakaian / barang masuk pada sif ini</label><button type="button" id="opValid" class="primary-action">Validasi SO Sif ' + cur.shift + '</button>';
    $('opPet').onchange = function () { d.petugas = this.value; save(); };
    combo($('opItem'), $('opItemList'), function (code) {
      var n = d.items.map(function (x) { return x.code; }).indexOf(code);
      if (n < 0) { n = d.items.push({ code: code, keluar: 0, masuk: 0 }) - 1; save(); }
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
        if (![r.keluar, r.masuk].every(function (q) { return Number.isInteger(q) && q >= 0; }) || !(r.keluar + r.masuk)) return say('Isi jumlah (bilangan bulat) untuk ' + BY[r.code].name + '.', true);
        var t = { code: r.code, date: cur.date, shift: cur.shift, keluar: r.keluar, masuk: r.masuk, petugas: x.petugas, ts: ts + i };
        if (ledger(r.code, [t]).some(function (l) { return l.sisa < 0; })) return say('Stok ' + BY[r.code].name + ' tidak cukup (sisa ' + balance(r.code) + '). Isi kolom Masuk bila ada permintaan barang.', true);
        add.push(t);
      }
      if (!confirm('Validasi stok sif ' + cur.shift + ' tanggal ' + tgl(cur.date) + '? Data masuk ke Kartu Stok.')) return;
      db.trx = db.trx.concat(add); db.valid[key()] = { petugas: x.petugas, ts: ts }; delete db.draft[key()];
      if (save()) { render(); say('Stok tervalidasi dan Kartu Stok diperbarui.'); }
    };
  }

  function viewOperan() {
    var done = db.operan[key()], o = done || db.odraft[key()] || (db.odraft[key()] = {}), pane = $('opPane');
    var used = db.trx.filter(function (t) { return t.code === FILM && t.date === cur.date && t.shift === cur.shift; }).reduce(function (s, t) { return s + t.keluar; }, 0);
    var num = function (f, label) { return '<label>' + label + '<input type="number" min="0" step="1" inputmode="numeric" data-o="' + f + '" value="' + esc(o[f]) + '"></label>'; };
    pane.innerHTML = (done ? '<p class="op-note">Operan sif ini sudah disimpan.</p>' : '') +
      '<section class="op-sec" data-sec="1"><h3>1. Sif &amp; petugas</h3><div class="op-grid"><label>Petugas radiografer<select data-o="petugas">' + opts(PETUGAS, o.petugas, '— pilih —') + '</select></label></div></section>' +
      '<section class="op-sec" data-sec="2"><h3>2. Kunjungan, film &amp; jaminan</h3><div class="op-grid">' + num('kunjungan', 'Jumlah kunjungan pasien') + num('film', 'Pemakaian film DI HL (lembar)') + '</div>' +
      (db.valid[key()] ? '<p class="hint">Film DI HL pada stok sif ini: ' + used + ' lembar.</p>' : '') +
      '<h4>Jaminan pasien</h4><div class="op-grid">' + num('bpjs', 'BPJS') + num('umum', 'Umum') + num('asuransi', 'Asuransi') + '</div></section>' +
      '<section class="op-sec" data-sec="3"><h3>3. Isi operan</h3><label>Catatan untuk sif berikutnya<textarea data-o="isi" rows="8" placeholder="Pasien/pemeriksaan tertunda, hasil belum diambil, kondisi alat, pesan untuk sif berikutnya…">' + esc(o.isi) + '</textarea></label></section>' +
      (done ? reportActions(key()) : '') +
      (done ? (isAdmin() ? '<button type="button" id="opEdit" class="danger">Buka kembali untuk diubah (admin)</button>' : '') : '<button type="button" id="opSave" class="primary-action">Simpan Operan Sif ' + cur.shift + '</button>');
    pane.querySelectorAll('[data-o]').forEach(function (el) {
      if (done) el.disabled = true;
      el.oninput = el.onchange = function () { if (!done) { o[el.dataset.o] = el.value; save(); } };
    });
    bindReport(pane);
    if ($('opEdit')) $('opEdit').onclick = function () { db.odraft[key()] = done; delete db.operan[key()]; save(); render(); };
    if ($('opSave')) $('opSave').onclick = function () {
      var fail = function (n, m) { var sec = pane.querySelector('[data-sec="' + n + '"]'); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); say(m, true); };
      if (!o.petugas) return fail(1, 'Pilih petugas radiografer.');
      var f = ['kunjungan', 'film', 'bpjs', 'umum', 'asuransi'];
      if (f.some(function (k) { return o[k] === undefined || o[k] === '' || !Number.isInteger(+o[k]) || +o[k] < 0; })) return fail(2, 'Lengkapi semua angka (isi 0 jika tidak ada).');
      if (+o.bpjs + +o.umum + +o.asuransi !== +o.kunjungan) return fail(2, 'Total jaminan (BPJS + Umum + Asuransi) harus sama dengan jumlah kunjungan.');
      if (!(o.isi || '').trim()) return fail(3, 'Isi operan belum ditulis.');
      db.operan[key()] = o; delete db.odraft[key()];
      if (save()) { render(); say('Operan tersimpan.'); }
    };
  }

  /* ---------- laporan operan ---------- */
  var JAM = { Pagi: '07.00–14.00', Sore: '14.00–21.00', Malam: '21.00–07.00' };
  function report(k) {
    var o = db.operan[k], p = k.split('|'), d = p[0].split('-');
    var stok = !db.valid[k] ? null : db.trx.filter(function (t) { return t.date === p[0] && t.shift === p[1]; })
      .map(function (t) { return [BY[t.code].name, t.keluar, t.masuk, BY[t.code].unit]; });
    return { tanggal: d[2] + '/' + d[1] + '/' + d[0], sif: p[1], jam: JAM[p[1]], petugas: o.petugas, kunjungan: o.kunjungan, film: o.film,
      bpjs: o.bpjs, umum: o.umum, asuransi: o.asuransi, isi: o.isi, stok: stok, file: 'Operan_' + p[0] + '_' + p[1] };
  }
  function reportActions(k) {
    return '<div class="op-actions" data-report="' + k + '">' + [['print', 'Cetak'], ['pdf', 'Unduh PDF'], ['docx', 'Unduh Word'], ['copy', 'Salin laporan']].map(function (b) {
      return '<button type="button" class="secondary" data-rpt="' + b[0] + '">' + b[1] + '</button>';
    }).join('') + '</div>';
  }
  function bindReport(root) {
    root.querySelectorAll('[data-rpt]').forEach(function (b) {
      b.onclick = function () {
        var X = window.OperanExport, r = report(b.closest('[data-report]').dataset.report), act = b.dataset.rpt;
        try {
          if (act === 'print') { $('printArea').innerHTML = X.html(r); window.print(); }
          if (act === 'pdf') { X.pdf(r); say('PDF laporan operan diunduh.'); }
          if (act === 'docx') { X.docx(r); say('File Word laporan operan diunduh.'); }
          if (act === 'copy') X.copyReport(r).then(function () { say('Laporan disalin. Tempel di Word, email, atau WhatsApp.'); }, function () { say('Browser tidak mengizinkan salin. Gunakan Unduh PDF atau Word.', true); });
        } catch (e) { say(e.message, true); }
      };
    });
  }

  function cardRows(code) {
    var out = [];
    ledger(code).forEach(function (l) {
      var t = l.t, d = tgl(t.date);
      if (t.masuk) { if (out.length) out.push(['', '', '', '', '', '']); out.push([d.replace(/\/\d+$/, ''), 'Permintaan', t.masuk, '', l.masukBal, t.petugas]); }
      if (t.keluar) out.push(['', d + ' (' + t.shift + ')', '', t.keluar, l.sisa, t.petugas]);
    });
    return out;
  }
  // editable = true: tampilan layar (ada isian stok awal); false: untuk cetak.
  function cardHtml(code, editable) {
    var it = BY[code], rows = cardRows(code), min = editable ? 6 : 12;
    while (rows.length < min) rows.push(['', '', '', '', '', '']);
    var field = function (l, v) { return '<div><span>' + l + '</span><b>' + v + '</b></div>'; };
    var awal = editable
      ? '<input type="number" min="0" step="1" inputmode="numeric" class="op-awal" data-awal="' + code + '" value="' + startOf(code) + '" aria-label="Stok awal ' + esc(it.name) + '"> ' + esc(it.unit)
      : esc(startOf(code) + ' ' + it.unit);
    return '<div class="op-card"><div class="op-card-top"><b>Rumah Sakit Setia Mitra</b><small>Jl. RS. Fatmawati No. 80-82 Jakarta Selatan<br>(T) 021-765 6000 (F) 021-765 6875</small></div><h3>KARTU PERSEDIAAN</h3>' +
      '<div class="op-card-info">' + field('NAMA', esc(it.name)) + field('NO. KODE', esc(it.code)) + field('STOK AWAL', awal) + '</div>' +
      '<table><thead><tr><th>Tgl.</th><th>Uraian</th><th>Masuk</th><th>Keluar</th><th>Sisa</th><th>Paraf</th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + (c === '' ? '&nbsp;' : esc(c)) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>';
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
        el.hidden = words.length ? !words.every(function (w) { return s.indexOf(w) >= 0; }) : !db.trx.some(function (t) { return t.code === code; });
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
      var n = Number(e.target.value), had = db.awal[code];
      var redraw = function () { e.target.closest('[data-item]').innerHTML = cardItem(code); };
      if (e.target.value === '' || !Number.isInteger(n) || n < 0) { redraw(); return say('Stok awal harus bilangan bulat, minimal 0.', true); }
      db.awal[code] = n;
      if (ledger(code).some(function (l) { return l.sisa < 0; })) {
        if (had === undefined) delete db.awal[code]; else db.awal[code] = had;
        redraw(); return say('Stok awal ' + BY[code].name + ' terlalu kecil: sisa stok akan menjadi minus.', true);
      }
      if (save()) { redraw(); say('Stok awal ' + BY[code].name + ' tersimpan.'); }
    };
    grid.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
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
      return '<article class="op-log"><b>' + tgl(p[0]) + ' · Sif ' + p[1] + ' · ' + esc(o.petugas) + '</b><small>Kunjungan ' + esc(o.kunjungan) + ' · Film DI HL ' + esc(o.film) + ' · BPJS ' + esc(o.bpjs) + ' · Umum ' + esc(o.umum) + ' · Asuransi ' + esc(o.asuransi) + '</small><p>' + esc(o.isi) + '</p>' + reportActions(k) + '</article>';
    }).join('') : '<p class="empty-state">Belum ada operan tersimpan.</p>') +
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
