// Sıvı metal: uzaklık alanından üç boyutlu krom yazı ve logo çizer. Kütüphane kullanmaz.
import { tahtaSur } from "./tahta.js?v=8";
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

// Bir tuvali çalıştırır, görünmezken durur. Bilgisayar yetişemezse yalnız metalin çözünürlüğü iner, rahatlayınca geri çıkar;
// levhalardaki ve kapaktaki resimler (pay, duz) her zaman ekranın kendi çözünürlüğünde çizilir.
function sahne(c, sekil, { adlar, dikey, kur, kare, ana = ANA, onceki, pay = false, duz = false }) {
  const gl = c.getContext("webgl2", { antialias: pay, depth: pay, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance", preserveDrawingBuffer: CEK });
  if (!gl) return null;
  const paralel = gl.getExtension("KHR_parallel_shader_compile"), pr = gl.createProgram(), U = {}; let hazir = false, bozuk = false;
  gl.getExtension("OES_texture_float_linear"); gl.getExtension("EXT_color_buffer_float");
  for (const [tur, k] of [[gl.VERTEX_SHADER, "void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, (ORTAK + sekil + ana).replace(/\/\/.*$/gm, "")]]) { const s = gl.createShader(tur); gl.shaderSource(s, "#version 300 es\n" + k); gl.compileShader(s); gl.attachShader(pr, s); }
  gl.linkProgram(pr);
  c.addEventListener("webglcontextlost", e => { e.preventDefault(); S.durdu = true; }); c.addEventListener("webglcontextrestored", tazele);
  const S = { gl, c, U, t: 0, veri: false, kalite: Math.min(devicePixelRatio || 1, duz ? 2 : 1.5), tam: Math.min(devicePixelRatio || 1, 2), px: 1, dalga: [0, 0, 0, 0], don: [0, 0] };
  const bekle = () => { if (hazir || bozuk) return hazir; if (!CEK && !SAKIN && paralel && !gl.getProgramParameter(pr, paralel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { bozuk = true; document.documentElement.classList.add("metalsiz"); console.warn(gl.getProgramInfoLog(pr), gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s)).join()); return false; }
    gl.useProgram(pr); for (const k of ["uBoy", "uZaman", "uPx", "uSifir", "uDalga", "uDon", ...adlar]) U[k] = gl.getUniformLocation(pr, k); return hazir = true; };
  S.boyutla = () => { const k = c.getBoundingClientRect(); S.en = k.width; S.yuk = k.height; const o = pay ? S.tam : S.kalite, w = Math.max(2, Math.round(k.width * o)), h = Math.max(2, Math.round(k.height * o)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } gl.viewport(0, 0, w, h); S.px = dikey(S) / k.height; S.yerlesti?.(); };
  // Metal, tuvalden düşük çözünürlükteyse önce ayrı bir dokuya çizilir, sonra levhaların üstüne serilir
  let ara = null, ser = null;
  const araKur = () => { const w = Math.max(2, Math.round(S.en * S.kalite)), h = Math.max(2, Math.round(S.yuk * S.kalite)); if (ara?.w === w && ara.h === h) return ara; if (ara) { gl.deleteTexture(ara.x); gl.deleteFramebuffer(ara.f); }
    if (!ser) { ser = gl.createProgram(); for (const [t, k] of [[gl.VERTEX_SHADER, "void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, "precision highp float;uniform sampler2D uR;uniform vec2 uBoy;out vec4 renk;void main(){renk=texture(uR,gl_FragCoord.xy/uBoy);}"]]) { const s = gl.createShader(t); gl.shaderSource(s, "#version 300 es\n" + k); gl.compileShader(s); gl.attachShader(ser, s); } gl.linkProgram(ser); }
    const x = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); parca(gl, gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return ara = { x, f, w, h }; };
  S.ciz = () => { if (!S.veri || !bekle()) return false; onceki?.(S); const a = pay && S.kalite < S.tam - .01 ? araKur() : null; S.gen = a ? a.w : c.width; S.uz = a ? a.h : c.height;
    if (a) { gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.viewport(0, 0, a.w, a.h); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.useProgram(pr); gl.uniform2f(U.uBoy, S.gen, S.uz); gl.uniform1f(U.uPx, S.en ? S.px * S.en / S.gen : S.px); gl.uniform1f(U.uZaman, S.t); gl.uniform1i(U.uSifir, 0); gl.uniform4f(U.uDalga, ...S.dalga); gl.uniform2f(U.uDon, ...S.don); const var_ = kur(S) !== false; if (var_) gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (a) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.width, c.height); gl.disable(gl.SCISSOR_TEST); if (var_) { gl.useProgram(ser); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.x); gl.uniform1i(gl.getUniformLocation(ser, "uR"), 0); gl.uniform2f(gl.getUniformLocation(ser, "uBoy"), c.width, c.height); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); } }
    if (!c.dataset.hazir) c.dataset.hazir = "1"; return true; };
  // Ekrandaki nokta (piksel) sahnede nereye düşer
  S.yer = e => { const k = c.getBoundingClientRect(); return [(e.clientX - k.left - k.width / 2) * S.px, (k.top + k.height / 2 - e.clientY) * S.px]; };
  S.vur = (x, y) => { S.dalga = [x, y, 0, 1]; if (SAKIN) S.dalga[3] = 0; };
  let gorunur = false, donuyor = false, once = 0, yavas = 0, say = 0, agir = 0, rahat = 0, sabir = 4, son = 99; const ust = S.kalite, alt = Math.min(ust, .75);
  const tur = z => { if (!gorunur || S.durdu) { donuyor = false; return; } const g = z - once, dt = Math.min(.05, Math.max(0, g / 1000)); once = z; S.t += dt; if (S.dalga[3] > 0) S.dalga[3] = Math.max(0, S.dalga[3] - dt / 1.5);
    if (!duz && g < 400) { say++; if (g > 21) yavas++; if (say === 50) { son++; agir = yavas > 28 ? agir + 1 : 0; rahat = yavas < 3 ? rahat + 1 : 0; say = yavas = 0;
      if (agir > 1 && S.kalite > alt) { if (son < 6) sabir = Math.min(60, sabir * 2); S.kalite = Math.max(alt, S.kalite * .85); agir = rahat = 0; S.boyutla(); } else if (rahat >= sabir && S.kalite < ust) { S.kalite = Math.min(ust, S.kalite / .85); rahat = son = 0; S.boyutla(); } } }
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
uniform vec4 uDamla[6]; uniform vec3 uFare; uniform vec2 uGoz, uAra; uniform mat3 uTM; uniform vec4 uTah, uUvT; uniform int uLevS; uniform mat3 uLevM[2]; uniform vec3 uLevC[2]; uniform vec4 uLevB[2];
int gA = -1; bool gD = false, gT = false; mat3 gM; vec3 gY; vec4 gK, gU; vec2 gF; float gH = 1e3;
float yazi(vec2 g, vec2 k, vec4 u) { return textureLod(uYazi, u.xy + u.zw * clamp(g / k * .5 + .5, .003, .997), 0.).r + length(max(abs(g) - k, 0.)); }
// Sörf tahtası: dış çizgisi tahtaAlani'ndan okunur. Boyu 1; burnu kalkık, üstü hafif bombeli bir ayna, kenarları yuvarlak
vec3 tahtaIci(vec3 p) { vec3 q = uTM * (p - uTah.xyz) / uTah.w; float b = max(q.x + .05, 0.), a = max(-q.x - .25, 0.); q.z -= .34 * b * b * b + .30 * a * a - .55 * q.y * q.y; return q; }
float tahta(vec3 p) {
  vec3 q = tahtaIci(p); vec2 k = vec2(.60, .22); float d = textureLod(uYazi, uUvT.xy + uUvT.zw * clamp(q.xy / k * .5 + .5, .003, .997), 0.).r + length(max(abs(q.xy) - k, 0.)), ic = clamp(-d / .045, 0., 1.), kal = .005 + .012 * ic * (2. - ic);
  vec2 w = vec2(d + .008, (abs(q.z) - kal + .008) * .90); return (min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .008) * uTah.w * .80;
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
  if (gT) t = smin(t, tahta(p), .05);
  s = smin(s, t, max(k * (1. - uTah.w * 1.4), .002));
  return s + dalga(p);
}
bool degdi(vec3 o, vec3 d, vec3 b) { vec3 m = 1. / (d + 1e-6), n = m * o, k = abs(m) * b, a = -n - k, c = -n + k; return max(max(a.x, a.y), a.z) < min(min(c.x, c.y), c.z); }`, DUNYA_ANA = `
void main() {
  vec2 q = (gl_FragCoord.xy - .5 * uBoy) * uPx; vec3 o = vec3(uGoz, KAM), d = normalize(vec3(q, 0.) - o), ro; renk = vec4(0.);
  // Bu noktadan hangi nesneler geçebilir? Boş yerler hiç hesaplanmaz
  float yak = 1e3; int en = 0; for (int i = uSifir; i < uSay; i++) { if (uKut[i].z <= 0.) continue; vec2 a = abs(q - uYer[i].xy) - uKut[i].xy * uKut[i].z; float m = max(a.x, a.y); if (m < yak) { yak = m; en = i; } }
  if (yak < 9e2) { gM = uYon[en]; gY = uYer[en]; gK = uKut[en]; gU = uUv[en]; gF = (gM * (vec3(uFare.xy, 0.) - gY)).xy / gK.z; if (degdi(gM * (o - gY), gM * d, vec3(gK.xy * gK.z + .1, .15 * gK.z + .22))) gA = en; }
  for (int i = uSifir; i < 6; i++) { vec3 w = uDamla[i].xyz - o; if (uDamla[i].w > .002 && length(w - d * dot(w, d)) < uDamla[i].w + .16) gD = true; }
  if (uTah.w > .02) { vec3 w = uTah.xyz - o; gT = length(w - d * dot(w, d)) < .58 * uTah.w + .04; }
  if (gA < 0 && !gD && !gT) return;
  // Bu noktada bir levha varsa derinliği bulunur; tahta onun arkasındaysa görünmez
  float perde = -1e3; if (gT) for (int i = uSifir; i < uLevS; i++) { vec3 e = vec3(uGoz, uLevB[i].w), y = normalize(vec3(q, 0.) - e), a = uLevM[i] * (e - uLevC[i]), b = uLevM[i] * y; float z = -a.z / b.z; vec2 h = abs(a.xy + b.xy * z) - uLevB[i].xy + uLevB[i].z; if (z > 0. && length(max(h, 0.)) + min(max(h.x, h.y), 0.) < uLevB[i].z) perde = max(perde, e.z + y.z * z); }
  float t = (KAM - uAra.x) / -d.z, son = (KAM - max(uAra.y, perde)) / -d.z, m = 1e3, esik = .0012 * (gA < 0 ? 1. : clamp(gK.z * 1.5, .35, 1.)); bool vur = false; vec3 p;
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
  if (gT) { vec3 q = tahtaIci(p); egim = mix(egim, .20 + 5.2 * q.y + .80 * q.x, smoothstep(.03, .0, tahta(p) / uTah.w)); }   // tahtanın ufku kendi boyunca akar, yatınca yer değiştirir
  c = studyo(normalize(r + vec3(0., egim, 0.) + .03 * sin(p.yzx * 7.)), yan);
  c = c * mix(b, vec3(1.), f) * mix(.16, 1., g) + b * (.035 + .055 * max(n.y, 0.)) * g + mix(vec3(.16, .21, .25), yan * .3, .5) * f * .7;
  c = c / (1. + c * .28); c = pow(c, vec3(.4545)); c = mix(c, smoothstep(0., 1., c), .45);
    renk = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.);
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
}`;
// Resim katmanları: gok (taban), arka, orta, on. Devin gözü 9 x 5 yöne bakan karelerden okunur ve imleci izler.
const KATMAN = `uniform sampler2D uGok, uArka, uOrta, uOn, uGoz; uniform vec4 uKay, uGozK; uniform vec3 uBak, uYak; vec2 gX, gZ;
vec2 yak(vec2 u, float d) { return uYak.xy + (u - uYak.xy) / (1. + uYak.z * d); }
vec4 oku(sampler2D t, vec2 u) { return textureGrad(t, u, gX, gZ); }
vec3 gozKare(vec2 g, vec2 h) { vec2 o = 1. / vec2(9., 5.); return textureGrad(uGoz, (vec2(h.x, 4. - h.y) + g) * o, gX / uGozK.zw * o, gZ / uGozK.zw * o).rgb; }
vec3 gozlu(vec3 c, vec2 u) { vec2 g = (u - uGozK.xy) / uGozK.zw, k = min(g, 1. - g); float m = uBak.z * smoothstep(.03, .10, min(k.x, k.y)); if (m <= 0.) return c;
  g = clamp(g, .02, .98); vec2 h = floor(uBak.xy), f = uBak.xy - h; return mix(c, mix(mix(gozKare(g, h), gozKare(g, h + vec2(1., 0.)), f.x), mix(gozKare(g, h + vec2(0., 1.)), gozKare(g, h + 1.), f.x), f.y), m); }
vec3 resim(vec2 u, vec2 y) { vec3 c = oku(uGok, yak(u + y * uKay.x, .06)).rgb; vec2 a = yak(u + y * uKay.y, .20); vec4 z = oku(uArka, a); c = gozlu(z.rgb, a) * step(.001, z.a) + c * (1. - z.a); z = oku(uOrta, yak(u + y * uKay.z, .55)); c = z.rgb + c * (1. - z.a); z = oku(uOn, yak(u + y * uKay.w, 1.5)); return z.rgb + c * (1. - z.a); }
`;
const LEVHA_F = ORT_L + ORTAK.replace(/^precision.*\n/, "").replace(/uniform float uZaman, uPx;/, "uniform float uPx;") + KATMAN + `
uniform sampler2D uLogo, uYeni; uniform vec4 uKes, uLogoYer, uIsik, uGolge, uGolgeY; uniform vec3 uRenk; uniform vec2 uYana; uniform float uGec, uParla; in vec3 vW, vN; in vec2 vH; in float vIc;
float kose(vec2 q) { vec2 e = abs(q) - uB.xy + uB.z; return length(max(e, 0.)) + min(max(e.x, e.y), 0.) - uB.z; }
void main() {
  // Resim çerçevenin iç açıklığına oturur, üst satırı çerçevenin altında kalmaz; en boy oranı değişmez
  float bosluk = .95 * uB.w * uP.z, oran = uB.x / (uB.x - bosluk); vec2 h = clamp(vH / uB.xy * .5 * oran + .5 + vec2(0., .5 - .5 * oran * (1. - bosluk / uB.y)), .0, 1.), u = uKes.xy + uKes.zw * h, hx = dFdx(h), hz = dFdy(h); gX = hx * uKes.zw * uIsik.w; gZ = hz * uKes.zw * uIsik.w;
  vec3 d = normalize(vW - uEye), yan = vec3(.80, .89, .96), gece = vec3(.0196, .0275, .0353); float sis = uIsik.x;
  if (uTur == 3) {   // zemin: levhanın rengi yere düşer
    vec2 p = vW.xz - uC.xz; float a = exp(-dot(p * vec2(.42, .62), p * vec2(.42, .62))), k = smoothstep(-9., -1., vW.z) * uIsik.y; vec3 c = uRenk * uRenk * a * .34 + vec3(.020, .028, .036) * exp(-dot(p, p) * .06);
    renk = vec4(c * k, clamp(.30 * k * exp(-dot(p, p) * .05), 0., 1.)); return; }
  if (uAyna.y > 0. && vW.y < uAyna.x) discard;
  float yer = (uAyna.y > 0. ? uAyna.y * exp(-(vW.y - uAyna.x) * uAyna.z) : 1.) * uAyna.w; vec3 c, n = normalize(vN);
  if (uTur == 0) {
    vec3 r = reflect(d, n), b = vec3(.86, .92, .96); float f = pow(1. - max(dot(-d, n), 0.), 4.), ic = smoothstep(.15, .95, vIc);
    c = studyo(normalize(r + vec3(0., -.35, 0.) + .03 * sin(vW.yzx * 7.)), yan); vec3 z = textureLod(uGok, clamp(uKes.xy + uKes.zw * (vH / uB.xy * .47 + .5), .01, .99), 5.).rgb; c = mix(c, z * z * 1.25, .62 * ic);   // metal, içindeki resmi de yansıtır
    c = c * mix(b, vec3(1.), f) * mix(1., .55, ic) + b * (.035 + .055 * max(n.y, 0.)) + mix(vec3(.16, .21, .25), yan * .3, .5) * f * .7; c = c / (1. + c * .28); c = pow(c, vec3(.4545)); c = mix(c, smoothstep(0., 1., c), .45);
  } else {
    float e = kose(vH); if (e > .002) discard; if (gl_FrontFacing == (uAyna.y > 0.)) { c = pow(studyo(reflect(d, -n), yan) * .5 + .01, vec3(.4545)); }
    else {
      c = resim(u, uYana);
      if (uGec > 0.) {   // sıradaki ekran: dar bir cıva dalgası soldan sağa geçer, altından yenisi çıkar
        float w = smoothstep(0., 1., clamp((uGec * 1.44 - .04 - h.x + .04 * sin(h.y * 5. + uZaman * 2.)) / .26, 0., 1.)), kab = 4. * w * (1. - w); c = mix(c, oku(uYeni, u).rgb, smoothstep(.42, .58, w));
        vec3 m = studyo(normalize(reflect(d, normalize(n + vec3(1., 0., 0.) * uM * (1. - 2. * w) * kab * 1.5 + vec3(0., .12 * sin(h.x * 21. + h.y * 9.), 0.)))), yan); m = m / (1. + m * .28); c = mix(c, pow(m, vec3(.4545)), kab * kab * .94); }
      if (uLogoYer.w > 0.) { vec2 w = (h - uLogoYer.xy) / uLogoYer.zw + uYana * uKay.w * 1.6 / uLogoYer.zw; vec2 o = max(abs(w + vec2(0., .06) - .5) - .5, 0.); c *= 1. - .5 * uP.w * textureLod(uLogo, clamp(w + vec2(0., .06), .0, 1.), 3.5).a * smoothstep(.10, 0., max(o.x * uLogoYer.z / uLogoYer.w, o.y)); vec2 q = step(abs(w - .5), vec2(.5)); vec4 y = textureGrad(uLogo, w, hx / uLogoYer.zw * uIsik.w, hz / uLogoYer.zw * uIsik.w) * q.x * q.y * uP.w; c = y.rgb + c * (1. - y.a); }
      if (uGolge.w > 0.) { vec2 s = vH - uGolge.xy + vec2(-.05, .42) * uGolge.z, y = normalize(uGolgeY.xy + 1e-4); float g = .07 + .30 * uGolge.z; s = vec2(dot(s, y) / (.34 * uGolgeY.z + g), dot(s, vec2(-y.y, y.x)) / (.085 + g)); c *= 1. - uGolge.w * exp(-1.7 * dot(s, s)); }   // tahtanın gölgesi
      c *= mix(1., mix(.50, 1., smoothstep(uB.w * .5, uB.w * 1.2 + .03, -e)), uP.z); vec3 r = reflect(d, n); c += pow(studyo(normalize(r + vec3(0., .1, 0.)), yan), vec3(.7)) * .050 * uP.z;   // camın üstündeki ışık
      float s = (h.x * .8 + h.y * .34 - uParla * 1.5 + .18) / .085; c += vec3(.30, .33, .36) * exp(-s * s) * step(.001, uParla) * uP.z; }   // üstüne gelince geçen parıltı
  }
  renk = vec4(mix(gece, c, sis), 1.) * yer;
}`;
const yum = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, yaklas = (a, b, k) => a + (b - a) * k, kis = (x, a, b) => Math.max(a, Math.min(b, x)), ucus = x => x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2;
// Dünyadan nesneye dönüş: önce düşey, sonra yatay eksen
const donme = (y, x) => { const c = Math.cos(y), s = Math.sin(y), C = Math.cos(x), Z = Math.sin(x); return [c, -s * Z, s * C, 0, C, Z, -s, -c * Z, c * C]; };
const parca = (gl, l, y, sar = gl.CLAMP_TO_EDGE) => { const an = y && gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(l, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, y ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, sar], [gl.TEXTURE_WRAP_T, sar]]) gl.texParameteri(l, k, v); };
// Görüntüler ekran kartına her karede en çok bir tane gider; hareket sürerken yükleme takılma yapmaz
let yuk = Promise.resolve(); const sirayla = () => yuk = yuk.then(() => new Promise(r => { if (document.hidden) r(); else requestAnimationFrame(() => setTimeout(r)); }));
async function resimOku(gl, adres) { const r = await fetch(adres); if (!r.ok) throw Error(adres); const b = await createImageBitmap(await r.blob(), { imageOrientation: "flipY", premultiplyAlpha: "premultiply" }); await sirayla(); const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); parca(gl, gl.TEXTURE_2D, true, gl.CLAMP_TO_EDGE); const o = { x, en: b.width, oran: b.width / b.height }; b.close(); return o; }
const tekRenk = (gl, r) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(r)); parca(gl, gl.TEXTURE_2D); return { x, en: 1, oran: 1.6 }; };
// Resmin kutuyu kaplayan bölümü: [sol, alt, en, boy] doku payıyla. z < 1: katmanlar kayarken kenar açılmasın diye biraz içeriden
const kesit = (oran, kutu, [px, py], z) => { const f = kutu > oran ? [1, oran / kutu] : [kutu / oran, 1]; return [(1 - f[0]) * px + f[0] * (1 - z) / 2, (1 - f[1]) * (1 - py) + f[1] * (1 - z) / 2, f[0] * z, f[1] * z]; };

// Kayan katmanların kenarı görünmesin diye resme ne kadar yakından bakılır
// (kay: katmanların kayma miktarı)
export const zumu = kay => 1 - 2 * .34 * Math.max(...kay.map(Math.abs));

// olc(): nesnelerin ekrandaki yeri (piksel). projeler: her projenin { taban: [görüntüler], kat: katmanların adı ya da boş, kay: [gok, arka, orta, on], yer, logo, goz } bilgisi.
// taban birden çoksa öndeki levhada sırayla gösterilir. goz: [sol, üst, en, boy], devin gözünün resimdeki yeri.
const TB = .74;   // sörf tahtasının boyu
export function dunya(c, { olc, projeler }) {
  const K = 7, D = { p: 0, hedef: 0, ac: 0, acik: 0, sure: .95, bitti: null, yarim: null, kutu: null, kip: true, fare: null, tur: "", dokundu: -99, guc: 0, s: 0, goz: [0, 0], egim: [0, 0], ad: [0, 0], calk: 0, tahta: 0, tahtaYer: [0, 0, 0], durak: null, karan: 0, yaz: { a: 0, b: 0, g: 1 }, ust: -1, bas: -1, halka: 0, sur: false, sayfa: null, bakis: [0, 0],
    damla: [.115, .085, .062, .045, .034, .026].map((r, i) => ({ r, b: r, x: -.3 * i, y: -.82, z: .2, vx: 0, vy: 0, vz: 0 })) };
  let M = olc(), P = projeler(), N = P.length, ilk = null, adlar = [], atlas = null, atlasBoy = null, doku = [], H = null, lev = null, V = P.map(() => ({ v: 0, b: 0, par: 0, bx: 0, by: 0, yx: 0, yy: 0, golge: [0, 0, 0, 0], yon: [1, 0, 1] })), E = P.map(() => ({ a: 0, b: 0, g: 1, z: 0 }));
  const mod = p => ((Math.round(p) % N) + N) % N, X = (S, x) => (x - S.en / 2) * S.px, Y = (S, y) => (S.yuk / 2 - y) * S.px, KP = S => Math.max(3.1, 1.12 * S.yuk * S.px);
  const kutuYeri = (S, k) => ({ kose: (k.kose || 0) * S.px, x: X(S, k.x + k.en / 2), y: Y(S, k.y + k.boy / 2), hx: k.en / 2 * S.px, hy: k.boy / 2 * S.px });
  // Kuyruktaki yer: 0 önde, 1 ve sonrası sağa doğru dizilip uzaklaşır, 0'ın altı sola çıkıp gider
  const ACI = .52;
  function yeri(F, k, G) {
    const r = F.hx, g = 1 - G; if (k < 0) { const m = -k; return { x: F.x - r * 2.5 * m, y: F.y, z: r * .5 * m, rx: 0, ry: .95 * m, sis: 1, op: 1 - yum((m - .55) / .4) }; }
    const a = Math.min(k, 1), b = Math.max(k - 1, 0);
    return { x: F.x + r * ((1.10 + Math.cos(ACI)) * a + .72 * b), y: F.y - g * F.hy * (1.5 + .35 * k), z: r * (-.05 - Math.sin(ACI) * a - .62 * b + .22 * Math.sin(Math.PI * a)) - g * F.hy * 1.2, rx: g * 1.05, ry: ACI * Math.sin(a * Math.PI / 2), sis: Math.exp(-.26 * a - .42 * b) * (1 - .75 * g), op: 1 };
  }
  // Bu karede hangi levha nerede
  function hesapla(S) {
    const F = kutuYeri(S, M.yuva), G = SAKIN ? 1 : yum((D.s - .10) / .82), e = ucus(D.ac), L = []; F.y += D.kay || 0;
    if (D.sayfa) {   // detaydan detaya: açık olan sola (geri giderken sağa) çıkar, sıradaki yanından gelir
      const q = D.sayfa, g = ucus(q.g), w = S.en * S.px * 1.08, t = (T, i, x, ry) => ({ i, k: 0, ...T, x: T.x + x, z: -.5 * Math.sin(g * Math.PI), rx: 0, ry, sis: 1, op: 1, duz: 1, kose: T.kose });
      return { F, G, e: 1, L: [t(q.T1, q.b, q.yon * (1 - g) * w, q.yon * .55 * (1 - g)), t(q.T0, q.a, -q.yon * g * w, -q.yon * .55 * g)].map((l, j) => j ? { ...l, sis: 1 - D.karan } : l), on: null }; }
    if (D.s > .02 && D.kip) for (let i = 0; i < N; i++) { const k0 = N > 1 ? ((i - D.p) % N + N) % N : 0; for (const k of k0 > N - 1 && N > 1 ? [k0, k0 - N] : [k0]) {
      if (k > 5.5) continue; const v = yeri(F, k, G), h = V[i], T0 = S.t, l = { i, k, hx: F.hx, hy: F.hy, ...v, duz: 0 }; if (k > N - 1) l.op *= yum((N - k - .25) / .6);
      const on = Math.max(0, 1 - Math.abs(k)); l.y += (.012 * Math.sin(T0 * .8 + i * 1.7) + .010 * h.v) * F.hy * 2; l.ry += .016 * Math.sin(T0 * .5 + i * 2.1); l.z += F.hx * (.06 * h.v - .09 * h.b); l.ry += h.bx * .13 * h.v * on - .14 * h.v * (1 - on); l.rx -= h.by * .10 * h.v * on; l.ry += h.yx * .030; l.rx -= h.yy * .030; l.y -= Math.abs(h.yy) * .012;   // tahtanın bastığı yana hafifçe yatar
      if (e > 0) { if (Math.abs(k) < .5) { const T = D.kutu || F, b = Math.sin(e * Math.PI); l.duz = e; l.kose = T.kose || 0; for (const a of ["x", "y", "hx", "hy"]) l[a] = yaklas(l[a], T[a], e); l.z = yaklas(l.z, 0, e) + b * F.hy * .35; l.rx = yaklas(l.rx, 0, e) - b * .10; l.ry = yaklas(l.ry, 0, e) - b * .38; l.sis *= 1 - D.karan * yum(e * 1.25); } else { l.z -= e * F.hy * 3; l.op *= Math.max(0, 1 - e * 2.2); } }
      if (l.op * l.sis > .012) L.push(l); } }
    // Yan yana duran levhalar ne kadar eğilirse eğilsin, karşılıklı kenarları arasında hep boşluk kalır: gerekirse arkadaki yana çekilir
    const sira = L.filter(l => l.k > -.999).sort((a, b) => a.k - b.k); for (let i = 1; i < sira.length; i++) { const a = sira[i - 1], b = sira[i]; if (a.k >= 1) break; const g = kenarAra(S, a, b), pay = F.hx * .058 - yum(a.k) * F.hx * .9, n = pay - g; b.x += .5 * (n + Math.hypot(n, .02)) * (1 - b.z / KP(S));
      const w = yum(a.k / .12); if (w > 0) { const A = dondur(a), B = dondur(b), q = Math.max(...[1, -1].map(s => { const x = -b.hx * 1.034, y = s * b.hy * 1.034, d = [B[0] * x + B[1] * y + b.x - a.x, B[3] * x + B[4] * y + b.y - a.y, B[6] * x + B[7] * y + b.z - a.z]; return A[2] * d[0] + A[5] * d[1] + A[8] * d[2]; })) + F.hx * .10; b.z -= w * .5 * (q + Math.hypot(q, .02)) / A[8]; } }   // geçişte biri ötekinin arkasından gelirken yüzeyine değmez
    L.sort((a, b) => b.z - a.z); return { F, G, e, L, on: L.find(l => Math.abs(l.k) < .5) };
  }
  const dondur = l => donme(l.ry + D.egim[0] * (1 - l.duz) * .6, l.rx + D.egim[1] * (1 - l.duz) * .7);
  // Soldaki levhanın sağ kenarı ile sağdakinin sol kenarı arasında ekranda görünen boşluk (çerçeve dahil)
  const kenarX = (S, l, yon) => { const m = dondur(l), kal = Math.min(l.hx, l.hy) * .034, kp = KP(S); return [1, -1].map(s => { const x = yon * (l.hx + kal), y = s * (l.hy + kal), t = kp / (kp - (m[6] * x + m[7] * y + l.z)); return D.goz[0] + (m[0] * x + m[1] * y + l.x - D.goz[0]) * t; }); };
  const kenarAra = (S, a, b) => { const p = kenarX(S, a, 1), q = kenarX(S, b, -1); return Math.min(q[0] - p[0], q[1] - p[1]); };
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
  const S = sahne(c, DUNYA, { ana: DUNYA_ANA, pay: true, adlar: ["uYazi", "uSay", "uKut[0]", "uUv[0]", "uYer[0]", "uSat[0]", "uYon[0]", "uKutB", "uUvB", "uMrk", "uMorf", "uDamla[0]", "uFare", "uGoz", "uAra", "uTM", "uTah", "uUvT", "uLevS", "uLevM[0]", "uLevC[0]", "uLevB[0]"],
    dikey: S => { M = olc(); if (!ilk) return 3; const g = ilk.kutu[0] * 2 - ilk.pay * 1.2, y = ilk.kutu[1] * 2 - ilk.pay * .8; return Math.max(y / .78, g / .9 * M.giris.boy / S.en) * S.yuk / M.giris.boy; },
    onceki: S => { H = hesapla(S); const gl = S.gl; gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (lev && H.L.length) lev.ciz(S, H); },
    kur: S => { const { gl, U } = S, y = yazilar.call(S), duz = (f, n) => y.L.flatMap(f).concat(Array(n * (2 - y.L.length)).fill(0)); let yak = .3, uzak = -.3, b = null; const kut = (x0, y0, x1, y1) => { b = b ? [Math.min(b[0], x0), Math.min(b[1], y0), Math.max(b[2], x1), Math.max(b[3], y1)] : [x0, y0, x1, y1]; };
      for (const l of y.L) { if (!l.a) continue; const w = l.kut[0] * l.kut[2], h = l.kut[1] * l.kut[2], e = Math.abs(Math.sin(l.don[0])) * w + Math.abs(Math.sin(l.don[1])) * h + .25; yak = Math.max(yak, l.c[2] + e); uzak = Math.min(uzak, l.c[2] - e); const k = K / (K - l.c[2] - e * .6) * 1.06 + .03; kut(l.c[0] * K / (K - l.c[2]) - w * k - .12, l.c[1] * K / (K - l.c[2]) - h * k - .12, l.c[0] * K / (K - l.c[2]) + w * k + .12, l.c[1] * K / (K - l.c[2]) + h * k + .12); }
      const nok = (p, r) => { yak = Math.max(yak, p[2] + r); uzak = Math.min(uzak, p[2] - r); const k = K / (K - p[2] - r), x = D.goz[0] + (p[0] - D.goz[0]) * k, z = D.goz[1] + (p[1] - D.goz[1]) * k; kut(x - r * k, z - r * k, x + r * k, z + r * k); }; for (const p of D.damla) if (p.b > .002) nok([p.x, p.y, p.z], p.b + .16); if (D.tahta > .02) nok(D.tahtaYer, .52 * TB + .06);
      // Yalnız metalin bulunduğu dikdörtgen hesaplanır
      if (!b) return false; const o = S.gen / S.en, cx = v => (v / S.px + S.en / 2) * o, cy = v => (v / S.px + S.yuk / 2) * o, x0 = Math.max(0, Math.floor(cx(b[0]))), y0 = Math.max(0, Math.floor(cy(b[1]))), x1 = Math.min(S.gen, Math.ceil(cx(b[2]))), y1 = Math.min(S.uz, Math.ceil(cy(b[3]))); if (x1 <= x0 || y1 <= y0) return false; gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, x1 - x0, y1 - y0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(U.uYazi, 0);
      gl.uniform1i(U.uSay, y.L.length); gl.uniform4fv(U["uKut[0]"], duz(l => l.kut, 4)); gl.uniform4fv(U["uUv[0]"], duz(l => l.uv, 4)); gl.uniform3fv(U["uYer[0]"], duz(l => l.c, 3)); gl.uniform4fv(U["uSat[0]"], duz(l => l.sat, 4)); gl.uniformMatrix3fv(U["uYon[0]"], false, duz(l => donme(...l.don), 9));
      const e = y.ek; gl.uniform1f(U.uMorf, e?.morf || 0); if (e) { gl.uniform4f(U.uKutB, ...e.kutB); gl.uniform4f(U.uUvB, ...e.uvB); gl.uniform4f(U.uMrk, ...e.mrk); }
      gl.uniform4fv(U["uDamla[0]"], D.damla.flatMap(p => [p.x, p.y, p.z, p.b])); gl.uniform3f(U.uFare, ...(D.dunya || [0, 9]), D.guc); gl.uniform2f(U.uGoz, ...D.goz); gl.uniform2f(U.uAra, Math.min(yak, 5.6), uzak); gl.uniform4f(U.uTah, ...D.tahtaYer, D.tahta * TB); const pl = D.tahta > .02 ? H.L.filter(l => l.op > .5).slice(-2) : []; gl.uniform1i(U.uLevS, pl.length); if (pl.length) { const s = pl.length === 1 ? [pl[0], pl[0]] : pl, kal = l => Math.min(l.hx, l.hy) * .034; gl.uniformMatrix3fv(U["uLevM[0]"], false, s.flatMap(dondur)); gl.uniform3fv(U["uLevC[0]"], s.flatMap(l => [l.x, l.y, l.z])); gl.uniform4fv(U["uLevB[0]"], s.flatMap(l => [l.hx + kal(l), l.hy + kal(l), Math.min(l.hx, l.hy) * .085 + kal(l), KP(S)])); } gl.uniform4f(U.uUvT, ...tht.uv); gl.uniformMatrix3fv(U.uTM, true, D.tahtaM || [1, 0, 0, 0, 1, 0, 0, 0, 1]); },
    kare: (S, dt) => {
      const u = k => dt ? 1 - Math.exp(-dt * k) : 1; if (dt) M = olc(M); const hs = M.s; D.s = Math.abs(hs - D.s) < .0004 ? hs : yaklas(D.s, hs, u(11)); D.kay = -M.ust * S.px;
      const eski = D.p; D.p = Math.abs(D.hedef - D.p) < .0006 ? D.hedef : yaklas(D.p, D.hedef, u(D.sur ? 26 : 7.5)); D.hiz = dt ? yaklas(D.hiz || 0, (D.p - eski) / dt, u(10)) : 0; D.calk = yaklas(D.calk, .0016 + Math.min(.012, Math.abs(D.hiz) * .006) + .010 * Math.sin(D.ac * Math.PI), u(6));
      if (D.ac !== D.acik) { const o = D.ac; D.ac = D.acik ? Math.min(1, D.ac + dt / D.sure) : Math.max(0, D.ac - dt / D.sure); if (D.yarim && (D.acik ? D.ac >= .58 && o < .58 : D.ac <= .5 && o > .5)) { D.yarim(); D.yarim = null; } if (D.ac === D.acik) { D.bitti?.(); D.bitti = null; } }
      // Adın değişmesi: öndeki proje hangisiyse metal ona akar; hızlı kaydırınca aradakiler atlanır
      const y = D.yaz, on = mod(D.hedef); if (y.g < 1) { y.g = Math.min(1, y.g + dt / (on === y.b ? .85 : .35)); if (y.g === 1) y.a = y.b; } if (y.g === 1 && on !== y.b && adlar[on]?.a) { y.a = y.b; y.b = on; y.g = SAKIN ? 1 : 0; if (SAKIN) y.a = on; atlasKur(); } if (y.g > .62 && D.adi !== y.b) { D.adi = y.b; S.adOldu?.(y.b); }
      const sure = S.t - D.dokundu, fareVar = D.fare && D.tur === "mouse", bos = !D.fare || sure > (fareVar ? 1e9 : 2.2), f = D.fare ? [(D.fare[0] - S.en / 2) * S.px, (S.yuk / 2 - D.fare[1]) * S.px] : [0, 0], dur = !D.fare || sure > 2.6, n = dur ? [.42 * Math.sin(S.t * .37), .30 * Math.sin(S.t * .53)] : [f[0] / (S.en / 2 * S.px), f[1] / (S.yuk / 2 * S.px)]; if (!bos) D.dunya = f;
      D.guc = yaklas(D.guc, bos || sure > 2.4 ? 0 : 1, u(5)); if (!SAKIN) { D.goz = [yaklas(D.goz[0], n[0] * .62, u(3.5)), yaklas(D.goz[1], n[1] * .40, u(3.5))]; D.egim = [yaklas(D.egim[0], -n[0] * .15, u(4)), yaklas(D.egim[1], n[1] * .10, u(5))]; }
      const h = hesapla(S), gx = ilk ? ilk.kutu[0] - .3 : 2, hy = adY(S); if (!SAKIN) D.ad = [yaklas(D.ad[0], -kis((bos ? gx * Math.sin(S.t * .42) * .46 : f[0]) / gx, -1, 1) * .10, u(4)), yaklas(D.ad[1], bos ? 0 : kis(f[1] - hy, -2, 2) * .10, u(4))];
      // Üstüne gelinen levha öne çıkar ve imlece doğru eğilir; basılınca içeri çöker
      V.forEach((h, i) => { const ustte = D.ust === i && D.ac === 0 && !D.sur; h.v = yaklas(h.v, ustte ? 1 : 0, u(7)); h.b = yaklas(h.b, D.bas === i ? 1 : 0, u(D.bas === i ? 22 : 9)); h.par = ustte ? Math.min(1.2, h.par + dt / .85) : h.v < .05 ? 0 : h.par; if (ustte) { const l = H?.L.find(l => l.i === i); if (l) { h.bx = yaklas(h.bx, kis((f[0] - l.x) / l.hx, -1, 1), u(9)); h.by = yaklas(h.by, kis((f[1] - l.y) / l.hy, -1, 1), u(9)); } } });
      // Öndeki levhanın ekranları sırayla değişir
      E.forEach((q, i) => { const n = P[i].taban.length; if (q.g < 1) { q.g = Math.min(1, q.g + dt / (D.ac > 0 ? .3 : 1.25)); if (q.g === 1) { q.a = q.b; S.ekranOldu?.(i, q.b); } return; } if (n < 2 || SAKIN || i !== on || D.ac > 0 || D.acik || Math.abs(D.hedef - D.p) > .02 || D.s < .8) { q.z = 0; return; } q.z += dt; const s = (q.b + 1) % n; if (q.z > 2.7 && doku[i]?.k?.taban[s]) { q.b = s; q.g = 0; q.z = 0; } });
      if (D.sayfa) { D.sayfa.g = Math.min(1, D.sayfa.g + dt / .72); if (D.yarim && D.sayfa.g > .55) { D.yarim(); D.yarim = null; } if (D.sayfa.g === 1) { D.bitti?.(); D.bitti = null; } }
      // İmleç durunca damlalar birleşip sörf tahtası olur ve sayfada dolaşır (tahta.js). İmleç kıpırdayınca yeniden damlalara ayrılır.
      const gw = S.en / 2 * S.px, gh = S.yuk / 2 * S.px, surf = !SAKIN && D.ac === D.acik && !D.sayfa && !D.sur && (fareVar ? sure > 1.6 : S.t - Math.max(D.dokundu, 0) > (D.s > .5 ? 1.4 : 6)); D.tahta = yaklas(D.tahta, surf ? 1 : 0, u(surf ? 3.4 : 7)); if (!surf && D.tahta < .01) { D.tahta = 0; D.surer = false; }
      if (D.tahta > 0 && dt) { if (!D.surer) { const b = D.damla[0]; surucu.basla([b.x, b.y, b.z], [b.vx, b.vy, b.vz]); D.surer = true; } const r = surucu.adim(dt); D.tahtaYer = r.p; D.tahtaM = r.M;
        // Sayfa kayınca adla birlikte ekrandan çıktıysa damlaya döner, göründüğü yerden yeniden doğar
        const uzak = Math.max(...[gw, gh].map((g, i) => Math.abs((r.p[i] - D.goz[i]) * K / (K - r.p[2]) + D.goz[i]) / g)); if (uzak > 1.3) { D.tahta = 0; D.surer = false; } }
      // Tahta bir levhanın önünden geçerken gölgesi cama düşer, levha da onun ağırlığıyla hafifçe yatar
      V.forEach((h_, i) => { const l = D.tahta > .02 && h.L.find(l => l.i === i && l.op > .5); let tx = 0, ty = 0; h_.golge[3] = 0;
        if (l) { const p = D.tahtaYer, kp = KP(S), sx = D.goz[0] + (p[0] - D.goz[0]) * K / (K - p[2]), sy = D.goz[1] + (p[1] - D.goz[1]) * K / (K - p[2]), q = [D.goz[0] + (sx - D.goz[0]) * (kp - p[2]) / kp - l.x, D.goz[1] + (sy - D.goz[1]) * (kp - p[2]) / kp - l.y, p[2] - l.z], m = dondur(l), y = j => m[j] * q[0] + m[3 + j] * q[1] + m[6 + j] * q[2], b = j => m[j] * D.tahtaM[0] + m[3 + j] * D.tahtaM[1] + m[6 + j] * D.tahtaM[2], x_ = y(0), y_ = y(1), z_ = y(2), bx = b(0), by = b(1);
          if (z_ > -.02) { h_.golge = [x_, y_, Math.max(0, z_), .62 * D.tahta / (1 + 1.5 * Math.max(0, z_))]; h_.yon = [bx, by, Math.max(.3, Math.hypot(bx, by))]; }
          const w = D.tahta * Math.exp(-Math.max(0, Math.abs(z_) - .1) * 7) * yum((l.hx + .35 - Math.abs(x_)) / .3) * yum((l.hy + .35 - Math.abs(y_)) / .3); tx = w * kis(x_ / l.hx, -1, 1); ty = w * kis(y_ / l.hy, -1, 1); }
        h_.yx = yaklas(h_.yx, tx, u(5)); h_.yy = yaklas(h_.yy, ty, u(5)); });
      // Damla zinciri: adın altında süzülür, kaydırınca öndeki levhanın çevresine geçer, imleç gelince onu izler
      const in_ = i => yum((D.s * 1.5 - .3 - i * .05) / .8), on_ = h.on, hedefi = i => { const m = on_ ? in_(i) : 0, k = on_ ? cevre(on_, .06 + S.t * .024 - i * .035) : [0, 0, 0], g = D.kip || D.ac < 1 ? [gx * Math.sin(S.t * .42 - i * .1) * .92, hy - (ilk ? ilk.kutu[1] - .10 : .82) + .04 * Math.sin(S.t * .97 + 1), .2] : [gw * .9 * Math.sin(S.t * .23 - i * .06), gh * .82 * Math.cos(S.t * .31 - i * .06), .2]; return g.map((x, j) => yaklas(x, k[j], m)); };
      // Tıklanabilir bir levhanın üstünde damlalar imlecin çevresinde halka olur. Tahta varken bütün damlalar onun içindedir.
      D.halka = yaklas(D.halka, D.ust >= 0 && fareVar && !surf && !D.sur && D.ac === 0 ? 1 : 0, u(8)); const isin = (q, z) => [D.goz[0] + (q[0] - D.goz[0]) * (K - z) / K, D.goz[1] + (q[1] - D.goz[1]) * (K - z) / K, z], izde = D.tahta > .05 && D.tahtaM;
      D.damla.forEach((p, i) => { let t, k, y, uz = 0;
        if (izde) { const o = .26 - i * .11; t = [0, 1, 2].map(j => D.tahtaYer[j] + D.tahtaM[j] * o); k = 95; y = 15; }
        else if (D.halka > .5 && !izde) { const a = S.t * 2.4 + i * Math.PI / 3, r = .20 - .05 * (V[D.ust]?.b || 0); t = isin([f[0] + Math.cos(a) * r, f[1] + Math.sin(a) * r], .34); k = 150; y = 17; }
        else if (!i) { t = bos ? hedefi(0) : [...f, .24]; k = bos ? 14 : 60; y = bos ? 7 : 11; }
        else { const q = D.damla[i - 1]; t = [q.x, q.y, q.z]; k = 40 - i * 4; y = 7.5; uz = .10 + p.r * .7; }
        const dx = t[0] - p.x, dy = t[1] - p.y, dz = t[2] - p.z, l = Math.hypot(dx, dy) || 1, q = Math.max(0, l - uz) / l;
        if (SAKIN || !dt) { if (SAKIN) [p.x, p.y, p.z] = hedefi(i); } else { p.vx += (dx * q * k - p.vx * y) * dt; p.vy += (dy * q * k - p.vy * y) * dt; p.vz += (dz * 30 - p.vz * 9) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
        p.b = yaklas(p.r * (1 + .05 * Math.sin(S.t * 1.3 + i)), .038, D.halka) * (1 - yum(D.tahta * 1.25 - .2)); });
      // Dev doğrudan imlece bakar; imleç durup tahta dolaşmaya başlayınca gözü tahtaya kayar
      const gb = D.tahta > .3 ? D.tahtaYer : D.fare ? f : [gw * .55 * Math.sin(S.t * .45), gh * .5 * Math.sin(S.t * .31)], sw = h.L.find(l => P[l.i].goz); if (sw && !SAKIN) { const g = P[sw.i].goz, gx1 = sw.x + (g[0] + g[2] / 2 - .5) * 2 * sw.hx, gy1 = sw.y + (.5 - g[1] - g[3] / 2) * 2 * sw.hy; D.bakis = [yaklas(D.bakis[0], kis((gb[0] - gx1) / 1.5, -1, 1), u(7)), yaklas(D.bakis[1], kis((gb[1] - gy1) / 1.3, -1, 1), u(7))]; bakisOrtak = D.bakis; }
    } });
  if (!S) return null;
  // Tahtanın çevresinde gördükleri: ekranın sınırları, ana ad, öndeki levha ve sağındaki
  const surucu = tahtaSur(() => { const h = hesapla(S), y = D.acik ? "detay" : D.s < .22 ? "giris" : D.s > .9 && Math.abs(D.hedef - D.p) < .02 && h.on ? "proje" : "ara", l = k => k && { ...k, m: dondur(k) }, z = adZ(), yan = h.L.find(k => k.k > .8 && k.k < 1.2);
    return { K, kp: KP(S), goz: D.goz, gw: S.en / 2 * S.px, gh: S.yuk / 2 * S.px, yer: y, kart: y === "proje" ? l(h.on) : null, komsu: y === "proje" ? l(yan) : null, yazi: y === "giris" && ilk ? { a: ilk, olcu: 1, c: [0, adY(S) * (K - z) / K, z], m: donme(D.ad[0], D.ad[1] + 1.05 * yum(kis(D.s, 0, 1) * 1.1)) } : null }; });
  let tht = null; const gl = S.gl, isle = () => { if (SAKIN || S.durdu) S.adim(0); else S.uyan(); };
  // Uzaklık alanları tek dokuda durur: ana ad ve o an görünen iki proje adı
  function atlasKur() { tht = tht || tahtaAlani(); const l = [tht, ilk, ...new Set([adlar[D.yaz.a], adlar[D.yaz.b]])].filter(a => a?.a), w = Math.max(...l.map(a => a.w)), h = l.reduce((t, a) => t + a.h, 0); if (!atlas || w > atlasBoy[0] || h > atlasBoy[1]) { atlasBoy = [Math.max(w, atlasBoy?.[0] || 0), Math.max(h, atlasBoy?.[1] || 0)]; if (atlas) gl.deleteTexture(atlas); atlas = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R16F, ...atlasBoy); parca(gl, gl.TEXTURE_2D); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); let y = 0; for (const a of l) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, a.w, a.h, gl.RED, gl.FLOAT, a.a); a.uv = [.5 / atlasBoy[0], (y + .5) / atlasBoy[1], (a.w - 1) / atlasBoy[0], (a.h - 1) / atlasBoy[1]]; y += a.h; } }
  const nefes = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 40)); let anahtar = "", sira = 0;
  async function yaziKur() { const m = olc(), k = JSON.stringify([m.giris.satirlar, m.adlar]); if (k === anahtar) return; const n = ++sira, yeni = JSON.stringify(m.giris.satirlar) !== JSON.stringify(ilk?.sat); anahtar = k;
    try { await document.fonts.load("40px Anton", m.giris.satirlar.join("") + m.adlar.flatMap(x => x.satirlar).join("") + "ğÖ"); } catch { } if (n !== sira) return; if (yeni) { ilk = yaziAlani(m.giris.satirlar, { orta: true, ara: 1.26 }); ilk.sat = m.giris.satirlar; } ilk.uv = null; adlar = adlar.map(a => a?.a ? a : undefined); atlasKur(); S.boyutla(); if (!S.veri) { S.veri = true; M = olc(); D.s = M.s; D.kay = -M.ust * S.px; S.adim(0); yerles(); } isle();
    const l = m.adlar.map((x, i) => i).sort((a, b) => Math.abs(a - D.hedef) - Math.abs(b - D.hedef)); for (const i of l) { await nefes(); if (n !== sira) return; const x = m.adlar[i], a = yaziAlani(x.satirlar, { ara: x.oran, yumusak: 26, harfAra: .04, boy: 96 }); adlar[i] = a; if (i === D.yaz.a || i === D.yaz.b) { atlasKur(); S.adlarHazir = true; document.documentElement.classList.add("metal"); isle(); } } }
  const yerles = () => { D.damla.forEach((p, i) => { [p.x, p.y, p.z] = [-.22 * i, adY(S) - ilk.kutu[1] + .10, .2]; }); };
  S.D = D; S.surucu = surucu; S.olcum = () => H; S.yaziOlcum = () => yazilar.call(S); S.yerlesti = () => { if (S.veri) yaziKur(); };
  // Yalnız öne yakın levhaların görüntüleri bellekte tutulur: proje sayısı artsa da yük artmaz
  const sil = k => [...k.taban, k.arka, k.orta, k.on, k.logo, k.goz].forEach(x => x && gl.deleteTexture(x.x));
  function dokular() { const o = mod(D.hedef); P.forEach((p, i) => { const u = Math.min(Math.abs(i - o), N - Math.abs(i - o)), d = doku[i], al = a => resimOku(gl, a + ".webp");
      if (u <= 3 && !d) { const y = doku[i] = { k: null }, k = p.kat; Promise.all([al(p.taban[0]), ...(k ? ["arka", "orta", "on"].map(x => al(`${k}-${x}`)) : [null, null, null]), p.logo ? resimOku(gl, p.logo.ad) : null, p.goz ? al(`${k}-goz`) : null]).then(([t, arka, orta, on, logo, goz]) => { const k = { taban: [t], arka, orta, on, logo, goz }; if (doku[i] !== y) return sil(k); y.k = k; isle(); if (i === mod(D.hedef)) kalan(i); }).catch(() => { doku[i] = null; }); }
      else if (u > 7 && d?.k) { sil(d.k); doku[i] = null; E[i] = { a: 0, b: 0, g: 1, z: 0 }; } }); kalan(o); }
  // Öndeki levhanın öteki ekranları, levha göründükten sonra sırayla gelir
  async function kalan(i) { const y = doku[i], p = P[i]; if (!y?.k || y.kalan) return; y.kalan = true; for (let j = 1; j < p.taban.length; j++) { try { const x = await resimOku(gl, p.taban[j] + ".webp"); if (doku[i] !== y) return gl.deleteTexture(x.x); y.k.taban[j] = x; } catch { return; } } }
  lev = levhaCizer(gl, S, D, { doku: i => doku[i]?.k, proje: i => P[i], KP, dondur, V, E });
  S.ilk = yaziKur(); S.ilk.then(dokular);
  S.git = (p, an) => { D.sur = false; if (p === D.hedef && !an) return; D.hedef = p; if (an || SAKIN) D.p = p; dokular(); isle(); };
  // Sürüklerken levhalar parmağı ya da imleci birebir izler
  S.sur = p => { D.sur = true; D.hedef = p; isle(); };
  S.ustte = i => { D.ust = i; }; S.basildi = i => { D.bas = i; }; S.ekran = i => E[i].b;
  S.sayfala = (a, b, k0, k1, yon, yarim) => new Promise(ok => { D.bitti?.(); D.sayfa = { a, b, g: 0, yon, T0: kutuYeri(S, k0), T1: kutuYeri(S, k1) }; D.yarim = yarim; D.kutu = D.sayfa.T1; D.ac = D.acik = 1; D.bitti = ok; S.uyan(); }); S.sayfaBitti = () => { D.sayfa = null; };
  S.yenile = () => { P = projeler(); doku.forEach(d => d?.k && sil(d.k)); doku = []; E.forEach(q => Object.assign(q, { a: 0, b: 0, g: 1, z: 0 })); dokular(); };
  // v = 1: öndeki levha ekrandaki kutuya uçar; v = 0: kutudan yerine döner. yarim: içeriğin belireceği an
  S.ac = (v, k, { yarim, sure = .95 } = {}) => new Promise(ok => { D.bitti?.(); D.yarim = yarim; D.sure = sure; if (k) D.kutu = kutuYeri(S, k); D.acik = v ? 1 : 0; if (SAKIN || !k && !D.kutu) { D.ac = D.acik; D.yarim?.(); D.yarim = null; isle(); ok(); } else { D.bitti = ok; S.uyan(); } });
  S.kes = () => { const b = D.bitti; D.bitti = D.yarim = null; b?.(); };
  S.kip = v => { D.kip = v; isle(); };
  // Ekrandaki noktanın altında hangi levha var? -1: hiçbiri
  S.neresi = (x, y) => { if (!H) return -1; const wx = (x - S.en / 2) * S.px, wy = (S.yuk / 2 - y) * S.px, kp = KP(S); for (const l of H.L) { const m = dondur(l), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const px = a * l.hx, py = b * l.hy, w = [m[0] * px + m[1] * py + l.x, m[3] * px + m[4] * py + l.y, m[6] * px + m[7] * py + l.z], t = kp / (kp - w[2]); return [D.goz[0] + (w[0] - D.goz[0]) * t, D.goz[1] + (w[1] - D.goz[1]) * t]; }); if (q.every((a, i) => { const b = q[(i + 1) % 4]; return (b[0] - a[0]) * (wy - a[1]) - (b[1] - a[1]) * (wx - a[0]) >= 0; })) return l.i; } return -1; };
  // Tahta dolaşırken elin titremesi onu bozmaz: imleç yerinden gerçekten ayrılmalı
  const oyna = e => { if (D.tahta > .3 && e.type === "pointermove" && e.pointerType === "mouse" && D.durak && Math.hypot(e.clientX - D.durak[0], e.clientY - D.durak[1]) < 7) return; D.fare = D.durak = [e.clientX, e.clientY]; D.tur = e.pointerType; D.dokundu = S.t; };
  addEventListener("pointermove", oyna, { passive: true }); addEventListener("pointerdown", e => { if (S.durdu) return; oyna(e); S.vur((e.clientX - S.en / 2) * S.px, (S.yuk / 2 - e.clientY) * S.px); if (!SAKIN) D.damla.forEach((p, i) => { const a = i * 2.1 + S.t; p.vx += Math.cos(a) * 5; p.vy += Math.sin(a) * 5; p.vz += 2.5 * Math.sin(i * 1.7); }); }, { passive: true }); document.documentElement.addEventListener("pointerleave", () => { D.fare = null; D.tur = ""; D.dokundu = S.t; });
  if (SAKIN) addEventListener("scroll", () => { if (S.veri) { M = olc(); S.adim(0); } }, { passive: true });
  return S;
}

function levhaCizer(gl, S, D, { doku, proje, KP, dondur, V, E }) {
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
    const k = doku(l.i), p = proje(l.i), m = dondur(l), e = E[l.i], t0 = k?.taban[e.a] || k?.taban[0] || bosA, t1 = e.g < 1 && k?.taban[e.b], oran = l.hx / l.hy, yr = p.yer.map((v, i) => yaklas(v, p.yerAc[i], l.duz)), kes = kesit(k ? t0.oran : 1.6, oran, yr, p.zum);
    // Bakış yana kayınca katmanlar uzaklıkları kadar, şekilleri değişmeden kayar; gökyüzü kendi kendine ağır ağır sürüklenir
    const b = 1 - l.duz, h_ = V[l.i], yana = [kis(-D.goz[0] * .10 + D.egim[0] + h_.bx * .16 * h_.v + (l.k > 0 ? .20 * Math.min(1, l.k) : 0), -.34, .34) * b, kis(-D.goz[1] * .10 - D.egim[1] + h_.by * .12 * h_.v, -.34, .34) * b * t0.oran];
    [t0, k?.arka, k?.orta, k?.on, k?.logo, k?.goz, t1].forEach((x, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, (x || saydam).x); }); gl.uniformMatrix3fv(U.uM, false, m); gl.uniform3f(U.uC, l.x, l.y, l.z);
    const kucuk = Math.min(l.hx, l.hy), kal = kucuk * .034 * (1 - .55 * l.duz); gl.uniform4f(U.uB, l.hx, l.hy, yaklas(kucuk * .085, l.kose || 0, l.duz), kal); gl.uniform4f(U.uKes, ...kes); gl.uniform4f(U.uKay, ...p.kay); gl.uniform2f(U.uYana, ...yana);
    gl.uniform4f(U.uIsik, l.sis * (k ? 1 : .8), 1, 0, ayna ? 6 : .72); gl.uniform1f(U.uCalk, (D.calk + .010 * h_.b) * b); gl.uniform4f(U.uP, S.en / 2 * S.px, S.yuk / 2 * S.px, b, 1 - yum(l.duz * 2.4)); gl.uniform1f(U.uGec, t1 ? e.g : 0); gl.uniform1f(U.uParla, h_.par); gl.uniform4f(U.uGolge, ...h_.golge.map((v, j) => j === 3 ? v * b : v)); gl.uniform4f(U.uGolgeY, ...h_.yon, 0);
    const g = k?.goz && p.goz; gl.uniform3f(U.uBak, ...bakisKare(D.bakis), g ? 1 : 0); if (g) gl.uniform4f(U.uGozK, g[0], 1 - g[1] - g[3], g[2], g[3]); gl.uniform4f(U.uAyna, ayna ? ayna[0] : 0, ayna ? ayna[1] : 0, ayna ? ayna[2] : 0, l.op ?? 1);
    const lg = k?.logo && p.logo; if (lg) { const w = p.logo.en, boy = w * oran / k.logo.oran; gl.uniform4f(U.uLogoYer, p.logo.x, 1 - p.logo.y - boy, w, boy); } else gl.uniform4f(U.uLogoYer, 0, 0, 1, 0);
    const bas = () => { gl.uniform1i(U.uTur, 1); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, n0 * 2); gl.uniform1i(U.uTur, 0); gl.drawElements(gl.TRIANGLES, n0, gl.UNSIGNED_SHORT, 0); };
    if (!ayna && l.op < .999) { gl.colorMask(false, false, false, false); bas(); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); bas(); gl.depthFunc(gl.LESS); } else bas();
  }
  return { ciz(S, h) {
    if (!bekle()) return; const F = h.F, u = Math.min(F.hy, F.hx * .9) * 2, zem = F.y - F.hy - u * .055, on = h.on, k = on && doku(on.i); if (k) { const c = renkOku(k.taban[E[on.i].b] || k.taban[0]); renk = renk.map((v, i) => yaklas(v, c[i], .06)); }
    gl.useProgram(pr); gl.bindVertexArray(vao); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ["uGok", "uArka", "uOrta", "uOn", "uLogo", "uGoz", "uYeni"].forEach((a, i) => gl.uniform1i(U[a], i + 1)); gl.uniform1f(U.uZaman, S.t); gl.uniform1f(U.uPx, S.px); gl.uniform1i(U.uSifir, 0); gl.uniform4fv(U["uDamla[0]"], D.damla.flatMap(p => [p.x, p.y, p.z, p.b])); gl.uniform3f(U.uEye, ...D.goz, KP(S)); gl.uniform3f(U.uRenk, ...renk);
    const arkadan = h.L.slice().reverse(), y = 1 - yum(h.e * 2.4), zg = h.G * y;
    if (zg > .01 && !D.sayfa) { const dik = S.en < S.yuk; gl.disable(gl.BLEND); for (const l of arkadan) if (l.k > -.7 && l.k < 3.5) biri(l, h, [zem, (dik ? .22 : .34) * zg, (dik ? 9 : 2.6) / u], F);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.uniform4f(U.uAyna, zem, 0, 0, 1); gl.uniform1i(U.uTur, 3); gl.uniform3f(U.uC, F.x, zem, 0); gl.uniform4f(U.uB, 14, 14, 0, 0); gl.uniform4f(U.uIsik, 1, zg, 0, 1); gl.uniform4f(U.uP, S.en / 2 * S.px, S.yuk / 2 * S.px, 0, 0); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, n0 * 2); gl.enable(gl.DEPTH_TEST); }
    for (const l of arkadan) biri(l, h, null, F);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  } };
}

// Devin bakışı levhadan tam ekran kapağa geçerken kopmasın diye ikisi aynı değeri kullanır. [-1..1] yönü göz karesinin sütun ve satırına çevrilir
let bakisOrtak = [0, 0]; const bakisKare = ([x, y]) => [kis((x * .5 + .5) * 8, 0, 7.999), kis((.5 - y * .5) * 4, 0, 3.999)];

// Tam ekran kapak: katmanlar imleçle ayrı ayrı kayar, hiçbiri esnemez; devin gözü imleci izler.
// S.D.q (0..1): kapaktan karelere geçiş. Kamera lokantaya doğru ilerler, ışık kenarlardan içeri doğru söner; sonunda yalnız gece kalır
export function kapakKur(c, { ad, yer, kay, goz, oynadi }) {
  const zum = zumu(kay), D = { n: [0, 0], fare: null, dokundu: -99, guc: 0, q: 0 }; let r = null;
  const S = sahne(c, `uniform vec4 uKes; uniform float uKar; uniform vec2 uOdak;` + KATMAN, { duz: true, ana: `void main() { vec2 h = gl_FragCoord.xy / uBoy, u = uKes.xy + h * uKes.zw; gX = vec2(uKes.z / uBoy.x * .75, 0.); gZ = vec2(0., uKes.w / uBoy.y * .75); float o = uBoy.x / uBoy.y; vec2 m = (h - uOdak) * vec2(min(o, 1.6), 1.); float k = clamp(uKar * 1.75 - .75 * (1. - min(length(m), 1.)), 0., 1.); k = k * k * (3. - 2. * k); m = (h - .5) * vec2(1.67, 2.17); vec3 g = mix(vec3(.0196, .0275, .0353), vec3(.082, .117, .146), pow(max(0., 1. - length(m)), 1.4) * uKar); g += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; renk = vec4(k < 1. ? mix(resim(u, uDon), g, k) : g, 1.); }`, adlar: ["uGok", "uArka", "uOrta", "uOn", "uGoz", "uKes", "uKay", "uGozK", "uBak", "uKar", "uYak", "uOdak"], dikey: () => 2,
    kur: S => { const { gl, U } = S, k = kesit(r[0].oran, S.en / S.yuk, yer(), zum), g = goz(); r.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.x); }); [U.uGok, U.uArka, U.uOrta, U.uOn, U.uGoz].forEach((u, i) => gl.uniform1i(u, i)); gl.uniform4f(U.uKes, ...k); gl.uniform4f(U.uKay, ...kay); gl.uniform4f(U.uGozK, g[0], 1 - g[1] - g[3], g[2], g[3]); gl.uniform3f(U.uBak, ...bakisKare(bakisOrtak), 1); const o = [.70, .56]; gl.uniform2f(U.uOdak, ...o); gl.uniform1f(U.uKar, yum(D.q / .68)); gl.uniform3f(U.uYak, k[0] + o[0] * k[2], k[1] + o[1] * k[3], SAKIN ? 0 : .62 * (1 - Math.cos(Math.min(1, D.q / .66) * Math.PI / 2))); D.kes = k; },
    kare: (S, dt) => { D.guc = Math.min(1, D.guc + dt / 1.4); const bos = !D.fare || S.t - D.dokundu > 2.6, n = bos ? [.75 * Math.sin(S.t * .45), .5 * Math.sin(S.t * .31)] : [D.fare[0] / S.en * 2 - 1, 1 - D.fare[1] / S.yuk * 2], k = 1 - Math.exp(-dt * 3.2); D.n = D.n.map((v, i) => yaklas(v, n[i] * yum(D.guc), k)); S.don = [-D.n[0] * .34, -D.n[1] * .2];
      if (D.kes) { const g = goz(), x = ((g[0] + g[2] / 2 - D.kes[0]) / D.kes[2]) * 2 - 1, y = ((1 - g[1] - g[3] / 2 - D.kes[1]) / D.kes[3]) * 2 - 1, b = 1 - Math.exp(-dt * 6), m = D.fare ? [D.fare[0] / S.en * 2 - 1, 1 - D.fare[1] / S.yuk * 2] : n; bakisOrtak = [yaklas(bakisOrtak[0], kis((m[0] - x) / .75, -1, 1), b), yaklas(bakisOrtak[1], kis((m[1] - y) / .85, -1, 1), b)]; } oynadi?.(D.n); } });
  if (!S) return null;
  S.D = D; let once = "";
  S.yukle = async () => { const a = ad(); if (a === once) return; once = a; const k = await Promise.all(["gok", "arka", "orta", "on", "goz"].map(x => resimOku(S.gl, `${a}-${x}.webp`))); if (once !== a) return; r?.forEach(x => S.gl.deleteTexture(x.x)); r = k; S.veri = true; S.uyan(); S.ciz(); };
  S.basla = () => { D.n = [0, 0]; D.guc = 0; S.t = 0; D.dokundu = -99; };   // levha tam yerine oturduğunda kayma sıfırdan başlar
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

// Sörf tahtasının dış çizgisi: burnu yuvarlatılmış sivri, kuyruğu küt. Boyu 1 birimdir; tahta() 1.2 x .44 birimlik kutudan okur
function tahtaAlani() {
  const W = 240, H = 88, U = [[.5, 0], [.495, .030, .395, .084, .22, .109], [.06, .127, -.17, .128, -.32, .103], [-.42, .086, -.478, .068, -.492, .043], [-.502, .027, -.502, .012, -.502, 0]], n = [U[0]];
  for (const [a, b, c, d, e, f] of U.slice(1)) { const [x, y] = n.at(-1); for (let i = 1; i <= 28; i++) { const t = i / 28, v = 1 - t; n.push([v * v * v * x + 3 * v * v * t * a + 3 * v * t * t * c + t * t * t * e, v * v * v * y + 3 * v * v * t * b + 3 * v * t * t * d + t * t * t * f]); } }
  // Çizgiye olan gerçek uzaklık: yansımada pürüz kalmaz. Tahta bakışımlıdır, yarısı hesaplanır
  const a = new Float32Array(W * H); for (let j = 0; j < H / 2; j++) for (let i = 0; i < W; i++) { const px = (i + .5) / W * 1.2 - .6, py = (H / 2 - j - .5) / H * .44; let m = 9, ic = false; for (let k = 1; k < n.length; k++) { const [x0, y0] = n[k - 1], [x1, y1] = n[k], ex = x1 - x0, ey = y1 - y0, t = kis(((px - x0) * ex + (py - y0) * ey) / (ex * ex + ey * ey), 0, 1); m = Math.min(m, Math.hypot(px - x0 - ex * t, py - y0 - ey * t)); if (px <= x0 !== px <= x1 && py < y0 + ey * (px - x0) / ex) ic = true; } a[j * W + i] = a[(H - 1 - j) * W + i] = ic ? -m : m; }
  return { a, w: W, h: H };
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
