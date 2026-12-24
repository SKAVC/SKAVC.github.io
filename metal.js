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

// Çerçevenin içi üç katman: arka (kendi derinlik haritasıyla), orta ve üst. Bakış yana kayınca her katman uzaklığı kadar kayar. k: en uzaktaki noktanın kayması
const KABART = `
vec2 kabart(sampler2D h, vec2 u, vec2 k) { float a = 0.; for (int i = uSifir; i < 14; i++) { if (1. - textureLod(h, u + k * a, 0.).r <= a) break; a += .0715; } float s = .0357; a -= s; for (int i = uSifir; i < 5; i++) { s *= .5; a += 1. - textureLod(h, u + k * a, 0.).r <= a ? -s : s; } return u + k * clamp(a, 0., 1.); }`;

// Tek sahne: ad, proje adları, çerçeve ve damlalar aynı uzayda. Kamera sayfayla birlikte iner, z = 0 düzlemi sayfanın kendisidir.
const DUNYA = `
#define KAM 7.
uniform sampler2D uYazi, uRes, uDer, uOrta, uUst; uniform int uSay; uniform vec4 uKut[8], uUv[8]; uniform vec3 uYer[8]; uniform vec2 uSat[8]; uniform mat3 uYon[8];
uniform vec4 uDamla[6]; uniform vec3 uFare, uGoz; uniform vec2 uAra; uniform mat3 uCM; uniform vec3 uCY; uniform vec4 uCB, uResD; uniform vec2 uResB, uKat; uniform float uCalk;
int gA = -1; bool gC = false, gD = false; mat3 gM; vec3 gY; vec4 gK, gU; vec2 gF; float gH = 1e3;
float kosebent(vec2 q) { vec2 e = abs(q) - uCB.xy + uCB.z; return length(max(e, 0.)) + min(max(e.x, e.y), 0.) - uCB.z + uCalk * (sin(q.y * 6. + uZaman * 2.3) + sin(q.x * 5. - uZaman * 1.9)); }
float harita(vec3 p) {
  float s = 1e3, k = .13; gH = 1e3;
  if (gA >= 0) {
    vec3 g = gM * (p - gY) / gK.z; vec2 v = g.xy - gF; g.xy -= v * .20 * uFare.z * exp(-dot(v, v) * 7.);   // imlecin yakınındaki harf ona doğru şişer
    float d = textureLod(uYazi, gU.xy + gU.zw * clamp(g.xy / gK.xy * .5 + .5, .003, .997), 0.).r + length(max(abs(g.xy) - gK.xy, 0.));
    float ic = clamp(-d / .085, 0., 1.), kalin = .05 + .095 * ic * (2. - ic);
    vec2 w = vec2(d + .022, (abs(g.z) - kalin + .022) * .72); s = gH = (min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .022) * gK.z; k *= clamp(gK.z * 1.6, .4, 1.);
  }
  if (gC) { vec3 q = uCM * (p - uCY); s = min(s, length(vec2(kosebent(q.xy), q.z * .5)) - uCB.w); }
  if (gD) for (int i = uSifir; i < 6; i++) s = smin(s, length(p - uDamla[i].xyz) - uDamla[i].w, k);
  return s + dalga(p);
}
bool degdi(vec3 o, vec3 d, vec3 b) { vec3 m = 1. / (d + 1e-6), n = m * o, k = abs(m) * b, a = -n - k, c = -n + k; return max(max(a.x, a.y), a.z) < min(min(c.x, c.y), c.z); }
vec2 resimYeri(vec2 h) { vec2 u = h / uResB; float o = uResB.x / uResB.y; u *= o > uResD.x ? vec2(1., uResD.x / o) : vec2(o / uResD.x, 1.); return u * .5 + .5; }`, DUNYA_ANA = `
void main() {
  vec2 q = (gl_FragCoord.xy - .5 * uBoy) * uPx + vec2(0., uGoz.z); vec3 o = vec3(uGoz.x, uGoz.z + uGoz.y, KAM), d = normalize(vec3(q, 0.) - o), ro, rd, rh; renk = vec4(0.);
  // Bu noktadan hangi nesneler geçebilir? Boş yerler hiç hesaplanmaz
  float yak = 1e3, tp = 1e3; int en = 0; for (int i = uSifir; i < uSay; i++) { vec2 a = abs(q - uYer[i].xy) - uKut[i].xy * uKut[i].z; float m = max(a.x, a.y); if (m < yak) { yak = m; en = i; } }
  if (uSay > 0) { gM = uYon[en]; gY = uYer[en]; gK = uKut[en]; gU = uUv[en]; gF = (gM * (vec3(uFare.xy, 0.) - gY)).xy / gK.z; if (degdi(gM * (o - gY), gM * d, vec3(gK.xy * gK.z + .1, .15 * gK.z + .22))) gA = en; }
  for (int i = uSifir; i < 6; i++) { vec3 w = uDamla[i].xyz - o; if (length(w - d * dot(w, d)) < uDamla[i].w + .16) gD = true; }
  bool resim = false;
  if (uCB.w > 0.) { ro = uCM * (o - uCY); rd = uCM * d; tp = (-.05 - ro.z) / rd.z; rh = ro + rd * tp; float e = kosebent(rh.xy); resim = tp > 0. && rd.z < 0. && e < 0.; gC = e > -.3 && degdi(ro, rd, vec3(uCB.xy + uCB.w + .16, uCB.w * 2. + .16)); }
  if (gA < 0 && !gC && !gD && !resim) return;
  float t = (KAM - uAra.x) / -d.z, son = (KAM - uAra.y) / -d.z, m = 1e3, esik = .0012 * (gA < 0 ? 1. : clamp(gK.z * 1.5, .35, 1.)); bool vur = false; vec3 p; if (resim) son = min(son, tp);
  if (gA >= 0 || gC || gD) for (int i = uSifir; i < 60 && t < son; i++) { p = o + d * t; float h = harita(p); m = min(m, h); if (h < esik) { vur = true; break; } t += h * .8; }
  float ak = vur ? 0. : 1. - clamp(m / uPx * .8, 0., 1.); vec3 kenar = vec3(.30, .36, .41);
  if (!vur && !resim) { renk = vec4(kenar * ak, ak); return; }
  // İlk dört örnek yüzeyin yönünü, son dördü yansıma yolundaki (resimde ışığa giden yoldaki) gölgeyi verir
  vec3 n = vec3(0.), r = normalize(vec3(-.35, .65, 1.)), x, yan = vec3(.80, .89, .96); float g = 1., s = .03, ince = max(uPx * 1.7, .006 * (gA < 0 ? 1. : clamp(gK.z * 1.5, .35, 1.))); gAra = 0.;
  if (!vur) { p = o + d * tp; gD = true; }
  for (int i = uSifir; i < 8; i++) {
    if (i < 4 && !vur) continue; if (i == 4 && vur) { n = normalize(n); r = reflect(d, n); }
    vec3 k = .5773 * (2. * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.);
    x = i < 4 ? p + k * ince : p + r * s; float h = harita(x);
    if (i < 4) n += k * h; else { g = min(g, .3 + h / s); s *= 2.; }
  }
  g = clamp(g, 0., 1.); vec3 c;
  if (vur) {
    float f = pow(1. - max(dot(-d, n), 0.), 4.), dam = 1e3, egim = -.62; vec3 b = vec3(.86, .92, .96);
    if (gA >= 0) { for (int i = uSifir; i < 6; i++) dam = min(dam, length(p - uDamla[i].xyz) - uDamla[i].w); harita(p);
      float w = clamp((gH - dam) / .08, 0., 1.), y = (gM * (p - gY)).y / gK.z, l = uSat[en].y - 1.; y -= (clamp(floor(y / uSat[en].x + l * .5 + .5), 0., l) - l * .5) * uSat[en].x;   // ışık geçişi her satırda baştan başlar
      egim = mix(.85 * y, egim, w); b = mix(mix(vec3(.20, .235, .27), b, gK.w), b, w); }
    vec3 a = uCM * (p - uCY), v = uCM * r; if (gC) { float w = smoothstep(.06, .0, length(vec2(kosebent(a.xy), a.z * .5)) - uCB.w); egim *= 1. - w; b = mix(b, vec3(.86, .92, .96), w); }
    c = studyo(normalize(r + vec3(0., egim, 0.) + .03 * sin(p.yzx * 7.)), yan);
    if (uCB.w > 0. && v.z < 0.) { float k = (-.05 - a.z) / v.z; vec2 h = a.xy + v.xy * k; if (k > 0. && k < 1.7) { vec3 z = textureLod(uRes, clamp(resimYeri(h), .01, .99), 5.).rgb; c = mix(c, z * z * 1.25, .8 * smoothstep(.05, -.05, kosebent(h)) * smoothstep(1.7, .3, k)); } }   // metal, çerçevenin içindeki resmi de yansıtır
    c = c * mix(b, vec3(1.), f) * mix(.16, 1., g) + b * (.035 + .055 * max(n.y, 0.)) * g + mix(vec3(.16, .21, .25), yan * .3, .5) * f * .7;
    c = c / (1. + c * .28); c = pow(c, vec3(.4545)); c = mix(c, smoothstep(0., 1., c), .45);
  } else {
    vec2 k = rd.xy / -rd.z - (p.xy - vec2(0., uGoz.z)) / (KAM - uCY.z), u = resimYeri(rh.xy); k *= min(1., .3 / max(length(k), 1e-4)) * uResD.y;   // karşıdan bakınca resim olduğu gibi durur
    k = resimYeri(rh.xy + k) - u; float l = uResD.w, a = min(uKat.x + .18, 1.); vec2 uo = u + k * uKat.x, uu = u + k * uKat.y, ug = vec2(-.0022, .0075);
    c = textureLod(uRes, kabart(uDer, u + k * a, k * (1. - a)), l).rgb; vec4 z = textureLod(uOrta, uo, l); c *= 1. - uResD.z * textureLod(uOrta, uo + ug, l + 3.6).a; c = z.rgb + c * (1. - z.a);
    z = textureLod(uUst, uu, l); c *= 1. - uResD.z * textureLod(uUst, uu + ug, l + 3.6).a; c = z.rgb + c * (1. - z.a);
    c *= mix(.55, 1., smoothstep(uCB.w * .7, uCB.w * .7 + .05, -kosebent(rh.xy))) * mix(.62, 1., g); c += studyo(reflect(d, vec3(0., 0., 1.) * uCM), yan) * .03; c = mix(c, kenar, ak);
  }
  renk = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.);
}`;
const yum = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, yaklas = (a, b, k) => a + (b - a) * k, kis = (x, a, b) => Math.max(a, Math.min(b, x));
// Dünyadan nesneye dönüş: önce düşey, sonra yatay eksen
const donme = (y, x) => { const c = Math.cos(y), s = Math.sin(y), C = Math.cos(x), Z = Math.sin(x); return [c, -s * Z, s * C, 0, C, Z, -s, -c * Z, c * C]; };
const parca = (gl, l, y, sar = gl.CLAMP_TO_EDGE) => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, y ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, sar], [gl.TEXTURE_WRAP_T, sar]]) gl.texParameteri(l, k, v); };
async function resimOku(gl, adres, kat, sar = gl.MIRRORED_REPEAT) { const r = await fetch(adres); if (!r.ok) throw Error(adres); const b = await createImageBitmap(await r.blob(), { imageOrientation: "flipY", premultiplyAlpha: "premultiply" }), x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); if (kat) gl.generateMipmap(gl.TEXTURE_2D); parca(gl, gl.TEXTURE_2D, kat, sar); const o = { x, en: b.width, oran: b.width / b.height }; b.close(); return o; }

// olc(): nesnelerin sayfadaki yeri (piksel). resimler: her projenin { ad, derinlik, golge, orta, ust } bilgisi; görüntüler ad-arka, -derin, -orta, -ust dosyalarıdır, orta ve ust o katmanın uzaklığıdır (0 cam, 1 en arka, eksi değer camın önü). Gölgesi olanlar ekran görüntüsüdür: kenarları düz renk olduğundan taşan yerde kenar rengi sürer, ötekilerde resim aynalanır
export function dunya(c, { olc, resimler }) {
  const K = 7, D = { su: 0, iste: 0, t: 1, ac: 0, acik: 0, bitti: null, fare: null, dokundu: -99, guc: 0, ky: 0, s: 0, hiz: 0, sonKy: 0, goz: [0, 0], egim: [0, 0], ad: [0, 0], sec: [], damla: [.115, .085, .062, .045, .034, .026].map((r, i) => ({ r, b: r, x: -.3 * i, y: -.82, z: .2, vx: 0, vy: 0, vz: 0 })) }, doku = []; let M = olc(), alan = [], anahtar = "", yaziDoku = null, H = null;
  const X = (S, x) => (x - S.en / 2) * S.px, Y = (S, y) => (S.yuk / 2 - y) * S.px;
  // Öndeki ya da arkadaki nesne, sayfadaki yerinin üstünde görünsün
  const oturt = (x, y, z) => { const k = (K - z) / K; return [x * k, D.ky + (y - D.ky) * k, z]; };
  const varlik = () => { const t = D.t; if (t >= 1) return 1; if (t < .42) return 1 - (t / .42) ** 2; const u = (t - .42) / .58 - 1; return 1 + 2.1 * u ** 3 + 1.1 * u ** 2; };
  const yuva = (S, i) => { const k = M.yuva[i]; return [X(S, k.x + k.en / 2), Y(S, k.y + k.boy / 2), k.en / 2 * S.px, k.boy / 2 * S.px]; };
  const cevre = (h, u) => { const [a, b] = h.yari; u = ((u % 1) + 1) % 1; const z = h.c[2] + .16 * Math.sin(u * 37.7); u *= (a + b) * 4; let x, y; if (u < 2 * a) [x, y] = [u - a, b]; else if ((u -= 2 * a) < 2 * b) [x, y] = [a, b - u]; else if ((u -= 2 * b) < 2 * a) [x, y] = [a - u, -b]; else [x, y] = [-a, u - 2 * a - b]; return [h.c[0] + x, h.c[1] + y, z]; };
  // Bu karede her şeyin nerede durduğu
  const hesapla = S => {
    const px = S.px, s = SAKIN ? 1 : D.s, G = yum((s - .12) / .74), v = varlik(), e = yum(D.ac), gec = D.t < 1 ? Math.sin(D.t * Math.PI) : 0, L = [];
    if (alan[0]) { const h = SAKIN ? 0 : D.s, z = -1.3 * h * h; L.push({ a: alan[0], ol: 1, c: oturt(0, Y(S, M.giris.y + M.giris.boy * .46), z), sec: 1, don: [D.ad[0], D.ad[1] + 1.05 * yum(h * 1.1)] }); }
    for (let i = 0; i < M.adlar.length && alan[i + 1]; i++) { const m = M.adlar[i], a = alan[i + 1], ol = m.punto * a.kap * px, g = yum((s - .22 - i * .07) / .62), q = D.sec[i] ?? 0, z = -.10 + .30 * q - (1 - g) * 1.2;
      const c = oturt(X(S, m.x), Y(S, m.taban) + ol * .5 - (a.satir - 1) * a.ara / 2 * ol, z); c[0] += (a.kutu[0] - PAY / HARF) * ol;
      L.push({ a, ol, c, sec: q, don: [(1 - g) * 1.25 - .10 * (1 - q) + D.egim[0] * .6, D.egim[1] * .8] }); }
    const k = yuva(S, D.su), z = -(1 - G) * 1.7, n = oturt(k[0], k[1], z), Z = 3.1, w = (K - Z) / K, tam = [S.en / 2 * px * w, S.yuk / 2 * px * w], k1 = 1 - e;
    const yari = [k[2] * v * k1 + (tam[0] + .12) * e, k[3] * v * k1 + (tam[1] + .12) * e], kal = (.040 + .055 * gec) * yum(v / .10), don = [((1 - G) * -1.05 + D.egim[0] + (1 - Math.min(1, v)) * (D.t < .42 ? 1.2 : -1.2)) * k1, D.egim[1] * k1];
    return { L, gec, yari, kal, don, c: [n[0] * k1, n[1] * k1 + D.ky * e, z * k1 + Z * e], resim: [Math.max(.01, k[2] * v - kal * .9) * k1 + tam[0] * e, Math.max(.01, k[3] * v - kal * .9) * k1 + tam[1] * e], kose: Math.max(.001, Math.min(.09 + .5 * gec, yari[0], yari[1])) };
  };
  const S = sahne(c, KABART + DUNYA, { ana: DUNYA_ANA, adlar: ["uYazi", "uRes", "uDer", "uOrta", "uUst", "uKat", "uSay", "uKut[0]", "uUv[0]", "uYer[0]", "uSat[0]", "uYon[0]", "uDamla[0]", "uFare", "uGoz", "uAra", "uCM", "uCY", "uCB", "uResB", "uResD", "uCalk"],
    dikey: S => { M = olc(); if (!alan[0]) return 3; const a = alan[0], g = a.kutu[0] * 2 - PAY * 1.2 / HARF, y = a.kutu[1] * 2 - PAY * .8 / HARF; return Math.max(y / .78, g / .9 * M.giris.boy / S.en) * S.yuk / M.giris.boy; },
    kur: S => { const { gl, U } = S, h = H = hesapla(S), r = doku[D.su], duz = (f, n) => h.L.flatMap(f).concat(Array(n * (8 - h.L.length)).fill(0)); let yak = .62, uzak = -.7;
      for (const l of h.L) { const e = Math.abs(Math.sin(l.don[0])) * l.a.kutu[0] * l.ol + Math.abs(Math.sin(l.don[1])) * l.a.kutu[1] * l.ol + .25; yak = Math.max(yak, l.c[2] + e); uzak = Math.min(uzak, l.c[2] - e); }
      { const e = Math.abs(Math.sin(h.don[0])) * h.yari[0] + Math.abs(Math.sin(h.don[1])) * h.yari[1] + .35; yak = Math.max(yak, h.c[2] + e); uzak = Math.min(uzak, h.c[2] - e); } for (const p of D.damla) { yak = Math.max(yak, p.z + p.b + .15); uzak = Math.min(uzak, p.z - p.b - .15); }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, yaziDoku); if (r) { r.k.forEach((k, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, k.x); }); gl.activeTexture(gl.TEXTURE0); gl.uniform2f(U.uKat, r.orta, r.ust); } [U.uYazi, U.uRes, U.uDer, U.uOrta, U.uUst].forEach((u, i) => gl.uniform1i(u, i));
      gl.uniform1i(U.uSay, h.L.length); gl.uniform4fv(U["uKut[0]"], duz(l => [...l.a.kutu, l.ol, l.sec], 4)); gl.uniform4fv(U["uUv[0]"], duz(l => l.a.uv, 4)); gl.uniform3fv(U["uYer[0]"], duz(l => l.c, 3)); gl.uniform2fv(U["uSat[0]"], duz(l => [l.a.ara, l.a.satir], 2)); gl.uniformMatrix3fv(U["uYon[0]"], false, duz(l => donme(...l.don), 9));
      gl.uniform4fv(U["uDamla[0]"], D.damla.flatMap(p => [p.x, p.y, p.z, p.b])); gl.uniform3f(U.uFare, ...(D.dunya || [0, 9]), D.guc); gl.uniform3f(U.uGoz, D.goz[0], D.goz[1], D.ky); gl.uniform2f(U.uAra, Math.min(yak, 5.6), uzak);
      gl.uniformMatrix3fv(U.uCM, false, donme(...h.don)); gl.uniform3f(U.uCY, ...h.c); gl.uniform4f(U.uCB, ...h.yari, h.kose, r ? h.kal : 0); gl.uniform2f(U.uResB, ...h.resim); gl.uniform1f(U.uCalk, .0022 + .016 * h.gec + .010 * Math.sin(D.ac * Math.PI));
      if (r) gl.uniform4f(U.uResD, r.oran, r.derinlik, r.golge, Math.max(0, Math.log2(r.en / (2 * h.resim[0] / S.px * K / (K - h.c[2]) * S.kalite) * Math.max(1, h.resim[0] / h.resim[1] / r.oran > 1 ? 1 : h.resim[0] / h.resim[1] / r.oran)) - .5)); },
    kare: (S, dt) => {
      D.ky = -scrollY * S.px; const hedef = kis(scrollY / Math.max(1, M.bolum), 0, 1), u = k => dt ? 1 - Math.exp(-dt * k) : 1; D.s = yaklas(D.s, hedef, u(11)); if (dt) { D.hiz = yaklas(D.hiz, kis((D.ky - D.sonKy) / dt, -9, 9), u(9)); D.sonKy = D.ky; }
      const o = D.t; if (D.t < 1) D.t = Math.min(1, D.t + dt / 1.05); if (o < .42 && D.t >= .42) D.su = D.iste; if (D.t === 1 && D.su !== D.iste) D.t = 0;
      if (D.ac !== D.acik && (D.t === 1 || !D.acik)) { D.ac = D.acik ? Math.min(1, D.ac + dt / .66) : Math.max(0, D.ac - dt / .58); if (D.ac === D.acik) { D.bitti?.(); D.bitti = null; } }
      M.adlar.forEach((_, i) => { D.sec[i] = yaklas(D.sec[i] ?? (i === D.iste ? 1 : 0), i === D.iste ? 1 : 0, u(8)); });
      const bos = !D.fare || S.t - D.dokundu > 2.6, f = D.fare ? [(D.fare[0] - S.en / 2) * S.px, D.ky + (S.yuk / 2 - D.fare[1]) * S.px] : [0, D.ky], n = bos ? [.42 * Math.sin(S.t * .37), .30 * Math.sin(S.t * .53)] : [f[0] / (S.en / 2 * S.px), (f[1] - D.ky) / (S.yuk / 2 * S.px)]; if (!bos) D.dunya = f;
      D.guc = yaklas(D.guc, bos ? 0 : 1, u(5)); if (!SAKIN) { D.goz = [yaklas(D.goz[0], n[0] * .62, u(3.5)), yaklas(D.goz[1], n[1] * .40, u(3.5))]; D.egim = [yaklas(D.egim[0], -n[0] * .13, u(4)), yaklas(D.egim[1], n[1] * .10 + kis(D.hiz * .045, -.30, .30), u(5))]; }
      const h = hesapla(S), a = alan[0], gx = a ? a.kutu[0] - .3 : 2, hy = Y(S, M.giris.y + M.giris.boy * .46); if (!SAKIN) D.ad = [yaklas(D.ad[0], -kis((bos ? gx * Math.sin(S.t * .42) * .46 : f[0]) / gx, -1, 1) * .10, u(4)), yaklas(D.ad[1], bos ? 0 : kis(f[1] - hy, -2, 2) * .10, u(4))];
      // Tek zincir: adın altında süzülür, kaydırınca çerçeveye iner, imleç gelince onu izler
      const in_ = i => yum((D.s * 1.5 - .3 - i * .05) / .8), hedefi = i => { const m = in_(i), c = cevre(h, .06 + S.t * .024 - i * .035), g = [gx * Math.sin(S.t * .42 - i * .1) * .92, hy - (a ? a.kutu[1] - .10 : .82) + .04 * Math.sin(S.t * .97 + 1), .2]; return g.map((x, j) => yaklas(x, c[j], m)); };
      const ad = D.t < .5 && h.L[D.iste + 1]?.c;
      D.damla.forEach((p, i) => { let t, k, y, uz = 0;
        if (ad) { const w = i * 2.4 + S.t * 2; t = [ad[0] + Math.cos(w) * (.12 + .06 * i), ad[1] + Math.sin(w) * .16, ad[2] + .1]; k = 62 - i * 5; y = 7.5; }
        else if (!i) { t = bos ? hedefi(0) : [...f, .24]; k = bos ? 14 : 60; y = bos ? 7 : 11; }
        else { const q = D.damla[i - 1]; t = [q.x, q.y, q.z]; k = 40 - i * 4; y = 7.5; uz = .10 + p.r * .7; }
        const dx = t[0] - p.x, dy = t[1] - p.y, dz = t[2] - p.z, l = Math.hypot(dx, dy) || 1, q = Math.max(0, l - uz) / l;
        if (SAKIN || !dt) { if (SAKIN) [p.x, p.y, p.z] = hedefi(i); } else { p.vx += (dx * q * k - p.vx * y) * dt; p.vy += (dy * q * k - p.vy * y) * dt; p.vz += (dz * 30 - p.vz * 9) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
        p.b = p.r * (1 + .05 * Math.sin(S.t * 1.3 + i)) + .13 * h.gec * (.65 + .35 * Math.sin(i * 3)); });
    } });
  if (!S) return null;
  const gl = S.gl, isle = () => { if (SAKIN || S.durdu) S.adim(0); else S.uyan(); };
  // Yazıların uzaklık alanları tek dokuda alt alta durur; satır bölünmesi değişmedikçe yeniden hesaplanmaz
  const kur = l => { const w = Math.max(...l.map(a => a.w)), h = l.reduce((t, a) => t + a.h, 0), d = new Float32Array(w * h).fill(.4); let y = 0; for (const a of l) { for (let j = 0; j < a.h; j++) d.set(a.a.subarray(j * a.w, (j + 1) * a.w), (y + j) * w); a.uv = [0, y / h, a.w / w, a.h / h]; y += a.h; } if (yaziDoku) gl.deleteTexture(yaziDoku); yaziDoku = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, yaziDoku); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, d); parca(gl, gl.TEXTURE_2D); alan = l; };
  const yazilar = async () => { const m = olc(), a = JSON.stringify([m.giris.satirlar, m.adlar.map(x => [x.satirlar, (x.aralik / x.punto).toFixed(2)])]); if (a === anahtar) return; anahtar = a;
    try { await document.fonts.load("40px Anton", m.giris.satirlar.join("")); } catch { } if (a !== anahtar) return; const ilk = yaziAlani(m.giris.satirlar, { orta: true, ara: 1.26 }); kur([ilk]); S.boyutla(); if (!S.veri) { S.veri = true; D.ky = -scrollY * S.px; D.s = kis(scrollY / Math.max(1, M.bolum), 0, 1); S.adim(0); yerles(); } isle();
    try { await document.fonts.load("40px Anton", m.adlar.flatMap(x => x.satirlar).join("") + "ğÖ"); } catch { } if (a !== anahtar) return; const n = olc(); kur([ilk, ...n.adlar.map(x => yaziAlani(x.satirlar, { ara: x.aralik / x.punto, yumusak: 26, harfAra: x.harfAra }))]); S.boyutla(); S.adlarHazir = true; document.documentElement.classList.add("metal"); isle(); };
  const yerles = () => { const h = hesapla(S), a = alan[0]; D.damla.forEach((p, i) => { [p.x, p.y, p.z] = D.s > .5 ? cevre(h, .06 - i * .035) : [-.22 * i, Y(S, M.giris.y + M.giris.boy * .46) - a.kutu[1] + .10, .2]; }); };
  S.D = D; S.olcum = () => H; S.yerlesti = () => { if (S.veri) yazilar(); };
  S.resim = l => Promise.all(l.map(async (r, i) => { const k = await Promise.all(["arka", "derin", "orta", "ust"].map((x, j) => resimOku(gl, `${r.ad}-${x}.webp`, j !== 1, r.golge ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT))), e = doku[i]; doku[i] = { ...r, k, en: k[0].en, oran: k[0].oran }; e?.k.forEach(x => gl.deleteTexture(x.x)); isle(); }));
  S.ilk = yazilar(); S.resimler = S.ilk.then(() => S.resim(resimler()));
  S.sec = i => { if (i === D.iste) return; D.iste = i; if (SAKIN) { D.su = i; isle(); } else if (D.t >= .42) D.t = .42 * Math.sqrt(Math.max(0, 1 - Math.min(1, varlik()))); };
  S.ac = v => new Promise(ok => { D.bitti?.(); D.acik = v ? 1 : 0; if (SAKIN || D.ac === D.acik) { D.ac = D.acik; isle(); ok(); } else { D.bitti = ok; S.uyan(); } });
  S.icinde = (x, y) => { const k = M.yuva[D.su], b = y + scrollY; return x > k.x && x < k.x + k.en && b > k.y && b < k.y + k.boy; };
  const oyna = e => { D.fare = [e.clientX, e.clientY]; D.dokundu = S.t; };
  addEventListener("pointermove", oyna, { passive: true }); addEventListener("pointerdown", e => { if (S.durdu) return; oyna(e); const x = (e.clientX - S.en / 2) * S.px, y = D.ky + (S.yuk / 2 - e.clientY) * S.px; S.vur(x, y); if (!SAKIN) D.damla.forEach((p, i) => { const a = i * 2.1 + S.t; p.vx += Math.cos(a) * 5; p.vy += Math.sin(a) * 5; p.vz += 2.5 * Math.sin(i * 1.7); }); }, { passive: true }); document.documentElement.addEventListener("pointerleave", () => { D.dokundu = -99; });
  if (SAKIN) addEventListener("scroll", () => S.veri && S.adim(0), { passive: true });
  return S;
}

// Derinlikli kapak: manzara ile önündeki kişi imleçle ayrı ayrı kayar. ad(): görüntülerin ortak adı
export function derin(c, { ad, yer, guc = .055, oynadi }) {
  const D = { n: [0, 0], fare: null, dokundu: -99 }; let r = null;
  const S = sahne(c, KABART + `uniform sampler2D uRes, uDer, uOrta; uniform vec4 uKes; uniform float uLod;`, { ana: `void main() { vec2 u = uKes.xy + gl_FragCoord.xy / uBoy * uKes.zw, k = uDon; vec4 z = textureLod(uOrta, u - k * .42, uLod); renk = vec4(z.rgb + textureLod(uRes, kabart(uDer, u - k * .2, k * .75), uLod).rgb * (1. - z.a), 1.); }`, adlar: ["uRes", "uDer", "uOrta", "uKes", "uLod"], dikey: () => 2,
    kur: S => { const { gl, U } = S, o = S.en / S.yuk, f = o > r[0].oran ? [1, r[0].oran / o] : [o / r[0].oran, 1], p = yer(), z = .94; r.forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, k.x); }); [U.uRes, U.uDer, U.uOrta].forEach((u, i) => gl.uniform1i(u, i)); gl.uniform4f(U.uKes, (1 - f[0]) * p[0] + f[0] * (1 - z) / 2, (1 - f[1]) * (1 - p[1]) + f[1] * (1 - z) / 2, f[0] * z, f[1] * z); gl.uniform1f(U.uLod, Math.max(0, Math.log2(r[0].en * f[0] * z / c.width) - .4)); },
    kare: (S, dt) => { const bos = !D.fare || S.t - D.dokundu > 2.6, n = bos ? [.75 * Math.sin(S.t * .45), .5 * Math.sin(S.t * .31 + 1)] : [D.fare[0] / S.en * 2 - 1, 1 - D.fare[1] / S.yuk * 2], k = 1 - Math.exp(-dt * 3.2); D.n = D.n.map((v, i) => yaklas(v, n[i], k)); S.don = [-D.n[0] * guc, -D.n[1] * guc * .6]; oynadi?.(D.n); } });
  if (!S) return null;
  S.D = D; let once = "";
  S.yukle = async () => { const a = ad(); if (a === once) return; once = a; const k = await Promise.all(["arka", "derin", "orta"].map((x, i) => resimOku(S.gl, `${a}-${x}.webp`, i !== 1))); if (once !== a) return; r = k; S.veri = true; S.uyan(); S.ciz(); };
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
const HARF = 128, PAY = 44, KAT = 1, BOSLUK = .19;
function yaziAlani(satirlar, { orta = false, ara: oran, yumusak = 12.5, harfAra = 0 }) {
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
  return { a, w, h, satir: satirlar.length, ara: ara / HARF, kap: cap / P, kutu: [W / HARF / 2, H / HARF / 2] };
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
