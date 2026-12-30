(() => {
  const tg = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData !== undefined ? window.Telegram.WebApp : null;
  if (tg) { tg.ready(); tg.expand(); }

  const S = window.SHOP;
  // Do'kon egasi admin panelda o'zgartiradi (shopcfg): bo'limlar, kategoriyalar, dumaloq kategoriyalar, banner
  const cats = () => [window.CATEGORIES[0], ...(S.cats || window.CATEGORIES.slice(1))];
  const Gs = () => { const g = window.GENDERS.filter(x => !S.genders || S.genders.includes(x.id)); return g.length ? g : window.GENDERS; };
  const oneG = () => Gs().length === 1;
  const fixG = () => { if (!Gs().some(x => x.id === state.gender)) state.gender = Gs()[0].id; };
  // Promo-kodlar: admin paneldan (S.promos: [{code, pct, from, to}]), bo'lmasa config.js dagi promoCodes
  const normCode = s => String(s || "").trim().toUpperCase().replace(/\s+/g, " ");
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const promos = () => S.promos || Object.entries(S.promoCodes || {}).map(([code, pct]) => ({ code, pct }));
  const promoLive = p => (!p.from || p.from <= today()) && (!p.to || p.to >= today());
  const findPromo = c => promos().find(p => normCode(p.code) === normCode(c) && promoLive(p));
  // Faol promo-kod (mijoz kiritgan, muddati o'tmagan): butun katalog narxi chegirmali ko'rinadi
  const activePromo = () => state.promoCode ? findPromo(state.promoCode) || null : null;
  const pp = p => { const a = activePromo(); return a ? Math.round(p.price * (100 - a.pct) / 100) : p.price; };
  const saleOn = () => S.sale && S.sale.on !== false && +S.sale.percent > 0 && (!S.sale.end || S.sale.end > Date.now());
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem("lnuz_" + k)); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("lnuz_" + k, JSON.stringify(v)); } catch (e) { /* xotira to'lgan: serverdan baribir olinadi */ } }
  };
  // Admin paneldan tahrirlangan tovarlar shu qurilmada saqlanadi (backend ulanganda serverdan olinadi)
  let P = store.get("products", null) || window.PRODUCTS;
  Object.assign(S, store.get("shopcfg", {}));
  const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  const state = {
    lang: store.get("lang", S.defaultLang),
    theme: store.get("theme", tg && tg.colorScheme === "dark" ? "dark" : "light"),
    gender: store.get("gender", "w"), view: "home", cat: "all", q: "", sort: "pop", fSize: null,
    cart: store.get("cart", []), favs: store.get("favs", []), orders: store.get("orders", []),
    profile: store.get("profile", { name: tgUser ? tgUser.first_name : "", phone: "" }),
    addrs: store.get("addrs", []), addrSel: store.get("addrSel", 0),
    notif: store.get("notif", { nNew: true, nOrder: true, nSale: false }),
    cc: {}, product: null, color: null, size: null, promoCode: store.get("promo", ""), pay: "cash"
  };
  const saleEnd = store.get("saleEnd", 0) > Date.now() ? store.get("saleEnd") : Date.now() + S.sale.hoursLeft * 3600e3;
  store.set("saleEnd", saleEnd);

  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Sotib olish mumkin bo'lgan tovar (o'chirilmagan, yashirilmagan, qoldig'i bor)
  const avail = p => p && !p.deleted && !p.hidden && p.stock > 0;
  const app = $("#app");
  const t = (k, v = {}) => (I18N[state.lang][k] || k).replace(/\{(\w+)\}/g, (_, x) => v[x]);
  const L = o => o[state.lang];
  const money = n => n.toLocaleString("ru-RU") + " " + L(S.currency);
  const byId = id => P.find(p => p.id === id);
  const haptic = (type = "light") => { try { tg && tg.HapticFeedback.impactOccurred(type); } catch (e) {} };
  const DB = window.DB, tgId = tgUser ? tgUser.id : null;
  const track = p => { if (DB.on && tgId) DB.safe("track", { p_tg: tgId, p }); };
  let cartSig = JSON.stringify(state.cart), cartT;
  const save = () => {
    ["cart", "favs", "orders", "profile", "addrs", "addrSel", "notif"].forEach(k => store.set(k, state[k]));
    const sig = JSON.stringify(state.cart);
    if (sig !== cartSig) { cartSig = sig; clearTimeout(cartT); cartT = setTimeout(() => track({ cart: state.cart.map(i => ({ id: i.id, qty: i.qty, size: i.size })) }), 1500); }
  };
  const catName = c => { const n = c.name[state.gender] || (oneG() && (c.name.w || c.name.m)); return n && L(n); };

  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    const bg = state.theme === "dark" ? "#14110f" : "#f7f3ee";
    try { tg && tg.setHeaderColor(bg); tg && tg.setBackgroundColor(bg); } catch (e) {}
  }
  function toast(msg) {
    const el = document.createElement("div"); el.className = "toast"; el.textContent = msg;
    document.body.appendChild(el); setTimeout(() => el.classList.add("show"), 10);
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 300); }, 1800);
  }
  function sheet(html, cls = "") {
    const m = document.createElement("div"); m.className = "modal";
    m.innerHTML = `<div class="sheet ${cls}"><div class="grab"></div>${html}</div>`;
    m.onclick = e => { if (e.target === m) m.remove(); };
    document.body.appendChild(m); return m;
  }

  // Jins ikonkalari (chiziqli SVG)
  const GI = {
    w: `<svg class="gi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3l1.5 3h3L15 3"/><path d="M10.5 6L8 10.5l2 1L8.5 21h7L14 11.5l2-1L13.5 6"/></svg>`,
    m: `<svg class="gi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3l4 3 4-3 4 3-2 4h-2v11H8V10H6L4 6z"/><path d="M12 6l-1 3 1 4 1-4z"/></svg>`
  };
  window.LN_GI = GI;
  const IG = `<svg class="igi" viewBox="0 0 24 24"><defs><linearGradient id="igg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75"/><stop offset=".35" stop-color="#fa7e1e"/><stop offset=".6" stop-color="#d62976"/><stop offset=".85" stop-color="#962fbf"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs><rect x="1" y="1" width="22" height="22" rx="6.5" fill="url(#igg)"/><rect x="6" y="6" width="12" height="12" rx="3.8" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="2.9" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16.6" cy="7.4" r="1" fill="#fff"/></svg>`;
  const openLink = url => { try { tg ? tg.openLink(url) : window.open(url, "_blank"); } catch (e) { window.open(url, "_blank"); } };

  // ---------- components ----------
  const pct = p => Math.round((1 - p.price / p.old) * 100);
  const priceHtml = p => activePromo() ? `<b class="ppr">${money(pp(p))}</b> <s>${money(p.price)}</s>` : `<b>${money(p.price)}</b>${p.old ? ` <s>${money(p.old)}</s>` : ""}`;
  const saleTag = p => activePromo() ? `<span class="tag promo">🏷 −${+activePromo().pct}%</span>` : p.old ? `<span class="tag sale">−${pct(p)}%</span>` : "";
  const card = p => `
    <div class="card" data-open="${p.id}">
      <div class="ph"><img src="${(p.colorImgs && p.colorImgs[state.cc[p.id]]) || p.img}" alt="" loading="lazy" decoding="async">
        <div class="tags">${saleTag(p)}${p.isNew ? `<span class="tag new">NEW</span>` : ""}</div>
        <button class="fav ${state.favs.includes(p.id) ? "on" : ""}" data-fav="${p.id}" aria-label="fav">${state.favs.includes(p.id) ? "♥" : "♡"}</button>
        ${p.video ? `<span class="vbadge">▶ ${state.lang === "tg" ? "video" : "видео"}</span>` : ""}
        ${p.stock <= 3 ? `<span class="low">🔥 ${t("left", { n: p.stock })}</span>` : ""}</div>
      <div class="ci"><div class="nm">${L(p.name)}</div><div class="pr">${priceHtml(p)}</div>
        <div class="dots">${p.colors.map((c, k) => `<i data-cdot="${p.id}|${c}" class="${(state.cc[p.id] || p.colors[0]) === c ? "on" : ""}" style="background:${c}"></i>`).join("")}</div></div>
    </div>`;
  const timer = () => {
    let s = Math.max(0, Math.floor((((S.sale && S.sale.end) || saleEnd) - Date.now()) / 1000));
    s = Math.floor(s); const d = Math.floor(s / 86400); if (d >= 1) s %= 86400;
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s %= 60;
    return (d >= 1 ? `<span>${d}${state.lang === "tg" ? "k" : "д"}</span><em> </em>` : "") + [h, m, s].map(x => `<span>${String(x).padStart(2, "0")}</span>`).join("<em>:</em>");
  };
  const ofGender = () => P.filter(p => (oneG() || p.gender.includes(state.gender)) && !p.hidden && !p.deleted && p.stock > 0);

  const svg = d => `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const FS_IN = svg('<path d="M4 9V6.5A2.5 2.5 0 0 1 6.5 4H9M15 4h2.5A2.5 2.5 0 0 1 20 6.5V9M20 15v2.5a2.5 2.5 0 0 1-2.5 2.5H15M9 20H6.5A2.5 2.5 0 0 1 4 17.5V15"/>');
  const FS_OUT = svg('<path d="M9 4v3a2 2 0 0 1-2 2H4M20 9h-3a2 2 0 0 1-2-2V4M15 20v-3a2 2 0 0 1 2-2h3M4 15h3a2 2 0 0 1 2 2v3"/>');

  const promoStrip = () => { const a = activePromo(), tj = state.lang === "tg", to = a.to ? a.to.split("-").reverse().slice(0, 2).join(".") : "";
    return `<div class="pstrip"><div><b>🏷 ${esc(a.code)} · −${+a.pct}%</b><small>${tj ? "Barcha tovarlarga chegirma" : "Скидка на все товары"}${to ? (tj ? ` · ${to} gacha` : ` · до ${to}`) : ""}</small></div><button data-promooff aria-label="off">✕</button></div>`; };
  function applyPromo(code) {
    const p = findPromo(code);
    if (!p) { toast(t("promoBad")); return false; }
    state.promoCode = p.code; store.set("promo", p.code); haptic("medium"); toast(t("promoOk", { p: +p.pct })); render(); return true;
  }

  // ---------- views ----------
  function home() {
    fixG();
    const q = state.q.toLowerCase();
    let list = ofGender().filter(p => (state.cat === "all" || p.cat === state.cat) && (!q || L(p.name).toLowerCase().includes(q)) && (!state.fSize || p.sizes.includes(state.fSize)));
    const sorters = { pop: (a, b) => (b.hit ? 1 : 0) - (a.hit ? 1 : 0), cheap: (a, b) => a.price - b.price, exp: (a, b) => b.price - a.price, new: (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) };
    list = list.slice().sort(sorters[state.sort]);
    const g = Gs().find(x => x.id === state.gender), bimg = (S.banners || {})[g.id] || g.banner, sOn = saleOn();
    const plain = state.cat === "all" && !q && !state.fSize;
    return `
      <div class="ann"><div class="track">${[0, 1].map(() => `<span>🚚 ${state.lang === "tg" ? `${money(S.freeDeliveryFrom)}dan yetkazish bepul` : `${t("delivery")} ${t("free")} от ${money(S.freeDeliveryFrom)}`}</span>${promos().filter(promoLive).slice(0, 2).map(p => `<span>🎁 ${esc(p.code)} −${+p.pct}%</span>`).join("")}${sOn ? `<span>🔥 ${t("sale")} −${S.sale.percent}%</span>` : ""}`).join("")}</div></div>
      <header class="top">
        <div class="brand"><img class="lg" src="img/logo.png" alt=""><div class="logo">${(w => `<span>${esc(w[0])}</span> ${esc(w.slice(1).join(" "))}`)(String(S.name).split(" "))}<small>${L(S.slogan)}</small></div></div>
        <div class="hbtns">${canFS() ? `<button class="iconb fsb" data-fs aria-label="fullscreen">${tg.isFullscreen ? FS_OUT : FS_IN}</button>` : ""}<button class="iconb" data-more aria-label="more">⋯</button><button class="iconb" data-go="favs" aria-label="favs">♡${state.favs.length ? "<em></em>" : ""}</button><button class="iconb" data-go="settings" aria-label="settings">☰</button></div>
      </header>
      ${oneG() ? "" : `<div class="seg">${Gs().map(x => `<button class="${state.gender === x.id ? "on" : ""}" data-gender="${x.id}">${GI[x.id]}${L(x.name)}</button>`).join("")}<i class="${state.gender}"></i></div>`}
      <div class="banner ${state.gender} ${sOn ? "" : "nosale"}">
        <img src="${bimg}" alt="">
        ${sOn ? `<div class="bt"><span class="pill">${t("sale")} −${S.sale.percent}%</span><h2>${t("saleText", { p: S.sale.percent })}</h2>
        <div class="tm"><small>${t("endsIn")}</small><b id="tm">${timer()}</b></div></div>` : ""}
      </div>
      ${activePromo() ? promoStrip() : `<button class="promoask" data-promoask>🏷 ${state.lang === "tg" ? "Promokodingiz bormi? Kiriting" : "Есть промокод? Введите"}</button>`}
      <div class="sbar"><input class="search" placeholder="🔍  ${t("search")}" value="${esc(state.q)}" data-search><button class="iconb f" data-filter>⚙︎ ${t("filter")}${state.fSize || state.sort !== "pop" ? "<em></em>" : ""}</button></div>
      <div class="cats hs">${cats().filter(catName).map(c => { const im = c.id === "all" ? null : ofGender().find(p => p.cat === c.id); return `<button class="cat ${state.cat === c.id ? "on" : ""}" data-cat="${c.id}"><span class="ci2">${im ? `<img src="${im.img}" alt="">` : "✨"}</span><b>${catName(c)}</b></button>`; }).join("")}</div>
      ${plain ? `
        <div class="stories hs">${stories().map(s => `<button class="story" data-cat="${s.cat}"><span><img src="${s.img}" alt=""></span>${s.name}</button>`).join("")}</div>
        <div class="sec"><h3>${t("newIn")}</h3></div><div class="hits hs">${ofGender().filter(p => p.isNew).map(card).join("")}</div>
        <div class="sec"><h3>${t("hits")}</h3></div><div class="hits hs">${ofGender().filter(p => p.hit || p.old).map(card).join("")}</div>
        <div class="sec"><h3>${t("catalog")}</h3><span class="muted">${list.length} ${t("items")}</span></div>` : `<div class="sec"><span class="muted">${list.length} ${t("items")}</span></div>`}
      <div class="grid">${list.map(card).join("")}</div>
      ${S.instagram ? `<button class="igcard" data-ig>${IG}<div><b>@${S.instagram}</b><small>${state.lang === "tg" ? "Bizni Instagramda kuzating" : "Подписывайтесь в Instagram"}</small></div><span>›</span></button>` : ""}`;
  }

  const DEF_STORIES = [
    { g: "w", img: "img/m09.jpg", cat: "outer", name: { tg: "Qish", ru: "Зима" } }, { g: "w", img: "img/m10.jpg", cat: "sport", name: { tg: "Sport", ru: "Спорт" } }, { g: "w", img: "img/m14.jpg", cat: "outer", name: { tg: "Palto", ru: "Пальто" } }, { g: "w", img: "img/m13.jpg", cat: "shoes", name: { tg: "Poyabzal", ru: "Обувь" } }, { g: "w", img: "img/p03.jpg", cat: "daily", name: { tg: "Ko'ylaklar", ru: "Платья" } },
    { g: "m", img: "img/m11.jpg", cat: "outer", name: { tg: "Qish", ru: "Зима" } }, { g: "m", img: "img/m15.jpg", cat: "sport", name: { tg: "Sport", ru: "Спорт" } }, { g: "m", img: "img/m12.jpg", cat: "classic", name: { tg: "Klassika", ru: "Классика" } }, { g: "m", img: "img/m16.jpg", cat: "outer", name: { tg: "Charm", ru: "Кожа" } }, { g: "m", img: "img/m13.jpg", cat: "shoes", name: { tg: "Poyabzal", ru: "Обувь" } }];
  function stories() {
    return (S.stories || DEF_STORIES).filter(s => oneG() || !s.g || s.g === state.gender).map(s => ({ img: s.img, cat: s.cat, name: L(s.name) }));
  }


  function product() {
    const p = state.product;
    // Tanlangan rangning rasmi birinchi chiqadi
    const cimg = p.colorImgs && p.colorImgs[state.color];
    const base = p.gallery || [p.img];
    const imgs = cimg ? [cimg, ...base.slice(1)] : base;
    const slides = imgs.map(i => `<img src="${i}" alt="">`).concat(p.video ? [`<video src="${p.video}" poster="${imgs[0]}" muted playsinline loop controls preload="metadata"></video>`] : []);
    const nS = slides.length, out = p.stock <= 0;
    const sim = ofGender().filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 6);
    return `
      <div class="pd">
        <div class="gal">
          <div class="slides" id="slides">${slides.join("")}</div>
          ${nS > 1 ? `<div class="gdots">${slides.map((s, i) => `<i class="${i ? "" : "on"}${s.startsWith("<video") ? " v" : ""}">${s.startsWith("<video") ? "▶" : ""}</i>`).join("")}</div>
            <button class="garr l" data-garr="-1" aria-label="prev">‹</button><button class="garr r" data-garr="1" aria-label="next">›</button>` : ""}
          <button class="iconb back" data-go="home">←</button>
          <button class="fav big ${state.favs.includes(p.id) ? "on" : ""}" data-fav="${p.id}">${state.favs.includes(p.id) ? "♥" : "♡"}</button>
        </div>
        <div class="pbody">
          <h2>${L(p.name)}</h2><div class="pr big">${priceHtml(p)}${saleTag(p)}</div>
          ${p.stock <= 3 ? `<div class="lowbar">⏳ ${t("lowStockAlert")} ${t("left", { n: p.stock })}</div>` : `<div class="muted">✓ ${t("inStock", { n: p.stock })}</div>`}
          <p class="desc">${L(p.desc)}</p>
          <div class="lbl">${t("color")}</div>
          <div class="colors">${p.colors.map(c => `<button class="clr ${state.color === c ? "on" : ""}" style="background:${c}" data-color="${c}"></button>`).join("")}</div>
          <div class="lbl">${t("size")} <a href="#" data-sizehelp>📏 ${t("sizeHelp")}</a></div>
          <div class="sizes">${p.sizes.map(s => `<button class="sz ${state.size === s ? "on" : ""}" data-size="${s}">${s}</button>`).join("")}</div>
          <div class="perks"><div>🚚 ${state.lang === "tg" ? `${money(S.freeDeliveryFrom)}dan yetkazish bepul` : `${t("delivery")}: ${t("free")} от ${money(S.freeDeliveryFrom)}`}</div></div>
          ${sim.length ? `<div class="sec"><h3>${t("similar")}</h3></div><div class="hits hs">${sim.map(card).join("")}</div>` : ""}
        </div>
        <div class="buybar"><div><small class="muted">${t("total")}</small><b>${money(pp(p))}</b></div>${out ? `<button class="btn" disabled style="opacity:.5">${state.lang === "tg" ? "Tugadi" : "Нет в наличии"}</button>` : `<button class="btn" data-add>${t("add")}</button>`}</div>
      </div>`;
  }

  function totals() {
    const sub = state.cart.reduce((a, i) => a + byId(i.id).price * i.qty, 0);
    const disc = state.cart.reduce((a, i) => { const p = byId(i.id); return a + (p.price - pp(p)) * i.qty; }, 0);
    const del = sub - disc >= S.freeDeliveryFrom || sub === 0 ? 0 : S.deliveryPrice;
    const bon = 0;
    return { sub, disc, del, bon, total: sub - disc + del - bon };
  }

  // Savatdagi tugagan/o'chirilgan tovarlarni olib tashlash, sonini qoldiqqa moslash
  function cleanCart() {
    let ch = false;
    const c = state.cart.filter(i => { const ok = avail(byId(i.id)); if (!ok) ch = true; return ok; })
      .map(i => { const s = byId(i.id).stock; if (i.qty > s) { ch = true; return { ...i, qty: s }; } return i; });
    if (ch) { state.cart = c; save(); toast(state.lang === "tg" ? "Ba'zi tovarlar tugadi, savat yangilandi" : "Некоторые товары закончились, корзина обновлена"); }
    return ch;
  }
  function cart() {
    cleanCart();
    if (!state.cart.length) return `<h2 class="ttl">${t("cart")}</h2><div class="emptyst">🛍️<p>${t("empty")}</p><button class="btn ghost" data-go="home">${t("catalog")}</button></div>`;
    const T = totals();
    const addrOpts = state.addrs.length ? `<select id="f_addrsel">${state.addrs.map((a, i) => `<option value="${i}" ${i === state.addrSel ? "selected" : ""}>${a}</option>`).join("")}<option value="-1">+ ${t("newAddr")}</option></select>` : "";
    return `
      <h2 class="ttl">${t("cart")} <span class="muted">${state.cart.reduce((a, i) => a + i.qty, 0)} ${t("items")}</span></h2>
      ${state.cart.map((i, k) => { const p = byId(i.id); return `
        <div class="ci-row"><img src="${(p.colorImgs && p.colorImgs[i.color]) || p.img}" alt="" data-open="${p.id}">
          <div class="cr"><div class="nm">${L(p.name)}</div>
            <div class="muted"><span class="dot" style="background:${i.color}"></span> ${t("size")}: ${i.size}</div>
            <b>${money(pp(p) * i.qty)}</b>${activePromo() ? ` <s class="muted">${money(p.price * i.qty)}</s>` : ""}</div>
          <div class="qty"><button data-qty="${k}:-1">−</button><span>${i.qty}</span><button data-qty="${k}:1">+</button></div>
        </div>`; }).join("")}
      ${T.sub - T.disc < S.freeDeliveryFrom ? `<div class="freebar"><div>🚚 ${state.lang === "tg" ? "Yana" : "Ещё"} <b>${money(S.freeDeliveryFrom - T.sub + T.disc)}</b> ${state.lang === "tg" ? "bepul yetkazishgacha" : "до бесплатной доставки"}</div><i style="width:${Math.min(100, (T.sub - T.disc) / S.freeDeliveryFrom * 100)}%"></i></div>` : `<div class="freebar fdone">🎉 ${t("delivery")}: ${t("free")}</div>`}
      ${activePromo() ? promoStrip() : `<div class="promo"><input placeholder="🏷  ${t("promo")}" id="promo"><button data-promo>${t("apply")}</button></div>`}
      ${sumBox(T)}
      <div class="sec"><h3>${t("checkout")}</h3></div>
      <div class="form">
        <input id="f_name" placeholder="${t("name")}" value="${state.profile.name || ""}">
        <input id="f_phone" type="tel" placeholder="${t("phone")} +998" value="${state.profile.phone || ""}">
        ${addrOpts}
        <input id="f_addr" placeholder="${t("address")}" style="${state.addrs.length && state.addrSel >= 0 ? "display:none" : ""}">
        <input id="f_com" placeholder="${t("comment")}">
        <div class="lbl">${t("pay")}</div>
        <div class="pays">${S.payments.map(x => `<button class="pay ${state.pay === x ? "on" : ""}" data-pay="${x}">${{ cash: "💵", alif: "🟢", dc: "🏙", milli: "💳" }[x]} ${t(x)}</button>`).join("")}</div>
        <button class="btn" data-order>${t("send")} · ${money(T.total)}</button>
      </div>`;
  }

  const sumBox = T => `<div class="sum">
      <div><span>${t("subtotal")}</span><span>${money(T.sub)}</span></div>
      ${T.disc ? `<div class="gr"><span>${t("discount")}</span><span>−${money(T.disc)}</span></div>` : ""}
      <div><span>${t("delivery")}</span><span>${T.del ? money(T.del) : t("free")}</span></div>
      <div class="tot"><span>${t("total")}</span><span>${money(T.total)}</span></div></div>`;

  // null = sotuvchi hali tasdiqlamagan (server rejimi)
  const orderStatus = o => { if (o.status != null) return +o.status; if (window.DB.on) return null; const min = (Date.now() - o.time) / 60000; return min > 6 ? 3 : min > 3 ? 2 : min > 1 ? 1 : 0; };
  function orders() {
    if (!state.orders.length) return `<h2 class="ttl">${t("orders")}</h2><div class="emptyst">📦<p>${t("noOrders")}</p></div>`;
    return `<h2 class="ttl">${t("orders")}</h2>` + state.orders.slice().reverse().map(o => {
      const st = orderStatus(o);
      return `<div class="order">
        <div class="oh"><b>№${o.id}</b><span class="muted">${new Date(o.time).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span></div>
        ${st == null ? `<div class="pend">⏳ ${state.lang === "tg" ? "Sotuvchi tez orada tasdiqlaydi" : "Продавец скоро подтвердит"}</div>` : st < 0 ? `<div class="rej">❌ ${state.lang === "tg" ? "Buyurtma rad etildi. Batafsil uchun sotuvchiga yozing." : "Заказ отклонён. Напишите продавцу для уточнения."}</div>` : `<div class="steps">${[0, 1, 2, 3].map(i => `<div class="step ${i <= st ? "on" : ""}"><i>${["✓", "📦", "🚚", "🏠"][i]}</i><span>${t("st" + i)}</span></div>`).join("")}</div>`}
        <div class="thumbs">${o.items.map(i => byId(i.id)).filter(Boolean).map(p => `<img src="${p.img}" alt="">`).join("")}</div>
        <div class="oh"><b>${money(o.total)}</b><button class="mini" data-repeat="${o.id}">↻ ${t("repeat")}</button></div>
      </div>`;
    }).join("");
  }

  function favs() {
    const list = P.filter(p => state.favs.includes(p.id) && !p.hidden && p.stock > 0);
    return `<h2 class="ttl">${t("favs")}</h2>` + (list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<div class="emptyst">♡<p>${t("noFavs")}</p></div>`);
  }

  function settings() {
    const name = state.profile.name || (state.lang === "tg" ? "Mehmon" : "Гость");
    const sw = (k, on) => `<label class="tgl"><span>${t(k)}</span><input type="checkbox" data-notif="${k}" ${on ? "checked" : ""}><i></i></label>`;
    return `
      <h2 class="ttl">${t("settings")}</h2>
      <div class="pcard"><img class="pclogo" src="img/logo.png" alt=""><div class="ava">${(name[0] || "?").toUpperCase()}</div><div><b>${name}</b><div class="muted">${state.profile.phone || "+998 ..."}</div></div></div>
      <div class="group">
        <div class="row"><span>🌐 ${t("lang")}</span><div class="mseg"><button class="${state.lang === "tg" ? "on" : ""}" data-setlang="tg">O'zbekcha</button><button class="${state.lang === "ru" ? "on" : ""}" data-setlang="ru">Русский</button></div></div>
        <label class="tgl"><span>🌙 ${t("theme")}</span><input type="checkbox" data-theme ${state.theme === "dark" ? "checked" : ""}><i></i></label>
      </div>
      <div class="glbl">👤 ${t("myData")}</div>
      <div class="group pad"><input id="p_name" placeholder="${t("name")}" value="${state.profile.name || ""}"><input id="p_phone" type="tel" placeholder="${t("phone")} +998" value="${state.profile.phone || ""}"><button class="btn sm" data-saveprofile>💾 ${t("save")}</button></div>
      <div class="glbl">📍 ${t("addresses")}</div>
      <div class="group pad">${state.addrs.map((a, i) => `<div class="addr"><span>${a}</span><button data-deladdr="${i}">✕</button></div>`).join("")}
        <div class="promo"><input id="p_addr" placeholder="${t("newAddr")}"><button data-addaddr>+</button></div></div>
      <div class="glbl">🔔 ${t("notif")}</div>
      <div class="group">${sw("nNew", state.notif.nNew)}${sw("nOrder", state.notif.nOrder)}${sw("nSale", state.notif.nSale)}</div>
      <div class="group"><button class="row link" data-admin><span>🔐 ${state.lang === "tg" ? "Sotuvchi uchun (Admin)" : "Для продавца (Админ)"}</span><span>›</span></button></div>
      <p class="muted center">${S.name} · ${t("version")} 3.2</p>`;
  }

  function nav() {
    const n = state.cart.reduce((a, i) => a + i.qty, 0);
    const it = [["home", "⌂", t("home")], ["favs", "♡", t("favs")], ["cart", "🛍", t("cart")], ["support", "☎", state.lang === "tg" ? "Yordam" : "Помощь"], ["orders", "📦", state.lang === "tg" ? "Buyurtmalar" : "Заказы"], ["settings", "⚙", t("settings")]];
    return `<nav class="nav">${it.map(([v, i, l]) => `<button class="${state.view === v ? "on" : ""}" data-go="${v}"><span>${i}${v === "cart" && n ? `<em>${n}</em>` : ""}</span>${l}</button>`).join("")}</nav>`;
  }

  function support() {
    const tgL = state.lang === "tg";
    return `
      <h2 class="ttl">${tgL ? "Yordam markazi" : "Центр поддержки"}</h2>
      <div class="supbox"><div class="supic">☎</div><b>${tgL ? "Savolingiz bormi?" : "Есть вопрос?"}</b><p class="muted">${tgL ? "O'lcham, buyurtma yoki yetkazib berish haqida so'rang — tez javob beramiz." : "Спросите о размере, заказе или доставке — ответим быстро."}</p></div>
      <div class="group">
        ${S.phone ? `<a class="row link" href="tel:${S.phone.replace(/\s/g, "")}"><span>📞 ${t("call")}<small class="muted">${S.phone}</small></span><span>›</span></a>` : ""}
        <button class="row link" data-writetg><span>✈️ ${t("writeTg")}<small class="muted">@${S.sellerUsername}</small></span><span>›</span></button>
        ${S.instagram ? `<button class="row link" data-ig><span class="igrow">${IG}<span>Instagram<small class="muted">@${S.instagram}</small></span></span><span>›</span></button>` : ""}
        ${S.whatsapp ? `<a class="row link" href="https://wa.me/${S.whatsapp}" target="_blank"><span>💬 WhatsApp</span><span>›</span></a>` : ""}
            </div>`;
  }

  function render() {
    if (state.promoCode && cfgReady && !activePromo()) { state.promoCode = ""; store.set("promo", ""); }
    const V = views[state.view] || home;
    // Qayta chizishda gorizontal qatorlar va sahifa joyini saqlash (sakrab ketmasin)
    const keep = [...document.querySelectorAll(".hs")].map(e => e.scrollLeft);
    const y = window.scrollY;
    app.innerHTML = `<main class="${state.view}">${V()}</main>` + (["product", "admin", "aedit"].includes(state.view) ? "" : nav());
    if (tg) { state.view === "product" ? tg.BackButton.show() : tg.BackButton.hide(); }
    document.querySelectorAll(".hs").forEach((e, i) => { dragScroll(e); if (!fresh && keep[i]) e.scrollLeft = keep[i]; });
    if (!fresh) window.scrollTo(0, y);
    app.firstElementChild.classList.toggle("anim", fresh); fresh = false;
    const sl = $("#slides");
    if (sl) sl.onscroll = () => {
      const i = Math.round(sl.scrollLeft / sl.clientWidth); document.querySelectorAll(".gdots i").forEach((d, k) => d.classList.toggle("on", k === i));
      const v = sl.querySelector("video"); if (v) { const vi = [...sl.children].indexOf(v); if (vi === i) v.play().catch(() => {}); else v.pause(); }
    };
  }
  const views = { home, product, cart, orders, favs, settings, support };
  let cfgReady = !window.DB.on; // server sozlamalari kelgach muddati o'tgan promo tozalanadi
  let fresh = true;
  function go(v) { state.view = v; fresh = true; render(); window.scrollTo(0, 0); }

  // Gorizontal qatorlar: sichqoncha g'ildiragi va tortib surish (Telegram Desktop / kompyuter uchun)
  function dragScroll(el) {
    if (el._ds) return; el._ds = 1;
    let target = null, raf = 0;
    const glide = () => { const d = target - el.scrollLeft; if (Math.abs(d) < 1) { target = null; return; } el.scrollLeft += d * 0.18; raf = requestAnimationFrame(glide); };
    el.addEventListener("wheel", e => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return;
      e.preventDefault();
      const max = el.scrollWidth - el.clientWidth;
      target = Math.max(0, Math.min(max, (target == null ? el.scrollLeft : target) + e.deltaY * 1.2));
      cancelAnimationFrame(raf); raf = requestAnimationFrame(glide);
    }, { passive: false });
    let x0 = 0, s0 = 0, down = false, moved = false, lx = 0, lt = 0, v = 0;
    el.addEventListener("mousedown", e => { down = true; moved = false; x0 = lx = e.pageX; lt = performance.now(); s0 = el.scrollLeft; v = 0; cancelAnimationFrame(raf); target = null; });
    window.addEventListener("mousemove", e => {
      if (!down) return; const dx = e.pageX - x0;
      if (Math.abs(dx) > 5) { moved = true; el.classList.add("dragging"); el.scrollLeft = s0 - dx; const now = performance.now(); v = (e.pageX - lx) / Math.max(1, now - lt); lx = e.pageX; lt = now; }
    });
    window.addEventListener("mouseup", () => {
      if (!down) return; down = false;
      if (moved) { // inertsiya bilan sekin to'xtash
        const max = el.scrollWidth - el.clientWidth; target = Math.max(0, Math.min(max, el.scrollLeft - v * 260)); raf = requestAnimationFrame(glide);
      }
      setTimeout(() => el.classList.remove("dragging"), 0);
    });
    el.addEventListener("click", e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  }

  // ---------- sheets ----------
  function filterSheet() {
    const sizes = [...new Set(ofGender().flatMap(p => p.sizes))];
    const m = sheet(`<h3>${t("sort")}</h3>
      <div class="sizes">${["pop", "cheap", "exp", "new"].map(k => `<button class="sz ${state.sort === k ? "on" : ""}" data-s="${k}">${t("s" + k[0].toUpperCase() + k.slice(1))}</button>`).join("")}</div>
      <h3>${t("size")}</h3>
      <div class="sizes">${sizes.map(s => `<button class="sz ${state.fSize === s ? "on" : ""}" data-fs="${s}">${s}</button>`).join("")}</div>
      <div class="row2"><button class="btn ghost" id="rst">${t("reset")}</button><button class="btn" id="ok">OK</button></div>`);
    m.onclick = e => {
      if (e.target === m) return m.remove();
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.s) { state.sort = b.dataset.s; m.querySelectorAll("[data-s]").forEach(x => x.classList.toggle("on", x === b)); }
      if (b.dataset.fs) { state.fSize = state.fSize === b.dataset.fs ? null : b.dataset.fs; m.querySelectorAll("[data-fs]").forEach(x => x.classList.toggle("on", x.dataset.fs === state.fSize)); }
      if (b.id === "rst") { state.sort = "pop"; state.fSize = null; m.remove(); render(); }
      if (b.id === "ok") { m.remove(); render(); }
    };
  }

  function sizeHelper() {
    const p = state.product, numeric = /^\d+$/.test(p.sizes[0]);
    const m = sheet(`<h3>📏 ${t("sizeHelp")}</h3>
      <div class="row2"><input id="h" type="number" inputmode="numeric" placeholder="${t("height")}"><input id="w" type="number" inputmode="numeric" placeholder="${t("weight")}"></div>
      <button class="btn" id="calc">${t("find")}</button><div id="res" class="res"></div>
      <h4>${t("sizeTable")}</h4>
      <table><tr><th>XS</th><th>S</th><th>M</th><th>L</th><th>XL</th><th>XXL</th></tr>
      <tr><td>40–44</td><td>44–46</td><td>46–48</td><td>48–50</td><td>50–52</td><td>52–56</td></tr>
      <tr><td>&lt;50</td><td>50–58</td><td>58–68</td><td>68–80</td><td>80–92</td><td>92+ кг</td></tr></table>`);
    m.querySelector("#calc").onclick = () => {
      const h = +m.querySelector("#h").value, w = +m.querySelector("#w").value;
      if (!h || !w) return;
      const letters = ["XS", "S", "M", "L", "XL", "XXL"];
      let idx = w < 50 ? 0 : w < 58 ? 1 : w < 68 ? 2 : w < 80 ? 3 : w < 92 ? 4 : 5;
      if (h > 185 && idx < 5) idx++;
      let s = letters[idx];
      if (numeric) { const map = { XS: 0, S: 0.15, M: 0.35, L: 0.6, XL: 0.8, XXL: 1 }; s = p.sizes[Math.round(map[s] * (p.sizes.length - 1))]; }
      else if (!p.sizes.includes(s)) s = p.sizes[Math.min(p.sizes.length - 1, Math.max(0, idx - 1))];
      state.size = s;
      m.querySelector("#res").innerHTML = `✅ ${t("yourSize", { s })}`;
      setTimeout(() => { m.remove(); render(); }, 1200);
    };
  }

  // ---------- order ----------
  function placeOrder() {
    if (cleanCart()) return render();
    const name = $("#f_name").value.trim(), phone = $("#f_phone").value.trim(), com = $("#f_com").value.trim();
    const sel = $("#f_addrsel"); let addr = $("#f_addr").value.trim();
    if (sel && +sel.value >= 0) addr = state.addrs[+sel.value];
    if (!name || !phone || !addr) { toast(t("fill")); try { tg && tg.HapticFeedback.notificationOccurred("error"); } catch (e) {} return; }
    state.profile = { name, phone };
    if (!state.addrs.includes(addr)) { state.addrs.push(addr); state.addrSel = state.addrs.length - 1; }
    const T = totals();
    // Takrorlanmas raqam: 2026-yildan beri soniyalar ×100 + tasodifiy 2 xona (eski 7 xonali raqam ~3 soatda takrorlanardi)
    const id = Math.floor((Date.now() - 1767225600000) / 1000) * 100 + Math.floor(Math.random() * 100);
    const o = { id, time: Date.now(), items: state.cart.map(i => ({ ...i })), total: T.total, name, phone, addr, com, pay: state.pay };
    const lines = o.items.map((i, k) => { const p = byId(i.id); return `${k + 1}. ${p.name.tg} — ${i.size}, ×${i.qty} = ${pp(p) * i.qty} so'm`; });
    const text = `🛍 Yangi buyurtma №${id} — ${S.name}\n\n${lines.join("\n")}\n\n💰 Jami: ${T.total} so'm${T.disc ? ` (промокод ${activePromo() ? activePromo().code : ""} −${T.disc})` : ""}\n💳 To'lov: ${I18N.tg[state.pay]}\n\n👤 ${name}\n📞 ${phone}\n📍 ${addr}${com ? "\n💬 " + com : ""}`;

    // Kelajak uchun: backend (bot) ulanganda buyurtma to'g'ridan-to'g'ri do'kon guruhiga ketadi
    if (S.orderWebhook) fetch(S.orderWebhook, { method: "POST", body: JSON.stringify({ order: o, text, initData: tg && tg.initData }) }).catch(() => {});

    if (DB.on) DB.safe("place_order", { p_id: String(id), p_data: { ...o, text }, p_tg: tgId });
    P = P.map(p => { const n = o.items.filter(i => i.id === p.id).reduce((s, i) => s + i.qty, 0); return n ? { ...p, stock: Math.max(0, p.stock - n) } : p; });
    store.set("products", P);
    state.orders.push(o); state.cart = []; save();
    // Bot mijozga holat va aksiyalar haqida yoza olishi uchun bir marta ruxsat so'raymiz
    try { if (DB.on && tg && tg.requestWriteAccess && tg.isVersionAtLeast && tg.isVersionAtLeast("6.9") && !store.get("wa_asked", false)) { store.set("wa_asked", true); setTimeout(() => tg.requestWriteAccess(() => {}), 1200); } } catch (e) {}
    try { tg && tg.HapticFeedback.notificationOccurred("success"); } catch (e) {}
    const m = sheet(`<div class="ok">✓</div><h3>${t("thanks", { id })}</h3>
      ${S.orderWebhook || (DB.on && S._bot !== false) ? `<p>${t("sentSeller")}</p>` : `<button class="btn" id="sendtg">✈️ ${t("sendTg")}</button>`}
      <button class="btn ghost" id="toorders">📦 ${t("orders")}</button>`, "center");
    const link = `https://t.me/${S.sellerUsername}?text=${encodeURIComponent(text)}`;
    const st = m.querySelector("#sendtg");
    if (st) st.onclick = () => { tg ? tg.openTelegramLink(link) : window.open(link, "_blank"); };
    m.querySelector("#toorders").onclick = () => { m.remove(); go("orders"); };
  }

  // ---------- to'liq ekran (Telegram Bot API 8.0+) ----------
  const canFS = () => !!(tg && tg.requestFullscreen && tg.isVersionAtLeast && tg.isVersionAtLeast("8.0"));
  function toggleFS() { try { tg.isFullscreen ? tg.exitFullscreen() : tg.requestFullscreen(); } catch (e) {} }
  if (tg && tg.onEvent) tg.onEvent("fullscreenChanged", () => render());

  // ---------- 3 nuqta menyu: havolani nusxalash / ulashish ----------
  function moreMenu() {
    const link = S.appLink || location.href, tj = state.lang === "tg";
    const m = sheet(`<h3>${S.name}</h3>
      <div class="lnkbox"><span>${link.replace(/^https:\/\//, "")}</span></div>
      <button class="btn" id="mm_share">✈️ ${tj ? "Do'stga yuborish" : "Отправить другу"}</button>
      <button class="btn ghost" id="mm_copy">🔗 ${tj ? "Havolani nusxalash" : "Скопировать ссылку"}</button>
      ${canFS() ? `<button class="btn ghost" id="mm_fs">${tg.isFullscreen ? "🗗 " + (tj ? "Kichik ekran" : "Обычный экран") : "⛶ " + (tj ? "To'liq ekran" : "Во весь экран")}</button>` : ""}
`);
    m.querySelector("#mm_share").onclick = () => { const u = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(S.name + " — " + L(S.slogan))}`; tg ? tg.openTelegramLink(u) : window.open(u, "_blank"); };
    m.querySelector("#mm_copy").onclick = async () => {
      try { await navigator.clipboard.writeText(link); } catch (e) { const ta = document.createElement("textarea"); ta.value = link; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
      haptic("light"); toast(tj ? "Havola nusxalandi ✓" : "Ссылка скопирована ✓");
    };
    const fs = m.querySelector("#mm_fs"); if (fs) fs.onclick = () => { m.remove(); toggleFS(); };
  }

  // ---------- events ----------
  app.addEventListener("click", e => {
    const el = e.target.closest("[data-cdot],[data-fav],[data-open],[data-go],[data-cat],[data-gender],[data-color],[data-size],[data-add],[data-qty],[data-pay],[data-order],[data-promo],[data-repeat],[data-sizehelp],[data-filter],[data-setlang],[data-saveprofile],[data-addaddr],[data-deladdr],[data-invite],[data-writetg],[data-admin],[data-ig],[data-more],[data-fs],[data-garr],[data-promooff],[data-promoask]");
    if (!el) return;
    const d = el.dataset;
    if (d.cdot) { e.stopPropagation(); const [id, c] = d.cdot.split("|"); state.cc[id] = c; haptic(); return render(); }
    if (d.fav) { e.stopPropagation(); const id = +d.fav; state.favs = state.favs.includes(id) ? state.favs.filter(x => x !== id) : [...state.favs, id]; save(); haptic(); return render(); }
    if (d.open) { const p = byId(+d.open); track({ view: { id: p.id, t: Date.now() } }); state.product = p; state.color = state.cc[p.id] || p.colors[0]; state.size = null; return go("product"); }
    if (d.go) return go(d.go);
    if (d.gender) { state.gender = d.gender; state.cat = "all"; state.fSize = null; store.set("gender", state.gender); haptic(); return render(); }
    if (d.cat) { state.cat = d.cat; haptic(); return render(); }
    if (d.color) { state.color = d.color; return render(); }
    if (d.size) { state.size = d.size; haptic(); return render(); }
    if ("sizehelp" in d) { e.preventDefault(); return sizeHelper(); }
    if ("filter" in d) return filterSheet();
    if ("add" in d) {
      const p = state.product;
      if (!state.size) { toast("📏 " + t("size") + "?"); document.querySelector(".sizes").classList.add("shake"); return; }
      const ex = state.cart.find(i => i.id === p.id && i.size === state.size && i.color === state.color);
      const inCart = state.cart.filter(i => i.id === p.id).reduce((s, i) => s + i.qty, 0);
      if (inCart >= p.stock) return toast(t("left", { n: p.stock }));
      ex ? ex.qty++ : state.cart.push({ id: p.id, size: state.size, color: state.color, qty: 1 });
      save(); haptic("medium"); toast(t("added")); return go("home");
    }
    if (d.qty) { const [k, dlt] = d.qty.split(":").map(Number); const it = state.cart[k], pp = byId(it.id);
      if (dlt > 0 && state.cart.filter(i => i.id === it.id).reduce((s, i) => s + i.qty, 0) >= pp.stock) return toast(t("left", { n: pp.stock }));
      state.cart[k].qty += dlt; if (state.cart[k].qty <= 0) state.cart.splice(k, 1); save(); return render(); }
    if (d.pay) { state.pay = d.pay; return render(); }
    if ("promo" in d) return applyPromo($("#promo").value);
    if ("promooff" in d) { state.promoCode = ""; store.set("promo", ""); return render(); }
    if ("promoask" in d) {
      const m = sheet(`<h3>🏷 ${t("promo")}</h3><div class="promo"><input id="pa_code" placeholder="${state.lang === "tg" ? "Kodni yozing" : "Введите код"}" autocapitalize="characters"><button id="pa_ok">${t("apply")}</button></div>`);
      const inp = m.querySelector("#pa_code"); setTimeout(() => inp.focus(), 250);
      const go_ = () => { if (applyPromo(inp.value)) m.remove(); };
      m.querySelector("#pa_ok").onclick = go_; inp.onkeydown = e2 => { if (e2.key === "Enter") go_(); };
      return;
    }
    if ("order" in d) return placeOrder();
    if (d.repeat) { const o = state.orders.find(x => x.id === +d.repeat); state.cart = o.items.filter(i => avail(byId(i.id))).map(i => ({ ...i })); save(); return go("cart"); }
    if (d.setlang) { state.lang = d.setlang; store.set("lang", state.lang); return render(); }
    if ("saveprofile" in d) { state.profile = { name: $("#p_name").value.trim(), phone: $("#p_phone").value.trim() }; save(); toast(t("saved")); return render(); }
    if ("addaddr" in d) { const v = $("#p_addr").value.trim(); if (v) { state.addrs.push(v); save(); render(); } return; }
    if (d.deladdr) { state.addrs.splice(+d.deladdr, 1); state.addrSel = 0; save(); return render(); }
    if ("ig" in d) return openLink(`https://instagram.com/${S.instagram}`);
    if ("admin" in d) return window.LNAdmin ? window.LNAdmin.open() : null;
    if (d.garr) { const sl = $("#slides"); return sl.scrollBy({ left: +d.garr * sl.clientWidth, behavior: "smooth" }); }
    if ("more" in d) return moreMenu();
    if ("fs" in d) { haptic(); return toggleFS(); }
    if ("invite" in d) { const url = `https://t.me/share/url?url=${encodeURIComponent(S.appLink || location.href)}&text=${encodeURIComponent(S.name + " — " + L(S.slogan))}`; return tg ? tg.openTelegramLink(url) : window.open(url, "_blank"); }
    if ("writetg" in d) { const url = `https://t.me/${S.sellerUsername}`; return tg ? tg.openTelegramLink(url) : window.open(url, "_blank"); }
  });
  app.addEventListener("change", e => {
    const d = e.target.dataset;
    if ("theme" in d) { state.theme = e.target.checked ? "dark" : "light"; store.set("theme", state.theme); applyTheme(); }
    if (d.notif) { state.notif[d.notif] = e.target.checked; save(); }
    if (e.target.id === "f_addrsel") { state.addrSel = +e.target.value; $("#f_addr").style.display = state.addrSel >= 0 ? "none" : ""; }
  });
  app.addEventListener("input", e => {
    if ("search" in e.target.dataset) {
      state.q = e.target.value; const pos = e.target.selectionStart; render();
      const s = $("[data-search]"); s.focus(); s.setSelectionRange(pos, pos);
    }
  });
  if (tg) tg.BackButton.onClick(() => go("home"));
  setInterval(() => { const el = $("#tm"); if (!el) return; if (S.sale && S.sale.end && S.sale.end <= Date.now()) return render(); el.innerHTML = timer(); }, 1000);
  try { tg && tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } catch (e) {}
  // Kengaytmalar (admin panel, AI admin va h.k.) uchun ichki API
  window.LN = {
    state, store, views, render, go, t, L, money, toast, sheet, save, byId, orderStatus, setS: cfg => Object.assign(S, cfg), cats, Gs, defaultStories: () => DEF_STORIES,
    get P() { return P; }, set P(v) { P = v; store.set("products", v); }
  };
  // Botdagi «Фармоишҳои ман» tugmasi: ...#orders yoki startapp=orders
  { const sp = (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || location.hash.slice(1);
    if (sp && /^promo[_-]/i.test(sp)) { const c = sp.slice(6).replace(/_/g, " "); setTimeout(() => findPromo(c) && applyPromo(c), 900); }
    if (sp && views[sp] && ["orders", "favs", "cart"].includes(sp)) state.view = sp; }
  applyTheme(); render();

  // ---------- server sinxron ----------
  if (DB.on) {
    track({ visit: "1", name: tgUser ? [tgUser.first_name, tgUser.last_name].filter(Boolean).join(" ") : null, username: tgUser && tgUser.username, lang: tgUser && tgUser.language_code });
    DB.safe("get_kv", {}).then(kv => {
      if (!kv) return;
      window.LN.kvHasProducts = Array.isArray(kv.products);
      if (window.LN.kvHasProducts) { P = kv.products; store.set("products", P); }
      S._bot = !!kv._bot;
      if (kv.shopcfg) { Object.assign(S, kv.shopcfg); store.set("shopcfg", kv.shopcfg); }
      cfgReady = true;
      if (!["aedit"].includes(state.view)) render();
    });
    const ids = state.orders.map(o => String(o.id));
    if (ids.length) DB.safe("order_statuses", { p_ids: ids }).then(m => {
      if (!m) return; let ch = 0;
      state.orders.forEach(o => { if (m[o.id] != null && o.status !== +m[o.id]) { o.status = +m[o.id]; ch = 1; } });
      if (ch) { save(); render(); }
    });
  }
})();
