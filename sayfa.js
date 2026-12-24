import { dunya, derin, logo, DILLER, SAKIN } from "./metal.js";
const $ = (s, k = document) => k.querySelector(s), dar = matchMedia("(max-width: 760px), (max-aspect-ratio: 1/1) and (max-width: 1000px)");

// 1. Tek sahne: ad, proje adları, çerçeve ve damlalar. Yerleri sayfadaki öğelerden ölçülür.
const bolum = $("#projeler"), yuva = $("#yuva"), satir = [...document.querySelectorAll("#liste a")]; let secili = 0;
const yer = e => { const k = e.getBoundingClientRect(); return { x: k.left, y: k.top + scrollY, en: k.width, boy: k.height }; };
// Bir proje adının ekranda nereden bölündüğü ve ilk satırın tabanı
const olcer = document.createElement("canvas").getContext("2d");
function adOlc(b) {
  const punto = parseFloat(getComputedStyle(b).fontSize), t = b.firstChild, r = document.createRange(), l = []; olcer.font = "100px Anton, Impact, sans-serif"; const ust = olcer.measureText("H").fontBoundingBoxAscent / 100 * punto;
  for (const s of t.data.matchAll(/\S+/g)) { r.setStart(t, s.index); r.setEnd(t, s.index + s[0].length); const k = r.getBoundingClientRect(), o = l.at(-1); if (o && Math.abs(o.y - k.top) < punto * .4) o.s += " " + s[0]; else l.push({ s: s[0], y: k.top, x: k.left }); }
  return { satirlar: l.map(k => k.s), punto, harfAra: .04, x: l[0].x, taban: l[0].y + scrollY + ust, aralik: l[1] ? l[1].y - l[0].y : punto * 1.16 };
}
const olc = () => { const k = yer(yuva), d = dar.matches, o = d ? .8 : 16 / 9, en = Math.min(k.en, k.boy * o), boy = en / o, bos = k.boy - boy;
  // Çerçeve geniş ekranda 16:9, dar ekranda 4:5; tek sıradakiler yukarıda, çift sıradakiler aşağıda durur
  return { bolum: bolum.offsetTop, giris: { ...yer($("#giris")), satirlar: innerWidth < innerHeight ? ["Kerim", "AVCI"] : ["Kerim AVCI"] }, adlar: satir.map(a => adOlc(a.firstElementChild)), yuva: satir.map((_, i) => ({ x: k.x + (k.en - en) * (d ? .5 : 1), y: k.y + bos * (d ? .5 : i % 2 ? .82 : .18), en, boy })) }; };
const resimler = () => satir.map(a => { const r = dar.matches ? a.dataset.dar : a.dataset.genis, [derinlik, orta, ust, golge] = a.dataset.kat.split(" ").map(Number); return { ad: r.replace(".webp", ""), derinlik, orta, ust, golge }; });
const sh = dunya($("#sahne"), { olc, resimler }); if (!sh) document.documentElement.classList.add("metalsiz");

// 2. Projeler: listede hangi adın üstüne gelinirse çerçeve damlalara ayrılıp o projenin görüntüsüyle toplanır
function sec(i) { secili = i; satir.forEach((a, j) => j === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); yuva.style.setProperty("--resim", `url(${resimler()[i].ad}.webp)`); sh?.sec(i); }
sec(0); dar.addEventListener("change", () => { sh?.resim(resimler()); sec(secili); });
satir.forEach((a, i) => { a.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") sec(i); }); a.addEventListener("focus", () => { if (a.matches(":focus-visible")) sec(i); });
  a.addEventListener("keydown", e => { const y = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (y) { e.preventDefault(); satir[(i + y + satir.length) % satir.length].focus(); } }); });
if (sh) {
  let bas = null; const ic = e => !e.target.closest("a") && sh.icinde(e.clientX, e.clientY);
  bolum.addEventListener("pointermove", e => { if (e.pointerType === "mouse") bolum.style.cursor = ic(e) ? "pointer" : ""; }, { passive: true });
  // Çerçeveye basınca proje açılır, yana kaydırınca sıradaki gelir
  bolum.addEventListener("pointerdown", e => { bas = ic(e) ? [e.clientX, e.clientY] : null; }); addEventListener("pointercancel", () => { bas = null; });
  bolum.addEventListener("pointerup", e => { if (!bas) return; const x = e.clientX - bas[0], y = Math.abs(e.clientY - bas[1]); bas = null; if (Math.abs(x) > 40 && Math.abs(x) > y) sec((secili + (x < 0 ? 1 : -1) + satir.length) % satir.length); else if (Math.abs(x) < 10 && y < 10) satir[secili].click(); });
}

// 3. Detaylar: adres #proje-adı olunca açılır, geri tuşu kapatır
const kutu = id => id && document.getElementById("d-" + id), acik = () => $("dialog[open]"), ev = "#projeler"; let sira = 0, ictenAcildi = false;
async function yonlen(ilk) {
  const id = location.hash.slice(1), k = kutu(id), n = ++sira, o = acik();
  if (k) {
    if (k === o) return; const i = satir.findIndex(a => a.hash === "#" + id); sec(i);
    if (!o && !ilk && sh && !SAKIN && !document.documentElement.matches(".metalsiz")) { bolum.classList.add("aciliyor"); bolum.scrollIntoView({ behavior: "smooth" }); await Promise.race([sh.ac(true), new Promise(r => setTimeout(r, 2600))]); if (n !== sira) return; }
    else if (sh) { sh.D.ac = sh.D.acik = 1; sh.D.su = i; sh.D.t = 1; }
    k.showModal(); k.scrollTop = 0; o?.close(); sh?.dur(true); if (id === "sandwith") setTimeout(async () => { try { if (k.open) await kapak?.yukle(); } catch { } setTimeout(() => k.open && perde.indir(), 700); }, 420); document.title = `${satir[i].firstElementChild.textContent} | Kerim AVCI`;
  } else if (o || sh?.D.acik) { if (perde.buyuk) perde.buyult(false); o?.close(); document.title = "Kerim AVCI"; bolum.classList.remove("aciliyor"); sh?.dur(false); if (id === ev.slice(1)) bolum.scrollIntoView({ behavior: "instant" }); sh?.ac(false); if (o) satir[secili].focus({ preventScroll: true }); }
}
// Oyundan Kareler: yedi kare, içinden bakılan bir silindirin üstünde durur. Sürükleme, ok tuşları, yan kaydırma ve düğmeler aynı konumu değiştirir; ortadakine basınca kare ekranı kaplar.
const perde = kareleriKur($("#kareler"), $("#d-sandwith"));
function kareleriKur(bolme, kap) {
  const kutup = $(".perde", bolme), kare = [...kutup.children], N = kare.length, A = 34 * Math.PI / 180, P = { x: 0, hedef: 0, hiz: 0, buyuk: 0, buyu: 0, bak: [0, 0], isaret: [0, 0] }; let en = 1, ic = 1, yk = 1, W = 1, H = 1, orta = 0, son = 0, tut = null, surdu = false, sen = false;
  const olcu = () => { W = kap.clientWidth; H = kap.clientHeight; en = kare[0].offsetWidth || 1; ic = kare[0].firstElementChild.offsetWidth || 1; const a = kutup.getBoundingClientRect(); yk = H / 2 - (a.top + a.height / 2); };
  // Kareler sırayla iner: önce ortadaki, sonra yanındakiler. Büyütülen kare ekran boyunda bir kez daha iner.
  const boyu = () => dar.matches ? "320px" : Math.ceil(en) + "px", resmi = (k, s) => { const i = k.firstElementChild; i.sizes = s; if (i.srcset) return Promise.resolve(); i.srcset = i.dataset.srcset; return i.decode().catch(() => { }); }; let iniyor = false;
  async function indir() { if (iniyor) return; iniyor = true; bolme.classList.add("hazir"); const o = ((Math.round(P.hedef) % N) + N) % N; for (const i of kare.map((_, i) => i).sort((a, b) => Math.min(Math.abs(a - o), N - Math.abs(a - o)) - Math.min(Math.abs(b - o), N - Math.abs(b - o)))) { await resmi(kare[i], boyu()); kare[i].classList.add("indi"); await new Promise(r => setTimeout(r, 90)); } }
  const secim = () => { const i = ((Math.round(P.hedef) % N) + N) % N; kare.forEach((k, j) => { if (j === i) k.setAttribute("aria-current", "true"); else k.removeAttribute("aria-current"); }); };
  // Büyüyen kare yerine oturunca üstüne aynı resim dönüşümsüz gelir: her piksel ekrana birebir düşer. Dik tutulan telefonda kare yan döndüğü için kendi büyük boyu iner.
  const tam = $(".tam", bolme), otur = async () => { const k = $("[aria-current]", kutup).firstElementChild; if (W < H) return resmi(k.parentNode, Math.max(W, H) + "px"); const a = k.dataset.srcset.split(", ").at(-1).split(" ")[0]; if (tam.getAttribute("src") !== a) { tam.src = a; try { await tam.decode(); } catch { return; } } if (P.buyuk === 1 && k.parentNode.hasAttribute("aria-current")) tam.classList.add("gorunur"); };
  function ciz() { if (P.buyuk < 1 || P.x !== P.hedef) tam.classList.remove("gorunur");
    const R = en * 1.035 / (2 * Math.tan(A / 2)), dik = W < H, b = P.buyuk, boy = Math.min((dik ? H : W) / ic, (dik ? W : H) / kare[0].firstElementChild.offsetHeight);
    kare.forEach((k, i) => { let u = ((i - P.x) % N + N) % N; if (u > N / 2) u -= N; const f = Math.abs(u), t = u * A, one = Math.max(0, 1 - f); k.style.visibility = f > 2.6 || (b > .98 && f > .5) ? "hidden" : ""; if (f > 2.6) return;
      const buyut = 1 + (boy - 1) * b * one, z = R * (1 - Math.cos(t)) - b * (1 - one) * en * .5;
      k.style.transform = `translate3d(${(R * Math.sin(t) * (1 + b * .5)).toFixed(2)}px, ${(yk * b * one).toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${(-t * 57.2958 + P.bak[0] * 5 * (1 - b)).toFixed(3)}deg) rotateX(${(P.bak[1] * -4 * (1 - b)).toFixed(3)}deg) rotateZ(${(dik ? 90 * b * one : 0).toFixed(2)}deg) scale(${buyut.toFixed(4)})`;
      k.style.setProperty("--isigi", (1 - Math.min(.62, f * .5) - (f > .5 ? b * .3 : 0)).toFixed(3)); k.style.setProperty("--don", (u * 95 + P.bak[0] * 70).toFixed(1)); });
  }
  function adim(z) {
    const dt = Math.min(.034, (z - son) / 1000 || .016); son = z; const y = 1 - Math.exp(-dt * 5);
    if (!tut) { P.hiz += ((P.hedef - P.x) * 62 - P.hiz * 14.5) * dt; P.x += P.hiz * dt; } P.buyuk += (P.buyu - P.buyuk) * (1 - Math.exp(-dt * 9)); P.bak = P.bak.map((v, i) => v + (P.isaret[i] - v) * y);
    const durgun = !tut && Math.abs(P.hiz) < .002 && Math.abs(P.hedef - P.x) < .0008 && Math.abs(P.buyu - P.buyuk) < .002 && Math.abs(P.isaret[0] - P.bak[0]) + Math.abs(P.isaret[1] - P.bak[1]) < .003; if (durgun) { P.x = P.hedef; P.buyuk = P.buyu; } ciz(); if (durgun && P.buyuk) otur(); sen = !durgun && kap.open; if (sen) requestAnimationFrame(adim);
  }
  const uyan = () => { if (SAKIN) { P.x = P.hedef; P.buyuk = P.buyu; ciz(); if (P.buyuk) otur(); } else if (!sen) { sen = true; son = performance.now(); requestAnimationFrame(adim); } };
  const git = i => { P.hedef = i; secim(); uyan(); }, cevir = n => git(Math.round(P.hedef) + n), buyult = v => { if (v) bolme.scrollIntoView({ behavior: "instant", block: "end" }); kap.classList.toggle("buyudu", !!v); P.buyu = v ? 1 : 0; olcu(); uyan(); };
  kutup.addEventListener("pointerdown", e => { if (e.button) return; tut = { x: e.clientX, y: e.clientY, bas: P.x, son: e.clientX, z: e.timeStamp, id: e.pointerId }; surdu = false; uyan(); });
  addEventListener("pointermove", e => { if (e.pointerType === "mouse" && kap.open && !SAKIN) { P.isaret = [e.clientX / W * 2 - 1, e.clientY / H * 2 - 1]; uyan(); } if (!tut || e.pointerId !== tut.id) return; const x = e.clientX - tut.x; if (!surdu && Math.abs(x) > 6) { surdu = true; kutup.setPointerCapture(tut.id); kutup.classList.add("tutuldu"); } if (!surdu) return; const s = Math.max(1, e.timeStamp - tut.z) / 1000; P.hiz = P.hiz * .6 - (e.clientX - tut.son) / en / s * .4; tut.son = e.clientX; tut.z = e.timeStamp; P.x = tut.bas - x / en * 1.05; if (SAKIN) ciz(); });
  const birak = e => { if (!tut || e.pointerId !== tut.id) return; tut = null; kutup.classList.remove("tutuldu"); if (surdu) { P.hiz = Math.max(-7, Math.min(7, P.hiz)); git(Math.round(P.x + P.hiz * .16)); setTimeout(() => { surdu = false; }); } }; addEventListener("pointerup", birak); addEventListener("pointercancel", birak);
  kare.forEach((k, i) => { k.addEventListener("click", () => { if (surdu) return; let u = ((i - Math.round(P.hedef)) % N + N) % N; if (u > N / 2) u -= N; if (u) git(Math.round(P.hedef) + u); else buyult(!P.buyu); }); k.addEventListener("focus", () => { if (!k.matches(":focus-visible")) return; let u = ((i - Math.round(P.hedef)) % N + N) % N; if (u > N / 2) u -= N; if (u) git(Math.round(P.hedef) + u); }); });
  $(".geriye", bolme).onclick = () => cevir(-1); $(".ileri", bolme).onclick = () => cevir(1); $(".kucult", bolme).onclick = () => { buyult(false); $("[aria-current]", kutup).focus({ preventScroll: true }); };
  bolme.addEventListener("keydown", e => { const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!y) return; e.preventDefault(); cevir(y); if (kutup.contains(document.activeElement)) $("[aria-current]", kutup).focus({ preventScroll: true }); });
  let yanal = 0; bolme.addEventListener("wheel", e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); yanal += e.deltaX; if (Math.abs(yanal) > 90) { cevir(Math.sign(yanal)); yanal = 0; } }, { passive: false });
  // Perde görünür olunca bir kez dönerek yerine oturur
  let ilk = true; new IntersectionObserver(l => { if (!l.at(-1).isIntersecting) return; olcu(); indir(); if (ilk && !SAKIN) { ilk = false; P.x = P.hedef - 2.4; } uyan(); }, { root: kap, threshold: .15 }).observe(bolme);
  new ResizeObserver(() => { if (kap.open) { olcu(); ciz(); } }).observe(bolme); secim();
  $("#kareGit").onclick = () => bolme.scrollIntoView({ behavior: SAKIN ? "instant" : "smooth" });
  return { P, git, buyult, indir: () => { olcu(); indir(); }, get buyuk() { return !!P.buyu; } };
}
const kapat = () => { if (ictenAcildi) { ictenAcildi = false; history.back(); setTimeout(() => { if (acik()) location.replace(ev); }, 400); } else location.replace(ev); };
document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a || !kutu(a.hash.slice(1)) || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (acik()) { history.replaceState(null, "", a.hash); yonlen(); } else { if (location.hash !== ev) history.replaceState(null, "", ev); ictenAcildi = true; location.hash = a.hash; } });
document.querySelectorAll(".detay").forEach(k => { k.addEventListener("cancel", e => { e.preventDefault(); if (perde.buyuk) perde.buyult(false); else kapat(); }); $(".geri", k).onclick = kapat; });
// SandWith kapağı: öndekiler ve arkadakiler ayrı ayrı kayar
const boyuna = matchMedia("(max-aspect-ratio: 1/1)"), afis = $("#d-sandwith"), kapak = derin($("#afis"), { ad: () => boyuna.matches ? "sandwith-sahne-dar" : "sandwith-sahne", yer: () => dar.matches ? [.4, 1] : [.3, .6], oynadi: n => { afis.style.setProperty("--x", n[0].toFixed(3)); afis.style.setProperty("--y", n[1].toFixed(3)); } });
boyuna.addEventListener("change", () => { if (afis.open) kapak?.yukle(); });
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

// Logo tuvali sayfa açılırken bir kez çizilir; ilk çizimin yükü kaydırmaya denk gelmez
lg?.ilk.then(() => { const d = () => { if (!lg.ciz() && !document.documentElement.matches(".metalsiz")) setTimeout(d, 60); }; d(); });

window.sayfa = { sh, kapak, lg, perde };
