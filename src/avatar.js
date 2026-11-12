/*
 * ApexAvatar — SVG personajlar (ham ilovada, ham o'yinchi telefonida ishlatiladi).
 * Avatar = bitta butun son (0–767): shakl(4) × rang(8) × ko'z(4) × aksessuar(6).
 * Server faqat sonni saqlaydi va tekshiradi; rasm har doim shu koddan chiziladi.
 */
var ApexAvatar = (function () {
  'use strict';
  var N = { shape: 4, color: 8, eyes: 4, acc: 6 };
  var COUNT = N.shape * N.color * N.eyes * N.acc;

  var COLORS = [
    ['#c4b5fd', '#7c3aed'], // binafsha
    ['#7dd3fc', '#0369a1'], // osmon
    ['#6ee7b7', '#047857'], // yalpiz
    ['#fde68a', '#d97706'], // quyosh
    ['#fda4af', '#be123c'], // marjon
    ['#fdba74', '#c2410c'], // apelsin
    ['#f5d0fe', '#a21caf'], // pushti
    ['#cbd5e1', '#334155'], // grafit
  ];
  var NAMES = {
    shape: ['Tomchi', 'Robot', 'Ayiqcha', 'Quyon'],
    color: ['Binafsha', 'Osmon', 'Yalpiz', 'Quyosh', 'Marjon', 'Apelsin', 'Pushti', 'Grafit'],
    eyes: ['Oddiy', 'Quvnoq', 'Siklop', 'Salqin'],
    acc: ["Yo'q", 'Quloqchin', "Ko'zoynak", 'Toj', 'Kepka', 'Gul'],
  };

  function decode(code) {
    code = Math.max(0, Math.min(COUNT - 1, code | 0));
    return {
      shape: code % N.shape,
      color: Math.floor(code / N.shape) % N.color,
      eyes: Math.floor(code / (N.shape * N.color)) % N.eyes,
      acc: Math.floor(code / (N.shape * N.color * N.eyes)) % N.acc,
    };
  }
  function encode(p) {
    return p.shape + N.shape * (p.color + N.color * (p.eyes + N.eyes * p.acc));
  }
  function random() {
    return Math.floor(Math.random() * COUNT);
  }

  var uid = 0;
  var INK = '#1e1b2e';

  // Yangi "stiker" uslubi: oq hoshiyali personajlar
  //  0 Tomchi · 1 Robot · 2 Ayiqcha · 3 Quyon
  function body(shape, fill, light) {
    var S = ' fill="' + fill + '" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"';
    switch (shape) {
      case 1: return '<path d="M50 6v12" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M50 6v12" stroke="' + light + '" stroke-width="3" stroke-linecap="round"/>' +
                     '<circle cx="50" cy="6" r="5"' + S + '/>' +
                     '<rect x="8" y="42" width="10" height="22" rx="5"' + S + '/><rect x="82" y="42" width="10" height="22" rx="5"' + S + '/>' +
                     '<rect x="15" y="18" width="70" height="70" rx="16"' + S + '/>' +
                     '<rect x="24" y="34" width="52" height="34" rx="12" fill="#fff" opacity=".18"/>';
      case 2: return '<circle cx="25" cy="25" r="13"' + S + '/><circle cx="75" cy="25" r="13"' + S + '/>' +
                     '<circle cx="25" cy="25" r="6" fill="#fff" opacity=".4"/><circle cx="75" cy="25" r="6" fill="#fff" opacity=".4"/>' +
                     '<circle cx="50" cy="56" r="36"' + S + '/>' +
                     '<ellipse cx="50" cy="69" rx="17" ry="12" fill="#fff" opacity=".22"/>';
      case 3: return '<ellipse cx="35" cy="22" rx="9" ry="21"' + S + '/><ellipse cx="65" cy="22" rx="9" ry="21"' + S + '/>' +
                     '<ellipse cx="35" cy="23" rx="3.5" ry="13" fill="#fda4af" opacity=".8"/><ellipse cx="65" cy="23" rx="3.5" ry="13" fill="#fda4af" opacity=".8"/>' +
                     '<ellipse cx="50" cy="60" rx="35" ry="31"' + S + '/>' +
                     '<ellipse cx="50" cy="71" rx="16" ry="11" fill="#fff" opacity=".22"/>';
      default: return '<path d="M50 7C50 7 87 43 87 61A37 31 0 0 1 13 61C13 43 50 7 50 7Z"' + S + '/>' +
                      '<ellipse cx="50" cy="72" rx="18" ry="11" fill="#fff" opacity=".2"/>';
    }
  }
  function eyes(kind, dark) {
    switch (kind) {
      case 1: // quvnoq yoylar
        return '<path d="M30 53q7-9 14 0M56 53q7-9 14 0" stroke="' + INK + '" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
               '<path d="M40 66q10 10 20 0" stroke="' + INK + '" stroke-width="4" fill="#fff" stroke-linejoin="round"/>';
      case 2: // siklop
        return '<circle cx="50" cy="50" r="15" fill="#fff"/><circle cx="52" cy="51" r="7.5" fill="' + INK + '"/>' +
               '<circle cx="55" cy="47" r="2.6" fill="#fff"/>' +
               '<ellipse cx="50" cy="73" rx="5" ry="4" fill="' + INK + '"/>';
      case 3: // salqin (yarim yopiq)
        return '<ellipse cx="37" cy="52" rx="9" ry="8" fill="#fff"/><ellipse cx="63" cy="52" rx="9" ry="8" fill="#fff"/>' +
               '<circle cx="39" cy="54" r="4" fill="' + INK + '"/><circle cx="65" cy="54" r="4" fill="' + INK + '"/>' +
               '<path d="M27 49h20M53 49h20" stroke="' + dark + '" stroke-width="7" stroke-linecap="round"/>' +
               '<path d="M42 69q8 4 16-1" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
      default: // oddiy
        return '<circle cx="37" cy="51" r="9.5" fill="#fff"/><circle cx="63" cy="51" r="9.5" fill="#fff"/>' +
               '<circle cx="39" cy="52" r="5" fill="' + INK + '"/><circle cx="65" cy="52" r="5" fill="' + INK + '"/>' +
               '<circle cx="41" cy="49.5" r="1.8" fill="#fff"/><circle cx="67" cy="49.5" r="1.8" fill="#fff"/>' +
               '<path d="M42 67q8 7 16 0" stroke="' + INK + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
    }
  }

  function accessory(kind) {
    switch (kind) {
      case 1: // quloqchin
        return '<path d="M14 54C14 22 30 8 50 8S86 22 86 54" stroke="' + INK + '" stroke-width="6" fill="none" stroke-linecap="round"/>' +
               '<rect x="6" y="46" width="15" height="24" rx="7" fill="#f43f5e"/><rect x="79" y="46" width="15" height="24" rx="7" fill="#f43f5e"/>' +
               '<rect x="9" y="50" width="5" height="16" rx="2.5" fill="#fff" opacity=".4"/>';
      case 2: // ko'zoynak
        return '<circle cx="37" cy="52" r="13" fill="#fff" fill-opacity=".12" stroke="' + INK + '" stroke-width="3.5"/>' +
               '<circle cx="63" cy="52" r="13" fill="#fff" fill-opacity=".12" stroke="' + INK + '" stroke-width="3.5"/>' +
               '<path d="M50 50q0-3 0 0M47 50h6M24 49l-8-3M76 49l8-3" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/>';
      case 3: // toj
        return '<path d="M31 22 35 3 45 14 50 1 55 14 65 3 69 22Z" fill="#facc15" stroke="#ca8a04" stroke-width="2" stroke-linejoin="round"/>' +
               '<circle cx="50" cy="15" r="2.6" fill="#ef4444"/><circle cx="38" cy="16" r="2" fill="#3b82f6"/><circle cx="62" cy="16" r="2" fill="#10b981"/>';
      case 4: // kepka
        return '<path d="M20 34C20 14 34 6 50 6S80 14 80 34Z" fill="' + INK + '"/>' +
               '<path d="M58 30h34q-2 8-14 8H58Z" fill="' + INK + '"/>' +
               '<circle cx="50" cy="8" r="3" fill="#fff" opacity=".5"/><path d="M36 22q14-8 28 0" stroke="#fff" stroke-width="2.5" fill="none" opacity=".35"/>';
      case 5: // gul
        return '<g transform="translate(74 22)">' +
               '<circle cx="0" cy="-8" r="6" fill="#f9a8d4"/><circle cx="8" cy="0" r="6" fill="#f9a8d4"/>' +
               '<circle cx="0" cy="8" r="6" fill="#f9a8d4"/><circle cx="-8" cy="0" r="6" fill="#f9a8d4"/>' +
               '<circle cx="0" cy="0" r="5" fill="#facc15"/></g>';
      default: return '';
    }
  }

  // SVG matn (faqat raqamlardan quriladi — foydalanuvchi matni kirmaydi)
  function svg(code) {
    var p = decode(code);
    var c = COLORS[p.color];
    var id = 'aa' + (++uid);
    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient></defs>' +
      // fon doirasi (nishon) + soya
      '<circle cx="50" cy="52" r="47" fill="' + c[0] + '" opacity=".16"/>' +
      '<ellipse cx="50" cy="95" rx="26" ry="3.5" fill="#000" opacity=".2"/>' +
      body(p.shape, 'url(#' + id + ')', c[0]) +
      '<ellipse cx="36" cy="36" rx="9" ry="4.5" fill="#fff" opacity=".4" transform="rotate(-28 36 36)"/>' +
      '<circle cx="27" cy="64" r="5" fill="#fb7185" opacity=".35"/><circle cx="73" cy="64" r="5" fill="#fb7185" opacity=".35"/>' +
      eyes(p.eyes, c[1]) +
      accessory(p.acc) +
      '</svg>';
  }

  return { COUNT: COUNT, N: N, NAMES: NAMES, COLORS: COLORS, decode: decode, encode: encode, random: random, svg: svg };
})();
