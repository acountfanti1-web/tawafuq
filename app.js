// توافق: دليل توافق قطع الجوالات (PWA)
// CONTACT: يوزر تيليجرام الخاص بتوافق (بدون @). فاضي = الأزرار تظهر "قريباً".
const CONTACT = "";
const SHOW_PENDING = true; // نسخة المراجعة المحلية فقط. في النسخة المنشورة: false

const $ = (s) => document.querySelector(s);
let MODELS = [];
let BRAND = "";

// ---------- البحث ----------
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
function norm(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => AR_DIGITS.indexOf(d))
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/galaxy|جالكسي|جلاكسي|سامسونج|samsung|xiaomi|شاومي|redmi|ريدمي|apple|ابل/g, " $& ")
    .replace(/[\s\-_/().]+/g, "");
}
function haystack(m) {
  return norm([m.brand, m.name, ...(m.aliases || []), ...(m.variants || [])].join(" "));
}
function search(q) {
  const n = norm(q);
  const pool = MODELS.filter((m) => (SHOW_PENDING || m.status === "confirmed") && (!BRAND || m.brand === BRAND));
  if (!n) return pool;
  return pool.filter((m) => m._h.includes(n));
}

// ---------- رسومات القطع (قالب موحّد) ----------
const C = { frame: "#111111", fill: "#ffffff", glass: "#f4f4f4", dim: "#6B6B6B", flex: "#AD0924" };
function svgScreen(p) {
  const W = 200, H = 300, x = 30, y = 20, w = 140, h = 260, r = 16;
  let cut = "";
  if (p.cutout === "notch") cut = `<rect x="${x + w / 2 - 30}" y="${y}" width="60" height="14" rx="7" fill="${C.frame}"/>`;
  if (p.cutout === "waterdrop") cut = `<path d="M${x + w / 2 - 12} ${y} q12 16 24 0 z" fill="${C.frame}"/>`;
  if (p.cutout === "punch-center") cut = `<circle cx="${x + w / 2}" cy="${y + 12}" r="5" fill="${C.frame}"/>`;
  if (p.cutout === "punch-left") cut = `<circle cx="${x + 16}" cy="${y + 12}" r="5" fill="${C.frame}"/>`;
  let flex = "";
  if (p.flex === "bottom") flex = `<rect x="${x + w / 2 - 18}" y="${y + h}" width="36" height="16" rx="3" fill="${C.flex}"/>`;
  if (p.flex === "right") flex = `<rect x="${x + w}" y="${y + h / 2 - 20}" width="14" height="40" rx="3" fill="${C.flex}"/>`;
  if (p.flex === "left") flex = `<rect x="${x - 14}" y="${y + h / 2 - 20}" width="14" height="40" rx="3" fill="${C.flex}"/>`;
  return `<svg viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="رسم الشاشة">
    ${flex}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${C.glass}" stroke="${C.frame}" stroke-width="4"/>
    ${cut}
    <text x="${W / 2}" y="${y + h / 2}" text-anchor="middle" font-size="22" font-weight="700" fill="${C.frame}" direction="ltr">${p.size_in ? p.size_in + '"' : ""}</text>
    <text x="${W / 2}" y="${y + h / 2 + 24}" text-anchor="middle" font-size="13" fill="${C.dim}" direction="ltr">${p.type || ""}</text>
  </svg>`;
}
function partLabel(p) { return String(p.part || "").split("/")[0].trim(); }
function svgBattery(p) {
  const W = 200, H = 260, x = 40, y = 20, w = 120, h = 210;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="رسم البطارية">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${C.fill}" stroke="${C.frame}" stroke-width="4"/>
    <rect x="${x + w / 2 - 14}" y="${y - 12}" width="28" height="16" rx="3" fill="${C.flex}"/>
    <text x="${W / 2}" y="${y + h / 2 - 6}" text-anchor="middle" font-size="${partLabel(p).length > 9 ? 13 : 18}" font-weight="700" fill="${C.frame}" direction="ltr">${esc(partLabel(p))}</text>
    <text x="${W / 2}" y="${y + h / 2 + 20}" text-anchor="middle" font-size="15" fill="${C.dim}" direction="ltr">${p.capacity_mAh ? p.capacity_mAh + " mAh" : ""}</text>
  </svg>`;
}

// ---------- العرض ----------
const CONF = { high: "مؤكد من مصادر", medium: "متوسط", "needs-check": "يحتاج تأكيد" };
const CUT = { notch: "نوتش", waterdrop: "قطرة ماء", "punch-center": "ثقب بالوسط", "punch-left": "ثقب يسار", none: "بدون" };
function esc(s) { return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function tg(text) {
  return CONTACT ? `https://t.me/${CONTACT}?text=${encodeURIComponent(text)}` : null;
}
function chips(arr) {
  return arr && arr.length ? `<div class="chips">${arr.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}</div>` : "—";
}
function sources(arr) {
  if (!arr || !arr.length) return "";
  return `<div class="src">المصادر: ${arr.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">[${i + 1}]</a>`).join(" ")}</div>`;
}
// صورة المصدر: تُعرض كما هي من موقعها (لا ننسخها ولا نعدّلها)، واسم المصدر في الزاوية،
// وفوقها إطار هويتنا (CSS فقط). إذا ما فتحت (بدون نت/محجوبة) تظهر صورتنا الاحتياطية.
function srcFig(si, alt, fallback, cls = "") {
  if (!si) return fallback || "";
  let host = si.site;
  try { host = host || new URL(si.page).hostname.replace(/^www\./, ""); } catch (e) {}
  return `<figure class="srcimg ${cls}">
      <div class="frame"><img src="${esc(si.url)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer"
        onerror="this.closest('figure').classList.add('fail')"></div>
      <a class="srcbadge" href="${esc(si.page)}" target="_blank" rel="noopener">${esc(host)}</a>
      ${fallback ? `<div class="fallback">${fallback}</div>` : ""}
    </figure>`;
}
function gallery(m) {
  const si = m.source_images || {}, im = m.images || {};
  const sides = [["front", "الأمام"], ["back", "الخلف"]].filter(([k]) => si[k] || im[k]);
  if (!sides.length) return `<div class="gallery none">صور الجوال قيد التجهيز</div>`;
  return `<div class="gallery">${sides.map(([k, label]) => {
    const own = im[k] ? `<img src="${esc(im[k].src)}" alt="${esc(m.name)}: ${label}" loading="lazy">` : "";
    return `<div class="side">${si[k] ? srcFig(si[k], `${m.name}: ${label}`, own, "phone") : `<figure class="srcimg phone"><div class="frame">${own}</div></figure>`}<div class="cap">${label}</div></div>`;
  }).join("")}</div>`;
}
function partBlock(title, p, svg, rows) {
  if (!p) return "";
  return `<article class="part">
    <h3>${title} <span class="conf ${esc(p.confidence)}">${CONF[p.confidence] || ""}</span></h3>
    ${(() => {
      const own = p.drawing ? `<img class="drawing" src="${esc(p.drawing)}" alt="رسم ${title}" loading="lazy">` : svg;
      return p.source_image ? srcFig(p.source_image, title, `<div class="fig">${own}</div>`, "part-img") : `<div class="fig">${own}</div>`;
    })()}
    <dl class="kv">${rows}</dl>
    ${p.note_ar ? `<div class="note">${esc(p.note_ar)}</div>` : ""}
    ${p.photo_ref && !p.source_image ? `<a class="photo-ref" href="${esc(p.photo_ref)}" target="_blank" rel="noopener">شوف صورة القطعة الحقيقية عند المصدر</a>` : ""}
    ${sources(p.sources)}
  </article>`;
}
function renderBrands() {
  const shown = MODELS.filter((m) => SHOW_PENDING || m.status === "confirmed");
  const counts = {};
  shown.forEach((m) => { counts[m.brand] = (counts[m.brand] || 0) + 1; });
  const brands = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  const bar = $("#brands");
  bar.innerHTML = [["", "الكل", shown.length], ...brands.map((b) => [b, b, counts[b]])]
    .map(([v, label, n]) => `<button class="brand-tab${v === BRAND ? " on" : ""}" data-b="${esc(v)}"><span>${esc(label)}</span><small>${n}</small></button>`).join("");
  bar.querySelectorAll("button").forEach((btn) => btn.onclick = () => {
    BRAND = btn.dataset.b; renderBrands(); renderList(search($("#q").value));
  });
}
function cardEl(m) {
  const el = $("#tplCard").content.firstElementChild.cloneNode(true);
  el.querySelector(".name").textContent = BRAND ? m.name : `${m.brand} ${m.name}`;
  el.querySelector(".meta").textContent = (m.variants || [])[0] || "";
  el.onclick = () => openModel(m.id, true);
  return el;
}
function renderList(items) {
  const list = $("#list");
  list.innerHTML = "";
  $("#detail").hidden = true;
  $("#brands").hidden = false;
  list.hidden = false;
  $("#empty").hidden = items.length > 0;
  const grouped = !BRAND && !$("#q").value.trim();
  if (!grouped) { items.forEach((m) => list.appendChild(cardEl(m))); return; }
  const by = {};
  items.forEach((m) => (by[m.brand] = by[m.brand] || []).push(m));
  Object.keys(by).sort((a, b) => by[b].length - by[a].length || a.localeCompare(b)).forEach((b) => {
    const h = document.createElement("h3");
    h.className = "group"; h.innerHTML = `${esc(b)} <small>${by[b].length}</small>`;
    list.appendChild(h);
    by[b].forEach((m) => list.appendChild(cardEl(m)));
  });
}
function openModel(id, push) {
  const m = MODELS.find((x) => x.id === id);
  if (!m) return;
  if (push) history.pushState({ id }, "", `#${id}`);
  const s = m.parts.screen, b = m.parts.battery;
  const errLink = tg(`خطأ في ${m.brand} ${m.name}: `);
  const reqLink = tg(`أبحث عن قطعة لـ ${m.brand} ${m.name}: `);
  $("#detail").innerHTML = `
    <button class="back" onclick="history.back()">رجوع</button>
    <div class="model-head">
      <h2>${esc(m.brand)} ${esc(m.name)}</h2>
      <div class="variants">${esc((m.variants || []).join(" · "))}</div>
      <span class="badge ${m.status}">${m.status === "confirmed" ? "مؤكد" : "قيد المراجعة"}</span>
    </div>
    ${gallery(m)}
    ${partBlock("الشاشة", s, svgScreen(s || {}), s ? `
      <dt>المقاس</dt><dd class="ltr">${esc(s.size_in)}"</dd>
      <dt>النوع</dt><dd class="ltr">${esc(s.type)}</dd>
      <dt>الكاميرا</dt><dd>${esc(CUT[s.cutout] || s.cutout)}</dd>
      <dt>تركب على</dt><dd>${chips(s.compatible)}</dd>` : "")}
    ${partBlock("البطارية", b, svgBattery(b || {}), b ? `
      <dt>رقم القطعة</dt><dd class="ltr">${esc(b.part)}${b.service_part ? " · " + esc(b.service_part) : ""}</dd>
      <dt>السعة</dt><dd class="ltr">${esc(b.capacity_mAh)} mAh</dd>
      <dt>تركب على</dt><dd>${chips(b.compatible)}</dd>` : "")}
    <article class="part"><h3>أعطال شائعة</h3><ul class="faults">${(m.faults_ar || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul></article>
    <div class="actions">
      <a class="primary" ${reqLink ? `href="${reqLink}" target="_blank" rel="noopener"` : 'href="#" onclick="return false"'}>اطلب قطعة${reqLink ? "" : " (قريباً)"}</a>
      <a ${errLink ? `href="${errLink}" target="_blank" rel="noopener"` : 'href="#" onclick="return false"'}>بلّغ عن خطأ${errLink ? "" : " (قريباً)"}</a>
    </div>`;
  $("#list").hidden = true;
  $("#brands").hidden = true;
  $("#empty").hidden = true;
  $("#detail").hidden = false;
  window.scrollTo(0, 0);
}
window.addEventListener("popstate", () => {
  const id = location.hash.slice(1);
  if (id) openModel(id, false); else renderList(search($("#q").value));
});

// ---------- التثبيت ----------
let deferred = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferred = e;
  $("#installBtn").hidden = false;
});
$("#installBtn").addEventListener("click", async () => {
  if (!deferred) return;
  deferred.prompt();
  await deferred.userChoice;
  deferred = null;
  $("#installBtn").hidden = true;
});
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
if (isIOS && !standalone) $("#iosHint").hidden = false;

// ---------- التشغيل ----------
async function init() {
  const res = await fetch("data/models.json", { cache: "no-cache" }).catch(() => null)
    || await caches.match("data/models.json");
  const data = await res.json();
  MODELS = data.models.map((m) => ({ ...m, _h: haystack(m) }));
  const shown = MODELS.filter((m) => SHOW_PENDING || m.status === "confirmed");
  $("#count").textContent = `${shown.length} موديل`;
  const req = tg("أبحث عن موديل غير موجود: ");
  if (req) $("#reqLink").href = req; else $("#reqLink").removeAttribute("href");
  $("#q").addEventListener("input", (e) => renderList(search(e.target.value)));
  const id = location.hash.slice(1);
  renderBrands();
  if (id) openModel(id, false); else renderList(search(""));
}
init();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(() => {
    navigator.serviceWorker.ready.then(() => { $("#offline").hidden = false; });
  });
}
