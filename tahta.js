// Sörf tahtasının yolculuğu. İmleç durunca tahta sayfada serbestçe dolaşır; bulunduğu yere göre hareket seçer:
// adın ya da bir projenin kenarında kayar, levhanın arkasından dolaşır, camın üstünde süzülür, döngü ve burgu atar.
// Her hareket bir yoldur: an -> { p: konum, ust: tahtanın üstünün baktığı yön, don: kendi çevresinde dönüş, takla: burnu çevresinde dönüş }.
// İki hareketin arası, hızı ve yönü kopmayan bir kavisle bağlanır.
const TUR = Math.PI * 2, HIZ = 2.05, kis = (x, a, b) => Math.max(a, Math.min(b, x)), yum = x => { x = kis(x, 0, 1); return x * x * (3 - 2 * x); }, ara = (a, b, k) => a + (b - a) * k;
const ekle = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), kar = (a, b, k) => a.map((v, i) => ara(v, b[i], k)), ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], boy = a => Math.hypot(...a), birim = a => { const l = boy(a) || 1; return a.map(v => v / l); }, capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const zar = (a, b) => a + (b - a) * Math.random(), yazi = () => Math.random() < .5 ? -1 : 1, tepecik = t => 4 * t * (1 - t);
// Nesnenin kendi eksenlerindeki yön ya da nokta -> dünya (m: dünyadan nesneye dönüş)
const cevir = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];

// Yazının üst çizgisi: tahta harflerin tepesinde kayar. Sözcük arası boşluklar ayrıca bulunur; tahta oradan atlar
export function tepeler(a) {
  if (a.tepe) return a.tepe; const n = a.w, [hx, hy] = a.kutu, y = new Float32Array(n).fill(-9), x = i => ((i + .5) / n * 2 - 1) * hx; let ust = -9;
  for (let i = 0; i < n; i++) for (let j = a.h - 1; j >= 0; j--) if (a.a[j * n + i] < 0) { y[i] = ((j + .5) / a.h * 2 - 1) * hy; ust = Math.max(ust, y[i]); break; }
  const dolu = [...y].map(v => v > ust - .55), i0 = dolu.indexOf(true), i1 = dolu.lastIndexOf(true), bosluk = []; let b = -1;
  for (let i = i0; i <= i1; i++) { if (!dolu[i]) { if (b < 0) b = i; } else if (b >= 0) { if (x(i) - x(b) > .16) bosluk.push([x(b), x(i)]); b = -1; } }
  const r = Math.round(.17 / hx * n / 2), k = [...y].map((_, i) => { let m = -9; for (let j = Math.max(i0, i - r); j <= Math.min(i1, i + r); j++) if (dolu[j]) m = Math.max(m, y[j]); return m < -8 ? ust : m; }), s = k.map((_, i) => { let t = 0, c = 0; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) { t += k[j]; c++; } return t / c; });
  return a.tepe = { x0: x(i0), x1: x(i1), bosluk, y: v => s[kis(Math.round((v / hx * .5 + .5) * n), 0, n - 1)] };
}

// Noktalardan geçen, her yerinde aynı hızla gidilen eğri
function egri(n) {
  const L = n.length - 1, f = u => { const s = kis(u, 0, 1) * L, i = Math.min(L - 1, Math.floor(s)), t = s - i, a = n[Math.max(0, i - 1)], b = n[i], c = n[i + 1], d = n[Math.min(L, i + 2)]; return b.map((v, j) => .5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t + (3 * v - a[j] - 3 * c[j] + d[j]) * t * t * t)); };
  const N = 90, u = [0]; let o = f(0); for (let i = 1; i <= N; i++) { const p = f(i / N); u.push(u[i - 1] + boy(ekle(p, o, -1))); o = p; }
  return { uzun: u[N], f: q => { const h = kis(q, 0, 1) * u[N]; let i = 1; while (i < N && u[i] < h) i++; return f((i - 1 + (h - u[i - 1]) / (u[i] - u[i - 1] || 1)) / N); } };
}

// ort(): o andaki sahne: { K, goz, gw, gh, yer, yazi, kart, komsu }. yer: giris, ara, proje, detay
export function tahtaSur(ort) {
  let O = null, su = null, once = "", torba = [], sonAd = "", p = [0, 0, 0], v = [1, 0, 0], burun = [1, 0, 0], ust = [0, .36, .93], yat = 0, ivme = 0, ilkler = new Set();
  // Ekranda (x, y) noktasında görünen, z derinliğindeki yer
  const ekran = (x, y, z) => [O.goz[0] + (x - O.goz[0]) * (O.K - z) / O.K, O.goz[1] + (y - O.goz[1]) * (O.K - z) / O.K, z];
  // Levhanın üstündeki nokta. Levhalar başka uzaklıktan bakan bir kamerayla çizilir; ekranda aynı yere düşsün diye çevrilir
  const kartta = (l, x, y, z) => { const w = ekle(cevir(l.m, [x, y, z]), [l.x, l.y, l.z]), t = O.kp / (O.kp - w[2]); return ekran(O.goz[0] + (w[0] - O.goz[0]) * t, O.goz[1] + (w[1] - O.goz[1]) * t, w[2]); };
  // Kavisler ekranın dışına taşmaz: kenara yaklaştıkça yumuşakça sıkışır
  const icte = (q, w) => { const o = [0, 1].map(i => { const g = i ? O.gh : O.gw, s = O.goz[i] + (q[i] - O.goz[i]) * O.K / (O.K - q[2]), a = g * .74, b = g * .20, m = Math.abs(s); return m > a ? Math.sign(s) * (a + b * Math.tanh((m - a) / b)) : s; }); return kar(q, ekran(o[0], o[1], q[2]), w); };
  const yazida = (y, q) => ekle(cevir(y.m, q.map(v => v * y.olcu)), y.c), derin = () => O.yer === "detay" ? [-3.4, -1.7] : O.yer === "giris" ? [-1.5, 1.2] : [.25, 1.25];

  const HAREKET = {
    // Ekranın dört bir yanına uzanan uçuş; ortasında bazen takla atar
    gezi() { const [z0, z1] = derin(), n = [p.slice()]; for (let i = 0; i < 5; i++) { let en = null, u = -1; for (let k = 0; k < 6; k++) { const a = [zar(-.86, .86) * O.gw, zar(-.62, .78) * O.gh, zar(z0, z1)], d = boy(ekle(a, n.at(-1), -1)) + (i ? .5 * boy(ekle(a, n.at(-2) || a, -1)) : 0); if (d > u) { u = d; en = a; } } n.push(ekran(...en)); }
      const e = egri(n.slice(1)), t = Math.random() < .6 ? yazi() : 0; return { sure: e.uzun / HIZ, f: u => ({ p: e.f(u), takla: t * TUR * yum((u - .42) / .2) }) }; },
    // Uzun kenar boyunca giden burgu: tahta görünmez bir borunun iç yüzünde döner
    burgu() { const s = yazi(), dik = O.gh > O.gw, L = (dik ? O.gh : O.gw) * .78, k = zar(-.1, .45) * (dik ? O.gw : O.gh), [z0, z1] = derin(), zo = O.yer === "giris" ? 1.0 : (z0 + z1) / 2, R = .32, n = 2.5; return { sure: 2 * L / 1.35, f: u => { const a = u * n * TUR * s, e = s * L * (u * 2 - 1), c = Math.cos(a), d = Math.sin(a); return { p: dik ? ekran(k * .5 + R * c, e, zo + R * d) : ekran(e, k + R * c, zo + R * d), ust: birim(dik ? [-c, 0, -d * .8 + .5] : [0, -c, -d * .8 + .5]) }; } }; },
    // Dik döngü
    dongu() { const s = yazi(), R = Math.min(.58, O.gw * .3), x = zar(-.4, .4) * O.gw, y = zar(-.05, .3) * O.gh, z = O.yer === "detay" ? -2.2 : .75; return { sure: 1.7, f: u => { const a = u * TUR, c = Math.cos(a), d = Math.sin(a); return { p: ekran(x + s * (R * d + (u - .5) * .7), y - R * c, z + .5 * (u - .5)), ust: birim([-s * d * .8, c * .8, .62]) }; } }; },
    // Uzaktan gelir, adın üstünden aşar, bakanın önünden geçer
    yaklas() { const s = yazi(), e = egri([[.42 * s, .12, -3.4], [.05 * s, .66, -1.3], [-.42 * s, .74, .45], [-.60 * s, -.05, 1.9], [.05 * s, -.42, 1.7], [.62 * s, .1, .9]].map(([x, y, z]) => ekran(x * O.gw, y * O.gh, z))); return { sure: e.uzun / 2.5, f: u => ({ p: e.f(u), ust: [0, .74, .67] }) }; },
    // Harflerin tepesinde kayar, sözcük arasını taklayla atlar
    ad() { const y = O.yazi; if (!y) return null; const t = tepeler(y.a), s = yazi(), pay = .10, b = t.bosluk.map(([a, c]) => [a - .24, c + .24]); return { sure: (t.x1 - t.x0) * y.olcu / 1.75, f: u => { const w = O.yazi || y, x = ara(t.x0 + pay, t.x1 - pay, s > 0 ? u : 1 - u); let h = .055 + .34 * Math.max(0, 1 - u / .1) ** 2 + .14 * Math.max(0, (u - .88) / .12) ** 2, tk = 0; for (const [a, c] of b) { const g = kis((x - a) / (c - a), 0, 1); h += .34 * tepecik(g); if (g > 0) tk = TUR * yum(s > 0 ? g : 1 - g); } return { p: yazida(w, [x, t.y(x) + h, .02]), ust: cevir(w.m, [0, .80, .60]), takla: tk * s }; } }; },
    // Adın çevresinde sarmal: önünden geçer, üstünden aşar, harflerin arkasından dolaşır
    sarmal() { const y = O.yazi; if (!y) return null; const s = yazi(), t = tepeler(y.a), L = Math.min((t.x1 - t.x0) / 2 * .84, O.gw * .84 / y.olcu), ry = .5 + y.a.ara * (y.a.satir - 1) / 2 + .32, rz = .74, n = 2; return { sure: n * TUR * (ry + rz) / 2 / 2.1, f: u => { const w = O.yazi || y, a = TUR * (.25 + n * u), c = Math.cos(a), d = Math.sin(a); return { p: yazida(w, [s * L * (u * 2 - 1), ry * c, rz * d]), ust: cevir(w.m, birim([0, c, d + .12])) }; } }; },
    // Levhanın üst kenarında kayar. Yanında levha varsa taklayla ona atlar ve onun kenarında sürdürür
    kenar() { const l = O.kart; if (!l) return null; const yan = O.komsu && Math.abs(O.komsu.x) - O.komsu.hx * .2 < O.gw * .8, geri = Math.random() < .35, uc = u => .20 * Math.max(0, 1 - u / .12) ** 2, A = yan ? .50 : 1, B = .66, h0 = .085;
      const us = [0, .78, .62], ray = (l, x, h) => kartta(l, x * l.hx, l.hy + h0 + h, .03), f = u => { const l = O.kart, k = O.komsu; if (!l) return { p }; if (u <= A || !k) { const q = kis(u / A, 0, 1); return { p: ray(l, ara(-.88, yan ? .94 : .88, q), uc(u) + (yan ? 0 : uc(1 - u))), ust: cevir(l.m, us), don: 1.05 * yum(Math.min(q - .16, .86 - q) * 6) }; }
        if (u < B) { const q = (u - A) / (B - A), a = ray(l, .94, 0), b = ray(k, -.72, 0); return { p: ekle(kar(a, b, q), [0, .20, .12], tepecik(q)), ust: cevir(l.m, us), takla: TUR * yum(q) }; }
        const q = (u - B) / (1 - B); return { p: ray(k, ara(-.72, .62, q), uc(1 - u)), ust: cevir(k.m, us), don: -.95 * yum(Math.min(q - .2, .84 - q) * 6) }; };
      return { sure: yan ? 3.6 : 2 * l.hx * .9 / 1.7 + .2, f: geri ? u => f(1 - u) : f }; },
    // Köşeden dolanır: iki levhanın arasından bıçak gibi yan geçer, arkada kaybolur, üst kenardan aşıp öne döner
    kose() { const l = O.kart; if (!l) return null; const n = 2; return { sure: n * TUR * .72 / 1.9, f: u => { const l = O.kart; if (!l) return { p }; const bos = .075, a = [l.hx + bos, l.hy - .86], b = [l.hx - .92, l.hy + .30], t = Math.PI / 2 - (n * u) * TUR, c = Math.cos(t), d = Math.sin(t), q = c * .5 + .5; return { p: kartta(l, ara(b[0], a[0], q), ara(b[1], a[1], q), .12 + .66 * d), ust: cevir(l.m, birim(c > 0 ? [c, 0, d] : [0, -c, d + .001])) }; } }; },
    // Kenarı bir kemer gibi izler: bir yandan çıkar, üstten geçer, öbür yandan iner
    kemer() { const l = O.kart; if (!l) return null; const s = yazi(), pay = .10, r = .42; return { sure: (2 * l.hx + 2.4 * l.hy) / 2.0, f: u => { const l = O.kart; if (!l) return { p }; const X = l.hx + pay, Y = l.hy + pay, dik = l.hy * 1.25 + pay - r, yay = r * Math.PI / 2, duz = 2 * (X - r), top = 2 * dik + 2 * yay + duz; let k = (s > 0 ? u : 1 - u) * top, x, y, n, h = 0;
      if (k < dik) { x = -X; y = Y - r - dik + k; n = [-1, 0]; } else if ((k -= dik) < yay) { const a = Math.PI - k / r; n = [Math.cos(a), Math.sin(a)]; x = -X + r + r * n[0]; y = Y - r + r * n[1]; h = tepecik(k / yay); } else if ((k -= yay) < duz) { x = -X + r + k; y = Y; n = [0, 1]; } else if ((k -= duz) < yay) { const a = Math.PI / 2 - k / r; n = [Math.cos(a), Math.sin(a)]; x = X - r + r * n[0]; y = Y - r + r * n[1]; h = tepecik(k / yay); } else { k -= yay; x = X; y = Y - r - k; n = [1, 0]; }
      return { p: kartta(l, x, y, .05 + .16 * h), ust: cevir(l.m, [n[0] * .76, n[1] * .76, .65]) }; } }; },
    // Camın hemen üstünde S çizer; gölgesi resme düşer
    cam() { const l = O.kart; if (!l) return null; const s = yazi(), dik = l.hy > l.hx, n = 1.5, L = dik ? l.hy : l.hx, uz = Math.hypot(1.6 * L, n * 4 * (dik ? l.hx : l.hy) * .5); return { sure: uz / 1.9, f: u => { const l = O.kart; if (!l) return { p }; const a = s * .80 * (u * 2 - 1), b = .52 * Math.sin(u * n * TUR); return { p: dik ? kartta(l, b * l.hx, -a * l.hy, .17) : kartta(l, a * l.hx, b * l.hy, .17), ust: cevir(l.m, [0, .22, .98]) }; } }; }
  };
  // Yerine göre hareketler; ilk sıradaki, oraya gelince ilk yapılandır. Torba bitmeden aynı hareket yinelenmez
  const LISTE = { giris: ["ad", "sarmal", "yaklas", "gezi", "burgu", "dongu"], proje: ["kenar", "kose", "cam", "kemer", "gezi", "dongu"], ara: ["gezi"], detay: ["gezi", "burgu", "dongu"] };
  function cek() { if (!ilkler.has(O.yer)) { ilkler.add(O.yer); torba = LISTE[O.yer].slice(1).sort(() => Math.random() - .5); return LISTE[O.yer][0]; } if (!torba.length) { torba = LISTE[O.yer].slice().sort(() => Math.random() - .5); if (torba.length > 1 && torba.at(-1) === sonAd) torba.unshift(torba.pop()); } return torba.pop(); }
  function yeni(ad) { let h = HAREKET[ad]?.() ; if (!h) { ad = "gezi"; h = HAREKET.gezi(); } sonAd = ad; const v0 = v.slice(), a = h.f(0).p, d = boy(ekle(a, p, -1)), ters = 1 - ic(birim(v0), birim(ekle(a, p, -1))); su = { ad, ...h, t: 0, gel: { p0: p.slice(), v0, t: 0, T: kis(d / HIZ + .22 * ters, .45, 2.1) } }; }
  const S = {
    get ad() { return su?.gel ? "" : sonAd; }, get p() { return p; }, get v() { return v; }, get ust() { return ust; },
    // Tahta yoktan var olmaz: ilk damlanın yerinden ve hızıyla kalkar
    basla(yer, hiz) { p = yer.slice(); const l = boy(hiz), a = zar(0, TUR); v = l > .4 ? hiz.map(x => x / l * Math.min(l, 2.2)) : [Math.cos(a), Math.sin(a) * .6, .2]; burun = birim(v); ust = [0, .36, .93]; yat = ivme = 0; su = null; once = ""; torba = []; },
    zorla(ad) { O = ort(); yeni(ad); },
    // dt kadar ilerler; tahtanın yerini ve dönüşünü (satırlar: burun, yan, üst) verir
    adim(dt) {
      O = ort(); const an = O.yer + (O.yer === "proje" ? O.kart?.i : ""); if (an !== once) { if (O.yer !== once.replace(/\d+$/, "")) torba = []; once = an; yeni(cek()); }
      const o = p, ov = v; let r;
      if (su.gel) { const g = su.gel; g.t += dt; const e = .012, b = su.f(0), v1 = ekle(su.f(e).p, b.p, -1).map(x => x / (e * su.sure)), u = Math.min(1, g.t / g.T), u2 = u * u, u3 = u2 * u; r = { p: b.p.map((x, i) => (2 * u3 - 3 * u2 + 1) * g.p0[i] + (u3 - 2 * u2 + u) * g.T * g.v0[i] + (3 * u2 - 2 * u3) * x + (u3 - u2) * g.T * v1[i]), ust: u > .45 ? b.ust : null, don: 0, takla: 0 }; r.p[2] += .22 * tepecik(u) * tepecik(u) * (O.yer === "proje" ? 1 : 0); r.p = icte(r.p, Math.min(1, 7 * u * (1 - u))); if (u === 1) su.gel = null; }
      else { su.t += dt / su.sure; if (su.t >= 1) { yeni(cek()); return S.adim(dt); } r = su.f(su.t); }
      if (!dt) return S.son; p = r.p; const k = h => 1 - Math.exp(-dt * h); v = ekle(p, o, -1).map(x => x / dt); const l = boy(v); if (l > 6) v = v.map(x => x * 6 / l);
      if (l > .05) burun = birim(kar(burun, v.map(x => x / l), k(12))); ust = birim(kar(ust, r.ust || [0, .36, .93], k(8)));
      // e1 burnun yönü, e3 tahtanın üstü; dönüşlerde tahta içe yatar
      let u = ekle(ust, burun, -ic(ust, burun)); if (boy(u) < .08) u = ekle([.1, 1, .1], burun, -ic([.1, 1, .1], burun)); u = birim(u); let y = capraz(u, burun);
      ivme = ara(ivme, ic(ekle(v, ov, -1), y) / dt, k(7)); yat = ara(yat, r.ust ? kis(-ivme * .05, -.22, .22) : kis(-ivme * .20, -.62, .62), k(5));
      const a = yat + (r.takla || 0), C = Math.cos(a), Z = Math.sin(a), e2 = ekle(y.map(x => x * C), u, Z), e3 = ekle(u.map(x => x * C), y, -Z), d = r.don || 0, c = Math.cos(d), s = Math.sin(d);
      return S.son = { p, M: [...ekle(burun.map(x => x * c), e2, s), ...ekle(e2.map(x => x * c), burun, -s), ...e3] };
    }
  };
  return S;
}
