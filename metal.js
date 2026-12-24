// Sıvı metal: uzaklık alanından üç boyutlu krom yazı ve logo çizer. Kütüphane kullanmaz.
export const SAKIN = matchMedia("(prefers-reduced-motion: reduce)").matches;
const CEK = /[?&]cek/.test(location.search);   // görüntü üretirken kareleri dışarıdan çizdirir

const ORTAK = `precision highp float; precision highp sampler2D; precision highp sampler2DArray;
uniform vec2 uBoy; uniform float uZaman, uPx; uniform int uSifir; uniform vec4 uDalga; uniform vec2 uDon; out vec4 renk;
#define rot(a) mat2(cos(a), -sin(a), sin(a), cos(a))
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float dalga(vec3 p) { if (uDalga.w <= 0.) return 0.; float r = length(p.xy - uDalga.xy); return .03 * uDalga.w * sin(r * 24. - (1. - uDalga.w) * 24.) * exp(-r * 2.4); }
float isik(vec3 d, vec3 y, vec2 b, float yum) { vec3 n = normalize(y), sag = normalize(cross(vec3(0., 1., 0.), n)), ust = cross(n, sag); float z = dot(d, n); vec2 q = vec2(dot(d, sag), dot(d, ust)) / max(z, .001) / b; return z > 0. ? smoothstep(1. + yum, 1. - yum, length(q)) : 0.; }
// Stüdyo: karanlık salon, yumuşak oval ışıklar; metalin üzerinde bunlar yansır
vec3 studyo(vec3 d, vec3 yan) {
  vec3 c = mix(vec3(.010, .014, .019), vec3(.095, .120, .145), smoothstep(-.35, .9, d.y));
  c += vec3(.16, .20, .24) * smoothstep(.22, .0, abs(d.y + .10 + .10 * sin(d.x * 3.))) * .6;
  c += vec3(1.9, 2.0, 2.1) * isik(d, vec3(.25, 1.4, .55), vec2(.72, .30), .35);
  c += yan * 1.9 * isik(d, vec3(1.5, .55, .35), vec2(.20, .75), .4);
  c += vec3(.75, .86, .96) * isik(d, vec3(-1.6, .35, .55), vec2(.15, .85), .45);
  c += vec3(1.1, 1.18, 1.25) * isik(d, vec3(-.7, .75, 1.2), vec2(.16, .10), .5);
  c += yan * isik(d, vec3(.75, -.55, 1.1), vec2(.55, .10), .6);
  c += vec3(.9, 1., 1.1) * isik(d, vec3(.9, .5, -1.4), vec2(.35, .22), .5);
  float on = smoothstep(.15, .95, d.z);
  c += vec3(.50, .55, .60) * on * smoothstep(-.42, .50, d.y + .22 * d.x) + yan * .12 * on;
  return c;
}`;

// Şekle özel kod: float harita(vec3 p), vec3 boya(vec3 p), vec3 yanIsik(); KAMERA, ONDE, ADIM, ADET, INCE tanımları
const ANA = `
void main() {
  vec2 q = (gl_FragCoord.xy - .5 * uBoy) * uPx; vec3 o = vec3(0., 0., KAMERA), d = normalize(vec3(q, 0.) - o);
  float t = (KAMERA - ONDE) / -d.z, son = (KAMERA + ONDE) / -d.z, m = 1e3; bool vur = false; vec3 p;
  for (int i = uSifir; i < ADET && t < son; i++) { p = o + d * t; float h = harita(p); m = min(m, h); if (h < .0012) { vur = true; break; } t += h * ADIM; }
  if (!vur) { float a = 1. - clamp(m / uPx * .8, 0., 1.); renk = vec4(vec3(.30, .36, .41) * a, a); return; }
  // İlk dört örnek yüzeyin yönünü, son dördü yansıma yolundaki gölgeyi verir
  vec3 n = vec3(0.), r = n, x; float g = 1., s = .03;
  for (int i = uSifir; i < 8; i++) {
    if (i == 4) { n = normalize(n); r = reflect(d, n); }
    vec3 k = .5773 * (2. * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.);
    x = i < 4 ? p + k * INCE : p + r * s; float h = harita(x);
    if (i < 4) n += k * h; else { g = min(g, .3 + h / s); s *= 2.; }
  }
  g = clamp(g, 0., 1.); float f = pow(1. - max(dot(-d, n), 0.), 4.); vec3 b = boya(p), yan = yanIsik();
  vec3 c = studyo(normalize(r + vec3(0., EGIM * satir(p.y), 0.) + .03 * sin(p.yzx * 7.)), yan) * mix(b, vec3(1.), f) * mix(.16, 1., g) + b * (.035 + .055 * max(n.y, 0.)) * g + mix(vec3(.16, .21, .25), yan * .3, .5) * f * .7;
  c = c / (1. + c * .28); c = pow(c, vec3(.4545)); c = mix(c, smoothstep(0., 1., c), .45);
  renk = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.);
}`;

const YAZI = `
#define KAMERA 7.
#define EGIM .85
#define ONDE .55
#define ADIM .8
#define ADET 56
#define INCE .006
uniform sampler2D uYazi; uniform float uSatir; uniform vec2 uKutu, uYer;
float satir(float y) { y -= uYer.y; return y - sign(y) * uSatir; }   // iki satırda ışık geçişi her satırda baştan başlar
uniform vec4 uDamla[4]; uniform vec3 uFare;
float harita(vec3 p) {
  vec3 g = p - vec3(uYer, 0.); g.xz *= rot(uDon.x); g.yz *= rot(uDon.y);
  vec2 v = g.xy - (uFare.xy - uYer); g.xy -= v * .20 * uFare.z * exp(-dot(v, v) * 7.);   // imlecin yakınındaki harf ona doğru şişer
  float d = textureLod(uYazi, clamp(g.xy / uKutu * .5 + .5, .002, .998), 0.).r + length(max(abs(g.xy) - uKutu, 0.));
  float ic = clamp(-d / .085, 0., 1.), kalin = .05 + .095 * ic * (2. - ic);
  vec2 w = vec2(d + .022, (abs(g.z) - kalin + .022) * .72); float s = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .022;
  for (int i = uSifir; i < 4; i++) s = smin(s, length(p - uDamla[i].xyz) - uDamla[i].w, .13);
  return s + dalga(p);
}
vec3 boya(vec3 p) { return vec3(.86, .92, .96); }
vec3 yanIsik() { return vec3(.80, .89, .96); }`;

const LOGO = `
#define KAMERA 6.
#define EGIM .28
#define ONDE 1.05
#define ADIM .78
#define ADET 72
#define INCE .007
uniform sampler2DArray uLogo; uniform int uA, uB; uniform float uGecis, uDuz, uKat; uniform vec3 uTaban, uIsaret, uYan;
float gB, gI; vec3 gP;
float satir(float y) { return y; }
float harita(vec3 p) {
  float e = sin(uGecis * 3.14159); vec3 q = p + e * .10 * vec3(sin(p.y * 5. + uZaman * 3.), sin(p.x * 4. - uZaman * 2.), sin(p.y * 4. + p.x * 3.));
  q.yz *= rot(uDon.y); q.xz *= rot(uDon.x); gP = q;
  vec2 uv = clamp(q.xy / 1.9 + .5, .004, .996), s = textureLod(uLogo, vec3(uv, float(uA)), 0.).rg;
  if (uA != uB) s = mix(s, textureLod(uLogo, vec3(uv, float(uB)), 0.).rg, smoothstep(0., 1., uGecis));
  s += length(max(abs(q.xy) - .94, 0.));
  // Taban plaka ve üstünde kabartma işaret; uDuz = 1 iken ikisi yan yana (Python'un iki yılanı)
  float az = abs(q.z), ib = clamp(-s.x / .20, 0., 1.), ii = clamp(-s.y / .11, 0., 1.);
  float kb = mix(.085, .11, uDuz) + mix(.045, .13, uDuz) * ib * (2. - ib) + uKat * (.05 - .09 * abs(q.x)), ki = mix(kb, .11, uDuz) + mix(.10, .13, uDuz) * ii * (2. - ii);
  vec2 w = vec2(s.x + .035, (az - kb + .035) * .72); gB = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .035;
  w = vec2(s.y + .022, (az - ki + .022) * .72); gI = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .022;
  float d = min(gB, gI); if (e > .001) d = smin(d, length(p) - .50 * e, .35 * e + .01);
  return d + dalga(p);
}
vec3 boya(vec3 p) { harita(p); return mix(uTaban * (1. + .45 * uKat * smoothstep(-.012, .012, gP.x)), uIsaret, smoothstep(.012, -.004, gI - gB)); }
vec3 yanIsik() { return uYan; }`;

// Bir tuvali çalıştırır: görünmezken durur, bilgisayar yetişemezse çözünürlüğü düşürür
function sahne(c, sekil, { adlar, dikey, kur, kare }) {
  const gl = c.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance", preserveDrawingBuffer: CEK });
  if (!gl) return null;
  const paralel = gl.getExtension("KHR_parallel_shader_compile"), pr = gl.createProgram(), U = {}; let hazir = false, bozuk = false;
  gl.getExtension("OES_texture_float_linear");
  for (const [tur, k] of [[gl.VERTEX_SHADER, "void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, (ORTAK + sekil + ANA).replace(/\/\/.*$/gm, "")]]) { const s = gl.createShader(tur); gl.shaderSource(s, "#version 300 es\n" + k); gl.compileShader(s); gl.attachShader(pr, s); }
  gl.linkProgram(pr);
  const S = { gl, c, U, t: 0, veri: false, kalite: Math.min(devicePixelRatio || 1, 1.5), px: 1, dalga: [0, 0, 0, 0], don: [0, 0] };
  const bekle = () => { if (hazir || bozuk) return hazir; if (!CEK && !SAKIN && paralel && !gl.getProgramParameter(pr, paralel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { bozuk = true; document.documentElement.classList.add("metalsiz"); console.warn(gl.getProgramInfoLog(pr), gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s)).join()); return false; }
    gl.useProgram(pr); for (const k of ["uBoy", "uZaman", "uPx", "uSifir", "uDalga", "uDon", ...adlar]) U[k] = gl.getUniformLocation(pr, k); return hazir = true; };
  S.boyutla = () => { const k = c.getBoundingClientRect(); S.en = k.width; S.yuk = k.height; c.width = Math.max(2, Math.round(k.width * S.kalite)); c.height = Math.max(2, Math.round(k.height * S.kalite)); gl.viewport(0, 0, c.width, c.height); S.px = dikey(S) / k.height; S.yerlesti?.(); };
  S.ciz = () => { if (!S.veri || !bekle()) return false; gl.uniform2f(U.uBoy, c.width, c.height); gl.uniform1f(U.uPx, S.px / S.kalite * (S.en ? S.en * S.kalite / c.width : 1)); gl.uniform1f(U.uZaman, S.t); gl.uniform1i(U.uSifir, 0); gl.uniform4f(U.uDalga, ...S.dalga); gl.uniform2f(U.uDon, ...S.don); kur(S); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!c.dataset.hazir) c.dataset.hazir = "1"; return true; };
  // Ekrandaki nokta (piksel) sahnede nereye düşer
  S.yer = e => { const k = c.getBoundingClientRect(); return [(e.clientX - k.left - k.width / 2) * S.px, (k.top + k.height / 2 - e.clientY) * S.px]; };
  S.vur = (x, y) => { S.dalga = [x, y, 0, 1]; if (SAKIN) S.dalga[3] = 0; };
  let gorunur = false, donuyor = false, once = 0, yavas = 0, say = 0;
  const tur = z => { if (!gorunur) { donuyor = false; return; } const g = z - once, dt = Math.min(.05, Math.max(0, g / 1000)); once = z; S.t += dt; if (S.dalga[3] > 0) S.dalga[3] = Math.max(0, S.dalga[3] - dt / 1.5);
    say++; if (g > 21 && g < 400) yavas++; if (say > 40) { if (yavas > 22 && S.kalite > .5) { S.kalite = Math.max(.5, S.kalite * .8); S.boyutla(); } say = yavas = 0; }
    kare(S, dt); S.ciz(); requestAnimationFrame(tur); };
  S.uyan = () => { if (SAKIN || CEK) { S.ciz(); return; } if (gorunur && !donuyor) { donuyor = true; requestAnimationFrame(z => { once = z; tur(z); }); } };
  S.adim = (dt, ciz = true) => { S.t += dt; if (S.dalga[3] > 0) S.dalga[3] = Math.max(0, S.dalga[3] - dt / 1.5); kare(S, dt); if (ciz) S.ciz(); };   // kareyi dışarıdan ilerletmek için
  S.boyutla(); new ResizeObserver(() => { const k = c.getBoundingClientRect(); if (Math.abs(k.width - S.en) > .5 || Math.abs(k.height - S.yuk) > .5) { S.boyutla(); S.ciz(); } }).observe(c);
  new IntersectionObserver(l => { gorunur = l.at(-1).isIntersecting; S.uyan(); }, { rootMargin: "80px" }).observe(c);
  return S;
}

// Siyah beyaz çizimden uzaklık alanı (Felzenszwalb ve Huttenlocher'in doğrusal yöntemi)
function uzaklik(dolu, W, H) {
  const N = Math.max(W, H), v = new Int32Array(N), z = new Float64Array(N + 1), f = new Float64Array(N);
  const tara = (g, n) => { let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (g[q] - g[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; f[q] = g[r] + (q - r) * (q - r); } };
  const alan = ic => { const a = new Float64Array(W * H), s = new Float64Array(N); for (let i = 0; i < a.length; i++) { const k = ic ? dolu[i] : 1 - dolu[i]; a[i] = k >= 1 ? 0 : k <= 0 ? 1e9 : Math.max(0, .5 - k) ** 2; } for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) s[y] = a[y * W + x]; tara(s, H); for (let y = 0; y < H; y++) a[y * W + x] = f[y]; } for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) s[x] = a[y * W + x]; tara(s, W); for (let x = 0; x < W; x++) a[y * W + x] = Math.sqrt(f[x]); } return a; };
  const d = alan(1), i = alan(0); for (let k = 0; k < d.length; k++) d[k] -= i[k]; return d;
}
// Yazıyı uzaklık alanına çevirir. Büyük harf yüksekliği 1 birimdir.
const HARF = 128, PAY = 44, KAT = 1, BOSLUK = .19;
function yaziAlani(satirlar) {
  const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), font = `${HARF / .73}px Anton, Impact, sans-serif`;
  x.font = font; const o = x.measureText("H"), cap = o.actualBoundingBoxAscent, ol = HARF / cap, bos = BOSLUK * cap, soz = satirlar.map(s => s.split(/\s+/)), gen = s => s.reduce((t, k) => t + x.measureText(k).width, bos * (s.length - 1)), en = Math.max(...soz.map(gen)) * ol, ara = HARF * 1.26;
  c.width = Math.ceil((en + PAY * 2) / KAT) * KAT; c.height = Math.ceil((HARF * 1.16 + ara * (satirlar.length - 1) + PAY * 2) / KAT) * KAT;
  x.font = font; x.fillStyle = "#fff"; x.setTransform(ol, 0, 0, ol, 0, 0);
  soz.forEach((s, i) => { let sol = c.width / 2 / ol - gen(s) / 2; for (const k of s) { x.fillText(k, sol, (PAY + HARF * 1.08 + ara * i) / ol); sol += x.measureText(k).width + bos; } });
  const W = c.width, H = c.height, r = x.getImageData(0, 0, W, H).data, dolu = new Float32Array(W * H); for (let i = 0; i < dolu.length; i++) dolu[i] = r[i * 4 + 3] / 255;
  const d = uzaklik(dolu, W, H), w = W / KAT, h = H / KAT, a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let t = 0; for (let n = 0; n < KAT; n++) for (let m = 0; m < KAT; m++) t += d[(j * KAT + n) * W + i * KAT + m]; a[(h - 1 - j) * w + i] = t / (KAT * KAT) / HARF; }
  // Gauss yumuşatma: metal, köşelerde sıvı gibi yuvarlanır
  const cek = [...Array(8)].map((_, k) => Math.exp(-k * k / 12.5)), top = cek[0] + 2 * cek.slice(1).reduce((x, y) => x + y);
  for (const [kay, sav, adim] of [[a, b, 1], [b, a, w]]) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = j * w + i, s = adim === 1 ? i : j, son = (adim === 1 ? w : h) - 1; let v = kay[n] * cek[0]; for (let k = 1; k < 8; k++) v += (kay[n - Math.min(k, s) * adim] + kay[n + Math.min(k, son - s) * adim]) * cek[k]; sav[n] = v / top; }
  return { a, w, h, satir: satirlar.length, kutu: [W / HARF / 2, H / HARF / 2] };
}

export function yazi(c, { satirlar, doluluk = .94, hiza = 0 }) {
  let alan = null;
  const D = { fare: [0, 0], guc: 0, dokundu: -99, damla: [.115, .085, .062, .045].map((r, i) => ({ x: -.3 * i, y: -.82, vx: 0, vy: 0, r })), otomatik: true };
  const S = sahne(c, YAZI, { adlar: ["uYazi", "uSatir", "uKutu", "uYer", "uDamla[0]", "uFare"],
    dikey: S => { if (!alan) return 3; const g = alan.kutu[0] * 2 - PAY * 1.2 / HARF, y = alan.kutu[1] * 2 - PAY * .8 / HARF; return Math.max(y / .78, g / doluluk * S.yuk / S.en); },
    kur: S => { const { gl, U } = S; gl.uniform2f(U.uKutu, ...alan.kutu); gl.uniform1f(U.uSatir, alan.satir > 1 ? .63 : 0); gl.uniform2f(U.uYer, 0, S.yerY || 0); gl.uniform3f(U.uFare, ...D.fare, D.guc); gl.uniform4fv(U["uDamla[0]"], D.damla.flatMap(p => [p.x, p.y, .15 + p.r * .8, p.r])); },
    kare: (S, dt) => {
      const bos = S.t - D.dokundu > 2.6, gx = alan ? alan.kutu[0] - .3 : 2; let hx = D.fare[0], hy = D.fare[1];
      // Kimse dokunmazken damlalar harflerin altından süzülür
      if (bos) { hx = gx * Math.sin(S.t * .42) * .92; hy = (S.yerY || 0) - (alan ? alan.kutu[1] - .10 : .82) + .04 * Math.sin(S.t * .97 + 1); }
      D.guc += ((bos ? 0 : 1) - D.guc) * (1 - Math.exp(-dt * 5));
      D.damla.forEach((p, i) => { const h = i ? D.damla[i - 1] : { x: hx, y: hy }, k = i ? 38 - i * 7 : bos ? 14 : 60, s = i ? 7.5 : 11; const uz = i ? .16 : 0, dx = h.x - p.x, dy = h.y - p.y, u = Math.hypot(dx, dy) || 1, q = Math.max(0, u - uz) / u; p.vx += (dx * q * k - p.vx * s) * dt; p.vy += (dy * q * k - p.vy * s) * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
      const f = bos ? [hx * .5, 0] : D.fare; S.don = [S.don[0] + (-f[0] / gx * .10 - S.don[0]) * (1 - Math.exp(-dt * 4)), S.don[1] + ((f[1] - (S.yerY || 0)) * .10 - S.don[1]) * (1 - Math.exp(-dt * 4))];
    } });
  if (!S) return null;
  const doku = S.gl.createTexture();
  S.D = D; S.hiza = hiza;
  S.yaz = async l => { try { await document.fonts.load("40px Anton", l.join("") + "ğİ"); } catch { } alan = yaziAlani(l); const gl = S.gl; gl.bindTexture(gl.TEXTURE_2D, doku); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, alan.w, alan.h, 0, gl.RED, gl.FLOAT, alan.a); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); S.veri = true; S.boyutla(); S.uyan(); S.ciz(); };
  const oyna = e => { D.fare = S.yer(e); D.dokundu = S.t; };
  S.dinle = kap => { kap.addEventListener("pointermove", oyna, { passive: true }); kap.addEventListener("pointerdown", e => { oyna(e); S.vur(...D.fare); D.damla.forEach((p, i) => { const a = i * 2.1 + S.t; p.vx += Math.cos(a) * 5; p.vy += Math.sin(a) * 5; }); }, { passive: true }); return S; };
  S.ilk = S.yaz(satirlar);
  return S;
}

export const DILLER = [
  { ad: "Python", taban: [.14, .42, .90], isaret: [1, .77, .12], yan: [.42, .68, 1], duz: 1, kat: 0 },
  { ad: "JavaScript", taban: [1, .80, .05], isaret: [.88, .93, .97], yan: [1, .84, .40], duz: 0, kat: 0 },
  { ad: "HTML", taban: [.96, .27, .08], isaret: [.88, .93, .97], yan: [1, .58, .36], duz: 0, kat: 1 },
  { ad: "CSS", taban: [.36, .19, .74], isaret: [.88, .93, .97], yan: [.70, .55, 1], duz: 0, kat: 0 },
  { ad: "SQLite", taban: [.03, .33, .62], isaret: [.55, .84, .98], yan: [.40, .78, 1], duz: 0, kat: 0 },
];
// logolar.bin: 16 bitlik uzaklıklar, satır içi farkla ve gzip'le sıkıştırılmış; önce R, sonra G düzlemi
async function logoOku(N) {
  const r = await fetch(new URL("logolar.bin", import.meta.url)), b = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), k = new Int16Array(b), L = DILLER.length, a = new Float32Array(N * N * 2 * L);
  for (let l = 0, i = 0; l < L; l++) for (let d = 0; d < 2; d++) for (let y = 0; y < N; y++) { let s = 0; for (let x = 0; x < N; x++) { s += k[i++]; a[(l * N * N + y * N + x) * 2 + d] = s / 8192; } }
  return a;
}
export function logo(c, { boy = 2.5, ilk = 0 } = {}) {
  const N = 192, D = { a: ilk, b: ilk, g: 1, sonraki: null, aci: [-.35, .10], hiz: [0, 0], tut: null, sonTut: -99 }, ara = (x, y, e) => x.map((v, i) => v + (y[i] - v) * e);
  const S = sahne(c, LOGO, { adlar: ["uLogo", "uA", "uB", "uGecis", "uDuz", "uKat", "uTaban", "uIsaret", "uYan"], dikey: S => boy * Math.max(1, S.yuk / S.en),
    kur: S => { const { gl, U } = S, x = DILLER[D.a], y = DILLER[D.b], e = D.g * D.g * (3 - 2 * D.g); gl.uniform1i(U.uA, D.g < 1 ? D.a : D.b); gl.uniform1i(U.uB, D.b); gl.uniform1f(U.uGecis, D.g < 1 ? D.g : 0); gl.uniform1f(U.uDuz, x.duz + (y.duz - x.duz) * e); gl.uniform1f(U.uKat, x.kat + (y.kat - x.kat) * e); gl.uniform3f(U.uTaban, ...ara(x.taban, y.taban, e)); gl.uniform3f(U.uIsaret, ...ara(x.isaret, y.isaret, e)); gl.uniform3f(U.uYan, ...ara(x.yan, y.yan, e)); },
    kare: (S, dt) => {
      if (D.g < 1) D.g = Math.min(1, D.g + dt / (D.sonraki === null ? .85 : .3)); if (D.g === 1 && D.sonraki !== null) { D.a = D.b; D.b = D.sonraki; D.sonraki = null; D.g = D.a === D.b ? 1 : 0; }
      if (!D.tut) { D.aci[0] += D.hiz[0] * dt; D.aci[1] += D.hiz[1] * dt; const s = Math.exp(-dt * 1.7); D.hiz[0] *= s; D.hiz[1] *= s;
        // Bırakılınca döner, durunca en yakın ön yüze gelip hafifçe salınır
        if (S.t - D.sonTut > .5) { const tam = Math.round(D.aci[0] / Math.PI / 2) * Math.PI * 2, k = 1 - Math.exp(-dt * 1.8); D.aci[0] += (tam + .42 * Math.sin(S.t * .6) - D.aci[0]) * k; D.aci[1] += (.10 + .10 * Math.sin(S.t * .83) - D.aci[1]) * k; } }
      S.don = [...D.aci];
    } });
  if (!S) return null;
  const gl = S.gl; S.D = D;
  S.ilk = logoOku(N).then(a => { gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RG16F, N, N, DILLER.length, 0, gl.RG, gl.FLOAT, a); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); S.don = [...D.aci]; S.veri = true; S.uyan(); S.ciz(); });
  S.gec = i => { if (SAKIN) { D.a = D.b = i; D.g = 1; S.ciz(); } else if (D.g < 1) D.sonraki = i; else if (i !== D.b) { D.a = D.b; D.b = i; D.g = 0; } };
  S.cevir = (x, y) => { D.hiz = [x, y]; D.sonTut = S.t; if (SAKIN) { D.aci[0] += x * .15; D.aci[1] += y * .15; S.don = [...D.aci]; S.ciz(); } };
  c.addEventListener("pointerdown", e => { c.setPointerCapture(e.pointerId); D.tut = [e.clientX, e.clientY, performance.now()]; D.hiz = [0, 0]; S.vur(...S.yer(e)); });
  c.addEventListener("pointermove", e => { if (!D.tut) return; const z = performance.now(), dx = e.clientX - D.tut[0], dy = e.clientY - D.tut[1], dt = Math.max(8, z - D.tut[2]) / 1000; D.aci[0] -= dx * .009; D.aci[1] = Math.max(-1.1, Math.min(1.1, D.aci[1] - dy * .007)); D.hiz = [-dx * .009 / dt * .6 + D.hiz[0] * .4, -dy * .007 / dt * .3]; D.tut = [e.clientX, e.clientY, z]; D.sonTut = S.t; if (SAKIN) { S.don = [...D.aci]; S.ciz(); } });
  for (const o of ["pointerup", "pointercancel"]) c.addEventListener(o, () => { D.tut = null; D.sonTut = S.t; });
  return S;
}
