import { dunya, kapakKur, zumu, logo, DILLER, SAKIN } from "./metal.js";
const $ = (s, k = document) => k.querySelector(s), kok = document.documentElement, dar = matchMedia("(max-width: 560px), (max-width: 760px) and (min-height: 561px), (max-aspect-ratio: 1/1) and (max-width: 1000px)"), bek = ms => new Promise(r => setTimeout(r, ms)), sayi = m => m.split(" ").map(Number);

// 1. Tek sahne: ad, levhalar, öndeki projenin metal adı ve damlalar. Yerleri sayfadaki öğelerden ölçülür.
const bolum = $("#projeler"), vitrin = $("#vitrin"), yuva = $("#yuva"), ray = $("#ray"), satir = [...document.querySelectorAll("#liste li")], N = satir.length, kimlik = satir.map(l => $("a", l).hash.slice(1)), adi = satir.map(l => $("h3", l).textContent);
kok.style.setProperty("--kac", N); let onde = 0;
const olcer = document.createElement("canvas").getContext("2d"), detayi = i => document.getElementById("d-" + kimlik[i]);
// Bütün adlar tek boyda durur: en uzun sözcük sütuna sığacak kadar
function punto() { kok.style.removeProperty("--punto"); olcer.font = "100px Anton, Impact, sans-serif"; const b = $("h3", satir[0]), en = Math.max(...adi.flatMap(a => a.split(/\s+/)).map(s => olcer.measureText(s).width + s.length * 4)), css = parseFloat(getComputedStyle(b).fontSize), sig = $("#liste").clientWidth / en * 100; if (sig < css) kok.style.setProperty("--punto", sig.toFixed(1) + "px"); }
// Bir adın ekranda nereden bölündüğü
function bol(b) { const t = b.firstChild, r = document.createRange(), l = []; for (const s of t.data.matchAll(/\S+/g)) { r.setStart(t, s.index); r.setEnd(t, s.index + s[0].length); const k = r.getBoundingClientRect(), o = l.at(-1); if (o && Math.abs(o.y - k.top) < k.height * .4) o.s += " " + s[0]; else l.push({ s: s[0], y: k.top, x: k.left }); } return l; }
const kaydir_ = () => { const y = scrollY; return { y, ust: Math.max(yerler.bolum - y, 0) + Math.min(yerler.bolum + yerler.boy - yerler.vitrin - y, 0), s: Math.max(0, Math.min(1, y / Math.max(1, yerler.bolum))) }; };
let yerler = {}, kilit = 0;   // kilit: detay açıkken sayfa kaymaz, konum bir kez okunur
function olc(once) {
  if (once) { if (kilit === 1) return once; if (kilit) kilit = 1; const k = kaydir_(); return { ...once, ...k, giris: { ...once.giris, y: -k.y } }; }
  punto(); yerler = { bolum: bolum.offsetTop, boy: bolum.offsetHeight, vitrin: vitrin.offsetHeight }; const k = kaydir_(), d = dar.matches, v = vitrin.getBoundingClientRect(), y = yuva.getBoundingClientRect(), b = $("h3", satir[0]), pt = parseFloat(getComputedStyle(b).fontSize); olcer.font = "100px Anton, Impact, sans-serif"; const cizgi = olcer.measureText("H").fontBoundingBoxAscent / 100 * pt;
  const l = satir.map(s => bol($("h3", s))), oran = d ? .82 : 16 / 9, en = Math.min(y.width * (d ? .87 : .93), y.height * (d ? .84 : .74) * oran), boy = en / oran, bos = y.height - boy;
  return { ...k, giris: { y: -k.y, boy: $("#giris").offsetHeight, alt: $(".giris-alt").offsetTop, satirlar: innerWidth < innerHeight ? ["Kerim", "AVCI"] : ["Kerim AVCI"] }, adlar: l.map(a => ({ satirlar: a.map(x => x.s), oran: +(a[1] ? (a[1].y - a[0].y) / pt : 1.18).toFixed(3) })), ad: { punto: pt, yerler: l.map(a => [a[0].x - v.left, a[0].y - v.top + cizgi]) }, yuva: { x: y.left - v.left + (d ? (y.width - en) / 2 : (y.width - en) * .72), y: y.top - v.top + bos * (d ? .74 : .70), en, boy } };
}
const projeler = () => satir.map((l, i) => { const d = dar.matches, y = sayi(l.dataset.yer).map(v => v / 100), g = l.dataset.logo?.split(" "), k = d ? 4 : 1, h = $("[data-yer]", detayi(i)); return { ad: d ? l.dataset.dar : l.dataset.genis, kay: sayi(l.dataset.kay), zum: zumu(sayi(l.dataset.kay)), golge: +l.dataset.golge, yer: d ? y.slice(2) : y.slice(0, 2), yerAc: sayi(d && h.dataset.yerDar || h.dataset.yer).map(v => v / 100), logo: g && { ad: g[0], x: +g[k], y: +g[k + 1], en: +g[k + 2] } }; });
satir.forEach((l, i) => { l.style.setProperty("--resim", `url(${l.dataset.genis}.webp)`); detayi(i).style.setProperty("--zum", 1 / zumu(sayi(l.dataset.kay))); });
const sh = dunya($("#sahne"), { olc, projeler }), canli = () => sh && !kok.matches(".metalsiz"); if (!sh) kok.classList.add("metalsiz");
// Açıklama ve düğme, metal ad yerine oturunca gelir
if (sh) sh.adOldu = i => satir.forEach((l, j) => l.classList.toggle("adli", j === i));

// 2. Sayfa kaydıkça levhalar sırayla öne gelir. Durunca en yakını yerine oturur; ray, ok tuşları ve yana kaydırma aynı konumu değiştirir.
const adim = () => (yerler.boy - yerler.vitrin) / Math.max(1, N - 1 + .3), konumu = i => yerler.bolum + i * adim(), git = (i, an) => scrollTo({ top: Math.round(konumu(i)), behavior: an || SAKIN ? "instant" : "smooth" });
const rayDug = N > 1 ? adi.map((a, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = a; b.onclick = () => git(i); return b; }) : []; ray.append(...rayDug); ray.hidden = N < 2;
function secim(i) { onde = i; if (kimlik[i] === "sandwith") (window.requestIdleCallback || setTimeout)(() => kapak?.yukle().catch(() => { })); satir.forEach((l, j) => l.classList.toggle("onde", j === i)); rayDug.forEach((b, j) => { if (j === i) { b.setAttribute("aria-current", "true"); ray.scrollTo({ left: b.offsetLeft - (ray.clientWidth - b.offsetWidth) / 2, behavior: "smooth" }); } else b.removeAttribute("aria-current"); }); }
secim(0); let durunca = 0;
function kaydi() { if (!sh || !yerler.boy || kok.matches(".detayda")) return; const h = Math.max(0, Math.min(N - 1, (scrollY - yerler.bolum) / adim())), i = Math.round(h), f = h - Math.floor(h), y = Math.max(0, Math.min(1, (f - .22) / .56)); sh.git(Math.floor(h) + y * y * (3 - 2 * y)); if (i !== onde) secim(i); clearTimeout(durunca); durunca = setTimeout(() => { if (!kok.matches(".detayda")) sh.git(i); }, 160); }
addEventListener("scroll", kaydi, { passive: true }); dar.addEventListener("change", () => sh?.yenile());
ray.addEventListener("keydown", e => { const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!y) return; e.preventDefault(); const i = Math.max(0, Math.min(N - 1, onde + y)); git(i); rayDug[i].focus({ preventScroll: true }); });
if (sh) {
  let bas = null; const bosluk = e => !e.target.closest("a, button, .ray");
  vitrin.addEventListener("pointermove", e => { if (e.pointerType === "mouse") vitrin.style.cursor = bosluk(e) && sh.neresi(e.clientX, e.clientY) >= 0 ? "pointer" : ""; }, { passive: true });
  vitrin.addEventListener("pointerdown", e => { bas = bosluk(e) && !e.button ? [e.clientX, e.clientY, scrollY] : null; }); addEventListener("pointercancel", () => { bas = null; });
  // Arkadaki levhaya basınca öne gelir. Öndekini fare açar; parmakla yalnız "Projeyi Aç" düğmesi açar, böylece sayfayı kaydırmak isterken proje açılmaz.
  vitrin.addEventListener("pointerup", e => { if (!bas) return; const x = e.clientX - bas[0], y = Math.abs(e.clientY - bas[1]), oynadi = Math.abs(scrollY - bas[2]) > 4; bas = null; if (Math.abs(x) > 40 && Math.abs(x) > y * 1.3) return git(Math.max(0, Math.min(N - 1, onde + (x < 0 ? 1 : -1)))); if (oynadi || Math.abs(x) > 10 || y > 10) return; const i = sh.neresi(e.clientX, e.clientY); if (i < 0) return; if (i !== onde) git(i); else if (e.pointerType === "mouse") $("a", satir[i]).click(); else { const d = $("a", satir[i]); d.classList.remove("cagir"); void d.offsetWidth; d.classList.add("cagir"); } });
}

// 3. Detaylar: öndeki levha uçup sayfadaki yerine oturur, içerik ardından gelir; dönerken aynı yoldan geri gider. Adres #proje-adı olunca açılır, geri tuşu kapatır.
const kutu = id => id && document.getElementById("d-" + id), acik = () => $("dialog[open]"), ev = "#projeler"; let ictenAcildi = false;
const hedefi = k => { const e = $("[data-yer]", k), r = e.getBoundingClientRect(); return { x: r.left, y: r.top, en: r.width, boy: r.height, kose: parseFloat(getComputedStyle(e).borderRadius) || 0 }; };
document.querySelectorAll(".siradaki").forEach(a => { const i = (kimlik.indexOf(a.closest("dialog").id.slice(2)) + 1) % N; a.hash = kimlik[i]; const s = document.createElement("span"); s.textContent = "Sıradaki: "; a.append(s, adi[i]); a.hidden = N < 2; });
const kare_ = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
async function topla(k, sure) { k.classList.remove("icerik"); if (canli() && !SAKIN) { sh.kip(true); await kare_(); k.classList.remove("oturdu"); await sh.ac(false, hedefi(k), { sure, yarim: () => kok.classList.remove("detayda") }); } else sh?.kip(true); k.classList.remove("oturdu"); k.close(); kilit = 0; }
// Adres değişince istek sıraya girer; süren uçuş yarıda bırakılıp olduğu yerden yeni yöne döner
let mesgul = false, istek = false;
async function yonlen(ilk) { if (mesgul) { istek = true; sh?.kes(); return; } mesgul = true; try { do { istek = false; await uygula(ilk); ilk = false; } while (istek); } finally { mesgul = false; } }
async function uygula(ilk) {
  const id = location.hash.slice(1), k = kutu(id), o = acik();
  if (k) {
    if (k === o && k.matches(".oturdu")) return; const i = kimlik.indexOf(id), uzak = Math.abs(i - onde) > 1; if (o && o !== k) await topla(o, .5); if (istek) return;
    if (sh) { await sh.ilk; if (ilk) await kare_(); } git(i, true); secim(i); sh?.git(i, uzak || ilk); kok.classList.add("detayda"); if (!k.open) { k.showModal(); kilit = 2; k.focus({ preventScroll: true }); k.scrollTop = 0; } if (id === "sandwith") kapak?.yukle().catch(() => { }); document.title = `${adi[i]} | Kerim AVCI`;
    if (canli() && !ilk && !SAKIN) { sh.kip(true); await sh.ac(true, hedefi(k), { sure: 1, yarim: () => k.classList.add("icerik") }); if (istek) return; } else if (sh) { sh.D.ac = sh.D.acik = 1; sh.kip(false); }
    if (id === "sandwith") kapak?.basla(); k.classList.add("icerik", "oturdu"); await bek(120); if (!istek) sh?.kip(false);
  } else { document.title = "Kerim AVCI"; if (o) await topla(o, .8); if (istek) return; kok.classList.remove("detayda"); if (o) $("a", satir[onde]).focus({ preventScroll: true }); }
}
const kapat = () => { if (ictenAcildi) { ictenAcildi = false; history.back(); setTimeout(() => { if (kutu(location.hash.slice(1))) location.replace(ev); }, 400); } else location.replace(ev); };
document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey) return; if (a.hash === ev) { e.preventDefault(); return git(0); } if (!kutu(a.hash.slice(1))) return; e.preventDefault(); if (kutu(location.hash.slice(1))) { history.replaceState(null, "", a.hash); yonlen(); } else { if (location.hash !== ev) history.replaceState(null, "", ev); ictenAcildi = true; history.pushState(null, "", a.hash); yonlen(); } });
document.querySelectorAll(".detay").forEach(k => { k.addEventListener("cancel", e => { e.preventDefault(); kapat(); }); $(".geri", k).onclick = kapat; });
history.scrollRestoration = "manual"; addEventListener("popstate", () => yonlen()); if (kutu(location.hash.slice(1))) yonlen(true); else { let y = location.hash === ev ? bolum.offsetTop : 0; try { y = +sessionStorage.getItem("yer") || y; sessionStorage.removeItem("yer"); } catch { } if (y) (sh?.ilk || Promise.resolve()).then(() => scrollTo(0, y)); }

// SandWith kapağı: öndekiler ve arkadakiler ayrı ayrı kayar, hiçbiri esnemez
const afis = $("#d-sandwith"), afisYazi = [$(".afis-yazi h2"), $(".afis-alt")], kapak = kapakKur($("#afis"), { ad: () => dar.matches ? "sandwith-dar" : "sandwith", yer: () => dar.matches ? [.38, 1] : [.5, .5], kay: sayi(satir[kimlik.indexOf("sandwith")].dataset.kay), oynadi: n => { afisYazi.forEach(e => { e.style.transform = `translate3d(${(n[0] * 16).toFixed(2)}px, ${(n[1] * -10).toFixed(2)}px, 0)`; }); } });
dar.addEventListener("change", () => { if (afis.open) kapak?.yukle(); });

// Oyundan Kareler: yedi kare, içinden bakılan bir silindirin üstünde durur. Sürükleme, ok tuşları, yan kaydırma ve düğmeler aynı konumu değiştirir.
const perde = kareleriKur($("#kareler"), afis);
function kareleriKur(bolme, kap) {
  const kutup = $(".perde", bolme), kare = [...kutup.children], K = kare.length, A = 34 * Math.PI / 180, P = { x: 0, hedef: 0, hiz: 0, bak: [0, 0], isaret: [0, 0] }; let en = 1, son = 0, tut = null, surdu = false, sen = false;
  const olcu = () => { en = kare[0].offsetWidth || 1; };
  function ciz() { const R = en * 1.035 / (2 * Math.tan(A / 2)); kare.forEach((k, i) => { let u = ((i - P.x) % K + K) % K; if (u > K / 2) u -= K; const f = Math.abs(u), t = u * A; k.style.visibility = f > 2.6 ? "hidden" : ""; if (f > 2.6) return;
    k.style.transform = `translate3d(${(R * Math.sin(t)).toFixed(2)}px, 0, ${(R * (1 - Math.cos(t))).toFixed(2)}px) rotateY(${(-t * 57.2958 + P.bak[0] * 5).toFixed(3)}deg) rotateX(${(P.bak[1] * -4).toFixed(3)}deg)`; k.style.setProperty("--golge", Math.min(.62, f * .5).toFixed(3)); k.style.setProperty("--don", (u * 95 + P.bak[0] * 70).toFixed(1)); }); }
  function adimla(z) { const dt = Math.min(.034, (z - son) / 1000 || .016); son = z; const y = 1 - Math.exp(-dt * 5); if (!tut) { P.hiz += ((P.hedef - P.x) * 62 - P.hiz * 14.5) * dt; P.x += P.hiz * dt; } P.bak = P.bak.map((v, i) => v + (P.isaret[i] - v) * y); const durgun = !tut && Math.abs(P.hiz) < .002 && Math.abs(P.hedef - P.x) < .0008 && Math.abs(P.isaret[0] - P.bak[0]) + Math.abs(P.isaret[1] - P.bak[1]) < .003; if (durgun) P.x = P.hedef; ciz(); sen = !durgun && kap.open; if (sen) requestAnimationFrame(adimla); }
  const uyan = () => { if (SAKIN) { P.x = P.hedef; ciz(); } else if (!sen) { sen = true; son = performance.now(); requestAnimationFrame(adimla); } }, git = i => { P.hedef = i; uyan(); }, cevir = n => git(Math.round(P.hedef) + n);
  kutup.addEventListener("pointerdown", e => { if (e.button) return; tut = { x: e.clientX, bas: P.x, son: e.clientX, z: e.timeStamp, id: e.pointerId }; surdu = false; uyan(); });
  addEventListener("pointermove", e => { if (e.pointerType === "mouse" && kap.open && !SAKIN) { P.isaret = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; uyan(); } if (!tut || e.pointerId !== tut.id) return; const x = e.clientX - tut.x; if (!surdu && Math.abs(x) > 6) { surdu = true; kutup.setPointerCapture(tut.id); kutup.classList.add("tutuldu"); } if (!surdu) return; const s = Math.max(1, e.timeStamp - tut.z) / 1000; P.hiz = P.hiz * .6 - (e.clientX - tut.son) / en / s * .4; tut.son = e.clientX; tut.z = e.timeStamp; P.x = tut.bas - x / en * 1.05; if (SAKIN) ciz(); });
  const birak = e => { if (!tut || e.pointerId !== tut.id) return; tut = null; kutup.classList.remove("tutuldu"); if (surdu) { P.hiz = Math.max(-7, Math.min(7, P.hiz)); git(Math.round(P.x + P.hiz * .16)); } }; addEventListener("pointerup", birak); addEventListener("pointercancel", birak);
  kare.forEach((k, i) => k.addEventListener("click", () => { if (surdu) return; let u = ((i - Math.round(P.hedef)) % K + K) % K; if (u > K / 2) u -= K; if (u) cevir(u); }));
  $(".geriye", bolme).onclick = () => cevir(-1); $(".ileri", bolme).onclick = () => cevir(1); bolme.addEventListener("keydown", e => { const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (y) { e.preventDefault(); cevir(y); } });
  let yanal = 0; bolme.addEventListener("wheel", e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); yanal += e.deltaX; if (Math.abs(yanal) > 90) { cevir(Math.sign(yanal)); yanal = 0; } }, { passive: false });
  // Perde ilk göründüğünde bir kez dönerek yerine oturur
  let ilk = true; new IntersectionObserver(l => { if (!l.at(-1).isIntersecting) return; olcu(); if (ilk && !SAKIN) { ilk = false; P.x = P.hedef - 2.4; } uyan(); }, { root: kap, threshold: .15 }).observe(bolme); new ResizeObserver(() => { if (kap.open) { olcu(); ciz(); } }).observe(bolme);
  $("#kareGit").onclick = () => bolme.scrollIntoView({ behavior: SAKIN ? "instant" : "smooth" }); return { P, git };
}

// 4. Öğrenci Portalı: gerçek ekranlardan oluşan gezinti sayfanın içinde açılır. Dar ekranda bağlantılar tam ekran gezintiye gider.
const kucuk = matchMedia("(max-width: 760px)"), pencere = $("#pencere"), cerceve = $("iframe", pencere), gorevler = [...document.querySelectorAll("#gorevler a")];
// Kapak, gezintinin ilk ekranı gerçekten çizilince kalkar
cerceve.addEventListener("load", () => { if (!cerceve.src) return; cerceve.dataset.hazir = "1"; const son = Date.now() + 8000, bak = () => { let r = null; try { r = cerceve.contentDocument.querySelector("#ekran img"); } catch { } if ((r && r.complete) || Date.now() > son) { pencere.classList.add("acik"); cerceve.focus(); } else setTimeout(bak, 80); }; bak(); });
const gez = (a, adres) => { cerceve.hidden = false; if (cerceve.dataset.hazir) cerceve.contentWindow.location.replace(adres); else { cerceve.src = adres; $(".basla .dugme", pencere).textContent = "Açılıyor…"; } gorevler.forEach(g => g === a ? g.setAttribute("aria-current", "true") : g.removeAttribute("aria-current")); };
gorevler.forEach(a => a.addEventListener("click", e => { if (kucuk.matches || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); gez(a, a.href); }));
$(".basla", pencere).addEventListener("click", e => { if (kucuk.matches || e.ctrlKey || e.metaKey) return; e.preventDefault(); gez(gorevler[0], gorevler[0].href); });
// Gezinti başlamadan önce pencere bakışa göre hafifçe döner
if (!SAKIN) { let x = 0, y = 0, hx = 0, hy = 0, doner = false; const tur = () => { x += (hx - x) * .08; y += (hy - y) * .08; pencere.style.setProperty("--x", x.toFixed(3)); pencere.style.setProperty("--y", y.toFixed(3)); if ((Math.abs(hx - x) + Math.abs(hy - y) > .003) && $("#d-ogrenci-portali").open) requestAnimationFrame(tur); else doner = false; }; addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || !$("#d-ogrenci-portali").matches(".oturdu")) { hx = hy = 0; return; } hx = e.clientX / innerWidth * 2 - 1; hy = 1 - e.clientY / innerHeight * 2; if (!doner) { doner = true; requestAnimationFrame(tur); } }, { passive: true }); }

// 5. Projede kullanılan diller: seçilene kadar sırayla döner
const METIN = ["Sunucu tarafı Python ve FastAPI ile çalışıyor: hesaplar, kurallar ve yetkiler burada.", "Ekranların hareketi ve sayfalar arası geçiş JavaScript ile yapılıyor.", "Portal tek bir HTML sayfası; bütün ekranlar onun içinde açılıyor.", "Görünüm, düzen ve koyu tema CSS ile kuruluyor. Yanında Tailwind de var.", "Kayıtlar tek dosyalık SQLite veritabanında duruyor, ayrı kurulum istemiyor."];
const lg = logo($("#logo")), dilDug = DILLER.map((d, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = d.ad; b.onclick = () => { clearInterval(donen); dilSec(i); }; return b; }); $("#dilListe").append(...dilDug);
let dil = 0; function dilSec(i) { dil = i; dilDug.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j))); $("#dilMetin").textContent = METIN[i]; lg?.gec(i); }
dilSec(0); let logoGorunur = false; new IntersectionObserver(l => { logoGorunur = l.at(-1).isIntersecting; }, { threshold: .4 }).observe($("#logo"));
const donen = SAKIN ? 0 : setInterval(() => { if (logoGorunur && !document.hidden) dilSec((dil + 1) % DILLER.length); }, 3400);
$("#logo").addEventListener("pointerdown", () => clearInterval(donen)); $("#logo").addEventListener("keydown", e => { const y = { ArrowLeft: [3, 0], ArrowRight: [-3, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[e.key]; if (y) { e.preventDefault(); clearInterval(donen); lg?.cevir(...y); } });
// Logo tuvali sayfa açılırken bir kez çizilir; ilk çizimin yükü kaydırmaya denk gelmez
lg?.ilk.then(() => { const d = () => { if (!lg.ciz() && !document.documentElement.matches(".metalsiz")) setTimeout(d, 60); }; d(); });

window.sayfa = { sh, kapak, lg, perde, git };
