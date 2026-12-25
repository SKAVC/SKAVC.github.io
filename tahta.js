// Sörf tahtasının yolculuğu. İmleç durunca tahta sayfada serbestçe dolaşır; bulunduğu yere göre hareket seçer:
// adın ya da bir projenin kenarında kayar, arkalarına dalıp çıkar, camın üstünde geniş kavisler çizer.
// Her hareket bir yoldur: u (0..1) -> { p: konum, ust: tahtanın üstünün baktığı yön }. Yolların hızı, yönü ve eğriliği hiçbir yerde kopmaz.
// İki hareketin arası da öyledir: birçok geçiş denenir, en geniş ve en sakin kavisle dönen, harflere ve levhalara çarpmayan seçilir.
// Tahta gerçek bir sörf gibi davranır: dönüşten az önce içe yatar, dönüş sertse daha çok yatar; inerken hızlanır, çıkarken yavaşlar.
const TUR = Math.PI * 2, HIZ = 1.1, DON = 1.75, BAK = .16, kis = (x, a, b) => Math.max(a, Math.min(b, x)), ara = (a, b, k) => a + (b - a) * k, yum5 = x => { x = kis(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }, tepecik = x => { x = kis(x, 0, 1); return 64 * (x * (1 - x)) ** 3; }, kup = x => Math.max(0, x) ** 3;
const ekle = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), kar = (a, b, k) => a.map((v, i) => ara(v, b[i], k)), ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], boy = a => Math.hypot(...a), birim = a => { const l = boy(a) || 1; return a.map(v => v / l); }, capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const yazi = () => Math.random() < .5 ? -1 : 1, zar = (a, b) => a + (b - a) * Math.random();
// Nesnenin kendi eksenlerindeki yön ya da nokta -> dünya (m: dünyadan nesneye dönüş)
const cevir = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z], geri = (m, [x, y, z]) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];

// Yazının üst çizgisi: tahta harflerin tepesinde kayar. Sözcük arası boşluklar ayrıca bulunur; tahta oradan süzülerek geçer
export function tepeler(a) {
  if (a.tepe) return a.tepe; const n = a.w, [hx, hy] = a.kutu, y = new Float32Array(n).fill(-9), x = i => ((i + .5) / n * 2 - 1) * hx; let ust = -9;
  for (let i = 0; i < n; i++) for (let j = a.h - 1; j >= 0; j--) if (a.a[j * n + i] < 0) { y[i] = ((j + .5) / a.h * 2 - 1) * hy; ust = Math.max(ust, y[i]); break; }
  const dolu = [...y].map(v => v > ust - .55), i0 = dolu.indexOf(true), i1 = dolu.lastIndexOf(true), bosluk = []; let b = -1;
  for (let i = i0; i <= i1; i++) { if (!dolu[i]) { if (b < 0) b = i; } else if (b >= 0) { if (x(i) - x(b) > .16) bosluk.push([x(b), x(i)]); b = -1; } }
  // Önce tahtanın boyu kadar bir aralıktaki en yüksek yer alınır, sonra üç kez yumuşatılır: harflerin tepesi hafif bir dalga olur
  const r = Math.round(.26 / hx * n / 2), q = Math.round(.15 / hx * n / 2); let s = [...y].map((_, i) => { let m = -9; for (let j = Math.max(i0, i - r); j <= Math.min(i1, i + r); j++) if (dolu[j]) m = Math.max(m, y[j]); return m < -8 ? ust : m; });
  for (let k = 0; k < 3; k++) s = s.map((_, i) => { let t = 0, c = 0; for (let j = Math.max(0, i - q); j <= Math.min(n - 1, i + q); j++) { t += s[j]; c++; } return t / c; });
  return a.tepe = { x0: x(i0), x1: x(i1), bosluk, y: v => { const g = kis((v / hx * .5 + .5) * n - .5, 0, n - 1.001), i = Math.floor(g); return ara(s[i], s[i + 1], g - i); } };
}

// Noktaların arasından süzülen eğri (B-eğrisi): eğriliği de süreklidir
function egri(n) {
  const L = n.length - 1, al = i => i < 0 ? ekle(n[0].map(v => 2 * v), n[1], -1) : i > L ? ekle(n[L].map(v => 2 * v), n[L - 1], -1) : n[i];
  return u => { const s = kis(u, 0, 1) * L, i = Math.min(L - 1, Math.floor(s)), t = s - i, a = al(i - 1), b = al(i), c = al(i + 1), d = al(i + 2), w = [(1 - t) ** 3 / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6]; return a.map((v, j) => v * w[0] + b[j] * w[1] + c[j] * w[2] + d[j] * w[3]); };
}

// ort(): o andaki sahne: { K, kp, goz, gw, gh, yer, yazi, kart, komsu }. yer: giris, ara, proje, detay
export function tahtaSur(ort) {
  let O = null, su = null, once = "", torba = [], sonAd = "", p = [0, 0, 0], burun = [1, 0, 0], ust = [0, .36, .93], hiz = .6, yat = 0, yatHiz = 0; const ilkler = new Set(), DUZ = [0, .36, .93];
  // Ekranda (x, y) noktasında görünen, z derinliğindeki yer
  const ekran = (x, y, z) => [O.goz[0] + (x - O.goz[0]) * (O.K - z) / O.K, O.goz[1] + (y - O.goz[1]) * (O.K - z) / O.K, z], gorunen = q => [0, 1].map(i => O.goz[i] + (q[i] - O.goz[i]) * O.K / (O.K - q[2]));
  // Levhanın üstündeki nokta. Levhalar başka uzaklıktan bakan bir kamerayla çizilir; ekranda aynı yere düşsün diye çevrilir
  const kartta = (l, x, y, z) => { const w = ekle(cevir(l.m, [x, y, z]), [l.x, l.y, l.z]), t = O.kp / (O.kp - w[2]); return ekran(O.goz[0] + (w[0] - O.goz[0]) * t, O.goz[1] + (w[1] - O.goz[1]) * t, w[2]); };
  const kartaGore = (l, q) => { const g = gorunen(q), t = (O.kp - q[2]) / O.kp; return geri(l.m, [O.goz[0] + (g[0] - O.goz[0]) * t - l.x, O.goz[1] + (g[1] - O.goz[1]) * t - l.y, q[2] - l.z]); };
  const yazida = (y, q) => ekle(cevir(y.m, q.map(v => v * y.olcu)), y.c), orta = () => O.yer === "detay" ? [-2.6, .5] : [.72, .30];
  const uzun = f => { let t = 0, o = f(0).p; for (let i = 1; i <= 48; i++) { const q = f(i / 48).p; t += boy(ekle(q, o, -1)); o = q; } return t; }, hareket = (f, k = 1) => ({ f, sure: uzun(f) / HIZ / k });
  // Adın çevresinde dolanırken tahtanın üstü dışarı bakar
  const cevresinde = (q, y) => { const g = geri(y.m, ekle(q, y.c, -1)), R = .5 + y.a.ara * (y.a.satir - 1) / 2 + .34; return cevir(y.m, birim([0, g[1] / y.olcu / R, g[2] / y.olcu / .8 + .12])); };

  const HAREKET = {
    // Bütün ekranı dolaşan geniş bir sekiz
    gezi() { const dik = O.gh > O.gw, A = (dik ? O.gh : O.gw) * .78, B = Math.min((dik ? O.gw : O.gh) * .56, A * .42), s = yazi(), r = yazi(), t0 = zar(0, TUR), c = dik ? 0 : .10 * O.gh, [z0, za] = orta(); return hareket(u => { const t = t0 + s * TUR * u, a = A * Math.sin(t), b = r * B * Math.sin(2 * t); return { p: ekran(dik ? b : a, dik ? a : b + c, z0 + za * Math.sin(t + 1)) }; }); },
    // Boydan boya, bir o yana bir bu yana yatarak giden dalga
    dalga() { const dik = O.gh > O.gw, A = (dik ? O.gh : O.gw) * .84, B = Math.min((dik ? O.gw : O.gh) * .34, .52), s = yazi(), r = zar(0, TUR), c = dik ? 0 : zar(.02, .26) * O.gh, [z0, za] = orta(), n = A > 2.4 ? 1.25 : .9; return hareket(u => { const a = s * A * (2 * u - 1), b = B * Math.sin(n * TUR * u + r); return { p: ekran(dik ? b : a, dik ? -a : b + c, z0 + za * .8 * Math.sin(n * TUR * u + r + 1.2)) }; }); },
    // Uzaktan gelir, adın üstünden aşar, bakanın önünden ağır ağır geçer
    yaklas() { const s = yazi(), e = egri([[.55, .30, -3.2], [.34, .62, -2.4], [.04, .84, -1.3], [-.30, .92, -.2], [-.60, .62, .8], [-.66, .02, 1.5], [-.30, -.42, 1.75], [.22, -.40, 1.5], [.62, -.06, 1.1]].map(([x, y, z]) => ekran(s * x * O.gw, y * O.gh, z))); return hareket(u => ({ p: e(u), ust: [0, .62, .78] }), 1.25); },
    // Adın arkasına dalar: üstünden aşar, harflerin ardından süzülür, altından çıkıp öne döner
    arka() { const y = O.yazi; if (!y) return null; const s = yazi(), k = yazi(), cy = y.c[1] / O.gh, e = egri([[-.92, .30, .95], [-.80, .66, .75], [-.60, .88, .10], [-.34, .66, -.65], [-.04, .16, -.95], [.26, -.24, -.95], [.52, -.72, -.55], [.74, -.86, .15], [.86, -.52, .80], [.72, -.02, 1.0]].map(([a, b, z]) => ekran(s * a * O.gw, (cy + k * (b - .04)) * O.gh, z))); return hareket(u => { const q = e(u); return { p: q, ust: cevresinde(q, O.yazi || y) }; }); },
    // Harflerin tepesinde kayar; yukarıdan iner, sözcük arasını süzülerek geçer, sonunda havalanır
    ad() { const y = O.yazi; if (!y) return null; const t = tepeler(y.a), s = yazi(), b = t.bosluk.map(([a, c]) => [a - .55, c + .55]); return hareket(u => { const w = O.yazi || y, x = ara(t.x0 + .12, t.x1 - .12, s > 0 ? u : 1 - u); let h = .065 + .46 * kup(1 - u / .34) + .40 * kup((u - .68) / .32); for (const [a, c] of b) h += .15 * tepecik((x - a) / (c - a)); return { p: yazida(w, [x, t.y(x) + h, .03]), ust: cevir(w.m, [0, .80, .60]) }; }, .92); },
    // Adın çevresinde sarmal: önünden geçer, üstünden aşar, harflerin arkasından dolaşır
    sarmal() { const y = O.yazi; if (!y) return null; const s = yazi(), t = tepeler(y.a), L = Math.min((t.x1 - t.x0) / 2 * .84, O.gw * .84 / y.olcu), ry = .5 + y.a.ara * (y.a.satir - 1) / 2 + .34, rz = .80; return hareket(u => { const w = O.yazi || y, a = TUR * (.25 + 2 * u), c = Math.cos(a), d = Math.sin(a); return { p: yazida(w, [s * L * (u * 2 - 1), ry * c, rz * d]), ust: cevir(w.m, birim([0, c, d + .12])) }; }, 1.12); },
    // Dalgada olduğu gibi: levhanın yüzünden üst kenarına tırmanır, kenar boyunca kayar, sonunda yeniden yüzüne iner. Yanında levha varsa onun kenarına geçip sürdürür
    kenar() { const l = O.kart; if (!l) return null; let son = .60; const kom = O.komsu, gor = x => Math.abs(gorunen(kartta(kom, x * kom.hx, kom.hy, .03))[0]) < O.gw * .64; while (kom && son > -.4 && !gor(son)) son -= .08; const yan = kom && son > -.3 && Math.random() < .6, donus = Math.random() < .5;
      const f = u => { const l = O.kart, k = O.komsu; if (!l) return { p }; const in0 = kup(1 - u / .36), in1 = kup((u - .64) / .36), z = .04 + .34 * (kup(1 - u / .46) + kup((u - .54) / .46)), h = q => .075 - .62 * q.hy * (in0 + in1), us = birim([0, ara(.78, .22, in0 + in1), ara(.62, .98, in0 + in1)]);
        if (!yan || !k) return { p: kartta(l, ara(-.66, .66, u) * l.hx, l.hy + h(l), z), ust: cevir(l.m, us) };
        const w = yum5((u - .40) / .26), a = kartta(l, (-.40 + 1.40 * u / .52) * l.hx, l.hy + h(l), z), b = kartta(k, (son - (son + .92) * (1 - u) / .48) * k.hx, k.hy + h(k), z); return { p: ekle(kar(a, b, w), [0, .12, .10], tepecik((u - .36) / .34)), ust: kar(cevir(l.m, us), cevir(k.m, us), w) }; }; return hareket(donus ? u => f(1 - u) : f); },
    // Yunus gibi: öndeki levhanın üstünden aşar, arkasında kaybolur, biraz ileride yeniden kenardan çıkıp öne iner
    dal() { const l = O.kart; if (!l) return null; const s = yazi(), e = egri([[-.98, -.42, .62], [-.88, .10, .60], [-.74, .72, .46], [-.54, 1.36, .12], [-.30, 1.30, -.40], [-.02, .62, -.66], [.26, .66, -.66], [.50, 1.30, -.36], [.70, 1.34, .14], [.80, .66, .48], [.66, 0, .62], [.30, -.36, .66]]); return hareket(u => { const l = O.kart; if (!l) return { p }; const q = e(u), d = kis(q[2] / .62, -1, 1); return { p: kartta(l, s * q[0] * l.hx, q[1] * l.hy, q[2]), ust: cevir(l.m, birim([0, Math.sqrt(1 - d * d) + .28, d])) }; }, 1.05); },
    // Camın hemen üstünde geniş bir sekiz çizer; gölgesi resme düşer
    cam() { const l = O.kart; if (!l) return null; const s = yazi(), r = yazi(), t0 = zar(0, TUR), dik = l.hy > l.hx, f = u => { const l = O.kart; if (!l) return { p }; const t = t0 + s * TUR * u, a = .74 * Math.sin(t), b = r * (dik ? .50 : .56) * Math.sin(2 * t); return { p: kartta(l, (dik ? b : a) * l.hx, (dik ? a : b) * l.hy, .17 + .03 * Math.sin(t)), ust: cevir(l.m, [0, .22, .98]) }; }; return hareket(f, .95); }
  };
  // Yerine göre hareketler; ilk sıradaki, oraya gelince ilk yapılandır. Torba bitmeden aynı hareket yinelenmez
  const LISTE = { giris: ["ad", "arka", "sarmal", "yaklas", "gezi", "dalga"], proje: ["kenar", "dal", "cam", "gezi", "dalga"], ara: ["gezi"], detay: ["gezi", "dalga"] };

  // Yolda bir nokta ve oradaki hız ile ivme
  const DT = .02, turev = f => { const a = f(-DT), b = f(0), c = f(DT); return { p: b, v: b.map((_, i) => (c[i] - a[i]) / (2 * DT)), a: b.map((x, i) => (c[i] - 2 * x + a[i]) / (DT * DT)) }; };
  const uc = (h, son) => { const y = son ? -1 : 1, b = k => h.f((son ? 1 : 0) + y * k * DT / h.sure).p, p0 = b(0), p1 = b(1), p2 = b(2); return { p: p0, v: p0.map((x, i) => y * (-3 * x + 4 * p1[i] - p2[i]) / (2 * DT)), a: p0.map((x, i) => (x - 2 * p1[i] + p2[i]) / (DT * DT)) }; };
  // Yolun eğriliği: tahtanın döneceği yön (yola dik), boyu 1 / dönüş yarıçapı
  const bukum = d => { const l2 = Math.max(1e-4, ic(d.v, d.v)); return ekle(d.a, d.v, -ic(d.a, d.v) / l2).map(x => x / l2); };
  // İki durum arasında hızı ve ivmesi de tutan geçiş (beşinci dereceden). Uzun geçişler bir ara duraktan geçer
  const bagla = (s, e, T) => s.p.map((p0, i) => { const v0 = s.v[i] * T, a0 = s.a[i] * T * T / 2, d = e.p[i] - p0 - v0 - a0, w = e.v[i] * T - v0 - 2 * a0, q = (e.a[i] * T * T - 2 * a0) / 2; return [p0, v0, a0, 10 * d - 4 * w + q, -15 * d + 7 * w - 2 * q, 6 * d - 3 * w + q]; }), coz = (k, u) => k.map(c => c[0] + u * (c[1] + u * (c[2] + u * (c[3] + u * (c[4] + u * c[5])))));
  const parcala = (bas, son, g) => g.via ? [[bagla(bas, g.via, g.T1), g.T1], [bagla(g.via, son, g.T2), g.T2]] : [[bagla(bas, son, g.T1), g.T1]];
  // Geçişin bedeli: dar dönüş, uzunluk, ekrandan taşma, burnun bakana dikilmesi, harflerin ya da levhanın içinden geçme
  function bedel(par) {
    const y = O.yazi, kl = [O.kart, O.komsu].filter(Boolean); let b = 0, oz = null;
    for (const [k, T] of par) { const N = 14, h = T / N, n = []; for (let i = -1; i <= N + 1; i++) n.push(coz(k, i / N));
      for (let i = 1; i <= N + 1; i++) { const q = n[i], d = { v: q.map((_, j) => (n[i + 1][j] - n[i - 1][j]) / (2 * h)), a: q.map((x, j) => (n[i + 1][j] - 2 * x + n[i - 1][j]) / (h * h)) }, l = boy(d.v), ds = l * h, e = boy(bukum(d)), g = gorunen(q), tx = Math.max(0, Math.abs(g[0]) / O.gw - .88), ty = Math.max(0, Math.abs(g[1]) / O.gh - .84);
        b += ds * (.22 + .05 * e * e + 1.6 * Math.max(0, e - 1.5) ** 2) + 60 * (tx * tx + ty * ty) + 14 * (Math.max(0, tx - .08) + Math.max(0, ty - .10)) + 3 * Math.max(0, .35 - l) + 3 * Math.max(0, q[2] - 1.7) + 3 * Math.max(0, -3.4 - q[2]) + 2 * Math.max(0, Math.abs(d.v[2]) / (l || 1) - .72);
        if (y) { const e = geri(y.m, ekle(q, y.c, -1)).map(x => x / y.olcu); if (Math.abs(e[0]) < y.a.kutu[0] + .1 && Math.abs(e[1]) < y.a.kutu[1] - .10 && Math.abs(e[2]) < .34) b += 5; }
        const o = kl.map(l => { const e = kartaGore(l, q); return Math.abs(e[0]) < l.hx + .16 && Math.abs(e[1]) < l.hy + .12 ? e[2] : 9; }); o.forEach((z, j) => { if (z < .10 && z > -.14 || oz && z < 9 && oz[j] < 9 && z * oz[j] < 0) b += 5; else if (z <= -.14) b += .3; }); oz = o; } }
    return b;
  }
  // Sıradaki hareketi arar. Her karede birkaç aday denenir; yarısı yeni, yarısı eldeki en iyinin yakınıdır. Yük karelere yayılır
  const durak = (bas, son) => { const m = ekran(zar(-.74, .74) * O.gw, zar(-.68, .68) * O.gh, zar(-.5, 1.2)), a = birim(ekle(m, bas.p, -1)), b = birim(ekle(son.p, m, -1)); return { p: m, v: birim(ekle(ekle(a, b), [zar(-.4, .4), zar(-.4, .4), zar(-.2, .2)])).map(x => x * HIZ), a: [0, 0, 0] }; };
  function dene(P) {
    const E = P.en; P.n++; if (P.n === 120 && E?.b > 20 && torba.length) P.adlar = torba.slice(); let g, h, ad;   /* iyi bir yol yoksa torbadaki öbür hareketlere de bakılır */ const sureler = (son, via, c) => via ? { via, T1: Math.max(.6, boy(ekle(via.p, P.bas.p, -1)) * c / HIZ), T2: Math.max(.6, boy(ekle(son.p, via.p, -1)) * c / HIZ) } : { T1: Math.max(.8, boy(ekle(son.p, P.bas.p, -1)) * c / HIZ) };
    if (E && P.n % 2) { ({ h, ad } = E); const r = zar(.05, .5), v = E.g.via; g = { ...E.g, T1: E.g.T1 * zar(.85, 1.18) }; if (v) { g.T2 *= zar(.85, 1.18); g.via = { p: v.p.map(x => x + zar(-r, r)), v: v.v.map(x => x + zar(-r, r)), a: v.a.map(x => x + zar(-r, r)) }; } }
    else { ad = P.adlar[P.n % P.adlar.length]; h = HAREKET[ad](); if (!h) return; const son = uc(h); g = sureler(son, Math.random() < .7 ? durak(P.bas, son) : null, zar(1.05, 1.9)); }
    const b = bedel(parcala(P.bas, uc(h), g)); if (!E || b < E.b) P.en = { ad, h, g, b };
  }
  function arayis(bas, zorla) {
    let l; if (zorla) l = [zorla]; else if (!ilkler.has(O.yer)) { ilkler.add(O.yer); torba = LISTE[O.yer].slice(1); l = [LISTE[O.yer][0]]; } else { torba = torba.filter(a => LISTE[O.yer].includes(a)); if (!torba.length) torba = LISTE[O.yer].filter((a, _, t) => t.length < 2 || a !== sonAd); l = torba.sort(() => Math.random() - .5).slice(0, 2); }
    return { bas, adlar: l, n: 0, en: null };
  }
  function bitir(P, enAz) { while (P.n < enAz) dene(P); if (!P.en) { P.adlar = ["gezi"]; P.n = 0; while (P.n < enAz) dene(P); } const { ad, h, g, b } = P.en; torba = torba.filter(a => a !== ad); sonAd = ad; return { ad, h, g, b, T: g.T1 + (g.T2 || 0), bas: P.bas, t: 0 }; }
  // Yolun t anındaki yeri; hareket bitince sıradakinin geçişinden sürer. Parçalar her karede nesnelerin o anki yerine göre kurulur
  const kur = s => { if (s.T) s.par = parcala(s.bas, uc(s.h), s.g); }, nerede = (s, t) => { if (s.T && t < s.T) { const [a, b] = s.par; return b && t > a[1] ? coz(b[0], (t - a[1]) / b[1]) : coz(a[0], t / a[1]); } t -= s.T; if (t <= s.h.sure || !s.sonra) return s.h.f(t / s.h.sure).p; return nerede(s.sonra, t - s.h.sure); };
  const simdi = () => ({ p, v: burun.map(x => x * Math.max(.45, hiz)), a: [0, 0, 0] }), donder = (u, e, a) => ekle(u.map(x => x * Math.cos(a)), capraz(e, u), Math.sin(a));
  // Yer değişince önce kısa bir an düz süzülür; sıradaki yol o sırada aranır
  const suzul = () => { const s = simdi(), sure = .45; return { ad: "", kisa: true, T: 0, t: 0, b: 0, h: { sure, f: u => ({ p: ekle(s.p, s.v, u * sure) }) } }; };
  const S = {
    get ad() { return su && su.t >= su.T ? su.ad : ""; }, get p() { return p; }, get sira() { return su?.ad; }, get bedel() { return su?.b; },
    // Tahta yoktan var olmaz: ilk damlanın yerinden ve hızıyla kalkar
    basla(yer, h) { p = yer.slice(); const l = boy(h), a = zar(0, TUR); burun = birim(l > .4 ? h : [Math.cos(a), Math.sin(a) * .7, .1]); hiz = kis(l, .45, HIZ); ust = birim(ekle(DUZ, burun, -ic(DUZ, burun))); yat = yatHiz = 0; su = null; once = ""; torba = []; },
    zorla(ad) { O = ort(); su = bitir(arayis(simdi(), ad), 60); },
    // dt kadar ilerler; tahtanın yerini ve dönüşünü (satırlar: burun, yan, üst) verir
    adim(dt) {
      O = ort(); const an = O.yer + (O.yer === "proje" ? O.kart?.i : ""); if (an !== once) { if (O.yer !== once.replace(/\d+$/, "")) torba = []; once = an; su = suzul(); }
      if (!dt && S.son) return S.son;
      const top = su.T + su.h.sure; if (su.t >= su.T && !su.sonra) { const P = su.plan ||= arayis(uc(su.h, true)); P.bas = uc(su.h, true); if (su.t < top - (su.kisa ? .08 : .6)) { if (P.n < 260) for (let i = 0; i < (su.kisa ? 6 : 3); i++) dene(P); } else su.sonra = bitir(P, 40); }
      kur(su); if (su.sonra) { su.sonra.bas = uc(su.h, true); kur(su.sonra); }
      // Hız yolun eğriliğine uyar: keskin yerden önce yavaşlar, saniyede dönebileceği açı bellidir. İnerken hızlanır, çıkarken ağırlaşır; yakından geçerken göze hızlı gelmesin diye ayrıca yavaşlar
      const k = h => 1 - Math.exp(-dt * h), yol = e => nerede(su, su.t + e), d = turev(yol), i = turev(e => yol(BAK + e)), j = turev(e => yol(2.4 * BAK + e)), l = Math.max(.02, boy(d.v)), e0 = boy(bukum(d)), e1 = Math.max(e0, boy(bukum(i)), boy(bukum(j)));
      const hedefHiz = HIZ * (1 - .20 * d.v[1] / l) * (1 - .8 * kis(d.p[2], 0, 2.5) / O.K) / Math.hypot(1, e1 * HIZ / DON); hiz = ara(hiz, hedefHiz, k(hedefHiz < hiz ? 6 : 2.2)); su.t += dt * Math.min(3, Math.min(hiz, 1.25 * DON / Math.max(.1, e0)) / l);
      if (su.t >= top && su.sonra) { const f = su.t - top; su = su.sonra; su.t = f; } p = nerede(su, su.t);
      const eski = burun; burun = birim(kar(burun, d.v.map(x => x / l), k(14)));
      // Tahtanın üstü burunla birlikte taşınır, sonra istenen yöne ağır ağır döner: hiçbir anda ters yüz olup sıçramaz
      const h = su.t >= su.T ? su.h.f((su.t - su.T) / su.h.sure).ust : su.t > su.T * .5 ? su.h.f(0).ust : null, ist = h || DUZ; let u = ekle(ust, burun, -ic(ust, burun)); if (boy(u) < .05) u = capraz(capraz(eski, ust), burun); u = birim(u);
      const g = ekle(ist, burun, -ic(ist, burun)), aci = Math.atan2(ic(capraz(u, g), burun), ic(u, g)); ust = u = donder(u, burun, kis(aci * k(4) * Math.min(1, 1.6 * boy(g)), -DON * dt, DON * dt));
      // Yatış, birazdan girilecek dönüşün sertliğinden bulunur ve ağırlığı olan bir cisim gibi gecikerek izler
      const y = capraz(u, burun), hedef = -kis(Math.atan(ic(bukum(i), y) * hiz * hiz * 1.05), -.88, .88), dd = Math.min(dt, .034); yatHiz += ((hedef - yat) * 22 - yatHiz * 8.6) * dd; yat += yatHiz * dd;
      const C = Math.cos(yat), Z = Math.sin(yat), e2 = ekle(y.map(x => x * C), u, Z), e3 = ekle(u.map(x => x * C), y, -Z), s = Math.sin(-yat * .16), c = Math.cos(yat * .16);
      return S.son = { p, M: [...ekle(burun.map(x => x * c), e2, s), ...ekle(e2.map(x => x * c), burun, -s), ...e3] };
    }
  };
  return S;
}
