// Sıvı metal: uzaklık alanından üç boyutlu krom yazı ve logo çizer. Kütüphane kullanmaz.
export const SAKIN = matchMedia("(prefers-reduced-motion: reduce)").matches;
const CEK = /[?&]cek/.test(location.search);   // görüntü üretirken kareleri dışarıdan çizdirir

const ORTAK = `precision highp float; precision highp sampler2D; precision highp sampler2DArray;
uniform vec2 uBoy; uniform float uZaman, uPx; uniform int uSifir; float gAra = 1.; uniform vec4 uDalga; uniform vec2 uDon; out vec4 renk;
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
  gAra = 0.;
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
uniform sampler2DArray uLogo; uniform int uA, uB, uTur; uniform float uGecis; uniform vec2 uDuz, uKat;
float gB, gI, gK; vec3 gP;
float satir(float y) { return y; }
float yum(float x) { return smoothstep(0., 1., x); }
float harita(vec3 p) {
  float g = uGecis, m = 0., sin1 = 0., boy = 1., ek = 1e3, k = .02, kes = -1e3, dar = 1e3, hiz = 1.; vec3 q = p;
  if (uTur == 3 && g > 0.) {   // eriyip birikintiye çöker, yenisi içinden yükselir
    float h = g < .5 ? yum(g * 2.) : yum(2. - g * 2.), z = p.y + .98; m = step(.5, g); sin1 = sin(g * 3.14159);
    q.x += .16 * h * sin(p.y * 4. + uZaman * 5.) * smoothstep(1.2, -.9, p.y); q.x *= 1. - .30 * h * smoothstep(.2, -.95, p.y); q.y += 2.02 * h; kes = -z;
    ek = (length(vec3(p.x, z * (5.5 - 2.5 * sin1), p.z * 1.35)) - 1.02 * smoothstep(0., .45, sin1)) * .24; k = .22; hiz = .8;
  }
  q.yz *= rot(uDon.y); q.xz *= rot(uDon.x);
  if (g > 0. && uTur == 0) {   // yılan gibi burgu: dönüş aşağıdan yukarı ilerler
    float s = clamp(g * 1.9 - .9 * (q.y * .5 + .5), 0., 1.); m = step(.5, s); q.xz *= rot(9.42478 * yum(s) - 9.42478 * m); hiz = .55;
  } else if (g > 0. && uTur == 1) {   // cıva topuna toplanır, sıçrayıp yeni şekle patlar
    float e = sin(g * 3.14159); m = yum(g * 2. - .5); sin1 = e; vec3 u = q + e * .13 * vec3(sin(q.y * 6. + uZaman * 4.), sin(q.x * 5. - uZaman * 3.), sin(q.y * 5. + q.x * 4.)); boy = 1. - .80 * smoothstep(0., .85, e); q = u / boy;
    ek = length(p) - .56 * e * e; for (int i = uSifir; i < 5; i++) { float a = float(i) * 1.2566 + 1.1, r = 1.5 * yum(g * 1.7 - .55) ; ek = smin(ek, length(p - vec3(cos(a) * r, sin(a) * r * .8, .25 * sin(a * 3.))) - .15 * sin(clamp(g * 1.5 - .4, 0., 1.) * 3.14159), .22); } k = .34 * e + .01; hiz = .85;
  } else if (g > 0. && uTur == 2) {   // para gibi tek takla
    float s = yum(g); m = step(.5, s); q.xz *= rot(-3.14159 * (s - m)); q /= boy = 1. - .16 * sin(g * 3.14159);
  } else if (g > 0. && uTur == 4) {   // dikey dilimler sırayla döner
    float n = clamp(floor((q.x + .98) / .28), 0., 6.), o = -.84 + n * .28, s = yum(clamp(g * 2.1 - n * .183, 0., 1.)); m = step(.5, s); float x = q.x - o; dar = .15 - abs(x);
    vec2 w = vec2(x, q.z) * rot(3.14159 * (s - m)); kes = max(kes, abs(w.x) - .137 - .02 * step(s, .001) - .02 * step(.999, s)); q = vec3(w.x + o, q.y, w.y);
  }
  gP = q; gK = mix(uKat.x, uKat.y, m); float duz = mix(uDuz.x, uDuz.y, m);
  vec2 uv = clamp(q.xy / 1.9 + .5, .004, .996), s = textureLod(uLogo, vec3(uv, float(m < .999 ? uA : uB)), 0.).rg;
  if (m > .001 && m < .999) s = mix(s, textureLod(uLogo, vec3(uv, float(uB)), 0.).rg, m);
  s += length(max(abs(q.xy) - .94, 0.));
  // Taban plaka ve üstünde kabartma işaret; duz = 1 iken ikisi yan yana (Python'un iki yılanı)
  float az = abs(q.z), ib = clamp(-s.x / .20, 0., 1.), ii = clamp(-s.y / .11, 0., 1.);
  float kb = mix(.085, .11, duz) + mix(.045, .13, duz) * ib * (2. - ib) + gK * (.05 - .09 * abs(q.x)), ki = mix(kb, .11, duz) + mix(.10, .13, duz) * ii * (2. - ii);
  vec2 w = vec2(s.x + .035, (az - kb + .035) * .72); gB = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .035;
  w = vec2(s.y + .022, (az - ki + .022) * .72); gI = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .022;
  float d = max(min(gB, gI) * boy, kes); if (ek < 900.) d = smin(d, ek, k); d *= hiz;
  if (dar < 900. && gAra > 0.) d = min(d, max(dar, .012) + .010);   // ışın komşu dilime geçmeden durup yeniden ölçer
  return d + dalga(p);
}
vec3 boya(vec3 p) { harita(p); return mix(vec3(.175, .20, .225) * (1. + .75 * gK * smoothstep(-.012, .012, gP.x)), vec3(.93, .97, 1.), smoothstep(.012, -.004, gI - gB)); }
vec3 yanIsik() { return vec3(.80, .89, .96); }`;

// Bir tuvali çalıştırır: görünmezken durur, bilgisayar yetişemezse çözünürlüğü düşürür
function sahne(c, sekil, { adlar, dikey, kur, kare, ana = ANA }) {
  const gl = c.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance", preserveDrawingBuffer: CEK });
  if (!gl) return null;
  const paralel = gl.getExtension("KHR_parallel_shader_compile"), pr = gl.createProgram(), U = {}; let hazir = false, bozuk = false;
  gl.getExtension("OES_texture_float_linear");
  for (const [tur, k] of [[gl.VERTEX_SHADER, "void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, (ORTAK + sekil + ana).replace(/\/\/.*$/gm, "")]]) { const s = gl.createShader(tur); gl.shaderSource(s, "#version 300 es\n" + k); gl.compileShader(s); gl.attachShader(pr, s); }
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
  const tur = z => { if (!gorunur || S.durdu) { donuyor = false; return; } const g = z - once, dt = Math.min(.05, Math.max(0, g / 1000)); once = z; S.t += dt; if (S.dalga[3] > 0) S.dalga[3] = Math.max(0, S.dalga[3] - dt / 1.5);
    say++; if (g > 21 && g < 400) yavas++; if (say > 40) { if (yavas > 22 && S.kalite > .5) { S.kalite = Math.max(.5, S.kalite * .8); S.boyutla(); } say = yavas = 0; }
    kare(S, dt); S.ciz(); requestAnimationFrame(tur); };
  S.uyan = () => { if (SAKIN || CEK) { S.ciz(); return; } if (gorunur && !donuyor && !S.durdu) { donuyor = true; requestAnimationFrame(z => { once = z; tur(z); }); } };
  S.dur = v => { S.durdu = v; if (!v) S.uyan(); };
  S.adim = (dt, ciz = true) => { S.t += dt; if (S.dalga[3] > 0) S.dalga[3] = Math.max(0, S.dalga[3] - dt / 1.5); kare(S, dt); if (ciz) S.ciz(); };   // kareyi dışarıdan ilerletmek için
  S.boyutla(); new ResizeObserver(() => { const k = c.getBoundingClientRect(); if (Math.abs(k.width - S.en) > .5 || Math.abs(k.height - S.yuk) > .5) { S.boyutla(); S.ciz(); } }).observe(c);
  new IntersectionObserver(l => { gorunur = l.at(-1).isIntersecting; S.uyan(); }, { rootMargin: "80px" }).observe(c);
  return S;
}

// Sıvı ayna: krom çerçeveli bir göl, içinde projenin görüntüsü. Proje değişince damlalara ayrılır, yeni yerinde toplanır.
const AYNA = `
uniform sampler2D uRes; uniform vec4 uKutu, uResK; uniform float uKose, uOran, uSerit, uCalk; uniform vec3 uDamla[10];
float alan(vec2 p) {
  float d = 1e3;
  if (min(uKutu.z, uKutu.w) > .001) { vec2 q = abs(p - uKutu.xy) - uKutu.zw + uKose; d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uKose + uCalk * (sin(p.y * 8. + uZaman * 3.1) + sin(p.x * 7. - uZaman * 2.7) + .6 * sin(p.x * 13. + p.y * 11. + uZaman * 4.)); }
  for (int i = uSifir; i < 10; i++) d = smin(d, length(p - uDamla[i].xy) - uDamla[i].z, .15);
  return d;
}`, AYNA_ANA = `
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uBoy) * uPx; float d = alan(p); if (d > uPx) { renk = vec4(0.); return; }
  vec2 g = vec2(alan(p + vec2(.003, 0.)), alan(p + vec2(0., .003))) - d; g /= max(length(g), 1e-5);
  float ic = -d, a = clamp(ic / uSerit, 0., 1.) * 3.14159; vec3 n = normalize(vec3(g * cos(a), sin(a) + .05)), yan = vec3(.80, .89, .96);
  vec3 c = studyo(normalize(reflect(normalize(vec3(p * .22, -1.)), n) + .04 * sin(vec3(p.yx * 6., 1.) + uZaman * .6)), yan) * vec3(.86, .92, .96) + vec3(.03, .04, .05);
  c = c / (1. + c * .28); c = pow(c, vec3(.4545)); c = mix(c, smoothstep(0., 1., c), .45);
  // Çerçevenin içinde görüntü; kenarda mercek gibi bükülür
  float s = ic - uSerit; vec2 u = (p - g * .022 * exp(-max(s, 0.) / .022) - uResK.xy) / uResK.zw; float o = uResK.z / uResK.w; u *= o > uOran ? vec2(1., uOran / o) : vec2(o / uOran, 1.);
  vec3 r = texture(uRes, clamp(u * .5 + .5, 0., 1.)).rgb * mix(.5, 1., smoothstep(0., .022, s));
  renk = vec4(mix(c, r, smoothstep(-uPx, uPx, s)), 1.) * clamp(.5 - d / uPx, 0., 1.);
}`;
const yum = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// yuva(i): görüntünün ekrandaki yeri, isim(i): adın yeri; ikisi de tuvale göre piksel
export function ayna(c, { resimler, yuva, isim }) {
  const D = { su: 0, iste: 0, t: 1, ac: 0, acik: 0, bitti: null, fare: null, damla: [.050, .038, .028, .020, .045, .030, .040, .024, .036, .028].map((r, i) => ({ r, x: 0, y: 0, vx: 0, vy: 0, b: r })) }, doku = [], oran = [];
  const cevir = (S, x, y) => [(x - S.en / 2) * S.px, (S.yuk / 2 - y) * S.px], yer = (S, i) => { const k = yuva(i), [x, y] = cevir(S, k.x + k.en / 2, k.y + k.boy / 2); return [x, y, k.en / 2 * S.px, k.boy / 2 * S.px]; };
  const varlik = () => { const t = D.t; if (t >= 1) return 1; if (t < .42) return 1 - (t / .42) ** 2; const u = (t - .42) / .58 - 1; return 1 + 2.1 * u ** 3 + 1.1 * u ** 2; };
  const cevre = ([x, y, a, b], u) => { u = ((u % 1) + 1) % 1 * (a + b) * 4; if (u < 2 * a) return [x - a + u, y + b]; u -= 2 * a; if (u < 2 * b) return [x + a, y + b - u]; u -= 2 * b; if (u < 2 * a) return [x + a - u, y - b]; return [x - a, y - b + u - 2 * a]; };
  const S = sahne(c, AYNA, { ana: AYNA_ANA, adlar: ["uRes", "uKutu", "uResK", "uKose", "uOran", "uSerit", "uCalk", "uDamla[0]"], dikey: () => 2,
    kur: S => { const { gl, U } = S, Y = yer(S, D.su), v = varlik(), e = yum(D.ac), en = S.en / S.yuk, k = [Y[0], Y[1], Y[2] * v, Y[3] * v], tam = [0, 0, en + .16, 1.16], K = k.map((x, i) => x + (tam[i] - x) * e), R = Y.map((x, i) => (i > 1 ? x - .026 : x) + ([0, 0, en, 1][i] - x) * e), gec = D.t < 1 ? Math.sin(D.t * Math.PI) : 0;
      gl.bindTexture(gl.TEXTURE_2D, doku[D.su] || doku.find(Boolean)); gl.uniform4f(U.uKutu, ...K); gl.uniform4f(U.uResK, ...R); gl.uniform1f(U.uKose, Math.max(.001, Math.min(.07 + .3 * gec, K[2], K[3]))); gl.uniform1f(U.uOran, oran[D.su] || 1.78); gl.uniform1f(U.uSerit, .034 + .02 * gec); gl.uniform1f(U.uCalk, .0012 + .016 * gec + .010 * Math.sin(D.ac * Math.PI)); gl.uniform3fv(U["uDamla[0]"], D.damla.flatMap(p => [p.x, p.y, p.b])); },
    kare: (S, dt) => {
      const o = D.t; if (D.t < 1) D.t = Math.min(1, D.t + dt / 1.05); if (o < .42 && D.t >= .42) D.su = D.iste; if (D.t === 1 && D.su !== D.iste) D.t = 0;
      if (D.ac !== D.acik && (D.t === 1 || !D.acik)) { D.ac = D.acik ? Math.min(1, D.ac + dt / .62) : Math.max(0, D.ac - dt / .55); if (D.ac === D.acik) { D.bitti?.(); D.bitti = null; } }
      const Y = yer(S, D.su), gec = D.t < 1 ? Math.sin(D.t * Math.PI) : 0, ad = D.t < .5 ? cevir(S, ...isim(D.iste)) : null;
      D.damla.forEach((p, i) => { let h, k = 34, s = 8.5;
        if (ad) { const a = i * 2.4 + S.t * 2; h = [ad[0] + Math.cos(a) * (.05 + .035 * i), ad[1] + Math.sin(a) * .09]; k = 62 - i * 3; s = 7.5; }
        else if (i < 4 && D.fare) { const q = i ? D.damla[i - 1] : { x: D.fare[0], y: D.fare[1] }, dx = q.x - p.x, dy = q.y - p.y, u = Math.hypot(dx, dy) || 1, g = Math.max(0, u - (i ? .07 : 0)) / u; h = [p.x + dx * g, p.y + dy * g]; k = i ? 60 - i * 8 : 90; s = 12; }
        else h = cevre(Y, i * .1 + .13 * Math.sin(i * 5) + S.t * (i % 2 ? .021 : -.016));
        p.vx += ((h[0] - p.x) * k - p.vx * s) * dt; p.vy += ((h[1] - p.y) * k - p.vy * s) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.b = p.r * (1 + .12 * Math.sin(S.t * 1.3 + i)) + .085 * gec * (.6 + .4 * Math.sin(i * 3)); });
    } });
  if (!S) return null;
  const gl = S.gl, yerles = () => { const Y = yer(S, D.su); D.damla.forEach((p, i) => { [p.x, p.y] = cevre(Y, i * .1); }); };
  const yukle = async (i, adres) => { const b = await createImageBitmap(await (await fetch(adres)).blob(), { imageOrientation: "flipY" }), x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (doku[i]) gl.deleteTexture(doku[i]); doku[i] = x; oran[i] = b.width / b.height; b.close(); if (!S.veri) { S.veri = true; yerles(); } S.uyan(); if (SAKIN || S.durdu) S.ciz(); };
  S.D = D; S.resim = l => Promise.all(l.map((a, i) => yukle(i, a))); S.ilk = S.resim(resimler);
  S.sec = i => { if (i === D.iste) return; D.iste = i; if (SAKIN) { D.su = i; yerles(); S.ciz(); } else if (D.t >= .42) D.t = .42 * Math.sqrt(Math.max(0, 1 - Math.min(1, varlik()))); };
  S.ac = v => new Promise(ok => { D.bitti?.(); D.acik = v ? 1 : 0; if (SAKIN || D.ac === D.acik) { D.ac = D.acik; S.ciz(); ok(); } else { D.bitti = ok; S.uyan(); } });
  S.fare = e => { D.fare = e && S.yer(e); };
  S.icinde = e => { const [x, y] = S.yer(e), Y = yer(S, D.su); return Math.abs(x - Y[0]) < Y[2] && Math.abs(y - Y[1]) < Y[3]; };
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

export const DILLER = [{ ad: "Python", duz: 1, kat: 0 }, { ad: "JavaScript", duz: 0, kat: 0 }, { ad: "HTML", duz: 0, kat: 1 }, { ad: "CSS", duz: 0, kat: 0 }, { ad: "SQLite", duz: 0, kat: 0 }];
// Her logo sahneye kendi geçişiyle gelir: 0 burgu, 1 cıva topu, 2 takla, 3 erime, 4 dilimler
const GELIS = [0, 1, 2, 4, 3], SURE = [1.5, 1.25, 1.05, 1.7, 1.5];
// logolar.bin: 16 bitlik uzaklıklar, satır içi farkla ve gzip'le sıkıştırılmış; önce R, sonra G düzlemi
async function logoOku(N) {
  const r = await fetch(new URL("logolar.bin", import.meta.url)), b = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), k = new Int16Array(b), L = DILLER.length, a = new Float32Array(N * N * 2 * L);
  for (let l = 0, i = 0; l < L; l++) for (let d = 0; d < 2; d++) for (let y = 0; y < N; y++) { let s = 0; for (let x = 0; x < N; x++) { s += k[i++]; a[(l * N * N + y * N + x) * 2 + d] = s / 8192; } }
  return a;
}
export function logo(c, { boy = 2.5, ilk = 0 } = {}) {
  const N = 192, D = { a: ilk, b: ilk, g: 1, sonraki: null, aci: [-.35, .10], hiz: [0, 0], tut: null, sonTut: -99 };
  const S = sahne(c, LOGO, { adlar: ["uLogo", "uA", "uB", "uGecis", "uTur", "uDuz", "uKat"], dikey: S => boy * Math.max(1, S.yuk / S.en),
    kur: S => { const { gl, U } = S, x = DILLER[D.g < 1 ? D.a : D.b], y = DILLER[D.b]; gl.uniform1i(U.uA, D.g < 1 ? D.a : D.b); gl.uniform1i(U.uB, D.b); gl.uniform1i(U.uTur, GELIS[D.b]); gl.uniform1f(U.uGecis, D.g < 1 ? D.g : 0); gl.uniform2f(U.uDuz, x.duz, y.duz); gl.uniform2f(U.uKat, x.kat, y.kat); },
    kare: (S, dt) => {
      if (D.g < 1) D.g = Math.min(1, D.g + dt / (D.sonraki === null ? SURE[GELIS[D.b]] : .4)); if (D.g === 1 && D.sonraki !== null) { D.a = D.b; D.b = D.sonraki; D.sonraki = null; D.g = D.a === D.b ? 1 : 0; }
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
