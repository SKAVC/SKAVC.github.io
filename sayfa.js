import { yazi, ayna, logo, DILLER, SAKIN } from "./metal.js";
const $ = (s, k = document) => k.querySelector(s), dar = matchMedia("(max-width: 760px), (max-aspect-ratio: 1/1) and (max-width: 1000px)");

// 1. Ad: sıvı metal harfler. Dar ekranda iki satıra bölünür.
const adSatir = () => innerWidth < innerHeight ? ["Kerim", "AVCI"] : ["Kerim AVCI"];
const ad = yazi($("#ad"), { satirlar: adSatir(), doluluk: .9 });
if (!ad) document.documentElement.classList.add("metalsiz");
else {
  ad.yerlesti = () => { ad.yerY = .04 * ad.yuk * ad.px; }; ad.dinle($("#giris"));
  let dik = innerWidth < innerHeight; addEventListener("resize", () => { const d = innerWidth < innerHeight; if (d !== dik) { dik = d; ad.yaz(adSatir()); } });
}

// 2. Projeler: listede hangi adın üstüne gelinirse sıvı ayna dağılıp o projenin görüntüsüyle toplanır
const bolum = $("#projeler"), yuva = $("#yuva"), satir = [...document.querySelectorAll("#liste a")], resimler = () => satir.map(a => dar.matches ? a.dataset.dar : a.dataset.genis); let secili = 0;
const yer = e => { const a = $("#ayna").getBoundingClientRect(), k = e.getBoundingClientRect(); return { x: k.left - a.left, y: k.top - a.top, en: k.width, boy: k.height }; };
const ay = ayna($("#ayna"), { resimler: resimler(),
  // Geniş ekranda 16:9, dar ekranda 4:5; tek sıradakiler yukarıda, çift sıradakiler aşağıda durur
  yuva: i => { const k = yer(yuva), o = dar.matches ? .8 : 16 / 9, en = Math.min(k.en, k.boy * o), boy = en / o, bos = k.boy - boy; return { x: k.x + (k.en - en) * (dar.matches ? .5 : 1), y: k.y + bos * (dar.matches ? .5 : i % 2 ? .82 : .18), en, boy }; },
  isim: i => { const k = yer(satir[i].firstElementChild); return [k.x + Math.min(k.en, 260) * .6, k.y + k.boy / 2]; } });
function sec(i) { secili = i; satir.forEach((a, j) => j === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); yuva.style.setProperty("--resim", `url(${resimler()[i]})`); ay?.sec(i); }
sec(0); dar.addEventListener("change", () => { ay?.resim(resimler()); sec(secili); });
satir.forEach((a, i) => { a.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") sec(i); }); a.addEventListener("focus", () => { if (a.matches(":focus-visible")) sec(i); });
  a.addEventListener("keydown", e => { const y = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (y) { e.preventDefault(); satir[(i + y + satir.length) % satir.length].focus(); } }); });
if (ay) {
  let bas = null; const ic = e => !e.target.closest("a") && ay.icinde(e);
  bolum.addEventListener("pointermove", e => { if (e.pointerType === "mouse") { ay.fare(e); bolum.style.cursor = ic(e) ? "pointer" : ""; } }, { passive: true }); bolum.addEventListener("pointerleave", () => ay.fare(null));
  // Aynaya basınca proje açılır, yana kaydırınca sıradaki gelir
  bolum.addEventListener("pointerdown", e => { bas = ic(e) ? [e.clientX, e.clientY] : null; if (e.pointerType !== "mouse") ay.fare(e); }); addEventListener("pointercancel", () => { bas = null; ay.fare(null); });
  bolum.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") ay.fare(null); if (!bas) return; const x = e.clientX - bas[0], y = Math.abs(e.clientY - bas[1]); bas = null; if (Math.abs(x) > 40 && Math.abs(x) > y) sec((secili + (x < 0 ? 1 : -1) + satir.length) % satir.length); else if (Math.abs(x) < 10 && y < 10) satir[secili].click(); });
}

// 3. Detaylar: adres #proje-adı olunca açılır, geri tuşu kapatır
const kutu = id => id && document.getElementById("d-" + id), acik = () => $("dialog[open]"), ev = "#projeler"; let sira = 0, ictenAcildi = false;
const uyut = v => { ad?.dur(v); ay?.dur(v); };
async function yonlen(ilk) {
  const id = location.hash.slice(1), k = kutu(id), n = ++sira, o = acik();
  if (k) {
    if (k === o) return; const i = satir.findIndex(a => a.hash === "#" + id); sec(i);
    if (!o && !ilk && ay && !SAKIN && !document.documentElement.matches(".metalsiz")) { ay.fare(null); bolum.classList.add("aciliyor"); bolum.scrollIntoView({ behavior: "smooth" }); await Promise.race([ay.ac(true), new Promise(r => setTimeout(r, 2600))]); if (n !== sira) return; }
    else if (ay) { ay.D.ac = ay.D.acik = 1; ay.D.su = i; ay.D.t = 1; }
    k.showModal(); k.scrollTop = 0; o?.close(); uyut(true); document.title = `${satir[i].firstElementChild.textContent} | Kerim AVCI`;
  } else if (o || ay?.D.acik) { o?.close(); document.title = "Kerim AVCI"; bolum.classList.remove("aciliyor"); uyut(false); if (id === ev.slice(1)) bolum.scrollIntoView({ behavior: "instant" }); ay?.ac(false); if (o) satir[secili].focus({ preventScroll: true }); }
}
const kapat = () => { if (ictenAcildi) { ictenAcildi = false; history.back(); setTimeout(() => { if (acik()) location.replace(ev); }, 400); } else location.replace(ev); };
document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a || !kutu(a.hash.slice(1)) || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (acik()) { history.replaceState(null, "", a.hash); yonlen(); } else { if (location.hash !== ev) history.replaceState(null, "", ev); ictenAcildi = true; location.hash = a.hash; } });
document.querySelectorAll(".detay").forEach(k => { k.addEventListener("cancel", e => { e.preventDefault(); kapat(); }); $(".geri", k).onclick = kapat; });
addEventListener("hashchange", () => yonlen()); if (kutu(location.hash.slice(1))) yonlen(true);

// 4. Öğrenci Portalı: gerçek ekranlardan oluşan gezinti sayfanın içinde açılır. Dar ekranda bağlantılar tam ekran gezintiye gider.
const kucuk = matchMedia("(max-width: 760px)"), pencere = $("#pencere"), cerceve = $("iframe", pencere), gorevler = [...document.querySelectorAll("#gorevler a")];
// Kapak, gezintinin ilk ekranı gerçekten çizilince kalkar
cerceve.addEventListener("load", () => { cerceve.dataset.hazir = "1"; const son = Date.now() + 8000, bak = () => { let r = null; try { r = cerceve.contentDocument.querySelector("#ekran img"); } catch { } if ((r && r.complete) || Date.now() > son) { pencere.classList.add("acik"); cerceve.focus(); } else setTimeout(bak, 80); }; bak(); });
const gez = (a, adres) => { cerceve.hidden = false; if (cerceve.dataset.hazir) cerceve.contentWindow.location.replace(adres); else { cerceve.src = adres; $(".basla .dugme", pencere).textContent = "Açılıyor…"; } gorevler.forEach(g => g === a ? g.setAttribute("aria-current", "true") : g.removeAttribute("aria-current")); };
gorevler.forEach(a => a.addEventListener("click", e => { if (kucuk.matches || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); gez(a, a.href); }));
$(".basla", pencere).addEventListener("click", e => { if (kucuk.matches || e.ctrlKey || e.metaKey) return; e.preventDefault(); gez(gorevler[0], gorevler[0].href); });

// 5. Projede kullanılan diller: seçilene kadar sırayla döner, her logo kendi geçişiyle gelir
const METIN = ["Sunucu tarafı Python ve FastAPI ile çalışıyor: hesaplar, kurallar ve yetkiler burada.", "Ekranların hareketi ve sayfalar arası geçiş JavaScript ile yapılıyor.", "Portal tek bir HTML sayfası; bütün ekranlar onun içinde açılıyor.", "Görünüm, düzen ve koyu tema CSS ile kuruluyor. Yanında Tailwind de var.", "Kayıtlar tek dosyalık SQLite veritabanında duruyor, ayrı kurulum istemiyor."];
const lg = logo($("#logo")), dilDug = DILLER.map((d, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = d.ad; b.onclick = () => { clearInterval(donen); dilSec(i); }; return b; }); $("#dilListe").append(...dilDug);
let dil = 0; function dilSec(i) { dil = i; dilDug.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j))); $("#dilMetin").textContent = METIN[i]; lg?.gec(i); }
dilSec(0); let logoGorunur = false; new IntersectionObserver(l => { logoGorunur = l.at(-1).isIntersecting; }, { threshold: .4 }).observe($("#logo"));
const donen = SAKIN ? 0 : setInterval(() => { if (logoGorunur && !document.hidden) dilSec((dil + 1) % DILLER.length); }, 3400);
$("#logo").addEventListener("pointerdown", () => clearInterval(donen)); $("#logo").addEventListener("keydown", e => { const y = { ArrowLeft: [3, 0], ArrowRight: [-3, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[e.key]; if (y) { e.preventDefault(); clearInterval(donen); lg?.cevir(...y); } });

// Görünmeyen tuvaller sayfa açılırken bir kez çizilir; ilk çizimin yükü kaydırmaya denk gelmez
for (const s of [ay, lg]) s?.ilk.then(() => { const d = () => { if (!s.ciz() && !document.documentElement.matches(".metalsiz")) setTimeout(d, 60); }; d(); });

window.sayfa = { ad, ay, lg };
