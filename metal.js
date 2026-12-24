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

const LOGO = `
#define KAMERA 6.
#define EGIM .28
#define ONDE 1.05
#define ADIM .78
#define ADET 72
#define INCE .007
uniform sampler2DArray uLogo; uniform int uA, uB; uniform float uGecis; uniform vec2 uDuz, uKat;
float gB, gI, gK; vec3 gP;
float satir(float y) { return y; }
float harita(vec3 p) {
  float g = uGecis, m = 0., kab = 0.; vec3 q = p; q.yz *= rot(uDon.y); q.xz *= rot(uDon.x);
  // Tek geçiş: bir cıva dalgası logonun üstünden çapraz geçer; geçtiği yerde metal kabarır, altından yeni logo çıkar
  if (g > 0.) { float u = clamp((q.x + .42 * q.y) / 2.7 + .5, 0., 1.); m = smoothstep(0., 1., clamp((g * 1.42 - u) / .42, 0., 1.)); kab = 4. * m * (1. - m); }
  gP = q; gK = mix(uKat.x, uKat.y, m); float duz = mix(uDuz.x, uDuz.y, m);
  vec2 uv = clamp(q.xy / 1.9 + .5, .004, .996), s = textureLod(uLogo, vec3(uv, float(m < .999 ? uA : uB)), 0.).rg;
  if (m > .001 && m < .999) s = mix(s, textureLod(uLogo, vec3(uv, float(uB)), 0.).rg, m) - kab * (.085 + .022 * sin(q.x * 7. + q.y * 5. + uZaman * 5.));
  s += length(max(abs(q.xy) - .94, 0.));
  // Taban plaka ve üstünde kabartma işaret; duz = 1 iken ikisi yan yana (Python'un iki yılanı)
  float az = abs(q.z), ib = clamp(-s.x / .20, 0., 1.), ii = clamp(-s.y / .11, 0., 1.);
  float kb = mix(.085, .11, duz) + mix(.045, .13, duz) * ib * (2. - ib) + gK * (.05 - .09 * abs(q.x)), ki = mix(kb, .11, duz) + mix(.10, .13, duz) * ii * (2. - ii);
  vec2 w = vec2(s.x + .035, (az - kb + .035) * .72); gB = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .035;
  w = vec2(s.y + .022, (az - ki + .022) * .72); gI = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .022;
  float d = mix(min(gB, gI), smin(gB, gI, .10), kab) * (1. - .28 * kab);
  return d + dalga(p);
}
vec3 boya(vec3 p) { harita(p); return mix(vec3(.175, .20, .225) * (1. + .75 * gK * smoothstep(-.012, .012, gP.x)), vec3(.93, .97, 1.), smoothstep(.012, -.004, gI - gB)); }
vec3 yanIsik() { return vec3(.80, .89, .96); }`;

// Telefon, arka plandaki sayfanın ekran kartı belleğini geri alabilir. Dönünce sayfa aynı yerden bir kez yeniden açılır.
let tazelendi = false;
function tazele() { if (tazelendi) return; tazelendi = true; const y = () => { try { sessionStorage.setItem("yer", scrollY); } catch { } location.reload(); }; if (document.hidden) document.addEventListener("visibilitychange", y, { once: true }); else y(); }

// Bir tuvali çalıştırır: görünmezken durur, bilgisayar yetişemezse çözünürlüğü düşürür
function sahne(c, sekil, { adlar, dikey, kur, kare, ana = ANA, onceki, pay = false }) {
  const gl = c.getContext("webgl2", { antialias: pay, depth: pay, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance", preserveDrawingBuffer: CEK });
  if (!gl) return null;
  const paralel = gl.getExtension("KHR_parallel_shader_compile"), pr = gl.createProgram(), U = {}; let hazir = false, bozuk = false;
  gl.getExtension("OES_texture_float_linear"); gl.getExtension("EXT_color_buffer_float");
  for (const [tur, k] of [[gl.VERTEX_SHADER, "void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, (ORTAK + sekil + ana).replace(/\/\/.*$/gm, "")]]) { const s = gl.createShader(tur); gl.shaderSource(s, "#version 300 es\n" + k); gl.compileShader(s); gl.attachShader(pr, s); }
  gl.linkProgram(pr);
  c.addEventListener("webglcontextlost", e => { e.preventDefault(); S.durdu = true; }); c.addEventListener("webglcontextrestored", tazele);
  const S = { gl, c, U, t: 0, veri: false, kalite: Math.min(devicePixelRatio || 1, 1.5), px: 1, dalga: [0, 0, 0, 0], don: [0, 0] };
  const bekle = () => { if (hazir || bozuk) return hazir; if (!CEK && !SAKIN && paralel && !gl.getProgramParameter(pr, paralel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { bozuk = true; document.documentElement.classList.add("metalsiz"); console.warn(gl.getProgramInfoLog(pr), gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s)).join()); return false; }
    gl.useProgram(pr); for (const k of ["uBoy", "uZaman", "uPx", "uSifir", "uDalga", "uDon", ...adlar]) U[k] = gl.getUniformLocation(pr, k); return hazir = true; };
  S.boyutla = () => { const k = c.getBoundingClientRect(); S.en = k.width; S.yuk = k.height; c.width = Math.max(2, Math.round(k.width * S.kalite)); c.height = Math.max(2, Math.round(k.height * S.kalite)); gl.viewport(0, 0, c.width, c.height); S.px = dikey(S) / k.height; S.yerlesti?.(); };
  S.ciz = () => { if (!S.veri || !bekle()) return false; onceki?.(S); gl.useProgram(pr); gl.uniform2f(U.uBoy, c.width, c.height); gl.uniform1f(U.uPx, S.px / S.kalite * (S.en ? S.en * S.kalite / c.width : 1)); gl.uniform1f(U.uZaman, S.t); gl.uniform1i(U.uSifir, 0); gl.uniform4f(U.uDalga, ...S.dalga); gl.uniform2f(U.uDon, ...S.don); if (kur(S) !== false) gl.drawArrays(gl.TRIANGLES, 0, 3); if (!c.dataset.hazir) c.dataset.hazir = "1"; return true; };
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

// Kameranın önündeki sıvı metal: ad, öndeki projenin adı, damlalar ve sörf tahtası. z = 0 düzlemi ekranın kendisidir.
const DUNYA = `
#define KAM 7.
uniform sampler2D uYazi; uniform int uSay; uniform vec4 uKut[2], uUv[2], uKutB, uUvB, uMrk; uniform vec3 uYer[2]; uniform vec4 uSat[2]; uniform mat3 uYon[2]; uniform float uMorf;
uniform vec4 uDamla[6]; uniform vec3 uFare; uniform vec2 uGoz, uAra; uniform mat3 uTM; uniform vec4 uTah;
int gA = -1; bool gD = false, gT = false; mat3 gM; vec3 gY; vec4 gK, gU; vec2 gF; float gH = 1e3;
float yazi(vec2 g, vec2 k, vec4 u) { return textureLod(uYazi, u.xy + u.zw * clamp(g / k * .5 + .5, .003, .997), 0.).r + length(max(abs(g) - k, 0.)); }
// Sörf tahtası: burnu sivri ve yukarı kalkık, ortasında ince bir sırt
float tahta(vec3 p) {
  vec3 q = uTM * (p - uTah.xyz) / uTah.w; float x = q.x / .37; q.z -= .045 * max(x, 0.) * x * x + .010 * x * x; q.y /= 1. - .26 * clamp(x, -1., 1.);
  vec2 a = abs(q.yx); float e = (a.y - .345) * .960 > a.x * .345 ? length(a - vec2(0., .345)) : length(a + vec2(.960, 0.)) - 1.020; e -= .022;
  vec2 w = vec2(e + .012, abs(q.z) - .003 - .005 * smoothstep(.016, .0, abs(q.y)) * smoothstep(.36, .2, abs(q.x))); return (min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .012) * uTah.w * .75;
}
float harita(vec3 p) {
  float s = 1e3, k = .13; gH = 1e3;
  if (gA >= 0) {
    vec3 g = gM * (p - gY) / gK.z; vec2 v = g.xy - gF; g.xy -= v * .20 * uFare.z * exp(-dot(v, v) * 7.);   // imlecin yakınındaki harf ona doğru şişer
    float d, w = 0.; if (gA == 0) d = yazi(g.xy, gK.xy, gU);
    else { d = yazi(g.xy - uMrk.xy, uSat[1].zw, gU); if (uMorf > 0.) { w = smoothstep(0., 1., clamp((uMorf * 1.42 - clamp(g.x / gK.x * .5 + .5, 0., 1.)) / .42, 0., 1.)); d = mix(d, yazi(g.xy - uMrk.zw, uKutB.xy, uUvB), w); w *= 4. * (1. - w); d -= w * (.055 + .02 * sin(g.x * 7. + uZaman * 5.)); } d -= .016; }
    float ic = clamp(-d / .085, 0., 1.), kalin = .05 + .095 * ic * (2. - ic);
    vec2 e = vec2(d + .022, (abs(g.z) - kalin + .022) * .72); s = gH = (min(max(e.x, e.y), 0.) + length(max(e, 0.)) - .022) * gK.z * (1. - .25 * w); k *= clamp(gK.z * 1.6, .4, 1.);
  }
  float t = 1e3; if (gD) for (int i = uSifir; i < 6; i++) if (uDamla[i].w > .002) t = smin(t, length(p - uDamla[i].xyz) - uDamla[i].w, .13);
  if (gT) t = smin(t, tahta(p), .07);
  s = smin(s, t, max(k * (1. - uTah.w * 1.2), .002));
  return s + dalga(p);
}
bool degdi(vec3 o, vec3 d, vec3 b) { vec3 m = 1. / (d + 1e-6), n = m * o, k = abs(m) * b, a = -n - k, c = -n + k; return max(max(a.x, a.y), a.z) < min(min(c.x, c.y), c.z); }`, DUNYA_ANA = `
void main() {
  vec2 q = (gl_FragCoord.xy - .5 * uBoy) * uPx; vec3 o = vec3(uGoz, KAM), d = normalize(vec3(q, 0.) - o), ro; renk = vec4(0.);
  // Bu noktadan hangi nesneler geçebilir? Boş yerler hiç hesaplanmaz
  float yak = 1e3; int en = 0; for (int i = uSifir; i < uSay; i++) { if (uKut[i].z <= 0.) continue; vec2 a = abs(q - uYer[i].xy) - uKut[i].xy * uKut[i].z; float m = max(a.x, a.y); if (m < yak) { yak = m; en = i; } }
  if (yak < 9e2) { gM = uYon[en]; gY = uYer[en]; gK = uKut[en]; gU = uUv[en]; gF = (gM * (vec3(uFare.xy, 0.) - gY)).xy / gK.z; if (degdi(gM * (o - gY), gM * d, vec3(gK.xy * gK.z + .1, .15 * gK.z + .22))) gA = en; }
  for (int i = uSifir; i < 6; i++) { vec3 w = uDamla[i].xyz - o; if (uDamla[i].w > .002 && length(w - d * dot(w, d)) < uDamla[i].w + .16) gD = true; }
  if (uTah.w > .02) { vec3 w = uTah.xyz - o; gT = length(w - d * dot(w, d)) < .46; }
  if (gA < 0 && !gD && !gT) return;
  float t = (KAM - uAra.x) / -d.z, son = (KAM - uAra.y) / -d.z, m = 1e3, esik = .0012 * (gA < 0 ? 1. : clamp(gK.z * 1.5, .35, 1.)); bool vur = false; vec3 p;
  for (int i = uSifir; i < 60 && t < son; i++) { p = o + d * t; float h = harita(p); m = min(m, h); if (h < esik) { vur = true; break; } t += h * .8; }
  if (!vur) { float a = 1. - clamp(m / uPx * .8, 0., 1.); renk = vec4(vec3(.30, .36, .41) * a, a); return; }
  // İlk dört örnek yüzeyin yönünü, son dördü yansıma yolundaki gölgeyi verir
  vec3 n = vec3(0.), r = n, x, yan = vec3(.80, .89, .96); float g = 1., s = .03, ince = max(uPx * 1.7, .006 * (gA < 0 ? 1. : clamp(gK.z * 1.5, .35, 1.))); if (gA < 0 && gT) ince = min(ince, .005);
  for (int i = uSifir; i < 8; i++) {
    if (i == 4) { n = normalize(n); r = reflect(d, n); }
    vec3 k = .5773 * (2. * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.);
    x = i < 4 ? p + k * ince : p + r * s; float h = harita(x);
    if (i < 4) n += k * h; else { g = min(g, .3 + h / s); s *= 2.; }
  }
  g = clamp(g, 0., 1.); float f = pow(1. - max(dot(-d, n), 0.), 4.), dam = 1e3, egim = -.62; vec3 b = vec3(.86, .92, .96), c;
  if (gA >= 0) { if (gD) for (int i = uSifir; i < 6; i++) dam = min(dam, length(p - uDamla[i].xyz) - uDamla[i].w); if (gT) dam = min(dam, tahta(p)); harita(p);
    float w = clamp((gH - dam) / .08, 0., 1.), y = (gM * (p - gY)).y / gK.z, l = uSat[en].y - 1.; y -= (clamp(floor(y / uSat[en].x + l * .5 + .5), 0., l) - l * .5) * uSat[en].x;   // ışık geçişi her satırda baştan başlar
    egim = mix(.85 * y, egim, w); b = mix(mix(vec3(.20, .235, .27), b, gK.w), b, w); }
  c = studyo(normalize(r + vec3(0., egim, 0.) + .03 * sin(p.yzx * 7.)), yan);
  c = c * mix(b, vec3(1.), f) * mix(.16, 1., g) + b * (.035 + .055 * max(n.y, 0.)) * g + mix(vec3(.16, .21, .25), yan * .3, .5) * f * .7;
  c = c / (1. + c * .28); c = pow(c, vec3(.4545)); c = mix(c, smoothstep(0., 1., c), .45);
  float al = gA >= 0 ? uKut[en].w > 0. ? 1. : 1. : 1.;
  renk = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.) * al;
}`;

// Levhalar: krom çerçeveli, içinde birbirinden ayrı duran üç resim katmanı. Üçgenlerle çizilir; aynı stüdyo ışığını yansıtır.
const ORT_L = `#version 300 es
precision highp float; precision highp int;
uniform vec4 uP; uniform vec3 uEye, uC; uniform mat3 uM; uniform vec4 uB; uniform vec4 uAyna; uniform float uZaman, uCalk; uniform vec4 uDamla[6]; uniform int uTur;
`, LEVHA_V = ORT_L + `
layout(location = 0) in vec4 aK; out vec3 vW, vN; out vec2 vH; out float vIc;
void main() {
  vec3 p, n = vec3(0., 0., 1.); vIc = 0.;
  if (uTur == 0) {   // çerçeve: köşeleri yuvarlak yol boyunca bir halka
    vec2 y = vec2(cos(aK.z), sin(aK.z)), k = vec2(cos(aK.w), sin(aK.w)); vec2 e = sign(k) * pow(abs(k), vec2(.72));
    p = vec3(aK.xy * (uB.xy - uB.z) + y * (uB.z + uB.w * e.x), uB.w * 1.5 * e.y); n = normalize(vec3(y * k.x, k.y)); vIc = -k.x;
    p += n * uCalk * (sin(p.y * 7. + uZaman * 2.3) + sin(p.x * 6. - uZaman * 1.9));
  } else p = vec3(aK.xy * uB.xy, uTur == 3 ? 0. : -uB.w * .35);
  vH = p.xy; vec3 w = uTur == 3 ? vec3(p.x, uAyna.x, p.y) : p * uM + uC; n = uTur == 3 ? vec3(0., 1., 0.) : n * uM;
  if (uTur == 0) for (int i = 0; i < 6; i++) { vec3 f = w - uDamla[i].xyz; w += n * min(.10, uDamla[i].w * .9) * exp(-dot(f, f) * 34.); }   // yakından geçen damla çerçeveyi kabartır
  vW = w; vN = n; if (uAyna.y > 0.) w.y = 2. * uAyna.x - w.y;
  float d = uEye.z - w.z, t = d / uEye.z; gl_Position = vec4((uEye.xy * t + w.xy - uEye.xy) / uP.xy, (d * 1.0025 - .1) / uEye.z, t);
}`, LEVHA_F = ORT_L + ORTAK.replace(/^precision.*\n/, "").replace(/uniform float uZaman, uPx;/, "uniform float uPx;") + `
uniform sampler2D uArka, uOrta, uOn, uLogo; uniform vec4 uKes, uLogoYer, uIsik; uniform vec3 uKay, uRenk; uniform vec2 uYana; in vec3 vW, vN; in vec2 vH; in float vIc;
float kose(vec2 q) { vec2 e = abs(q) - uB.xy + uB.z; return length(max(e, 0.)) + min(max(e.x, e.y), 0.) - uB.z; }
vec4 kat(vec4 alt, sampler2D t, vec2 u, vec2 g, float l) { alt.rgb *= 1. - uIsik.z * textureLod(t, u + g, l + 3.6).a; vec4 z = textureLod(t, u, l); return vec4(z.rgb + alt.rgb * (1. - z.a), 1.); }
void main() {
  vec3 d = normalize(vW - uEye), yan = vec3(.80, .89, .96), gece = vec3(.0196, .0275, .0353); float sis = uIsik.x;
  if (uTur == 3) {   // zemin: levhanın rengi yere düşer
    vec2 p = vW.xz - uC.xz; float a = exp(-dot(p * vec2(.42, .62), p * vec2(.42, .62))), u = smoothstep(-9., -1., vW.z) * uIsik.y; vec3 c = uRenk * uRenk * a * .34 + vec3(.020, .028, .036) * exp(-dot(p, p) * .06);
    renk = vec4(c * u, clamp(.30 * u, 0., 1.)); return; }
  if (uAyna.y > 0. && vW.y < uAyna.x) discard;
  float yer = uAyna.y > 0. ? uAyna.y * exp(-(vW.y - uAyna.x) * uAyna.z) : 1.; vec3 c, n = normalize(vN);
  if (uTur == 0) {
    vec3 r = reflect(d, n), b = vec3(.86, .92, .96); float f = pow(1. - max(dot(-d, n), 0.), 4.), ic = smoothstep(.15, .95, vIc);
    c = studyo(normalize(r + vec3(0., -.35, 0.) + .03 * sin(vW.yzx * 7.)), yan); vec3 z = textureLod(uArka, clamp(uKes.xy + uKes.zw * (vH / uB.xy * .47 + .5), .01, .99), 5.).rgb; c = mix(c, z * z * 1.25, .62 * ic);   // metal, içindeki resmi de yansıtır
    c = c * mix(b, vec3(1.), f) * mix(1., .55, ic) + b * (.035 + .055 * max(n.y, 0.)) + mix(vec3(.16, .21, .25), yan * .3, .5) * f * .7; c = c / (1. + c * .28); c = pow(c, vec3(.4545)); c = mix(c, smoothstep(0., 1., c), .45);
  } else {
    float e = kose(vH); if (e > .002) discard; if (gl_FrontFacing == (uAyna.y > 0.)) { c = pow(studyo(reflect(d, -n), yan) * .5 + .01, vec3(.4545)); }
    else { vec2 h = vH / uB.xy * .5 + .5, u = uKes.xy + uKes.zw * h, g = vec2(-.0022, .0075); float l = uIsik.w;
      vec4 z = vec4(textureLod(uArka, u + uYana * uKay.x, l).rgb, 1.); z = kat(z, uOrta, u + uYana * uKay.y, g, l); z = kat(z, uOn, u + uYana * uKay.z, g, l);
      if (uLogoYer.w > 0.) { vec2 w = (h - uLogoYer.xy) / uLogoYer.zw + uYana * uKay.z * 1.6 / uLogoYer.zw; vec2 o = max(abs(w + vec2(0., .06) - .5) - .5, 0.); z.rgb *= 1. - .5 * uP.w * textureLod(uLogo, clamp(w + vec2(0., .06), .0, 1.), 3.5).a * smoothstep(.10, 0., max(o.x * uLogoYer.z / uLogoYer.w, o.y)); vec2 q = step(abs(w - .5), vec2(.5)); vec4 y = textureLod(uLogo, w, max(0., l)) * q.x * q.y * uP.w; z.rgb = y.rgb + z.rgb * (1. - y.a); }
      c = z.rgb * mix(1., mix(.50, 1., smoothstep(uB.w * .5, uB.w * 1.2 + .03, -e)), uP.z); vec3 r = reflect(d, n); c += pow(studyo(normalize(r + vec3(0., .1, 0.)), yan), vec3(.7)) * .050 * uP.z; }   // camın üstündeki ışık
  }
  renk = vec4(mix(gece, c, sis) * yer, uAyna.y > 0. ? yer : 1.); if (uAyna.y > 0.) renk.rgb = mix(gece, c, sis) * yer;
}`;
const yum = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, yaklas = (a, b, k) => a + (b - a) * k, kis = (x, a, b) => Math.max(a, Math.min(b, x)), ucus = x => x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2;
// Dünyadan nesneye dönüş: önce düşey, sonra yatay eksen
const donme = (y, x) => { const c = Math.cos(y), s = Math.sin(y), C = Math.cos(x), Z = Math.sin(x); return [c, -s * Z, s * C, 0, C, Z, -s, -c * Z, c * C]; };
const parca = (gl, l, y, sar = gl.CLAMP_TO_EDGE) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, y ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, sar], [gl.TEXTURE_WRAP_T, sar]]) gl.texParameteri(l, k, v); };
// Görüntüler ekran kartına her karede en çok bir tane gider; hareket sürerken yükleme takılma yapmaz
let yuk = Promise.resolve(); const sirayla = () => yuk = yuk.then(() => new Promise(r => { if (document.hidden) r(); else requestAnimationFrame(() => setTimeout(r)); }));
async function resimOku(gl, adres) { const r = await fetch(adres); if (!r.ok) throw Error(adres); const b = await createImageBitmap(await r.blob(), { imageOrientation: "flipY", premultiplyAlpha: "premultiply" }); await sirayla(); const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); parca(gl, gl.TEXTURE_2D, true, gl.CLAMP_TO_EDGE); const o = { x, en: b.width, oran: b.width / b.height }; b.close(); return o; }
const tekRenk = (gl, r) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(r)); parca(gl, gl.TEXTURE_2D); return { x, en: 1, oran: 1.6 }; };
// Resmin kutuyu kaplayan bölümü: [sol, alt, en, boy] doku payıyla. z < 1: katmanlar kayarken kenar açılmasın diye biraz içeriden
const kesit = (oran, kutu, [px, py], z) => { const f = kutu > oran ? [1, oran / kutu] : [kutu / oran, 1]; return [(1 - f[0]) * px + f[0] * (1 - z) / 2, (1 - f[1]) * (1 - py) + f[1] * (1 - z) / 2, f[0] * z, f[1] * z]; };

// Kayan katmanların kenarı görünmesin diye resme ne kadar yakından bakılır
export const zumu = kay => 1 - 2 * .34 * Math.max(...kay.map(Math.abs));

// olc(): nesnelerin ekrandaki yeri (piksel). projeler: her projenin { ad, kay: [arka, orta, on], golge, yer, logo } bilgisi; görüntüler ad-arka, -orta, -on dosyalarıdır.
export function dunya(c, { olc, projeler }) {
  const K = 7, D = { p: 0, hedef: 0, ac: 0, acik: 0, sure: .95, bitti: null, yarim: null, kutu: null, kip: true, fare: null, tur: "", dokundu: -99, guc: 0, s: 0, goz: [0, 0], egim: [0, 0], ad: [0, 0], calk: 0, tahta: 0, tahtaYer: [0, 0, 0], tahtaYon: [1, 0], yaz: { a: 0, b: 0, g: 1 },
    damla: [.115, .085, .062, .045, .034, .026].map((r, i) => ({ r, b: r, x: -.3 * i, y: -.82, z: .2, vx: 0, vy: 0, vz: 0 })) };
  let M = olc(), P = projeler(), N = P.length, ilk = null, adlar = [], atlas = null, atlasBoy = null, doku = [], H = null, lev = null;
  const X = (S, x) => (x - S.en / 2) * S.px, Y = (S, y) => (S.yuk / 2 - y) * S.px, KP = S => Math.max(3.1, 1.12 * S.yuk * S.px);
  const kutuYeri = (S, k) => ({ x: X(S, k.x + k.en / 2), y: Y(S, k.y + k.boy / 2), hx: k.en / 2 * S.px, hy: k.boy / 2 * S.px });
  // Sıradaki yer: 0 önde, 1 ve sonrası arkada yükselerek uzaklaşır, 0'ın altı öne ve yukarı doğru geçip gider
  function yeri(F, k, G) {
    const u = Math.min(F.hy, F.hx * .9) * 2;
    if (k < 0) { const m = -k; return { x: F.x, y: F.y + u * (.25 * m + 1.55 * m * m), z: u * .62 * m, rx: -1.15 * m, ry: -.10 * (1 - m), sis: 1 }; }
    const g = 1 - G, a = Math.min(k, 1); return { x: F.x + u * .035 * k, y: F.y + u * (.285 * k - .013 * k * k) - g * u * (.55 + .2 * k), z: -u * (.70 * k + g * (1.5 + k * .5)), rx: .02 + .05 * a + g * 1.0, ry: -.10 - .05 * a, sis: Math.exp(-.52 * k) * (1 - .75 * g) };
  }
  // Bu karede hangi levha nerede
  function hesapla(S) {
    const F = kutuYeri(S, M.yuva), G = SAKIN ? 1 : yum((D.s - .10) / .82), e = ucus(D.ac), L = []; F.y += D.kay || 0;
    if (D.s > .02 && D.kip) for (let i = 0; i < N; i++) for (const [k, ek] of [[i - D.p, 0], [i - D.p + N, 1]]) {
      if (k <= -.995 || k > 6.5 || k > N - .02 || (ek && N < 2)) continue; const v = yeri(F, k, G), son = ek ? kis((N - k) * 1.2, 0, 1) : 1, l = { i, k, hx: F.hx, hy: F.hy, ...v, sis: v.sis * son, duz: 0 };
      if (e > 0) { if (Math.abs(k) < .5) { const T = D.kutu || F, b = Math.sin(e * Math.PI); l.duz = e; for (const a of ["x", "y", "hx", "hy"]) l[a] = yaklas(l[a], T[a], e); l.z = yaklas(l.z, 0, e) + b * F.hy * .35; l.rx = yaklas(l.rx, 0, e) - b * .16; l.ry = yaklas(l.ry, 0, e) + b * .42; l.sis = yaklas(l.sis, 1, e); } else { l.z -= e * F.hy * 3; l.sis *= Math.max(0, 1 - e * 2.2); } }
      if (l.sis > .012) L.push(l); }
    L.sort((a, b) => b.z - a.z); return { F, G, e, L, on: L.find(l => Math.abs(l.k) < .5) };
  }
  const dondur = l => donme(l.ry + D.egim[0] * (1 - l.duz), l.rx + D.egim[1] * (1 - l.duz));
  const cevre = (l, u) => { const a = l.hx, b = l.hy; u = ((u % 1) + 1) % 1; const z = l.z + .20 + .06 * Math.sin(u * 37.7); u *= (a + b) * 4; let x, y; if (u < 2 * a) [x, y] = [u - a, b]; else if ((u -= 2 * a) < 2 * b) [x, y] = [a, b - u]; else if ((u -= 2 * b) < 2 * a) [x, y] = [a - u, -b]; else [x, y] = [-a, u - 2 * a - b]; return [l.x + x, l.y + y, z]; };
  const adY = S => Y(S, M.giris.y + Math.min(M.giris.boy * .46, M.giris.alt - (ilk ? (ilk.kutu[1] - ilk.pay * .4 + .34) / S.px : 0))), adZ = () => { const h = SAKIN ? 0 : kis(D.s, 0, 1); return -1.3 * h * h; };
  // Sıvı metal parçalar: 0 ana ad, 1 öndeki projenin adı (değişirken ikisi arasında)
  function yazilar() {
    const S = this; const L = [], bos = { a: null, kut: [1, 1, 0, 0], uv: [0, 0, 1, 1], c: [0, 99, 0], don: [0, 0], sat: [1, 1, 1, 1] };
    if (ilk && D.s < .999 && D.ac < .02 && D.kip) { const z = adZ(); L.push({ a: ilk, kut: [...ilk.kutu, 1, 1], uv: ilk.uv, c: [0, adY(S) * (K - z) / K, z], don: [D.ad[0], D.ad[1] + 1.05 * yum(kis(D.s, 0, 1) * 1.1)], sat: [ilk.ara, ilk.satir, ...ilk.kutu] }); } else L.push(bos);
    const A = adlar[D.yaz.a], B = adlar[D.yaz.b], G = SAKIN ? 1 : yum((D.s - .30) / .62), gor = G * (1 - yum(D.ac * 3.2)); let ek = null;
    if (A?.uv && B?.uv && gor > .01 && D.kip) { const m = M.ad, ol = m.punto * A.kap * S.px, yo = yum(D.yaz.g), yr = [0, 1].map(j => yaklas(m.yerler[D.yaz.a][j], m.yerler[D.yaz.b][j], yo)), mer = a => [a.kutu[0] - a.pay, -(a.satir - 1) * a.ara / 2], a = mer(A), b = mer(B), x0 = Math.min(a[0] - A.kutu[0], b[0] - B.kutu[0]), x1 = Math.max(a[0] + A.kutu[0], b[0] + B.kutu[0]), y0 = Math.min(a[1] - A.kutu[1], b[1] - B.kutu[1]), y1 = Math.max(a[1] + A.kutu[1], b[1] + B.kutu[1]), o = [(x0 + x1) / 2, (y0 + y1) / 2], z = -(1 - gor) * .9;
      ek = { kutB: [...B.kutu, 0, 0], uvB: B.uv, mrk: [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]], morf: D.yaz.g < 1 && A !== B ? Math.max(.001, D.yaz.g) : 0 };
      const cx = X(S, yr[0]) + o[0] * ol, cy = Y(S, yr[1]) + (D.kay || 0) + ol * .5 + o[1] * ol, q = (K - z) / K; L.push({ a: A, kut: [(x1 - x0) / 2, (y1 - y0) / 2, ol, 1], uv: A.uv, c: [cx * q, cy * q, z], don: [(1 - gor) * 1.15 + D.egim[0] * .6, D.egim[1] * .7 + (1 - gor) * .3], sat: [B.ara, D.yaz.g > .5 ? B.satir : A.satir, ...A.kutu] }); }
    return { L, ek };
  }
  const S = sahne(c, DUNYA, { ana: DUNYA_ANA, pay: true, adlar: ["uYazi", "uSay", "uKut[0]", "uUv[0]", "uYer[0]", "uSat[0]", "uYon[0]", "uKutB", "uUvB", "uMrk", "uMorf", "uDamla[0]", "uFare", "uGoz", "uAra", "uTM", "uTah"],
    dikey: S => { M = olc(); if (!ilk) return 3; const g = ilk.kutu[0] * 2 - ilk.pay * 1.2, y = ilk.kutu[1] * 2 - ilk.pay * .8; return Math.max(y / .78, g / .9 * M.giris.boy / S.en) * S.yuk / M.giris.boy; },
    onceki: S => { H = hesapla(S); const gl = S.gl; gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (lev && H.L.length) lev.ciz(S, H); },
    kur: S => { const { gl, U } = S, y = yazilar.call(S), duz = (f, n) => y.L.flatMap(f).concat(Array(n * (2 - y.L.length)).fill(0)); let yak = .3, uzak = -.3, b = null; const kut = (x0, y0, x1, y1) => { b = b ? [Math.min(b[0], x0), Math.min(b[1], y0), Math.max(b[2], x1), Math.max(b[3], y1)] : [x0, y0, x1, y1]; };
      for (const l of y.L) { if (!l.a) continue; const w = l.kut[0] * l.kut[2], h = l.kut[1] * l.kut[2], e = Math.abs(Math.sin(l.don[0])) * w + Math.abs(Math.sin(l.don[1])) * h + .25; yak = Math.max(yak, l.c[2] + e); uzak = Math.min(uzak, l.c[2] - e); const k = K / (K - l.c[2] - e * .6) * 1.06 + .03; kut(l.c[0] * K / (K - l.c[2]) - w * k - .12, l.c[1] * K / (K - l.c[2]) - h * k - .12, l.c[0] * K / (K - l.c[2]) + w * k + .12, l.c[1] * K / (K - l.c[2]) + h * k + .12); }
      const nok = (p, r) => { yak = Math.max(yak, p[2] + r); uzak = Math.min(uzak, p[2] - r); const k = K / (K - p[2] - r), x = D.goz[0] + (p[0] - D.goz[0]) * k, z = D.goz[1] + (p[1] - D.goz[1]) * k; kut(x - r * k, z - r * k, x + r * k, z + r * k); }; for (const p of D.damla) if (p.b > .002) nok([p.x, p.y, p.z], p.b + .16); if (D.tahta > .02) nok(D.tahtaYer, .48);
      // Yalnız metalin bulunduğu dikdörtgen hesaplanır
      if (!b) return false; const o = c.width / S.en, cx = v => (v / S.px + S.en / 2) * o, cy = v => (v / S.px + S.yuk / 2) * o, x0 = Math.max(0, Math.floor(cx(b[0]))), y0 = Math.max(0, Math.floor(cy(b[1]))), x1 = Math.min(c.width, Math.ceil(cx(b[2]))), y1 = Math.min(c.height, Math.ceil(cy(b[3]))); if (x1 <= x0 || y1 <= y0) return false; gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, x1 - x0, y1 - y0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(U.uYazi, 0);
      gl.uniform1i(U.uSay, y.L.length); gl.uniform4fv(U["uKut[0]"], duz(l => l.kut, 4)); gl.uniform4fv(U["uUv[0]"], duz(l => l.uv, 4)); gl.uniform3fv(U["uYer[0]"], duz(l => l.c, 3)); gl.uniform4fv(U["uSat[0]"], duz(l => l.sat, 4)); gl.uniformMatrix3fv(U["uYon[0]"], false, duz(l => donme(...l.don), 9));
      const e = y.ek; gl.uniform1f(U.uMorf, e?.morf || 0); if (e) { gl.uniform4f(U.uKutB, ...e.kutB); gl.uniform4f(U.uUvB, ...e.uvB); gl.uniform4f(U.uMrk, ...e.mrk); }
      gl.uniform4fv(U["uDamla[0]"], D.damla.flatMap(p => [p.x, p.y, p.z, p.b])); gl.uniform3f(U.uFare, ...(D.dunya || [0, 9]), D.guc); gl.uniform2f(U.uGoz, ...D.goz); gl.uniform2f(U.uAra, Math.min(yak, 5.6), uzak); gl.uniform4f(U.uTah, ...D.tahtaYer, D.tahta); gl.uniformMatrix3fv(U.uTM, true, D.tahtaM || [1, 0, 0, 0, 1, 0, 0, 0, 1]); },
    kare: (S, dt) => {
      const u = k => dt ? 1 - Math.exp(-dt * k) : 1; if (dt) M = olc(M); const hs = M.s; D.s = Math.abs(hs - D.s) < .0004 ? hs : yaklas(D.s, hs, u(11)); D.kay = -M.ust * S.px;
      const eski = D.p; D.p = Math.abs(D.hedef - D.p) < .0006 ? D.hedef : yaklas(D.p, D.hedef, u(6.5)); D.hiz = dt ? yaklas(D.hiz || 0, (D.p - eski) / dt, u(10)) : 0; D.calk = yaklas(D.calk, .0016 + Math.min(.012, Math.abs(D.hiz) * .006) + .010 * Math.sin(D.ac * Math.PI), u(6));
      if (D.ac !== D.acik) { const o = D.ac; D.ac = D.acik ? Math.min(1, D.ac + dt / D.sure) : Math.max(0, D.ac - dt / D.sure); if (D.yarim && (D.acik ? D.ac >= .58 && o < .58 : D.ac <= .5 && o > .5)) { D.yarim(); D.yarim = null; } if (D.ac === D.acik) { D.bitti?.(); D.bitti = null; } }
      // Adın değişmesi: öndeki proje hangisiyse metal ona akar; hızlı kaydırınca aradakiler atlanır
      const y = D.yaz, on = ((Math.round(D.hedef) % N) + N) % N; if (y.g < 1) { y.g = Math.min(1, y.g + dt / (on === y.b ? .85 : .35)); if (y.g === 1) y.a = y.b; } if (y.g === 1 && on !== y.b && adlar[on]?.a) { y.a = y.b; y.b = on; y.g = SAKIN ? 1 : 0; if (SAKIN) y.a = on; atlasKur(); } if (y.g > .62 && D.adi !== y.b) { D.adi = y.b; S.adOldu?.(y.b); }
      const sure = S.t - D.dokundu, fareVar = D.fare && D.tur === "mouse", bos = !D.fare || sure > (fareVar ? 1e9 : 2.2), f = D.fare ? [(D.fare[0] - S.en / 2) * S.px, (S.yuk / 2 - D.fare[1]) * S.px] : [0, 0], dur = !D.fare || sure > 2.6, n = dur ? [.42 * Math.sin(S.t * .37), .30 * Math.sin(S.t * .53)] : [f[0] / (S.en / 2 * S.px), f[1] / (S.yuk / 2 * S.px)]; if (!bos) D.dunya = f;
      D.guc = yaklas(D.guc, bos || sure > 2.4 ? 0 : 1, u(5)); if (!SAKIN) { D.goz = [yaklas(D.goz[0], n[0] * .62, u(3.5)), yaklas(D.goz[1], n[1] * .40, u(3.5))]; D.egim = [yaklas(D.egim[0], -n[0] * .15, u(4)), yaklas(D.egim[1], n[1] * .10, u(5))]; }
      const h = hesapla(S), gx = ilk ? ilk.kutu[0] - .3 : 2, hy = adY(S); if (!SAKIN) D.ad = [yaklas(D.ad[0], -kis((bos ? gx * Math.sin(S.t * .42) * .46 : f[0]) / gx, -1, 1) * .10, u(4)), yaklas(D.ad[1], bos ? 0 : kis(f[1] - hy, -2, 2) * .10, u(4))];
      // İmleç durunca damlalar birleşip sörf tahtası olur ve imlecin çevresinde döner; imleç kıpırdayınca yeniden damlalara ayrılır. Dokunmatik ekranda tahta bir süre sonra sayfayı gezer.
      const surf = !SAKIN && D.ac === D.acik && (fareVar ? sure > 1.6 : S.t - Math.max(D.dokundu, 0) > (D.s > .5 ? 1.4 : 6)); D.tahta = yaklas(D.tahta, surf ? 1 : 0, u(surf ? 3.4 : 7)); if (!surf && D.tahta < .01) D.tahta = 0;
      const gw = S.en / 2 * S.px, gh = S.yuk / 2 * S.px, T = S.t * 1.25, yol = t => fareVar ? [f[0] + .56 * Math.cos(t) + .06 * Math.sin(t * 2.7), f[1] + .24 * Math.sin(t) + .05 * Math.sin(t * 1.7), .52 - .20 * Math.sin(t)] : [gw * .66 * Math.sin(t * .43), -gh * .08 + gh * .50 * Math.sin(t * .31 + .8), .62 + .26 * Math.cos(t * .6)];
      if (D.tahta > 0) { const a = yol(T), b = yol(T + .06), g = u(surf ? 7 : 3); D.tahtaYer = surf && D.tahta > .12 ? D.tahtaYer.map((v, i) => yaklas(v, a[i], g)) : [D.damla[0].x, D.damla[0].y, D.damla[0].z]; const y0 = b.map((v, i) => v - a[i]), l = Math.hypot(...y0) || 1, x = y0.map(v => v / l), w = yol(T + .30), z0 = w.map((v, i) => v - b[i]), l2 = Math.hypot(...z0) || 1, don = kis((x[0] * z0[1] - x[1] * z0[0]) / l2 * 1.6, -.7, .7) + .10 * Math.sin(S.t * 2.1); D.tx = (D.tx || x).map((v, i) => yaklas(v, x[i], u(6))); const m = Math.hypot(...D.tx) || 1, e1 = D.tx.map(v => v / m); D.yat = yaklas(D.yat || 0, don, u(4));
        // e1 burun yönü, e3 tahtanın üstü: bakana doğru yatık, dönüşte içe yatar
        let up = [-.10, .50, .86]; const n1 = up[0] * e1[0] + up[1] * e1[1] + up[2] * e1[2]; up = up.map((v, i) => v - n1 * e1[i]); const lu = Math.hypot(...up) || 1; up = up.map(v => v / lu); const yn = [up[1] * e1[2] - up[2] * e1[1], up[2] * e1[0] - up[0] * e1[2], up[0] * e1[1] - up[1] * e1[0]], C = Math.cos(D.yat), Z = Math.sin(D.yat), e2 = yn.map((v, i) => v * C + up[i] * Z), e3 = up.map((v, i) => v * C - yn[i] * Z); D.tahtaM = [...e1, ...e2, ...e3]; }
      // Damla zinciri: adın altında süzülür, kaydırınca öndeki levhanın çevresine geçer, imleç gelince onu izler
      const in_ = i => yum((D.s * 1.5 - .3 - i * .05) / .8), on_ = h.on, hedefi = i => { const m = on_ ? in_(i) : 0, k = on_ ? cevre(on_, .06 + S.t * .024 - i * .035) : [0, 0, 0], g = D.kip || D.ac < 1 ? [gx * Math.sin(S.t * .42 - i * .1) * .92, hy - (ilk ? ilk.kutu[1] - .10 : .82) + .04 * Math.sin(S.t * .97 + 1), .2] : [gw * .9 * Math.sin(S.t * .23 - i * .06), gh * .82 * Math.cos(S.t * .31 - i * .06), .2]; return g.map((x, j) => yaklas(x, k[j], m)); };
      D.damla.forEach((p, i) => { let t, k, y, uz = 0;
        if (D.tahta > .05 && D.tahtaM) { const o = (.25 - i * .10) * (1 - .2 * D.tahta); t = [0, 1, 2].map(j => D.tahtaYer[j] + D.tahtaM[j] * o); k = 90; y = 15; }
        else if (!i) { t = bos ? hedefi(0) : [...f, .24]; k = bos ? 14 : 60; y = bos ? 7 : 11; }
        else { const q = D.damla[i - 1]; t = [q.x, q.y, q.z]; k = 40 - i * 4; y = 7.5; uz = .10 + p.r * .7; }
        const dx = t[0] - p.x, dy = t[1] - p.y, dz = t[2] - p.z, l = Math.hypot(dx, dy) || 1, q = Math.max(0, l - uz) / l;
        if (SAKIN || !dt) { if (SAKIN) [p.x, p.y, p.z] = hedefi(i); } else { p.vx += (dx * q * k - p.vx * y) * dt; p.vy += (dy * q * k - p.vy * y) * dt; p.vz += (dz * 30 - p.vz * 9) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
        p.b = p.r * (1 + .05 * Math.sin(S.t * 1.3 + i)) * (1 - yum(D.tahta * 1.25 - .2)); });
    } });
  if (!S) return null;
  const gl = S.gl, isle = () => { if (SAKIN || S.durdu) S.adim(0); else S.uyan(); };
  // Uzaklık alanları tek dokuda durur: ana ad ve o an görünen iki proje adı
  function atlasKur() { const l = [ilk, ...new Set([adlar[D.yaz.a], adlar[D.yaz.b]])].filter(a => a?.a), w = Math.max(...l.map(a => a.w)), h = l.reduce((t, a) => t + a.h, 0); if (!atlas || w > atlasBoy[0] || h > atlasBoy[1]) { atlasBoy = [Math.max(w, atlasBoy?.[0] || 0), Math.max(h, atlasBoy?.[1] || 0)]; if (atlas) gl.deleteTexture(atlas); atlas = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, ...atlasBoy); parca(gl, gl.TEXTURE_2D); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); let y = 0; for (const a of l) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, a.w, a.h, gl.RED, gl.FLOAT, a.a); a.uv = [.5 / atlasBoy[0], (y + .5) / atlasBoy[1], (a.w - 1) / atlasBoy[0], (a.h - 1) / atlasBoy[1]]; y += a.h; } }
  const nefes = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 40)); let anahtar = "", sira = 0;
  async function yaziKur() { const m = olc(), k = JSON.stringify([m.giris.satirlar, m.adlar]); if (k === anahtar) return; const n = ++sira, yeni = JSON.stringify(m.giris.satirlar) !== JSON.stringify(ilk?.sat); anahtar = k;
    try { await document.fonts.load("40px Anton", m.giris.satirlar.join("") + m.adlar.flatMap(x => x.satirlar).join("") + "ğÖ"); } catch { } if (n !== sira) return; if (yeni) { ilk = yaziAlani(m.giris.satirlar, { orta: true, ara: 1.26 }); ilk.sat = m.giris.satirlar; } ilk.uv = null; adlar = adlar.map(a => a?.a ? a : undefined); atlasKur(); S.boyutla(); if (!S.veri) { S.veri = true; M = olc(); D.s = M.s; D.kay = -M.ust * S.px; S.adim(0); yerles(); } isle();
    const l = m.adlar.map((x, i) => i).sort((a, b) => Math.abs(a - D.hedef) - Math.abs(b - D.hedef)); for (const i of l) { await nefes(); if (n !== sira) return; const x = m.adlar[i], a = yaziAlani(x.satirlar, { ara: x.oran, yumusak: 26, harfAra: .04, boy: 96 }); adlar[i] = a; if (i === D.yaz.a || i === D.yaz.b) { atlasKur(); S.adlarHazir = true; document.documentElement.classList.add("metal"); isle(); } } }
  const yerles = () => { D.damla.forEach((p, i) => { [p.x, p.y, p.z] = [-.22 * i, adY(S) - ilk.kutu[1] + .10, .2]; }); };
  S.D = D; S.olcum = () => H; S.yaziOlcum = () => yazilar.call(S); S.yerlesti = () => { if (S.veri) yaziKur(); };
  // Yalnız öne yakın levhaların görüntüleri bellekte tutulur: proje sayısı artsa da yük artmaz
  function dokular() { const o = ((Math.round(D.hedef) % N) + N) % N; P.forEach((p, i) => { const u = Math.min(Math.abs(i - o), N - Math.abs(i - o)), d = doku[i]; if (u <= 3 && !d) { const y = doku[i] = { ad: p.ad, k: null }; Promise.all([...["arka", "orta", "on"].map(x => resimOku(gl, `${p.ad}-${x}.webp`)), p.logo ? resimOku(gl, p.logo.ad) : null]).then(k => { if (doku[i] !== y) return k.forEach(x => x && gl.deleteTexture(x.x)); y.k = k; y.geldi = S.t; isle(); }).catch(() => { doku[i] = null; }); } else if (u > 7 && d?.k) { d.k.forEach(x => x && gl.deleteTexture(x.x)); doku[i] = null; } }); }
  lev = levhaCizer(gl, S, D, { doku: i => doku[i]?.k, proje: i => P[i], KP, dondur });
  S.ilk = yaziKur(); S.ilk.then(dokular);
  S.git = (p, an) => { if (p === D.hedef && !an) return; D.hedef = p; if (an || SAKIN) D.p = p; dokular(); isle(); };
  S.yenile = () => { P = projeler(); doku.forEach(d => d?.k?.forEach(x => x && gl.deleteTexture(x.x))); doku = []; dokular(); };
  // v = 1: öndeki levha ekrandaki kutuya uçar; v = 0: kutudan yerine döner. yarim: içeriğin belireceği an
  S.ac = (v, k, { yarim, sure = .95 } = {}) => new Promise(ok => { D.bitti?.(); D.yarim = yarim; D.sure = sure; if (k) { D.kutu = kutuYeri(S, k); D.kutuPx = k; } D.acik = v ? 1 : 0; if (SAKIN || !k && !D.kutu) { D.ac = D.acik; D.yarim?.(); D.yarim = null; isle(); ok(); } else { D.bitti = ok; S.uyan(); } });
  S.kes = () => { const b = D.bitti; D.bitti = D.yarim = null; b?.(); };
  S.kip = v => { D.kip = v; isle(); };
  // Ekrandaki noktanın altında hangi levha var? -1: hiçbiri
  S.neresi = (x, y) => { if (!H) return -1; const wx = (x - S.en / 2) * S.px, wy = (S.yuk / 2 - y) * S.px, kp = KP(S); for (const l of H.L) { const m = dondur(l), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const px = a * l.hx, py = b * l.hy, w = [m[0] * px + m[1] * py + l.x, m[3] * px + m[4] * py + l.y, m[6] * px + m[7] * py + l.z], t = kp / (kp - w[2]); return [D.goz[0] + (w[0] - D.goz[0]) * t, D.goz[1] + (w[1] - D.goz[1]) * t]; }); if (q.every((a, i) => { const b = q[(i + 1) % 4]; return (b[0] - a[0]) * (wy - a[1]) - (b[1] - a[1]) * (wx - a[0]) >= 0; })) return l.i; } return -1; };
  const oyna = e => { D.fare = [e.clientX, e.clientY]; D.tur = e.pointerType; D.dokundu = S.t; };
  addEventListener("pointermove", oyna, { passive: true }); addEventListener("pointerdown", e => { if (S.durdu) return; oyna(e); S.vur((e.clientX - S.en / 2) * S.px, (S.yuk / 2 - e.clientY) * S.px); if (!SAKIN) D.damla.forEach((p, i) => { const a = i * 2.1 + S.t; p.vx += Math.cos(a) * 5; p.vy += Math.sin(a) * 5; p.vz += 2.5 * Math.sin(i * 1.7); }); }, { passive: true }); document.documentElement.addEventListener("pointerleave", () => { D.fare = null; D.tur = ""; D.dokundu = S.t; });
  if (SAKIN) addEventListener("scroll", () => { if (S.veri) { M = olc(); S.adim(0); } }, { passive: true });
  return S;
}

function levhaCizer(gl, S, D, { doku, proje, KP, dondur }) {
  const pr = gl.createProgram(), U = {}; for (const [t, k] of [[gl.VERTEX_SHADER, LEVHA_V], [gl.FRAGMENT_SHADER, LEVHA_F]]) { const s = gl.createShader(t); gl.shaderSource(s, k.replace(/\/\/.*$/gm, "")); gl.compileShader(s); gl.attachShader(pr, s); } gl.linkProgram(pr);
  // Halka: dört köşe yayı ve dört kenar; her kesit 14 nokta
  const yol = [], KS = 10, KN = 22, KC = 14; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([x, y, q], i, l) => { const [x2, y2] = l[(i + 1) % 4], a = q * Math.PI / 2; for (let j = 0; j < KS; j++) yol.push([x, y, a + j / KS * Math.PI / 2]); for (let j = 0; j < KN; j++) yol.push([x + (x2 - x) * j / KN, y + (y2 - y) * j / KN, a + Math.PI / 2]); });
  const v = [], ix = []; yol.forEach(([x, y, a], i) => { for (let j = 0; j < KC; j++) { v.push(x, y, a, j / KC * Math.PI * 2); const n = (i + 1) % yol.length, m = (j + 1) % KC; ix.push(i * KC + j, n * KC + j, i * KC + m, n * KC + j, n * KC + m, i * KC + m); } }); const kare = v.length / 4; v.push(-1, -1, 0, 0, 1, -1, 0, 0, 1, 1, 0, 0, -1, 1, 0, 0); const n0 = ix.length; ix.push(kare, kare + 1, kare + 2, kare, kare + 2, kare + 3);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null);
  const bosA = tekRenk(gl, [12, 17, 21, 255]), saydam = tekRenk(gl, [0, 0, 0, 0]), ort = new Map(); let hazir = false;
  const bekle = () => { if (hazir) return true; const p = gl.getExtension("KHR_parallel_shader_compile"); if (!CEK && !SAKIN && p && !gl.getProgramParameter(pr, p.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (!S.uyari) console.warn(gl.getProgramInfoLog(pr), gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s)).join()); S.uyari = true; return false; }
    const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(pr, i).name; U[a] = gl.getUniformLocation(pr, a); } return hazir = true; };
  // Görüntünün ortalama rengi zemine düşen ışığı verir
  const renkOku = r => { if (ort.has(r.x)) return ort.get(r.x); const f = gl.createFramebuffer(), b = new Uint8Array(4), s = Math.floor(Math.log2(r.en)); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.x, s); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); const c = [b[0] / 255, b[1] / 255, b[2] / 255]; ort.set(r.x, c); return c; };
  let renk = [.1, .13, .16];
  function biri(l, h, ayna, F) {
    const k = doku(l.i), p = proje(l.i), m = dondur(l), t = k || [bosA, saydam, saydam, null], oran = l.hx / l.hy, yr = p.yer.map((v, i) => yaklas(v, p.yerAc[i], l.duz)), kes = kesit(k ? t[0].oran : 1.6, oran, yr, p.zum), kp = KP(S);
    // Bakış yana kayınca katmanlar uzaklıkları kadar, şekilleri değişmeden kayar
    const b = 1 - l.duz, yana = [kis(-D.goz[0] * .10 + D.egim[0], -.34, .34) * b, kis(-D.goz[1] * .10 - D.egim[1] - (l.k < 0 ? l.rx * .5 : 0), -.34, .34) * b * t[0].oran];
    t.forEach((x, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, (x || saydam).x); }); gl.uniformMatrix3fv(U.uM, false, [m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8]]); gl.uniform3f(U.uC, l.x, l.y, l.z);
    const kal = Math.min(l.hx, l.hy) * .034 * (1 - .55 * l.duz), px = l.hx * 2 / S.px * S.kalite * kp / (kp - l.z); gl.uniform4f(U.uB, l.hx, l.hy, Math.min(l.hx, l.hy) * yaklas(.085, F.kose, l.duz), kal); gl.uniform4f(U.uKes, ...kes); gl.uniform3f(U.uKay, ...p.kay); gl.uniform2f(U.uYana, ...yana);
    gl.uniform4f(U.uIsik, l.sis * (k ? 1 : .8), 1, p.golge, Math.max(0, Math.log2(t[0].en * kes[2] / px) - .6) + (ayna ? 2.6 : 0)); gl.uniform1f(U.uCalk, D.calk * b); gl.uniform4f(U.uP, S.en / 2 * S.px, S.yuk / 2 * S.px, b, 1 - yum(l.duz * 2.4));
    const lg = k && t[3] && p.logo; if (lg) { const w = p.logo.en, boy = w * oran / t[3].oran; gl.uniform4f(U.uLogoYer, p.logo.x, 1 - p.logo.y - boy, w, boy); } else gl.uniform4f(U.uLogoYer, 0, 0, 1, 0);
    gl.uniform1i(U.uTur, 1); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, n0 * 2); gl.uniform1i(U.uTur, 0); gl.drawElements(gl.TRIANGLES, n0, gl.UNSIGNED_SHORT, 0);
  }
  return { ciz(S, h) {
    if (!bekle()) return; const F = h.F, u = Math.min(F.hy, F.hx * .9) * 2, zem = F.y - F.hy - u * .075, on = h.on, k = on && doku(on.i); if (k) { const c = renkOku(k[0]); renk = renk.map((v, i) => yaklas(v, c[i], .06)); } h.F.kose = (D.kutuPx?.kose ?? 0) * S.px / Math.min(h.on?.hx || 1, h.on?.hy || 1);
    gl.useProgram(pr); gl.bindVertexArray(vao); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); ["uArka", "uOrta", "uOn", "uLogo"].forEach((a, i) => gl.uniform1i(U[a], i + 1)); gl.uniform1f(U.uZaman, S.t); gl.uniform1f(U.uPx, S.px); gl.uniform1i(U.uSifir, 0); gl.uniform4fv(U["uDamla[0]"], D.damla.flatMap(p => [p.x, p.y, p.z, p.b])); gl.uniform3f(U.uEye, ...D.goz, KP(S)); gl.uniform3f(U.uRenk, ...renk);
    const y = 1 - yum(h.e * 2.4), zg = h.G * y;
    if (zg > .01) { const dik = S.en < S.yuk; gl.uniform4f(U.uAyna, zem, (dik ? .22 : .34) * zg, (dik ? 9 : 2.6) / u, 0); for (const l of h.L) if (l.k > -.7 && l.k < 2.5) biri(l, h, true, F);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.uniform4f(U.uAyna, zem, 0, 0, 0); gl.uniform1i(U.uTur, 3); gl.uniform3f(U.uC, F.x, zem, 0); gl.uniform4f(U.uB, 14, 14, 0, 0); gl.uniform4f(U.uIsik, 1, zg, 0, 0); gl.uniform4f(U.uP, S.en / 2 * S.px, S.yuk / 2 * S.px, 0, 0); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, n0 * 2); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
    gl.uniform4f(U.uAyna, zem, 0, 0, 0); for (const l of h.L) biri(l, h, false, F);
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
  } };
}

// Tam ekran kapak: üç katman imleçle ayrı ayrı kayar, hiçbiri esnemez
export function kapakKur(c, { ad, yer, kay, oynadi }) {
  const zum = zumu(kay);
  const D = { n: [0, 0], fare: null, dokundu: -99, guc: 0 }; let r = null;
  const S = sahne(c, `uniform sampler2D uRes, uOrta, uOn; uniform vec4 uKes; uniform vec3 uKay; uniform float uLod;`, { ana: `void main() { vec2 u = uKes.xy + gl_FragCoord.xy / uBoy * uKes.zw; vec3 c = textureLod(uRes, u + uDon * uKay.x, uLod).rgb; vec4 z = textureLod(uOrta, u + uDon * uKay.y, uLod); c = z.rgb + c * (1. - z.a); z = textureLod(uOn, u + uDon * uKay.z, uLod); renk = vec4(z.rgb + c * (1. - z.a), 1.); }`, adlar: ["uRes", "uOrta", "uOn", "uKes", "uKay", "uLod"], dikey: () => 2,
    kur: S => { const { gl, U } = S, k = kesit(r[0].oran, S.en / S.yuk, yer(), zum); r.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.x); }); [U.uRes, U.uOrta, U.uOn].forEach((u, i) => gl.uniform1i(u, i)); gl.uniform4f(U.uKes, ...k); gl.uniform3f(U.uKay, ...kay); gl.uniform1f(U.uLod, Math.max(0, Math.log2(r[0].en * k[2] / c.width) - .4)); },
    kare: (S, dt) => { D.guc = Math.min(1, D.guc + dt / 1.4); const bos = !D.fare || S.t - D.dokundu > 2.6, n = bos ? [.75 * Math.sin(S.t * .45), .5 * Math.sin(S.t * .31)] : [D.fare[0] / S.en * 2 - 1, 1 - D.fare[1] / S.yuk * 2], k = 1 - Math.exp(-dt * 3.2); D.n = D.n.map((v, i) => yaklas(v, n[i] * yum(D.guc), k)); S.don = [-D.n[0] * .34, -D.n[1] * .2]; oynadi?.(D.n); } });
  if (!S) return null;
  S.D = D; let once = "";
  S.yukle = async () => { const a = ad(); if (a === once) return; once = a; const k = await Promise.all(["arka", "orta", "on"].map(x => resimOku(S.gl, `${a}-${x}.webp`))); if (once !== a) return; r?.forEach(x => S.gl.deleteTexture(x.x)); r = k; S.veri = true; S.uyan(); S.ciz(); };
  S.basla = () => { D.n = [0, 0]; D.guc = 0; S.t = 0; D.fare = null; };   // levha tam yerine oturduğunda kayma sıfırdan başlar
  addEventListener("pointermove", e => { D.fare = [e.clientX, e.clientY]; D.dokundu = S.t; }, { passive: true });
  return S;
}

// Siyah beyaz çizimden uzaklık alanı (Felzenszwalb ve Huttenlocher'in doğrusal yöntemi)
function uzaklik(dolu, W, H) {
  const N = Math.max(W, H), v = new Int32Array(N), z = new Float64Array(N + 1), f = new Float64Array(N);
  const tara = (g, n) => { let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (g[q] - g[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; f[q] = g[r] + (q - r) * (q - r); } };
  const alan = ic => { const a = new Float64Array(W * H), s = new Float64Array(N); for (let i = 0; i < a.length; i++) { const k = ic ? dolu[i] : 1 - dolu[i]; a[i] = k >= 1 ? 0 : k <= 0 ? 1e9 : Math.max(0, .5 - k) ** 2; } for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) s[y] = a[y * W + x]; tara(s, H); for (let y = 0; y < H; y++) a[y * W + x] = f[y]; } for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) s[x] = a[y * W + x]; tara(s, W); for (let x = 0; x < W; x++) a[y * W + x] = Math.sqrt(f[x]); } return a; };
  const d = alan(1), i = alan(0); for (let k = 0; k < d.length; k++) d[k] -= i[k]; return d;
}
// Yazıyı uzaklık alanına çevirir. Büyük harf yüksekliği 1 birimdir. aralik: orta ise harf boyuna, değilse puntoya göre satır aralığı
const KAT = 1, BOSLUK = .19;
function yaziAlani(satirlar, { orta = false, ara: oran, yumusak = 12.5, harfAra = 0, boy: HARF = 128 }) {
  const PAY = Math.round(HARF * 44 / 128); yumusak *= (HARF / 128) ** 2;
  const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), P = HARF / .73, font = `${P}px Anton, Impact, sans-serif`;
  x.font = font; const o = x.measureText("H"), cap = o.actualBoundingBoxAscent, ol = HARF / cap, bos = BOSLUK * cap, soz = satirlar.map(s => orta ? s.split(/\s+/) : [...s]), ek = orta ? bos : harfAra * P, gen = s => s.reduce((t, k) => t + x.measureText(k).width, ek * (s.length - 1)), en = Math.max(...soz.map(gen)) * ol, ara = orta ? HARF * oran : oran * P * ol;
  c.width = Math.ceil(en + PAY * 2); c.height = Math.ceil(HARF * 1.16 + ara * (satirlar.length - 1) + PAY * 2);
  x.font = font; x.fillStyle = "#fff"; x.setTransform(ol, 0, 0, ol, 0, 0);
  soz.forEach((s, i) => { let sol = orta ? c.width / 2 / ol - gen(s) / 2 : PAY / ol; for (const k of s) { x.fillText(k, sol, (PAY + HARF * 1.08 + ara * i) / ol); sol += x.measureText(k).width + ek; } });
  const W = c.width, H = c.height, r = x.getImageData(0, 0, W, H).data, dolu = new Float32Array(W * H); for (let i = 0; i < dolu.length; i++) dolu[i] = r[i * 4 + 3] / 255;
  const d = uzaklik(dolu, W, H), w = W / KAT, h = H / KAT, a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let t = 0; for (let n = 0; n < KAT; n++) for (let m = 0; m < KAT; m++) t += d[(j * KAT + n) * W + i * KAT + m]; a[(h - 1 - j) * w + i] = t / (KAT * KAT) / HARF; }
  // Gauss yumuşatma: metal, köşelerde sıvı gibi yuvarlanır
  const cek = [...Array(12)].map((_, k) => Math.exp(-k * k / yumusak)), top = cek[0] + 2 * cek.slice(1).reduce((x, y) => x + y);
  for (const [kay, sav, adim] of [[a, b, 1], [b, a, w]]) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = j * w + i, s = adim === 1 ? i : j, son = (adim === 1 ? w : h) - 1; let v = kay[n] * cek[0]; for (let k = 1; k < 12; k++) v += (kay[n - Math.min(k, s) * adim] + kay[n + Math.min(k, son - s) * adim]) * cek[k]; sav[n] = v / top; }
  return { a, w, h, satir: satirlar.length, ara: ara / HARF, kap: cap / P, pay: PAY / HARF, kutu: [W / HARF / 2, H / HARF / 2] };
}

export const DILLER = [{ ad: "Python", duz: 1, kat: 0 }, { ad: "JavaScript", duz: 0, kat: 0 }, { ad: "HTML", duz: 0, kat: 1 }, { ad: "CSS", duz: 0, kat: 0 }, { ad: "SQLite", duz: 0, kat: 0 }];
const GECIS_SN = 1.15;
// logolar.bin: 16 bitlik uzaklıklar, satır içi farkla ve gzip'le sıkıştırılmış; önce R, sonra G düzlemi
async function logoOku(N) {
  const r = await fetch(new URL("logolar.bin", import.meta.url)), b = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), k = new Int16Array(b), L = DILLER.length, a = new Float32Array(N * N * 2 * L);
  for (let l = 0, i = 0; l < L; l++) for (let d = 0; d < 2; d++) for (let y = 0; y < N; y++) { let s = 0; for (let x = 0; x < N; x++) { s += k[i++]; a[(l * N * N + y * N + x) * 2 + d] = s / 8192; } }
  return a;
}
export function logo(c, { boy = 2.5, ilk = 0 } = {}) {
  const N = 192, D = { a: ilk, b: ilk, g: 1, sonraki: null, aci: [-.35, .10], hiz: [0, 0], tut: null, sonTut: -99 };
  const S = sahne(c, LOGO, { adlar: ["uLogo", "uA", "uB", "uGecis", "uDuz", "uKat"], dikey: S => boy * Math.max(1, S.yuk / S.en),
    kur: S => { const { gl, U } = S, x = DILLER[D.g < 1 ? D.a : D.b], y = DILLER[D.b]; gl.uniform1i(U.uA, D.g < 1 ? D.a : D.b); gl.uniform1i(U.uB, D.b); gl.uniform1f(U.uGecis, D.g < 1 ? D.g : 0); gl.uniform2f(U.uDuz, x.duz, y.duz); gl.uniform2f(U.uKat, x.kat, y.kat); },
    kare: (S, dt) => {
      if (D.g < 1) D.g = Math.min(1, D.g + dt / (D.sonraki === null ? GECIS_SN : .45)); if (D.g === 1 && D.sonraki !== null) { D.a = D.b; D.b = D.sonraki; D.sonraki = null; D.g = D.a === D.b ? 1 : 0; }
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
