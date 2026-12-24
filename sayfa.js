import { yazi, logo, DILLER, SAKIN } from "./metal.js";
const $ = s => document.querySelector(s), dar = matchMedia("(max-width: 760px)");

// 1. Ad: sıvı metal harfler. Dar ekranda iki satıra bölünür.
const adSatir = () => innerWidth < innerHeight ? ["Kerim", "AVCI"] : ["Kerim AVCI"];
const ad = yazi($("#ad"), { satirlar: adSatir(), doluluk: .9 });
if (!ad) document.documentElement.classList.add("metalsiz");
else {
  ad.yerlesti = () => { ad.yerY = .04 * ad.yuk * ad.px; }; ad.dinle($("#giris"));
  let dik = innerWidth < innerHeight; addEventListener("resize", () => { const d = innerWidth < innerHeight; if (d !== dik) { dik = d; ad.yaz(adSatir()); } });
}

// 2. Harita: noktalar imlece göre büyür, metal damla seçilen şehre gider
const saat = () => { $("#saat").textContent = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(new Date()); }; saat(); setInterval(saat, 5000);
(async () => {
  const c = $("#harita"), x = c.getContext("2d"), H = await (await fetch("harita.json")).json(), SEHIR = [{ ad: "Ankara", y: [5.637, 2.275] }, { ad: "Uşak", y: [2.958, 3.526] }], dug = [...document.querySelectorAll("[data-sehir]")];
  let en, yuk, olcek, kx, ky, adim, nokta = [], zemin = null, fare = null, sec = 0, yol = 0, hiz = 0, gorunur = false, donuyor = false, once = 0;
  const yer = ([a, b]) => [kx + a * olcek, ky + b * olcek];
  const kontrol = () => { const [a, b] = SEHIR.map(s => yer(s.y)); return [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - Math.abs(a[0] - b[0]) * .42]; };
  const egri = t => { const [a, b] = SEHIR.map(s => yer(s.y)), k = kontrol(); return [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * k[i] + t * t * b[i]); };
  function kur() {
    const k = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); en = k.width; yuk = k.height; c.width = en * d; c.height = yuk * d; x.setTransform(d, 0, 0, d, 0, 0);
    // Dar ekranda iki şehrin çevresi yakınlaştırılır
    olcek = en < 700 ? Math.max(en / 8.6, yuk / 6.6) : Math.min(en / 15.1, yuk / 6.5); kx = en < 700 ? en / 2 - 4.6 * olcek : (en - 14.93 * olcek) / 2; ky = (yuk - 6.37 * olcek) / 2; adim = en < 700 ? 8 : Math.max(8, en / 128);
    const p = new Path2D(); for (const r of H) { r.forEach((n, i) => p[i ? "lineTo" : "moveTo"](...yer(n))); p.closePath(); }
    nokta = []; zemin = document.createElement("canvas"); zemin.width = c.width; zemin.height = c.height; const z = zemin.getContext("2d"); z.scale(d, d); z.fillStyle = "#3D4B56";
    for (let j = 0, b = adim / 2; b < yuk; b += adim * .87, j++) for (let a = adim / 2 + (j % 2) * adim / 2; a < en; a += adim) if (z.isPointInPath(p, a * d, b * d)) { nokta.push(a, b); z.beginPath(); z.arc(a, b, adim * .17, 0, 7); z.fill(); }
    ciz();
  }
  function ciz() {
    x.clearRect(0, 0, en, yuk); x.drawImage(zemin, 0, 0, en, yuk);
    const [dx, dy] = egri(yol), M = [[dx, dy, 74, 1]]; if (fare) M.push([...fare, 120, 1]);
    for (let i = 0; i < nokta.length; i += 2) { let g = 0; for (const [mx, my, r] of M) { const u = Math.hypot(nokta[i] - mx, nokta[i + 1] - my); if (u < r) g = Math.max(g, (1 - u / r) ** 1.5); } if (g > .02) { x.fillStyle = `rgb(${147 + 100 * g} ${166 + 84 * g} ${179 + 74 * g} / ${.35 + .65 * g})`; x.beginPath(); x.arc(nokta[i], nokta[i + 1], adim * (.17 + .25 * g), 0, 7); x.fill(); } }
    x.lineWidth = 2; x.strokeStyle = "#7E929F"; x.setLineDash([2, 7]); x.lineCap = "round"; const [a, b] = SEHIR.map(s => yer(s.y)), k = kontrol(); x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...k, ...b); x.stroke(); x.setLineDash([]);
    SEHIR.forEach((s, i) => { const [m, n] = yer(s.y), on = i === sec; x.fillStyle = "#050709"; x.beginPath(); x.arc(m, n, 9, 0, 7); x.fill(); x.lineWidth = 2.5; x.strokeStyle = on ? "#fff" : "#93A6B3"; x.stroke();
      x.font = `400 ${en < 700 ? 24 : Math.max(24, en * .023)}px Anton, Impact, sans-serif`; x.textAlign = i ? "right" : "left"; x.textBaseline = "middle"; x.lineWidth = 7; x.strokeStyle = "#050709"; x.lineJoin = "round"; const tx = m + (i ? -20 : 20); x.strokeText(s.ad, tx, n + 1); x.fillStyle = on ? "#fff" : "#B7C6D0"; x.fillText(s.ad, tx, n + 1); });
    // Metal damla
    const r = 11, g = x.createRadialGradient(dx - 4, dy - 5, 1, dx, dy, r); g.addColorStop(0, "#fff"); g.addColorStop(.28, "#DCE7EE"); g.addColorStop(.62, "#5B6C78"); g.addColorStop(.86, "#1B242B"); g.addColorStop(1, "#A9BAC5"); x.fillStyle = g; x.beginPath(); x.ellipse(dx, dy, r + Math.min(7, Math.abs(hiz) * 5), r - Math.min(3, Math.abs(hiz) * 2), 0, 0, 7); x.fill();
  }
  function tur(z) { const dt = Math.min(.04, (z - once) / 1000); once = z; hiz += ((sec - yol) * 26 - hiz * 7.4) * dt; yol = Math.max(0, Math.min(1, yol + hiz * dt)); ciz(); if (gorunur && (fare || Math.abs(sec - yol) > .002 || Math.abs(hiz) > .01)) requestAnimationFrame(tur); else donuyor = false; }
  const uyan = () => { if (SAKIN) { yol = sec; ciz(); } else if (!donuyor) { donuyor = true; requestAnimationFrame(z => { once = z; tur(z); }); } };
  const secSehir = i => { sec = i; dug.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j))); uyan(); };
  dug.forEach((b, i) => { b.onclick = () => secSehir(i); b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") secSehir(i); }); });
  const nerede = e => { const k = c.getBoundingClientRect(); return [e.clientX - k.left, e.clientY - k.top]; };
  c.addEventListener("pointermove", e => { fare = nerede(e); uyan(); }); c.addEventListener("pointerleave", () => { fare = null; uyan(); });
  c.addEventListener("click", e => { const [m, n] = nerede(e), u = SEHIR.map(s => { const y = yer(s.y); return Math.hypot(y[0] - m, y[1] - n); }); secSehir(u[0] < u[1] ? 0 : 1); });
  new IntersectionObserver(l => { gorunur = l.at(-1).isIntersecting; if (gorunur) uyan(); }).observe(c); new ResizeObserver(kur).observe(c);
  try { await document.fonts.load("24px Anton", "Ankara Uşak"); } catch { } kur();
})();

// 3. Proje: gerçek ekranlardan oluşan gezinti, sayfanın içinde açılır. Dar ekranda bağlantılar tam ekran gezintiye gider.
const pencere = $("#pencere"), cerceve = pencere.querySelector("iframe"), gorevler = [...document.querySelectorAll("#gorevler a")];
// Kapak, gezintinin ilk ekranı gerçekten çizilince kalkar
cerceve.addEventListener("load", () => { cerceve.dataset.hazir = "1"; const son = Date.now() + 8000, bak = () => { let r = null; try { r = cerceve.contentDocument.querySelector("#ekran img"); } catch { } if ((r && r.complete) || Date.now() > son) { pencere.classList.add("acik"); cerceve.focus(); } else setTimeout(bak, 80); }; bak(); });
const gez = (a, adres) => { cerceve.hidden = false; if (cerceve.dataset.hazir) cerceve.contentWindow.location.replace(adres); else { cerceve.src = adres; pencere.querySelector(".basla .dugme").textContent = "Açılıyor…"; } gorevler.forEach(g => g === a ? g.setAttribute("aria-current", "true") : g.removeAttribute("aria-current")); };
gorevler.forEach(a => a.addEventListener("click", e => { if (dar.matches || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); gez(a, a.href); }));
pencere.querySelector(".basla").addEventListener("click", e => { if (dar.matches || e.ctrlKey || e.metaKey) return; e.preventDefault(); gez(gorevler[0], gorevler[0].href); });

// 4. Diller
const METIN = ["Sunucu tarafında Python ve FastAPI kullanıyorum: hesaplar, kurallar, yetkiler.", "Ekranlar JavaScript'le çalışıyor. Şu an çevirdiğin metal de JavaScript ve WebGL ile çiziliyor.", "Sayfaların iskeletini HTML ile kuruyorum. Portalda tek bir HTML dosyası var, her ekran onun içinde açılıyor.", "Görünüm, düzen ve hareket CSS ile. Portalda yanında Tailwind de var.", "Kayıtları SQLite'ta tutuyorum: kurulum istemez, tek dosyayla taşınır."];
const lg = logo($("#logo")), dilDug = DILLER.map((d, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = d.ad; b.onclick = () => dilSec(i); return b; }); $("#dilListe").append(...dilDug);
function dilSec(i) { dilDug.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j))); $("#dilMetin").textContent = METIN[i]; document.documentElement.style.setProperty("--renk", `rgb(${DILLER[i].yan.map(v => Math.round(v * 255)).join(" ")})`); lg?.gec(i); }
dilSec(0);
$("#logo").addEventListener("keydown", e => { const y = { ArrowLeft: [3, 0], ArrowRight: [-3, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[e.key]; if (y) { e.preventDefault(); lg?.cevir(...y); } });

// 5. Ziyaretçinin adı
const oyun = yazi($("#oyun"), { satirlar: ["Senin Adın"], doluluk: .96 }); oyun?.dinle($("#oyun"));
let bekle = 0; $("#adin").addEventListener("input", e => { clearTimeout(bekle); bekle = setTimeout(() => { const d = e.target.value.trim(); oyun?.yaz([d || "Senin Adın"]); if (d) oyun?.vur(0, 0); }, 140); });
$("#adForm").addEventListener("submit", e => { e.preventDefault(); $("#adin").blur(); });

// Görünmeyen tuvaller sayfa açılırken bir kez çizilir; ilk çizimin yükü kaydırmaya denk gelmez
for (const s of [lg, oyun]) s?.ilk.then(() => { const d = () => { if (!s.ciz() && !document.documentElement.matches(".metalsiz")) setTimeout(d, 60); }; d(); });

window.sayfa = { ad, lg, oyun };
