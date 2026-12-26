import { dunya, kapakKur, zumu, logo, DILLER, SAKIN } from "./metal.js?v=9";
const $ = (s, k = document) => k.querySelector(s), kok = document.documentElement, dar = matchMedia("(max-width: 560px), (max-width: 760px) and (min-height: 561px), (max-aspect-ratio: 1/1) and (max-width: 1000px)"), bek = ms => new Promise(r => setTimeout(r, ms)), sayi = m => m.split(" ").map(Number);

// 1. Tek sahne: ad, levhalar, öndeki projenin metal adı ve damlalar. Yerleri sayfadaki öğelerden ölçülür.
const bolum = $("#projeler"), vitrin = $("#vitrin"), yuva = $("#yuva"), ray = $("#ray"), satir = [...document.querySelectorAll("#liste li")], N = satir.length, kimlik = satir.map(l => $("a", l).hash.slice(1)), adi = satir.map(l => $("h3", l).textContent);
kok.style.setProperty("--kac", N); let onde = 0;
const olcer = document.createElement("canvas").getContext("2d"), detayi = i => document.getElementById("d-" + kimlik[i]);
// Bütün adlar tek boyda durur. Geniş ekranda en uzun ad, dar ekranda en uzun sözcük satıra sığacak kadar
function punto() { kok.style.removeProperty("--punto"); olcer.font = "100px Anton, Impact, sans-serif"; const b = $("h3", satir[0]), en = Math.max(...adi.flatMap(a => dar.matches ? a.split(/\s+/) : [a]).map(s => olcer.measureText(s).width + s.length * 4)), css = parseFloat(getComputedStyle(b).fontSize), sig = $("#liste").clientWidth / en * 100; if (sig < css) kok.style.setProperty("--punto", sig.toFixed(1) + "px"); }
// Bir adın ekranda nereden bölündüğü
function bol(b) { const t = b.firstChild, r = document.createRange(), l = []; for (const s of t.data.matchAll(/\S+/g)) { r.setStart(t, s.index); r.setEnd(t, s.index + s[0].length); const k = r.getBoundingClientRect(), o = l.at(-1); if (o && Math.abs(o.y - k.top) < k.height * .4) o.s += " " + s[0]; else l.push({ s: s[0], y: k.top, x: k.left }); } return l; }
const kaydir_ = () => { const y = scrollY; return { y, ust: yerler.bolum - y, s: Math.max(0, Math.min(1, y / Math.max(1, yerler.bolum))) }; };
let yerler = {}, kilit = 0;   // kilit: detay açıkken sayfa kaymaz, konum bir kez okunur
function olc(once) {
  if (once) { if (kilit === 1) return once; if (kilit) kilit = 1; const k = kaydir_(); return { ...once, ...k, giris: { ...once.giris, y: -k.y } }; }
  punto(); yerler = { bolum: bolum.offsetTop }; const k = kaydir_(), d = dar.matches, v = vitrin.getBoundingClientRect(), y = yuva.getBoundingClientRect(), b = $("h3", satir[0]), pt = parseFloat(getComputedStyle(b).fontSize); olcer.font = "100px Anton, Impact, sans-serif"; const cizgi = olcer.measureText("H").fontBoundingBoxAscent / 100 * pt;
  const l = satir.map(s => bol($("h3", s))), oran = d ? Math.min(.82, Math.max(.63, y.width * .82 / (y.height * .93))) : 16 / 9, en = Math.min(y.width * (N < 2 ? 1 : d ? .82 : y.width < innerWidth * .7 ? .74 : .60), y.height * .93 * oran), boy = en / oran;
  return { ...k, giris: { y: -k.y, boy: $("#giris").offsetHeight, alt: $(".giris-alt").offsetTop, satirlar: innerWidth < innerHeight ? ["Kerim", "AVCI"] : ["Kerim AVCI"] }, adlar: l.map(a => ({ satirlar: a.map(x => x.s), oran: +(a[1] ? (a[1].y - a[0].y) / pt : 1.18).toFixed(3) })), ad: { punto: pt, yerler: l.map(a => [a[0].x - v.left, a[0].y - v.top + cizgi]) }, yuva: { x: y.left - v.left, y: y.top - v.top + (y.height - boy) * .5, en, boy } };
}
// Bir projenin görüntüleri: katmanlıysa (data-kay) gok, arka, orta, on; ekranlıysa (data-ekran) ad-1, ad-2...; değilse tek görüntü
const katli = l => !!l.dataset.kay, kaySayi = l => katli(l) ? sayi(l.dataset.kay) : [0, 0, 0, 0], goruntu = (l, d) => l.dataset.ad + (d ? "-dar" : "");
const projeler = () => satir.map((l, i) => { const d = dar.matches, a = goruntu(l, d), y = sayi(l.dataset.yer).map(v => v / 100), g = l.dataset.logo?.split(" "), k = d ? 4 : 1, h = $("[data-yer]", detayi(i)), z = l.dataset[d ? "gozDar" : "goz"], n = +l.dataset.ekran || 0; return { taban: katli(l) ? [a + "-gok"] : n ? Array.from({ length: n }, (_, j) => `${a}-${j + 1}`) : [a], kat: katli(l) ? a : null, kay: kaySayi(l), zum: zumu(kaySayi(l)), goz: z ? sayi(z) : null, yer: d ? y.slice(2) : y.slice(0, 2), yerAc: sayi(d && h.dataset.yerDar || h.dataset.yer).map(v => v / 100), logo: g && { ad: g[0], x: +g[k], y: +g[k + 1], en: +g[k + 2] } }; });
satir.forEach((l, i) => { l.style.setProperty("--resim", `url(${l.dataset.ad}${l.dataset.ekran ? "-1" : ""}.webp)`); detayi(i).style.setProperty("--zum", 1 / zumu(kaySayi(l))); });
const sh = dunya($("#sahne"), { olc, projeler }), canli = () => sh && !kok.matches(".metalsiz"); if (!sh) kok.classList.add("metalsiz");
// Açıklama ve düğme, metal ad yerine oturunca gelir
if (sh) sh.adOldu = i => satir.forEach((l, j) => l.classList.toggle("adli", j === i));

// 2. Projeler tek ekranda durur: öndeki levha büyük, sıradakiler sağında. Yandakine basmak, oklar, alttaki adlar, yön tuşları ve sürüklemek aynı konumu değiştirir.
let konum = 0; const mod = p => ((p % N) + N) % N, bolume = an => scrollTo({ top: yerler.bolum ?? bolum.offsetTop, behavior: an || SAKIN ? "instant" : "smooth" });
const rayDug = N > 1 ? adi.map((a, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = a; b.onclick = () => git(i); return b; }) : []; ray.append(...rayDug); $(".kumanda").hidden = N < 2;
function secim(i) { onde = i; if (kimlik[i] === "sandwith") (window.requestIdleCallback || setTimeout)(() => kapakYukle()); satir.forEach((l, j) => l.classList.toggle("onde", j === i)); rayDug.forEach((b, j) => { if (j === i) { b.setAttribute("aria-current", "true"); ray.scrollTo({ left: b.offsetLeft - (ray.clientWidth - b.offsetWidth) / 2, behavior: SAKIN ? "instant" : "smooth" }); } else b.removeAttribute("aria-current"); }); }
// Yeni konuma kısa yoldan gidilir: son projeden sonra yine ilki gelir
function kon(p, an) { konum = p; if (mod(p) !== onde) secim(mod(p)); sh?.git(p, an); }
const git = (i, an) => { let f = mod(i - konum); if (f > N / 2) f -= N; kon(konum + f, an); }, cevir = y => kon(Math.round(konum) + y);
secim(0); $(".kumanda .geriye").onclick = () => cevir(-1); $(".kumanda .ileri").onclick = () => cevir(1); dar.addEventListener("change", () => sh?.yenile());
const gorunuyor = () => Math.abs(scrollY - yerler.bolum) < innerHeight * .45;
document.addEventListener("keydown", e => { const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!y || N < 2 || acik() || !gorunuyor() || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); cevir(y); if (ray.contains(document.activeElement)) rayDug[onde].focus({ preventScroll: true }); });
if (sh) {
  let tut = null, sonKayma = 0; const bosluk = e => !e.target.closest("a, button, .ray"), ustu = i => { sh.ustte(i); vitrin.style.cursor = i >= 0 ? "pointer" : ""; }; addEventListener("scroll", () => { sonKayma = performance.now(); }, { passive: true });
  vitrin.addEventListener("pointerdown", e => { if (e.button || !bosluk(e)) return; const i = sh.neresi(e.clientX, e.clientY); tut = { id: e.pointerId, x: e.clientX, y: e.clientY, z: performance.now(), p: sh.D.p, i, son: e.clientX, sonZ: e.timeStamp, hiz: 0, surdu: false, kayiyordu: performance.now() - sonKayma < 180, sy: scrollY }; if (i >= 0) sh.basildi(i); });
  vitrin.addEventListener("pointermove", e => {
    if (!tut || e.pointerId !== tut.id) { if (e.pointerType === "mouse") ustu(bosluk(e) ? sh.neresi(e.clientX, e.clientY) : -1); return; }
    const x = e.clientX - tut.x; if (!tut.surdu) { if (Math.abs(x) < 8 || N < 2 || Math.abs(x) < Math.abs(e.clientY - tut.y)) return; tut.surdu = true; sh.basildi(-1); ustu(-1); vitrin.setPointerCapture(e.pointerId); vitrin.classList.add("tutuldu"); }
    const z = Math.max(1, e.timeStamp - tut.sonZ) / 1000, adim = innerWidth * (dar.matches ? .72 : .5); tut.hiz = tut.hiz * .6 - (e.clientX - tut.son) / adim / z * .4; tut.son = e.clientX; tut.sonZ = e.timeStamp; const p = tut.p - x / adim; if (mod(Math.round(p)) !== onde) secim(mod(Math.round(p))); sh.sur(p); });
  vitrin.addEventListener("pointerleave", () => { if (!tut) ustu(-1); });
  const birak = (e, iptal) => { if (!tut || e.pointerId !== tut.id) return; const t = tut; tut = null; sh.basildi(-1); vitrin.classList.remove("tutuldu");
    if (t.surdu) { const p = Math.round(t.p), f = sh.D.hedef - p + Math.max(-.5, Math.min(.5, t.hiz * .12)); return kon(iptal || Math.abs(f) < .18 ? p : p + Math.sign(f)); }
    if (iptal || t.i < 0 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 10 || Math.abs(scrollY - t.sy) > 4 || t.kayiyordu || sh.neresi(e.clientX, e.clientY) !== t.i) return;
    // Yandaki levha öne gelir. Öndekini fare açar; parmakla yalnız "Projeyi Aç" düğmesi açar, böylece sayfayı kaydırmak isterken proje açılmaz.
    if (t.i !== onde) return git(t.i); const a = $("a", satir[t.i]); if (e.pointerType === "mouse") a.click(); else { a.classList.remove("cagir"); void a.offsetWidth; a.classList.add("cagir"); } };
  addEventListener("pointerup", e => birak(e, false)); addEventListener("pointercancel", e => birak(e, true));
  let yanal = 0, yanalZ = 0; vitrin.addEventListener("wheel", e => { if (N < 2 || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); const z = performance.now(); if (z - yanalZ > 220) yanal = 0; yanalZ = z; yanal += e.deltaX; if (Math.abs(yanal) > 70) { cevir(Math.sign(yanal)); yanal = -1e4 * Math.sign(yanal); } }, { passive: false });
}

// 3. Detaylar: öndeki levha uçup sayfadaki yerine oturur, içerik ardından gelir; dönerken aynı yoldan geri gider. Adres #proje-adı olunca açılır, geri tuşu kapatır.
const kutu = id => id && document.getElementById("d-" + id), acik = () => $("dialog[open]"), ev = "#projeler"; let ictenAcildi = false;
const hedefi = k => { const e = $("[data-yer]", k), r = e.getBoundingClientRect(); return { x: r.left, y: r.top, en: r.width, boy: r.height, kose: parseFloat(getComputedStyle(e).borderRadius) || 0 }; };
document.querySelectorAll(".siradaki").forEach(a => { const i = (kimlik.indexOf(a.closest("dialog").id.slice(2)) + 1) % N; a.setAttribute("href", "#" + kimlik[i]); const s = document.createElement("span"); s.textContent = "Sıradaki: "; a.append(s, adi[i]); a.hidden = N < 2; });
const kare_ = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
async function topla(k, sure) { sh?.dur(false); if (sh) sh.D.karan = k === afis ? gecis.karan() : 0; k.classList.remove("icerik"); if (canli() && !SAKIN) { sh.kip(true); await kare_(); k.classList.remove("oturdu"); await sh.ac(false, hedefi(k), { sure, yarim: () => kok.classList.remove("detayda") }); } else sh?.kip(true); k.classList.remove("oturdu"); k.close(); kilit = 0; if (sh) sh.D.karan = 0; }
// Adres değişince istek sıraya girer; süren uçuş yarıda bırakılıp olduğu yerden yeni yöne döner
let mesgul = false, istek = false;
async function yonlen(ilk) { if (mesgul) { istek = true; sh?.kes(); return; } mesgul = true; try { do { istek = false; await uygula(ilk); ilk = false; } while (istek); } finally { mesgul = false; } }
async function uygula(ilk) {
  const id = location.hash.slice(1), k = kutu(id), o = acik();
  if (k) {
    if (k === o && k.matches(".oturdu")) return; sh?.dur(false); const i = kimlik.indexOf(id), once = onde, sayfali = o && o !== k && canli() && !SAKIN && !ilk; if (o && o !== k && !sayfali) await topla(o, .5); if (istek) return;
    if (sh) { await sh.ilk; if (ilk) await kare_(); } if (scrollY !== yerler.bolum) bolume(true); kok.classList.add("detayda"); sh?.ustte(-1);
    if (sayfali) {   // açık projeden sıradakine: kapanıp açılmadan, yan yana iki sayfa gibi kayar
      o.classList.remove("icerik"); await bek(120); sh.D.karan = o === afis ? gecis.karan() : 0; sh.kip(true); const t0 = hedefi(o); await kare_(); resmiEsle(k, i); k.showModal(); kilit = 2; k.focus({ preventScroll: true }); k.scrollTop = 0; if (k === afis) gecis.basa(); const t1 = hedefi(k), a = kimlik.indexOf(o.id.slice(2)); const ucar = sh.sayfala(a, i, t0, t1, 1, () => k.classList.add("icerik")); await kare_(); o.classList.remove("oturdu"); o.close(); git(i, true); if (id === "sandwith") kapakYukle(); document.title = `${adi[i]} | Kerim AVCI`; await ucar;
    } else {
      git(i, ilk || i !== once); resmiEsle(k, i); if (!k.open) { k.showModal(); kilit = 2; k.focus({ preventScroll: true }); k.scrollTop = 0; if (k === afis) gecis.basa(); } if (id === "sandwith") kapakYukle(); document.title = `${adi[i]} | Kerim AVCI`;
      if (canli() && !ilk && !SAKIN) { sh.kip(true); await sh.ac(true, hedefi(k), { sure: .85, yarim: () => k.classList.add("icerik") }); if (istek) return; } else if (sh) { sh.D.ac = sh.D.acik = 1; sh.kip(false); } }
    if (id === "sandwith") kapak?.basla(); k.classList.add("icerik", "oturdu"); await bek(120); if (!istek) sh?.kip(false); sh?.sayfaBitti(); if (sh) sh.D.karan = 0;
    if (k === afis && !istek) { if (canli() && kapak?.veri) sh.dur(true); gecis.isit(); }   // kapak sahneyi bütünüyle örter; altındaki çizilmez
  } else { document.title = "Kerim AVCI"; if (o) await topla(o, .7); if (istek) return; kok.classList.remove("detayda"); if (o) $("a", satir[onde]).focus({ preventScroll: true }); }
}
// Levhada o an hangi ekran varsa detay sayfası da onunla açılır
let ekranNo = 0; function resmiEsle(k, i) { const r = $("picture[data-ekranli]", k); if (!r) return; ekranNo = canli() ? sh.ekran(i) : 0; const a = satir[i].dataset.ad; $("source", r).srcset = `${a}-dar-${ekranNo + 1}.webp`; $("img", r).src = `${a}-${ekranNo + 1}.webp`; }
const kapat = () => { if (ictenAcildi) { ictenAcildi = false; history.back(); setTimeout(() => { if (kutu(location.hash.slice(1))) location.replace(ev); }, 400); } else location.replace(ev); };
document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey) return; if (a.hash === ev) { e.preventDefault(); return bolume(); } if (!kutu(a.hash.slice(1))) return; e.preventDefault(); if (kutu(location.hash.slice(1))) { history.replaceState(null, "", a.hash); yonlen(); } else { if (location.hash !== ev) history.replaceState(null, "", ev); ictenAcildi = true; history.pushState(null, "", a.hash); yonlen(); } });
document.querySelectorAll(".detay").forEach(k => { k.addEventListener("cancel", e => { e.preventDefault(); kapat(); }); $(".geri", k).onclick = kapat; });
history.scrollRestoration = "manual"; addEventListener("popstate", () => yonlen()); if (kutu(location.hash.slice(1))) queueMicrotask(() => yonlen(true)); else { let y = location.hash === ev ? bolum.offsetTop : 0; try { y = +sessionStorage.getItem("yer") || y; sessionStorage.removeItem("yer"); } catch { } if (y) (sh?.ilk || Promise.resolve()).then(() => scrollTo(0, y)); }

// SandWith kapağı: öndekiler ve arkadakiler ayrı ayrı kayar, hiçbiri esnemez
const afis = $("#d-sandwith"), afisYazi = $(".afis-yazi"), afisOge = [$(".afis-yazi h2"), $(".afis-alt")], swSatir = satir[kimlik.indexOf("sandwith")], yumusak = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const kapak = swSatir && kapakKur($("#afis"), { ad: () => goruntu(swSatir, dar.matches), yer: () => dar.matches ? [.38, 1] : [.5, .5], kay: kaySayi(swSatir), goz: () => sayi(swSatir.dataset[dar.matches ? "gozDar" : "goz"]), oynadi: n => { afisOge.forEach(e => { e.style.transform = `translate3d(${(n[0] * 16).toFixed(2)}px, ${(n[1] * -10).toFixed(2)}px, 0)`; }); } });
// Tuval kapağı çizince altındaki yedek resim kalkar; büyük resim uçuş sırasında bir daha çözülmez
function kapakYukle() { kapak?.yukle().then(() => { if (!kapak.veri) return; afis.classList.add("cizili"); if (!mesgul && canli() && afis.matches(".oturdu")) sh.dur(true); }).catch(() => { }); }
dar.addEventListener("change", () => { if (afis.open) kapakYukle(); });

// Kapaktan karelere geçiş: ikisi aynı ekranda üst üste durur, kaydırma yalnız ilerlemeyi (q) değiştirir. Kamera lokantaya doğru ilerler, ışık söner, kareler derinden gelip yerine oturur.
// Yarıda bırakılınca gidilen yöne doğru kendiliğinden tamamlanır; tekerlek, parmak ve tuşlar her an sözü geri alır.
const perde = kareleriKur($("#kareler"), afis), gecis = (() => {
  let q = 0, son = 0, sen = false, kay = null, yon = 1, y0 = 0, bekci = 0, parmak = false; const boy = () => Math.max(1, afis.scrollHeight - afis.clientHeight), hedef = () => Math.max(0, Math.min(1, afis.scrollTop / boy()));
  function uygula() {
    const a = yumusak(q / .36), k = afisYazi.style; if (kapak) { kapak.D.q = q; const dur = q > .999 && afis.open; if (!!kapak.durdu !== dur) { if (dur) kapak.ciz(); kapak.dur(dur); } else if (SAKIN) kapak.ciz(); } afis.style.setProperty("--q", q.toFixed(3));
    k.opacity = Math.max(.002, 1 - a).toFixed(3); k.transform = SAKIN ? "" : `scale(${(1 + .42 * a).toFixed(4)})`; afis.classList.toggle("karede", q > .5); perde.gir(q);
  }
  function adimla(z) {
    const dt = Math.min(.05, Math.max(.001, (z - son) / 1000)); son = z;
    if (kay && Math.abs(afis.scrollTop - y0) > 2) kay = null;   // ziyaretçi araya girdi
    if (kay) { kay.t = Math.min(1, kay.t + dt / kay.sure); const e = kay.egri(kay.t); afis.scrollTop = kay.y + (kay.h * boy() - kay.y) * e; y0 = afis.scrollTop; if (kay.t === 1) kay = null; }
    const h = hedef(), f = h - q; q = Math.abs(f) < .0006 ? h : q + f * (1 - Math.exp(-dt * 11)); uygula(); sen = afis.open && (!!kay || q !== h); if (sen) requestAnimationFrame(adimla);
  }
  const uyan = () => { if (SAKIN) { q = hedef(); uygula(); } else if (!sen) { sen = true; son = performance.now(); requestAnimationFrame(adimla); } };
  const git = (h, sure = 1.5, egri = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2) => { clearTimeout(bekci); if (SAKIN) { afis.scrollTop = h * boy(); return uyan(); } kay = { y: y0 = afis.scrollTop, h, t: 0, sure, egri }; uyan(); };
  const otur = () => { const h = hedef(); if (parmak || kay || !afis.matches(".oturdu") || h < .004 || h > .996) return; const son_ = yon > 0 ? (h > .05 ? 1 : 0) : (h < .95 ? 0 : 1); git(son_, .45 + .75 * Math.abs(son_ - h), t => 1 - (1 - t) ** 3); };
  afis.addEventListener("scroll", () => { const y = afis.scrollTop; if (!kay) { if (Math.abs(y - y0) > .5) yon = Math.sign(y - y0); y0 = y; clearTimeout(bekci); bekci = setTimeout(otur, 150); } uyan(); }, { passive: true });
  const birak = () => { kay = null; }; afis.addEventListener("wheel", birak, { passive: true }); afis.addEventListener("touchstart", () => { parmak = true; birak(); }, { passive: true }); for (const o of ["touchend", "touchcancel"]) afis.addEventListener(o, e => { if (e.touches.length) return; parmak = false; clearTimeout(bekci); bekci = setTimeout(otur, 150); }, { passive: true });
  afis.addEventListener("keydown", e => { if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key)) birak(); });
  // Klavyeyle görünmeyen bir düğmeye gelinince onun ekranına gidilir
  afis.addEventListener("focusin", e => { if (!afis.matches(".oturdu")) return; if (e.target.closest("#kareler")) { if (hedef() < .99 && kay?.h !== 1) git(1); } else if (e.target.closest(".afis-yazi") && hedef() > .01 && kay?.h !== 0) git(0); });
  $("#kareGit").onclick = () => { git(1); perde.odak(); };
  return { git, karan: () => yumusak(q / .68), basa: () => { kay = null; clearTimeout(bekci); q = y0 = 0; yon = 1; uygula(); }, isit: () => perde.isit(), get q() { return q; } };
})();

// Oyundan Kareler: yedi kare, içinden bakılan bir silindirin üstünde durur. Sürükleme, ok tuşları, yan kaydırma ve düğmeler aynı konumu değiştirir.
function kareleriKur(bolme, kap) {
  const kutup = $(".perde", bolme), kare = [...kutup.children], K = kare.length, A = 34 * Math.PI / 180, P = { x: 0, hedef: 0, hiz: 0, bak: [0, 0], isaret: [0, 0], q: 0 }, ek = [$("h2", bolme), $(".perde-alt", bolme)]; let en = 1, son = 0, tut = null, surdu = false, sen = false, prova = false; const hazirK = kare.map(() => false);
  const olcu = () => { en = kare[0].offsetWidth || 1; };
  // P.q: geçişin neresindeyiz. Kareler ortadakinden başlayarak derinden gelir ve dönerek yerine oturur
  function ciz() { const R = en * 1.035 / (2 * Math.tan(A / 2)), gir = SAKIN ? 1 : 1 - (1 - Math.max(0, Math.min(1, (P.q - .24) / .76))) ** 3, x = P.x - (1 - gir) * .85; kare.forEach((k, i) => { let u = ((i - x) % K + K) % K; if (u > K / 2) u -= K; const f = Math.abs(u), t = u * A, g = yumusak((P.q - .28 - .05 * Math.min(f, 2)) / .34), uz = 1 - gir; const yok = f > 2.6 || g <= 0 && !hazirK[i]; k.style.visibility = yok ? "hidden" : ""; if (yok) return;
    k.style.opacity = Math.max(.002, g).toFixed(3); k.style.transform = `translate3d(${(R * Math.sin(t)).toFixed(2)}px, ${(uz * en * .07).toFixed(2)}px, ${(R * (1 - Math.cos(t)) - uz * en * 1.15).toFixed(2)}px) rotateY(${(-t * 57.2958 + P.bak[0] * 5).toFixed(3)}deg) rotateX(${(P.bak[1] * -4 + uz * 16).toFixed(3)}deg)`; k.style.setProperty("--golge", Math.min(.62, f * .5).toFixed(3)); k.style.setProperty("--don", (u * 95 + P.bak[0] * 70).toFixed(1)); });
    const y = yumusak((P.q - .62) / .34); ek.forEach((e, i) => { e.style.opacity = Math.max(.002, y).toFixed(3); e.style.transform = SAKIN ? "" : `translate3d(0, ${((1 - y) * (i ? 26 : -26)).toFixed(2)}px, 0)`; }); }
  function adimla(z) { const dt = Math.min(.034, (z - son) / 1000 || .016); son = z; const y = 1 - Math.exp(-dt * 5); if (!tut) { P.hiz += ((P.hedef - P.x) * 62 - P.hiz * 14.5) * dt; P.x += P.hiz * dt; } P.bak = P.bak.map((v, i) => v + (P.isaret[i] - v) * y); const durgun = !tut && Math.abs(P.hiz) < .002 && Math.abs(P.hedef - P.x) < .0008 && Math.abs(P.isaret[0] - P.bak[0]) + Math.abs(P.isaret[1] - P.bak[1]) < .003; if (durgun) P.x = P.hedef; ciz(); sen = !durgun && kap.open; if (sen) requestAnimationFrame(adimla); }
  const uyan = () => { if (SAKIN) { P.x = P.hedef; ciz(); } else if (!sen) { sen = true; son = performance.now(); requestAnimationFrame(adimla); } }, git = i => { P.hedef = i; uyan(); }, cevir = n => git(Math.round(P.hedef) + n);
  kutup.addEventListener("pointerdown", e => { if (e.button) return; tut = { x: e.clientX, bas: P.x, son: e.clientX, z: e.timeStamp, id: e.pointerId }; surdu = false; uyan(); });
  addEventListener("pointermove", e => { if (e.pointerType === "mouse" && kap.open && P.q > .3 && !SAKIN) { P.isaret = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; uyan(); } if (!tut || e.pointerId !== tut.id) return; const x = e.clientX - tut.x; if (!surdu && Math.abs(x) > 6) { surdu = true; kutup.setPointerCapture(tut.id); kutup.classList.add("tutuldu"); } if (!surdu) return; const s = Math.max(1, e.timeStamp - tut.z) / 1000; P.hiz = P.hiz * .6 - (e.clientX - tut.son) / en / s * .4; tut.son = e.clientX; tut.z = e.timeStamp; P.x = tut.bas - x / en * 1.05; if (SAKIN) ciz(); });
  const birak = e => { if (!tut || e.pointerId !== tut.id) return; tut = null; kutup.classList.remove("tutuldu"); if (surdu) { P.hiz = Math.max(-7, Math.min(7, P.hiz)); git(Math.round(P.x + P.hiz * .16)); } }; addEventListener("pointerup", birak); addEventListener("pointercancel", birak);
  kare.forEach((k, i) => k.addEventListener("click", () => { if (surdu) return; let u = ((i - Math.round(P.hedef)) % K + K) % K; if (u > K / 2) u -= K; if (u) cevir(u); }));
  $(".geriye", bolme).onclick = () => cevir(-1); $(".ileri", bolme).onclick = () => cevir(1); bolme.addEventListener("keydown", e => { const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (y) { e.preventDefault(); cevir(y); } });
  let yanal = 0; bolme.addEventListener("wheel", e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); yanal += e.deltaX; if (Math.abs(yanal) > 90) { cevir(Math.sign(yanal)); yanal = 0; } }, { passive: false });
  new ResizeObserver(() => { if (kap.open) { olcu(); ciz(); } }).observe(bolme);
  // Kareler, kapak yerine oturduktan sonra tek tek çözülür; geçiş bir kez kapağın arkasında, görünmeden prova edilir. İlk çizimin yükü gerçek geçişin ortasına denk gelmez
  let isindi = false; const isit = async () => { if (isindi || SAKIN) return; isindi = true; const dur = () => !kap.matches(".oturdu") || P.q > .01; await bek(350);
    for (const i of [0, 6, 1, 5, 2, 4, 3]) { if (dur()) { isindi = false; return; } await $("img", kare[i]).decode().catch(() => { }); hazirK[i] = true; ciz(); await bek(50); } if (dur()) { isindi = false; return; }
    prova = true; bolme.style.zIndex = -1; for (let i = 0; i <= 24 && prova && kap.open; i++) { P.q = i / 24; ciz(); await kare_(); } if (prova) { P.q = 0; ciz(); } prova = false; bolme.style.zIndex = ""; };
  return { P, git, isit, gir: q => { if (prova && q > 0) { prova = false; bolme.style.zIndex = ""; } else if (prova) return; P.q = q; if (en < 2) olcu(); if (!sen) ciz(); }, odak: () => kutup.focus({ preventScroll: true }) };
}

// 4. Öğrenci Portalı: gerçek ekranlardan oluşan gezinti sayfanın içinde açılır. Dar ekranda bağlantılar tam ekran gezintiye gider.
const kucuk = matchMedia("(max-width: 760px)"), pencere = $("#pencere"), cerceve = $("iframe", pencere), gorevler = [...document.querySelectorAll("#gorevler a")];
// Kapak, gezintinin ilk ekranı gerçekten çizilince kalkar
cerceve.addEventListener("load", () => { if (!cerceve.src) return; cerceve.dataset.hazir = "1"; const son = Date.now() + 8000, bak = () => { let r = null; try { r = cerceve.contentDocument.querySelector("#ekran img"); } catch { } if ((r && r.complete) || Date.now() > son) { pencere.classList.add("acik"); cerceve.focus(); } else setTimeout(bak, 80); }; bak(); });
const gez = (a, adres) => { cerceve.hidden = false; if (cerceve.dataset.hazir) cerceve.contentWindow.location.replace(adres); else { cerceve.src = adres; $(".basla .dugme", pencere).textContent = "Açılıyor…"; } gorevler.forEach(g => g === a ? g.setAttribute("aria-current", "true") : g.removeAttribute("aria-current")); };
gorevler.forEach(a => a.addEventListener("click", e => { if (kucuk.matches || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); gez(a, a.href); }));
$(".basla", pencere).addEventListener("click", e => { if (kucuk.matches || e.ctrlKey || e.metaKey) return; e.preventDefault(); gez(gorevler[ekranNo] || gorevler[0], (gorevler[ekranNo] || gorevler[0]).href); });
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

window.sayfa = { sh, kapak, lg, perde, gecis, git, cevir, bolume };
