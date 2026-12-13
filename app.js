(() => {
  const tg = window.Telegram && window.Telegram.WebApp;
  if (tg) { tg.ready(); tg.expand(); try { tg.setHeaderColor("#14110f"); tg.setBackgroundColor("#14110f"); } catch (e) {} }

  const S = window.SHOP, P = window.PRODUCTS, C = window.CATEGORIES;
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem("ln_" + k)) ?? d; } catch (e) { return d; } },
    set(k, v) { localStorage.setItem("ln_" + k, JSON.stringify(v)); }
  };
  const state = {
    lang: store.get("lang", S.defaultLang), view: "home", cat: "all", q: "",
    cart: store.get("cart", []), favs: store.get("favs", []), orders: store.get("orders", []),
    product: null, color: null, size: null, promo: 0, pay: "cash"
  };
  const saleEnd = store.get("saleEnd", 0) > Date.now() ? store.get("saleEnd") : Date.now() + S.sale.hoursLeft * 3600e3;
  store.set("saleEnd", saleEnd);

  const $ = s => document.querySelector(s);
  const app = $("#app");
  const t = (k, v = {}) => (I18N[state.lang][k] || k).replace(/\{(\w+)\}/g, (_, x) => v[x]);
  const L = o => o[state.lang];
  const money = n => n.toLocaleString("ru-RU") + " " + L(S.currency);
  const byId = id => P.find(p => p.id === id);
  const haptic = (type = "light") => { try { tg && tg.HapticFeedback.impactOccurred(type); } catch (e) {} };
  const save = () => { store.set("cart", state.cart); store.set("favs", state.favs); store.set("orders", state.orders); };

  function toast(msg) {
    const el = document.createElement("div"); el.className = "toast"; el.textContent = msg;
    document.body.appendChild(el); setTimeout(() => el.classList.add("show"), 10);
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 300); }, 1800);
  }

  // ---------- components ----------
  const badge = p => p.stock <= 3 ? `<span class="low">🔥 ${t("left", { n: p.stock })}</span>` : "";
  const priceHtml = p => `<b>${money(p.price)}</b>${p.old ? ` <s>${money(p.old)}</s>` : ""}`;
  const card = p => `
    <div class="card" data-open="${p.id}">
      <div class="ph"><img src="${p.img}" alt="" loading="lazy">
        ${p.old ? `<span class="tag">−${Math.round((1 - p.price / p.old) * 100)}%</span>` : ""}
        <button class="fav ${state.favs.includes(p.id) ? "on" : ""}" data-fav="${p.id}">♥</button></div>
      <div class="ci"><div class="nm">${L(p.name)}</div><div class="pr">${priceHtml(p)}</div>${badge(p)}</div>
    </div>`;

  function timer() {
    let s = Math.max(0, Math.floor((saleEnd - Date.now()) / 1000));
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s = s % 60;
    return [h, m, s].map(x => String(x).padStart(2, "0")).join(":");
  }

  // ---------- views ----------
  function home() {
    const q = state.q.toLowerCase();
    const list = P.filter(p => (state.cat === "all" || p.cat === state.cat) && (!q || L(p.name).toLowerCase().includes(q)));
    return `
      <header class="top">
        <div class="logo"><span>Либоси</span> Нав<small>${L(S.slogan)}</small></div>
        <button class="lang" data-lang>${state.lang === "tg" ? "RU" : "TJ"}</button>
      </header>
      <div class="banner">
        <div class="bt"><span class="pill">${t("sale")}</span><h2>${t("saleText", { p: S.sale.percent })}</h2>
        <div class="tm">${t("endsIn")} <b id="tm">${timer()}</b></div></div>
        <img src="img/banner.jpg" alt="">
      </div>
      <input class="search" placeholder="${t("search")}" value="${state.q}" data-search>
      <div class="cats">${C.map(c => `<button class="cat ${state.cat === c.id ? "on" : ""}" data-cat="${c.id}">${c.icon} ${L(c.name)}</button>`).join("")}</div>
      ${state.cat === "all" && !q ? `<h3>${t("hits")}</h3><div class="hits">${P.filter(p => p.hit).map(card).join("")}</div><h3>${t("catalog")}</h3>` : ""}
      <div class="grid">${list.map(card).join("")}</div>`;
  }

  function product() {
    const p = state.product;
    const sim = P.filter(x => x.cat === p.cat && x.id !== p.id).slice(0, 4);
    return `
      <div class="pd">
        <button class="backb" data-go="home">← ${t("back")}</button>
        <div class="pimg"><img src="${p.img}" alt=""><button class="fav big ${state.favs.includes(p.id) ? "on" : ""}" data-fav="${p.id}">♥</button></div>
        <h2>${L(p.name)}</h2><div class="pr big">${priceHtml(p)}</div>
        ${p.stock <= 3 ? `<div class="lowbar">⏳ ${t("lowStockAlert")} ${t("left", { n: p.stock })}</div>` : `<div class="muted">${t("inStock", { n: p.stock })}</div>`}
        <p class="muted">${L(p.desc)}</p>
        <div class="lbl">${t("color")}</div>
        <div class="colors">${p.colors.map(c => `<button class="clr ${state.color === c ? "on" : ""}" style="background:${c}" data-color="${c}"></button>`).join("")}</div>
        <div class="lbl">${t("size")} <a href="#" data-sizehelp>📏 ${t("sizeHelp")}</a></div>
        <div class="sizes">${p.sizes.map(s => `<button class="sz ${state.size === s ? "on" : ""}" data-size="${s}">${s}</button>`).join("")}</div>
        <button class="btn" data-add>${t("add")} · ${money(p.price)}</button>
        ${sim.length ? `<h3>${t("similar")}</h3><div class="hits">${sim.map(card).join("")}</div>` : ""}
      </div>`;
  }

  function totals() {
    const sub = state.cart.reduce((a, i) => a + byId(i.id).price * i.qty, 0);
    const disc = Math.round(sub * state.promo / 100);
    const del = sub - disc >= S.freeDeliveryFrom || sub === 0 ? 0 : S.deliveryPrice;
    return { sub, disc, del, total: sub - disc + del };
  }

  function cart() {
    if (!state.cart.length) return `<h2 class="ttl">${t("cart")}</h2><div class="emptyst">🛍️<p>${t("empty")}</p></div>`;
    const T = totals();
    return `
      <h2 class="ttl">${t("cart")}</h2>
      ${state.cart.map((i, k) => { const p = byId(i.id); return `
        <div class="ci-row"><img src="${p.img}" alt="">
          <div class="cr"><div class="nm">${L(p.name)}</div>
            <div class="muted"><span class="dot" style="background:${i.color}"></span> ${i.size}</div>
            <b>${money(p.price * i.qty)}</b></div>
          <div class="qty"><button data-qty="${k}:-1">−</button><span>${i.qty}</span><button data-qty="${k}:1">+</button></div>
        </div>`; }).join("")}
      <div class="promo"><input placeholder="${t("promo")}" id="promo"><button data-promo>${t("apply")}</button></div>
      ${sumBox(T)}
      <h3>${t("checkout")}</h3>
      <div class="form">
        <input id="f_name" placeholder="${t("name")}" value="${store.get("f_name", tg?.initDataUnsafe?.user?.first_name || "")}">
        <input id="f_phone" type="tel" placeholder="${t("phone")} +992" value="${store.get("f_phone", "")}">
        <input id="f_addr" placeholder="${t("address")}" value="${store.get("f_addr", "")}">
        <input id="f_com" placeholder="${t("comment")}">
        <div class="lbl">${t("pay")}</div>
        <div class="pays">${S.payments.map(x => `<button class="pay ${state.pay === x ? "on" : ""}" data-pay="${x}">${t(x)}</button>`).join("")}</div>
        <button class="btn" data-order>${t("send")} · ${money(T.total)}</button>
      </div>`;
  }

  const sumBox = T => `<div class="sum">
      <div><span>${t("subtotal")}</span><span>${money(T.sub)}</span></div>
      ${T.disc ? `<div class="gr"><span>${t("discount")}</span><span>−${money(T.disc)}</span></div>` : ""}
      <div><span>${t("delivery")}</span><span>${T.del ? money(T.del) : t("free")}</span></div>
      <div class="tot"><span>${t("total")}</span><span>${money(T.total)}</span></div></div>`;

  function orderStatus(o) {
    // Namuna: holat vaqt o'tishi bilan o'zgaradi. Haqiqiy versiyada admin «qabul qilish/yo'lda» tugmasini bosadi.
    const min = (Date.now() - o.time) / 60000;
    return min > 6 ? 3 : min > 3 ? 2 : min > 1 ? 1 : 0;
  }
  function orders() {
    if (!state.orders.length) return `<h2 class="ttl">${t("orders")}</h2><div class="emptyst">📦<p>${t("noOrders")}</p></div>`;
    return `<h2 class="ttl">${t("orders")}</h2>` + state.orders.slice().reverse().map(o => {
      const st = orderStatus(o);
      return `<div class="order">
        <div class="oh"><b>№${o.id}</b><span class="muted">${new Date(o.time).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span></div>
        <div class="steps">${[0, 1, 2, 3].map(i => `<div class="step ${i <= st ? "on" : ""}"><i></i><span>${t("st" + i)}</span></div>`).join("")}</div>
        <div class="muted">${o.items.map(i => L(byId(i.id).name) + " ×" + i.qty).join(", ")}</div>
        <div class="oh"><b>${money(o.total)}</b><button class="mini" data-repeat="${o.id}">↻ ${t("repeat")}</button></div>
      </div>`;
    }).join("");
  }

  function favs() {
    const list = P.filter(p => state.favs.includes(p.id));
    return `<h2 class="ttl">${t("favs")}</h2>` + (list.length ? `<div class="grid">${list.map(card).join("")}</div>` : `<div class="emptyst">♡<p>${t("noFavs")}</p></div>`);
  }

  function nav() {
    const n = state.cart.reduce((a, i) => a + i.qty, 0);
    const it = [["home", "🏠", t("home")], ["favs", "♥", t("favs")], ["cart", "🛍️", t("cart")], ["orders", "📦", t("orders")]];
    return `<nav class="nav">${it.map(([v, i, l]) => `<button class="${state.view === v ? "on" : ""}" data-go="${v}"><span>${i}${v === "cart" && n ? `<em>${n}</em>` : ""}</span>${l}</button>`).join("")}</nav>`;
  }

  function render() {
    const V = { home, product, cart, orders, favs }[state.view];
    app.innerHTML = `<main>${V()}</main>` + nav();
    if (tg) { state.view === "product" ? tg.BackButton.show() : tg.BackButton.hide(); }
  }
  function go(v) { state.view = v; render(); window.scrollTo(0, 0); }

  // ---------- size helper ----------
  function sizeHelper() {
    const p = state.product;
    const numeric = /^\d+$/.test(p.sizes[0]);
    const m = document.createElement("div"); m.className = "modal";
    m.innerHTML = `<div class="sheet"><h3>📏 ${t("sizeHelp")}</h3>
      <div class="row2"><input id="h" type="number" placeholder="${t("height")}"><input id="w" type="number" placeholder="${t("weight")}"></div>
      <button class="btn" id="calc">${t("find")}</button><div id="res" class="res"></div>
      <h4>${t("sizeTable")}</h4>
      <table><tr><th>XS</th><th>S</th><th>M</th><th>L</th><th>XL</th><th>XXL</th></tr>
      <tr><td>40–44</td><td>44–46</td><td>46–48</td><td>48–50</td><td>50–52</td><td>52–56</td></tr>
      <tr><td>&lt;50</td><td>50–58</td><td>58–68</td><td>68–80</td><td>80–92</td><td>92+ кг</td></tr></table></div>`;
    m.onclick = e => { if (e.target === m) m.remove(); };
    document.body.appendChild(m);
    m.querySelector("#calc").onclick = () => {
      const h = +m.querySelector("#h").value, w = +m.querySelector("#w").value;
      if (!h || !w) return;
      const letters = ["XS", "S", "M", "L", "XL", "XXL"];
      let idx = w < 50 ? 0 : w < 58 ? 1 : w < 68 ? 2 : w < 80 ? 3 : w < 92 ? 4 : 5;
      if (h > 185 && idx < 5) idx++;
      let s = letters[idx];
      if (numeric) { // shim / kostyum / oyoq kiyim uchun eng yaqin raqamli o'lcham
        const map = { XS: 0, S: 0.15, M: 0.35, L: 0.6, XL: 0.8, XXL: 1 };
        s = p.sizes[Math.round(map[s] * (p.sizes.length - 1))];
      } else if (!p.sizes.includes(s)) s = p.sizes[Math.min(p.sizes.length - 1, Math.max(0, idx - 1))];
      state.size = s;
      m.querySelector("#res").innerHTML = `✅ ${t("yourSize", { s })}`;
      setTimeout(() => { m.remove(); render(); }, 1200);
    };
  }

  // ---------- order ----------
  function placeOrder() {
    const name = $("#f_name").value.trim(), phone = $("#f_phone").value.trim(), addr = $("#f_addr").value.trim(), com = $("#f_com").value.trim();
    if (!name || !phone || !addr) { toast(t("fill")); try { tg && tg.HapticFeedback.notificationOccurred("error"); } catch (e) {} return; }
    store.set("f_name", name); store.set("f_phone", phone); store.set("f_addr", addr);
    const T = totals();
    const id = 1000 + state.orders.length + 1 + Math.floor(Math.random() * 9);
    const o = { id, time: Date.now(), items: state.cart.map(i => ({ ...i })), total: T.total, name, phone, addr, com, pay: state.pay };
    const lines = o.items.map((i, k) => { const p = byId(i.id); return `${k + 1}. ${p.name.tg} — ${i.size}, ×${i.qty} = ${p.price * i.qty} сом.`; });
    const text = `🛍 Фармоиши нав №${id} — ${S.name}\n\n${lines.join("\n")}\n\n💰 Ҳамагӣ: ${T.total} сом.${T.disc ? ` (тахфиф −${T.disc})` : ""}\n💳 Пардохт: ${I18N.tg[state.pay]}\n\n👤 ${name}\n📞 ${phone}\n📍 ${addr}${com ? "\n💬 " + com : ""}`;

    // Kelajak uchun: backend (bot) ulanganda buyurtma to'g'ridan-to'g'ri do'kon guruhiga ketadi
    if (S.orderWebhook) fetch(S.orderWebhook, { method: "POST", body: JSON.stringify({ order: o, text, initData: tg?.initData }) }).catch(() => {});

    state.orders.push(o); state.cart = []; state.promo = 0; save();
    try { tg && tg.HapticFeedback.notificationOccurred("success"); } catch (e) {}
    const m = document.createElement("div"); m.className = "modal";
    m.innerHTML = `<div class="sheet center"><div class="ok">✓</div><h3>${t("thanks", { id })}</h3>
      <p class="muted">${t("st0")} → ${t("st1")} → ${t("st2")} → ${t("st3")}</p>
      ${S.orderWebhook ? `<p>${t("sentSeller")}</p>` : `<button class="btn" id="sendtg">✈️ ${t("sendTg")}</button>`}
      <button class="btn ghost" id="toorders">📦 ${t("orders")}</button></div>`;
    document.body.appendChild(m);
    const link = `https://t.me/${S.sellerUsername}?text=${encodeURIComponent(text)}`;
    const st = m.querySelector("#sendtg");
    if (st) st.onclick = () => { tg && tg.openTelegramLink ? tg.openTelegramLink(link) : window.open(link, "_blank"); };
    m.querySelector("#toorders").onclick = () => { m.remove(); go("orders"); };
  }

  // ---------- events ----------
  app.addEventListener("click", e => {
    const el = e.target.closest("[data-fav],[data-open],[data-go],[data-cat],[data-lang],[data-color],[data-size],[data-add],[data-qty],[data-pay],[data-order],[data-promo],[data-repeat],[data-sizehelp]");
    if (!el) return;
    const d = el.dataset;
    if (d.fav) { e.stopPropagation(); const id = +d.fav; state.favs = state.favs.includes(id) ? state.favs.filter(x => x !== id) : [...state.favs, id]; save(); haptic(); return render(); }
    if (d.open) { const p = byId(+d.open); state.product = p; state.color = p.colors[0]; state.size = null; return go("product"); }
    if (d.go) return go(d.go);
    if (d.cat) { state.cat = d.cat; haptic(); return render(); }
    if ("lang" in d) { state.lang = state.lang === "tg" ? "ru" : "tg"; store.set("lang", state.lang); return render(); }
    if (d.color) { state.color = d.color; return render(); }
    if (d.size) { state.size = d.size; haptic(); return render(); }
    if ("sizehelp" in d) { e.preventDefault(); return sizeHelper(); }
    if ("add" in d) {
      const p = state.product;
      if (!state.size) { toast("📏 " + t("size") + "?"); return; }
      const ex = state.cart.find(i => i.id === p.id && i.size === state.size && i.color === state.color);
      ex ? ex.qty++ : state.cart.push({ id: p.id, size: state.size, color: state.color, qty: 1 });
      save(); haptic("medium"); toast(t("added")); return render();
    }
    if (d.qty) { const [k, dlt] = d.qty.split(":").map(Number); state.cart[k].qty += dlt; if (state.cart[k].qty <= 0) state.cart.splice(k, 1); save(); return render(); }
    if (d.pay) { state.pay = d.pay; return render(); }
    if ("promo" in d) { const c = $("#promo").value.trim().toUpperCase(); if (S.promoCodes[c]) { state.promo = S.promoCodes[c]; toast(t("promoOk", { p: state.promo })); render(); } else toast(t("promoBad")); return; }
    if ("order" in d) return placeOrder();
    if (d.repeat) { const o = state.orders.find(x => x.id === +d.repeat); state.cart = o.items.map(i => ({ ...i })); save(); return go("cart"); }
  });
  app.addEventListener("input", e => {
    if ("search" in e.target.dataset) {
      state.q = e.target.value; const pos = e.target.selectionStart; render();
      const s = $("[data-search]"); s.focus(); s.setSelectionRange(pos, pos);
    }
  });
  if (tg) tg.BackButton.onClick(() => go("home"));
  setInterval(() => { const el = $("#tm"); if (el) el.textContent = timer(); }, 1000);
  render();
})();
