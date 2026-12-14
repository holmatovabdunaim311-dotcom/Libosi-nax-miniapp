// ===== Admin panel. config.js da Supabase berilgan bo'lsa hamma narsa serverda, bo'lmasa shu qurilmada =====
(() => {
  const LN = window.LN, S = window.SHOP, C = window.CATEGORIES;
  const { state, store, views, money, toast, sheet } = LN;
  const A = (tg, ru) => state.lang === "tg" ? tg : ru;
  const L = o => o[state.lang] || o.tg;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ST = () => [A("Қабул шуд", "Принят"), A("Омода мешавад", "Собирается"), A("Дар роҳ", "В пути"), A("Расонида шуд", "Доставлен")];
  state.atab = state.atab || "stats";
  const DB = window.DB, pin = () => sessionStorage.getItem("ln_apin") || "";
  const errT = () => toast(A("Хатои сервер, дубора кӯшиш кунед", "Ошибка сервера, попробуйте ещё раз"));
  // Server rejimida buyurtmalar va mijozlar serverdan olinadi
  const O = () => DB.on ? (state.srvOrders || []) : state.orders;
  function loadSrv() {
    if (!DB.on) return;
    Promise.all([DB.rpc("admin_orders", { p_pin: pin() }), DB.rpc("admin_customers", { p_pin: pin() })]).then(([o, c]) => {
      state.srvOrders = (o || []).map(x => ({ ...x, id: +x.id, status: x.status == null ? null : +x.status })).reverse();
      state.srvCust = c || []; state.srvAt = Date.now();
      if (LN.kvHasProducts === false) { LN.kvHasProducts = true; DB.rpc("admin_set", { p_pin: pin(), p_key: "products", p_value: LN.P }).catch(() => {}); }
      if (["admin"].includes(state.view)) LN.render();
    }).catch(errT);
  }
  // Tayyor ranglar palitrasi (nomi bilan)
  const PALETTE = [["#111111", "Сиёҳ", "Чёрный"], ["#ffffff", "Сафед", "Белый"], ["#8d8d8d", "Хокистарӣ", "Серый"], ["#d8c3a5", "Беж", "Бежевый"],
    ["#c8a27a", "Қаҳваранги равшан", "Кэмел"], ["#5a3e2b", "Қаҳваранг", "Коричневый"], ["#7a2e3a", "Бордо", "Бордовый"], ["#d1495b", "Сурх", "Красный"],
    ["#f4acb7", "Гулобӣ", "Розовый"], ["#cdb4db", "Нилуфарӣ", "Сиреневый"], ["#5e548e", "Бунафш", "Фиолетовый"], ["#1d3557", "Кабуди торик", "Тёмно-синий"],
    ["#4a6fa5", "Кабуд", "Синий"], ["#a8dadc", "Осмонӣ", "Голубой"], ["#2a9d8f", "Фирӯзаӣ", "Бирюзовый"], ["#6b705c", "Зайтунӣ", "Оливковый"],
    ["#2d6a4f", "Сабз", "Зелёный"], ["#e9c46a", "Зард", "Жёлтый"], ["#f4a261", "Норинҷӣ", "Оранжевый"], ["#efe6d8", "Ширӣ", "Молочный"]];
  function pickColor(cb) {
    const m = sheet(`<h3>🎨 ${A("Рангро интихоб кунед", "Выберите цвет")}</h3>
      <div class="pal">${PALETTE.map(([c, tg, ru]) => `<button data-pc="${c}"><i style="background:${c}"></i><span>${A(tg, ru)}</span></button>`).join("")}</div>
      <label class="fl">${A("Ё ранги дигар", "Или другой цвет")}<input type="color" id="pc_any" value="#888888"></label>
      <button class="btn" id="pc_ok">${A("Ин рангро гирифтан", "Выбрать этот цвет")}</button>`);
    m.addEventListener("click", e => {
      const b = e.target.closest("[data-pc]"); if (b) { m.remove(); cb(b.dataset.pc); }
      if (e.target.id === "pc_ok") { m.remove(); cb(m.querySelector("#pc_any").value); }
    });
  }

  function open() {
    if (sessionStorage.getItem("ln_admin") === "1") { loadSrv(); return LN.go("admin"); }
    const m = sheet(`<h3>🔐 ${A("Воридшавӣ ба панели админ", "Вход в админ-панель")}</h3>
      <input id="pin" type="password" inputmode="numeric" placeholder="${A("Парол", "Пароль")}" autocomplete="off">
      <p class="muted">${A("Намуна барои нишон додан: парол", "Для демонстрации: пароль")} <b>1234</b></p>
      <button class="btn" id="go">${A("Ворид шудан", "Войти")}</button>`);
    const inp = m.querySelector("#pin"); setTimeout(() => inp.focus(), 300);
    const bad = () => { inp.value = ""; inp.classList.add("shake"); setTimeout(() => inp.classList.remove("shake"), 400); toast(A("Парол нодуруст", "Неверный пароль")); };
    const good = () => { sessionStorage.setItem("ln_admin", "1"); sessionStorage.setItem("ln_apin", inp.value); m.remove(); loadSrv(); LN.go("admin"); };
    const tryIn = () => {
      if (!DB.on) return inp.value === S.adminPin ? good() : bad();
      DB.rpc("admin_check", { p_pin: inp.value }).then(ok => ok ? good() : bad()).catch(errT);
    };
    m.querySelector("#go").onclick = tryIn;
    inp.onkeydown = e => { if (e.key === "Enter") tryIn(); };
  }

  // ---------- views ----------
  function admin() {
    const tabs = [["stats", "📊", A("Омор", "Статистика")], ["orders", "🧾", A("Фармоишҳо", "Заказы")], ["cust", "👥", A("Мизоҷон", "Клиенты")], ["prods", "👗", A("Молҳо", "Товары")], ["shop", "🏪", A("Мағоза", "Магазин")]];
    const body = { stats, orders, cust, prods, shop }[state.atab]();
    return `
      <div class="ahead"><div><small>${S.name}</small><h2>${A("Панели идора", "Админ-панель")}</h2></div>
        <button class="iconb" data-a="exit">✕</button></div>
      <div class="atabs">${tabs.map(([k, i, l]) => `<button class="${state.atab === k ? "on" : ""}" data-a="tab:${k}"><span>${i}</span>${l}</button>`).join("")}</div>
      ${body}
      <p class="muted center demo">${DB.on ? `☁️ ${A("Ҳама маълумот дар сервер: тағйирот дар ҳамаи телефонҳо якбора намоён мешавад.", "Все данные на сервере: изменения сразу видны на всех телефонах.")} <a data-a="reload">↻ ${A("Навсозӣ", "Обновить")}</a>` : `ℹ️ ${A("Намуна: маълумот дар ҳамин дастгоҳ нигоҳ дошта мешавад.", "Демо: данные хранятся на этом устройстве.")}`}</p>`;
  }

  function stats() {
    const O_ = O(), now = new Date(); const Ox = O_;
    const dayKey = d => new Date(d).toDateString();
    const today = Ox.filter(o => dayKey(o.time) === now.toDateString());
    const rev = Ox.reduce((a, o) => a + o.total, 0);
    const days = [...Array(7)].map((_, i) => { const d = new Date(now); d.setDate(d.getDate() - 6 + i); const sum = Ox.filter(o => dayKey(o.time) === d.toDateString()).reduce((a, o) => a + o.total, 0); return { d, sum }; });
    const max = Math.max(1, ...days.map(x => x.sum));
    const cnt = {}; Ox.forEach(o => o.items.forEach(i => cnt[i.id] = (cnt[i.id] || 0) + i.qty));
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const low = LN.P.filter(p => !p.deleted && p.stock <= 3);
    const wd = state.lang === "tg" ? ["Яш", "Дш", "Сш", "Чш", "Пш", "Ҷм", "Шб"] : ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
    return `
      <div class="kpis">
        <div class="kpi dark"><small>${A("Имрӯз", "Сегодня")}</small><b>${money(today.reduce((a, o) => a + o.total, 0))}</b><span>${today.length} ${A("фармоиш", "заказов")}</span></div>
        <div class="kpi"><small>${A("Ҳамагӣ", "Всего")}</small><b>${money(rev)}</b><span>${Ox.length} ${A("фармоиш", "заказов")}</span></div>
        <div class="kpi"><small>${A("Чеки миёна", "Средний чек")}</small><b>${money(Ox.length ? Math.round(rev / Ox.length) : 0)}</b></div>
        <div class="kpi ${low.length ? "warn" : ""}"><small>${A("Кам монд", "Мало осталось")}</small><b>${low.length}</b><span>${A("мол", "товаров")}</span></div>
      </div>
      <div class="acard"><h4>${A("Фурӯш дар 7 рӯз", "Продажи за 7 дней")}</h4>
        <div class="bars">${days.map(x => `<div><i style="height:${Math.max(4, x.sum / max * 100)}%"><em>${x.sum ? x.sum : ""}</em></i><small>${wd[x.d.getDay()]}</small></div>`).join("")}</div></div>
      <div class="acard"><h4>🏆 ${A("Беҳтарин молҳо", "Топ товары")}</h4>
        ${top.length ? top.map(([id, n], k) => { const p = LN.byId(+id); return p ? `<div class="arow"><span class="rk">${k + 1}</span><img src="${p.img}" alt=""><div class="f1">${esc(L(p.name))}</div><b>${n} ${A("адад", "шт")}</b></div>` : ""; }).join("") : `<p class="muted">${A("Ҳоло фурӯш нест. Аз рӯи мағоза фармоиш диҳед — ин ҷо пайдо мешавад.", "Продаж пока нет. Оформите заказ в магазине — он появится здесь.")}</p>`}</div>
      ${low.length ? `<div class="acard"><h4>⚠️ ${A("Тамом шуда истодааст", "Заканчивается")}</h4>${low.map(p => `<div class="arow" data-a="edit:${p.id}"><img src="${p.img}" alt=""><div class="f1">${esc(L(p.name))}</div><b class="red">${p.stock} ${A("адад", "шт")}</b></div>`).join("")}</div>` : ""}`;
  }

  function orders() {
    if (DB.on && !state.srvOrders) return `<div class="emptyst">⏳<p>${A("Бор мешавад...", "Загрузка...")}</p></div>`;
    if (!O().length) return `<div class="emptyst">🧾<p>${A("Фармоиш нест", "Заказов нет")}</p></div>`;
    return O().slice().reverse().map(o => {
      const st = LN.orderStatus(o), labels = ST();
      return `<div class="acard ord">
        <div class="oh"><b>№${o.id}</b><span class="badge s${st < 0 ? "x" : st}">${st < 0 ? A("Рад шуд", "Отклонён") : labels[st]}</span></div>
        <div class="muted">${new Date(o.time).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} · ${esc(window.I18N[state.lang][o.pay] || o.pay)}</div>
        <div class="cust">👤 ${esc(o.name)}<br>📞 <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>📍 ${esc(o.addr)}${o.com ? `<br>💬 ${esc(o.com)}` : ""}</div>
        ${o.items.map(i => { const p = LN.byId(i.id); return p ? `<div class="arow"><img src="${p.img}" alt=""><div class="f1">${esc(L(p.name))}<small class="muted">${i.size} · ×${i.qty}</small></div><b>${money(p.price * i.qty)}</b></div>` : ""; }).join("")}
        <div class="oh tot"><span>${A("Ҳамагӣ", "Итого")}</span><b>${money(o.total)}</b></div>
        <div class="stbtns">${labels.map((l, k) => `<button class="${k === st ? "on" : ""}" data-a="st:${o.id}:${k}">${l}</button>`).join("")}<button class="${st < 0 ? "on rejb" : "rejb"}" data-a="st:${o.id}:-1">❌ ${A("Рад", "Отказ")}</button></div>
      </div>`;
    }).join("");
  }

  function cust() {
    if (!DB.on) return `<div class="emptyst">👥<p>${A("Барои рӯйхати мизоҷон сервер лозим аст.", "Для списка клиентов нужен сервер.")}</p></div>`;
    if (!state.srvCust) return `<div class="emptyst">⏳<p>${A("Бор мешавад...", "Загрузка...")}</p></div>`;
    const C_ = state.srvCust, day = 864e5, now = Date.now();
    const ago = ts => { const m = Math.round((now - new Date(ts)) / 6e4); return m < 1 ? A("ҳозир", "сейчас") : m < 60 ? m + A(" дақ", " мин") : m < 1440 ? Math.round(m / 60) + A(" соат", " ч") : Math.round(m / 1440) + A(" рӯз", " дн"); };
    const ab = C_.filter(c => (c.cart || []).length);
    const f = state.cf || "all";
    const list = f === "cart" ? ab : f === "buy" ? C_.filter(c => c.orders > 0) : C_;
    const nm = c => esc(c.name || A("Бе ном", "Без имени"));
    return `
      <div class="kpis">
        <div class="kpi dark"><small>${A("Ҳамаи мизоҷон", "Всего клиентов")}</small><b>${C_.length}</b></div>
        <div class="kpi"><small>${A("Имрӯз ворид шуданд", "Заходили сегодня")}</small><b>${C_.filter(c => now - new Date(c.last_seen) < day).length}</b></div>
        <div class="kpi"><small>${A("Харид карданд", "Купили")}</small><b>${C_.filter(c => c.orders > 0).length}</b></div>
        <div class="kpi ${ab.length ? "warn" : ""}"><small>${A("Сабадро партофтанд", "Бросили корзину")}</small><b>${ab.length}</b></div>
      </div>
      <div class="seg cf">${[["all", A("Ҳама", "Все")], ["cart", "🛒 " + A("Дар сабад", "В корзине")], ["buy", "✅ " + A("Харидорон", "Покупатели")]].map(([k, l]) => `<button class="${f === k ? "on" : ""}" data-a="cf:${k}">${l}</button>`).join("")}</div>
      ${list.length ? list.map(c => {
        const cart = (c.cart || []).map(i => LN.byId(i.id)).filter(Boolean);
        const sum = (c.cart || []).reduce((a, i) => { const p = LN.byId(i.id); return a + (p ? p.price * i.qty : 0); }, 0);
        const seen = [...new Set((c.viewed || []).map(v => v.id))].slice(0, 6).map(id => LN.byId(id)).filter(Boolean);
        return `<div class="acard custc">
          <div class="oh"><div class="cav">${nm(c).slice(0, 1)}</div><div class="f1"><b>${nm(c)}</b>
            <small class="muted">${c.username ? `<a href="https://t.me/${esc(c.username)}" target="_blank">@${esc(c.username)}</a> · ` : ""}ID ${c.tg_id}${c.lang ? " · " + esc(c.lang) : ""}</small></div>
            ${c.orders > 0 ? `<span class="badge s3">${c.orders} ${A("харид", "покуп.")}</span>` : ""}</div>
          <div class="muted cmeta">🕒 ${ago(c.last_seen)} · ${A("ташриф", "визитов")}: ${c.visits}${c.phone ? ` · 📞 <a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>` : ""}</div>
          ${seen.length ? `<div class="cl">${A("Дид", "Смотрел")}:</div><div class="thumbs">${seen.map(p => `<img src="${p.img}" alt="" title="${esc(L(p.name))}">`).join("")}</div>` : ""}
          ${cart.length ? `<div class="cl red">🛒 ${A("Дар сабад монд", "Оставил в корзине")} · ${money(sum)}</div><div class="thumbs">${cart.map(p => `<img src="${p.img}" alt="">`).join("")}</div>
            ${c.username ? `<a class="btn sm" href="https://t.me/${esc(c.username)}?text=${encodeURIComponent(A("Салом! Шумо дар сабад мол гузоштед — тахфифи 5% бо коди SALOM 🎁", "Здравствуйте! У вас товар в корзине — скидка 5% по коду SALOM 🎁"))}" target="_blank">✉️ ${A("Ёдрас кардан", "Напомнить")}</a>` : ""}` : ""}
        </div>`;
      }).join("") : `<div class="emptyst">👥<p>${A("Ҳоло холӣ. Мизоҷон аз Telegram ворид шаванд — ин ҷо пайдо мешаванд.", "Пока пусто. Клиенты появятся, когда зайдут через Telegram.")}</p></div>`}`;
  }

  function prods() {
    const q = (state.aq || "").toLowerCase();
    const list = LN.P.filter(p => !p.deleted && (!q || L(p.name).toLowerCase().includes(q)));
    return `
      <div class="sbar"><input class="search" placeholder="🔍 ${A("Ҷустуҷӯи мол", "Поиск товара")}" value="${esc(state.aq || "")}" data-aq><button class="iconb f add" data-a="new">＋ ${A("Мол", "Товар")}</button></div>
      <p class="muted">${list.length} ${A("мол", "товаров")}</p>
      ${list.map(p => `<div class="acard prow ${p.hidden || p.stock <= 0 ? "off" : ""}">
        <img src="${p.img}" alt="" data-a="edit:${p.id}">
        <div class="f1" data-a="edit:${p.id}"><b>${esc(L(p.name))}</b>${p.stock <= 0 ? `<div class="soldtag">🙈 ${A("Тамом шуд — дар каталог пинҳон", "Закончился — скрыт из каталога")}</div>` : ""}<div class="muted">${money(p.price)}${p.old ? ` · <s>${money(p.old)}</s>` : ""}</div>
          <div class="muted">${p.gender.map(g => window.LN_GI[g]).join("")} ${esc(L(C.find(c => c.id === p.cat).name[p.gender[0]] || { tg: p.cat, ru: p.cat }))}</div></div>
        <div class="stk"><small>${A("Қолдиқ", "Остаток")}</small><div class="qty"><button data-a="stk:${p.id}:-1">−</button><span class="${p.stock <= 3 ? "red" : ""}">${p.stock}</span><button data-a="stk:${p.id}:1">+</button></div>
          <label class="tgl mini2"><input type="checkbox" data-a2="vis:${p.id}" ${p.hidden ? "" : "checked"}><i></i></label></div>
      </div>`).join("")}`;
  }

  function botCard() {
    if (!DB.on) return "";
    const b = state.botSt;
    if (!b) { DB.rpc("admin_bot_status", { p_pin: pin() }).then(r => { state.botSt = r || {}; LN.render(); }).catch(() => {}); return `<div class="acard"><h4>🤖 Telegram-бот</h4><p class="muted">⏳</p></div>`; }
    const info = b.bot || {}, uname = info.username;
    return `<div class="acard form botc"><h4>🤖 Telegram-бот</h4>
      ${b.token ? `<div class="bst ${info.error ? "bad" : "good"}">${info.error ? "⚠️ " + esc(info.error) : uname ? `✅ ${A("Пайваст", "Подключён")}: <a href="https://t.me/${esc(uname)}" target="_blank">@${esc(uname)}</a>` : "⏳ " + A("Пайваст мешавад...", "Подключается...")}</div>
        <div class="bst ${b.seller ? "good" : "warn"}">${b.seller ? "✅ " + A("Фармоишҳо ба Telegram-и шумо меоянд", "Заказы приходят вам в Telegram") : `👉 ${A("Охирин қадам: ба бот нависед", "Последний шаг: напишите боту")} <b>/admin ${A("ПАРОЛ", "ПАРОЛЬ")}</b> ${A("(пароли панели админ)", "(пароль админ-панели)")}`}</div>` : `<p class="muted">${A("Токенро аз @BotFather гиред ва ин ҷо гузоред. Он дар сервер махфӣ нигоҳ дошта мешавад.", "Возьмите токен у @BotFather и вставьте сюда. Он хранится на сервере в секрете.")}</p>`}
      <label class="fl">${A("Токени бот", "Токен бота")}<input id="b_tok" type="text" name="bt_nofill" autocomplete="off" autocapitalize="off" spellcheck="false" data-lpignore="true" style="-webkit-text-security:disc" placeholder="${b.token ? "••••••••  (" + A("нав кардан", "заменить") + ")" : "123456789:AA..."}"></label>
      <button class="btn" data-a="savebot">🔗 ${A("Пайваст кардан", "Подключить")}</button>
      ${b.token ? `<button class="btn ghost" data-a="botref">↻ ${A("Санҷидан", "Проверить")}</button>` : ""}
    </div>`;
  }

  function shop() {
    return `${botCard()}<div class="acard form">
      <h4>🔥 ${A("Аксия", "Акция")}</h4>
      <label class="fl">${A("Тахфиф, %", "Скидка, %")}<input id="s_sale" type="number" value="${S.sale.percent}"></label>
      <h4>🚚 ${A("Расондан", "Доставка")}</h4>
      <label class="fl">${A("Нархи расондан", "Цена доставки")}<input id="s_del" type="number" value="${S.deliveryPrice}"></label>
      <label class="fl">${A("Ройгон аз", "Бесплатно от")}<input id="s_free" type="number" value="${S.freeDeliveryFrom}"></label>
      <h4>📞 ${A("Тамос", "Контакты")}</h4>
      <label class="fl">${A("Телефон", "Телефон")}<input id="s_phone" value="${esc(S.phone)}"></label>
      <label class="fl">Telegram (${A("фармоишҳо меоянд", "сюда приходят заказы")})<input id="s_tg" value="${esc(S.sellerUsername)}"></label>
      <label class="fl">WhatsApp<input id="s_wa" value="${esc(S.whatsapp)}"></label>
      <button class="btn" data-a="saveshop">💾 ${A("Захира", "Сохранить")}</button>
    </div>
    <div class="acard"><h4>📣 ${A("Паём ба ҳамаи муштариён", "Рассылка всем клиентам")}</h4>
      <textarea id="bc" rows="3" placeholder="${A("Масалан: Коллексияи нави зимистона омад! −20%", "Например: Новая зимняя коллекция! −20%")}"></textarea>
      <button class="btn ghost" data-a="bc">✈️ ${A("Фиристодан", "Отправить")}</button>
      <p class="muted">${A("Дар версияи пурра тавассути бот ба ҳамаи муштариён меравад.", "В полной версии бот отправит всем клиентам.")}</p></div>
    <div class="acard danger"><h4>⚠️ ${A("Минтақаи хатарнок", "Опасная зона")}</h4>
      <p class="muted">${A("Ҳамаи молҳо нест карда мешаванд. Барои ин пароли махсус лозим аст.", "Все товары будут удалены. Нужен специальный пароль.")}</p>
      <button class="btn ghost red" data-a="wipe">🗑 ${A("Ҳамаи молҳоро нест кардан", "Удалить все товары")}</button></div>
    <button class="btn ghost" data-a="reset">↺ ${A("Молҳоро ба ҳолати аввал баргардонидан", "Сбросить товары к исходным")}</button>`;
  }

  function aedit() {
    const p = state.aedit, isNew = !LN.P.some(x => x.id === p.id);
    const cats = C.filter(c => c.id !== "all");
    return `
      <div class="ahead"><button class="iconb" data-a="back">←</button><h2>${isNew ? A("Моли нав", "Новый товар") : A("Таҳрир", "Редактирование")}</h2><span></span></div>
      <div class="acard form">
        <label class="photo"><img id="e_img" src="${p.img || ""}" alt="" ${p.img ? "" : "hidden"}><span>${p.img ? "" : "📷 "}${A("Сурати асосӣ", "Главное фото")}</span><input type="file" accept="image/*,.heic,.heif" id="e_file"></label>
        <small class="hint">📷 JPG, PNG, WebP, HEIC. ${A("Баъд аз интихоб ҷои лозимиро бурида мегиред.", "После выбора можно обрезать нужную часть.")}</small>
        <div class="fl">${A("Суратҳои иловагӣ", "Доп. фото")} <small class="muted">(${A("дар саҳифаи мол варақ мезананд", "листаются на странице товара")})</small>
          <div class="gthumbs">${(p.gallery || []).slice(1).map((u, k) => `<div class="gt"><img src="${u}" alt=""><button data-a="gdel:${k + 1}">✕</button></div>`).join("")}
            ${(p.gallery || []).length < 8 ? `<label class="gadd">＋<input type="file" accept="image/*,.heic,.heif" data-gadd></label>` : ""}</div></div>
        <div class="fl">🎬 ${A("Видеои мол", "Видео товара")} <small class="muted">(MP4/MOV, ${A("то 50 МБ", "до 50 МБ")})</small>
          ${p.video ? `<div class="vbox"><video src="${p.video}" muted playsinline controls preload="metadata"></video><button data-a="vdel">✕ ${A("Нест", "Удалить")}</button></div>`
            : `<label class="btn ghost sm" style="display:block;text-align:center;cursor:pointer">＋ ${A("Видео илова кардан", "Добавить видео")}<input type="file" accept="video/mp4,video/quicktime,video/webm,.mov,.mp4" data-vadd hidden></label>`}
          <small class="hint">${A("Видео пас аз суратҳо меояд: харидор варақ зада мебинад. 10–30 сония беҳтар аст.", "Видео идёт после фото: покупатель листает и смотрит. Лучше 10–30 секунд.")}</small></div>
        <label class="fl">${A("Ном (тоҷикӣ)", "Название (тадж.)")}<input id="e_ntg" value="${esc(p.name.tg)}"></label>
        <label class="fl">${A("Ном (русӣ)", "Название (рус.)")}<input id="e_nru" value="${esc(p.name.ru)}"></label>
        <div class="row2"><label class="fl">${A("Нарх", "Цена")}<input id="e_price" type="number" value="${p.price || ""}"></label><label class="fl">${A("Нархи кӯҳна", "Старая цена")}<input id="e_old" type="number" placeholder="${A("ихтиёрӣ", "необяз.")}" value="${p.old || ""}"></label></div>
        <small class="hint">💡 ${A("«Нархи кӯҳна» — нархи пеш аз тахфиф. Агар пур кунед, дар мағоза хат зада мешавад ва нишони «−20%» пайдо мешавад.", "«Старая цена» — цена до скидки. Если заполнить, она будет зачёркнута и появится значок «−20%».")}</small>
        <div class="row2"><label class="fl">${A("Қолдиқ", "Остаток")}<input id="e_stock" type="number" value="${p.stock}"></label>
          <label class="fl">${A("Категория", "Категория")}<select id="e_cat">${cats.map(c => `<option value="${c.id}" ${p.cat === c.id ? "selected" : ""}>${L(c.name.m || c.name.w)}</option>`).join("")}</select></label></div>
        <div class="fl">${A("Барои кӣ", "Для кого")}<div class="pays"><button class="pay gbtn ${p.gender.includes("w") ? "on" : ""}" data-a="g:w">${window.LN_GI.w} ${A("Занона", "Женская")}</button><button class="pay gbtn ${p.gender.includes("m") ? "on" : ""}" data-a="g:m">${window.LN_GI.m} ${A("Мардона", "Мужская")}</button></div></div>
        <label class="fl">${A("Андозаҳо (бо вергул)", "Размеры (через запятую)")}<input id="e_sizes" value="${esc(p.sizes.join(", "))}"></label>
        <div class="fl">${A("Рангҳо", "Цвета")}<div class="crows">${p.colors.map((c, k) => { const ci = (p.colorImgs || {})[c]; return `<div class="crow">
            <span class="cpick"><button class="sw" style="background:${c}" data-a="cset:${k}"></button><input type="hidden" value="${c}" data-ci="${k}"></span>
            <label class="cimg">${ci ? `<img src="${ci}" alt="">` : `<span>📷</span>`}<input type="file" accept="image/*" data-cfile="${c}"></label>
            <small class="f1">${ci ? A("Сурати ин ранг ✓", "Фото цвета ✓") : (k === 0 ? A("Сурати асосӣ истифода мешавад", "Используется основное фото") : A("Сурати ин рангро илова кунед", "Добавьте фото этого цвета"))}</small>
            <button class="x2" data-a="cdel:${k}">✕</button></div>`; }).join("")}
          <button class="btn ghost sm" data-a="cadd">＋ ${A("Ранг илова кардан", "Добавить цвет")}</button></div>
          <small class="hint">${A("Ҳар ранг бо сурати худ: 📷-ро пахш кунед. Агар сурат набошад, сурати асосӣ нишон дода мешавад.", "Для каждого цвета можно загрузить своё фото (📷). Без фото показывается основное.")}</small></div>
        <label class="fl">${A("Тавсиф", "Описание")}<textarea id="e_desc" rows="2">${esc(L(p.desc))}</textarea></label>
        <label class="tgl"><span>⭐ ${A("Хит", "Хит")}<small class="muted">${A("Дар қатори «Хитҳои фурӯш» нишон дода мешавад", "Показывается в ряду «Хиты продаж»")}</small></span><input type="checkbox" id="e_hit" ${p.hit ? "checked" : ""}><i></i></label>
        <label class="tgl"><span>🆕 NEW<small class="muted">${A("Нишони «NEW» ва дар қатори «Навҳо»", "Значок «NEW» и ряд «Новинки»")}</small></span><input type="checkbox" id="e_new" ${p.isNew ? "checked" : ""}><i></i></label>
        <button class="btn" data-a="save">💾 ${A("Захира кардан", "Сохранить")}</button>
        ${isNew ? "" : `<button class="btn ghost red" data-a="del">🗑 ${A("Нест кардан", "Удалить")}</button>`}
      </div>`;
  }

  views.admin = admin; views.aedit = aedit;

  // ---------- helpers ----------
  const setP = list => { LN.P = list; if (DB.on) DB.rpc("admin_set", { p_pin: pin(), p_key: "products", p_value: list }).catch(errT); };
  function readForm() {
    const p = state.aedit, $ = s => document.querySelector(s);
    p.name = { tg: $("#e_ntg").value.trim(), ru: $("#e_nru").value.trim() || $("#e_ntg").value.trim() };
    p.price = +$("#e_price").value || 0; p.old = +$("#e_old").value || undefined; p.stock = +$("#e_stock").value || 0;
    p.cat = $("#e_cat").value; p.sizes = $("#e_sizes").value.split(",").map(s => s.trim()).filter(Boolean);
    p.colors = [...document.querySelectorAll("[data-ci]")].map(i => i.value);
    const d = $("#e_desc").value.trim(); p.desc = { ...p.desc, [state.lang]: d }; if (!p.desc.tg) p.desc.tg = d; if (!p.desc.ru) p.desc.ru = d;
    p.hit = $("#e_hit").checked; p.isNew = $("#e_new").checked;
  }

  // ---------- events ----------
  const app = document.getElementById("app");
  app.addEventListener("click", e => {
    const el = e.target.closest("[data-a]"); if (!el) return;
    const [cmd, x, y] = el.dataset.a.split(":");
    if (cmd === "exit") { sessionStorage.removeItem("ln_admin"); sessionStorage.removeItem("ln_apin"); return LN.go("settings"); }
    if (cmd === "botref") { state.botSt = null; return LN.render(); }
    if (cmd === "savebot") {
      const v = document.querySelector("#b_tok").value.trim();
      if (!/^\d{6,}:[\w-]{30,}$/.test(v)) return toast(A("Токен нодуруст: пурра нусха кунед (тақрибан 46 аломат, бо «:»)", "Неверный токен: скопируйте целиком (~46 символов, с «:»)"));
      const appUrl = location.origin + location.pathname;
      return DB.rpc("admin_set_bot", { p_pin: pin(), p_token: v, p_app_url: appUrl, p_name: S.name }).then(() => {
        toast(A("Захира шуд ✓", "Сохранено ✓")); state.botSt = null; setTimeout(() => LN.render(), 2500);
      }).catch(errT);
    }
    if (cmd === "reload") { loadSrv(); return toast("↻"); }
    if (cmd === "cf") { state.cf = x; return LN.render(); }
    if (cmd === "tab") { state.atab = x; if (DB.on && Date.now() - (state.srvAt || 0) > 20000) loadSrv(); return LN.go("admin"); }
    if (cmd === "st") {
      const o = O().find(o => o.id === +x); o.status = +y;
      if (DB.on) DB.rpc("admin_set_status", { p_pin: pin(), p_id: String(o.id), p_status: String(y) }).catch(errT);
      const mine = state.orders.find(q => q.id === +x); if (mine) { mine.status = +y; LN.save(); }
      toast("✓ " + ST()[+y]); return LN.render();
    }
    if (cmd === "stk") { const list = LN.P.map(p => p.id === +x ? { ...p, stock: Math.max(0, p.stock + +y) } : p); setP(list); return LN.render(); }
    if (cmd === "new") { state.aedit = { id: Math.max(...LN.P.map(p => p.id)) + 1, gender: ["w"], cat: "daily", img: "", price: 0, stock: 10, name: { tg: "", ru: "" }, desc: { tg: "", ru: "" }, colors: ["#1d1915"], sizes: ["S", "M", "L"] }; return LN.go("aedit"); }
    if (cmd === "edit") { state.aedit = JSON.parse(JSON.stringify(LN.byId(+x))); return LN.go("aedit"); }
    if (cmd === "back") { state.atab = "prods"; return LN.go("admin"); }
    if (cmd === "g") { readForm(); const g = state.aedit.gender; state.aedit.gender = g.includes(x) ? (g.length > 1 ? g.filter(v => v !== x) : g) : [...g, x]; return LN.render(); }
    if (cmd === "cadd") { readForm(); return pickColor(c => { state.aedit.colors.push(c); LN.render(); }); }
    if (cmd === "cset") { readForm(); return pickColor(c => { const p = state.aedit, old = p.colors[+x]; p.colors[+x] = c; if (p.colorImgs && p.colorImgs[old]) { p.colorImgs[c] = p.colorImgs[old]; delete p.colorImgs[old]; } LN.render(); }); }
    if (cmd === "gdel") { e.preventDefault(); readForm(); state.aedit.gallery.splice(+x, 1); return LN.render(); }
    if (cmd === "vdel") { e.preventDefault(); readForm(); delete state.aedit.video; return LN.render(); }
    if (cmd === "cdel") { e.preventDefault(); readForm(); const p = state.aedit; if (p.colors.length > 1) { const [c] = p.colors.splice(+x, 1); if (p.colorImgs) delete p.colorImgs[c]; } return LN.render(); }
    if (cmd === "save") {
      readForm(); const p = state.aedit;
      if (!p.name.tg || !p.price || !p.img) return toast(A("Ном, нарх ва суратро пур кунед", "Заполните название, цену и фото"));
      const list = LN.P.some(q => q.id === p.id) ? LN.P.map(q => q.id === p.id ? p : q) : [p, ...LN.P];
      try { setP(list); } catch (err) { return toast(A("Ҷой нест: сурати хурдтар интихоб кунед", "Нет места: выберите фото меньше")); }
      toast(A("Захира шуд ✓", "Сохранено ✓")); state.atab = "prods"; return LN.go("admin");
    }
    if (cmd === "del") { setP(LN.P.map(q => q.id === state.aedit.id ? { ...q, deleted: true, hidden: true } : q)); toast("🗑"); state.atab = "prods"; return LN.go("admin"); }
    if (cmd === "saveshop") {
      const $ = s => document.querySelector(s);
      const cfg = { sale: { ...S.sale, percent: +$("#s_sale").value || 0 }, deliveryPrice: +$("#s_del").value || 0, freeDeliveryFrom: +$("#s_free").value || 0, phone: $("#s_phone").value.trim(), sellerUsername: $("#s_tg").value.trim().replace(/^@/, ""), whatsapp: $("#s_wa").value.replace(/\D/g, "") };
      Object.assign(S, cfg); store.set("shopcfg", cfg);
      if (DB.on) DB.rpc("admin_set", { p_pin: pin(), p_key: "shopcfg", p_value: cfg }).catch(errT);
      return toast(A("Захира шуд ✓", "Сохранено ✓"));
    }
    if (cmd === "bc") { const v = document.querySelector("#bc").value.trim(); if (v) { toast(A("Паём фиристода шуд ✓ (намуна)", "Отправлено ✓ (демо)")); document.querySelector("#bc").value = ""; } return; }
    if (cmd === "wipe") {
      const m = sheet(`<h3>🗑 ${A("Ҳамаи молҳоро нест кардан?", "Удалить все товары?")}</h3>
        <p class="muted">${A("Ин амалро бекор кардан мумкин нест. Пароли нест карданро ворид кунед.", "Это действие нельзя отменить. Введите пароль удаления.")}</p>
        <input id="wp" type="password" inputmode="numeric" placeholder="${A("Пароли нест кардан", "Пароль удаления")}" autocomplete="off">
        <p class="muted">${A("Намуна: парол", "Демо: пароль")} <b>${S.wipePin}</b></p>
        <div class="row2"><button class="btn ghost" id="wc">${A("Бекор", "Отмена")}</button><button class="btn redbg" id="wok">${A("Нест кардан", "Удалить")}</button></div>`);
      m.querySelector("#wc").onclick = () => m.remove();
      m.querySelector("#wok").onclick = () => {
        const inp = m.querySelector("#wp");
        const bad = () => { inp.value = ""; inp.classList.add("shake"); setTimeout(() => inp.classList.remove("shake"), 400); toast(A("Парол нодуруст", "Неверный пароль")); };
        const done = () => { LN.P = []; m.remove(); toast(A("Ҳамаи молҳо нест карда шуданд", "Все товары удалены")); state.atab = "prods"; LN.go("admin"); };
        if (!DB.on) return inp.value === S.wipePin ? done() : bad();
        DB.rpc("admin_wipe", { p_pin: pin(), p_wipe: inp.value }).then(done).catch(bad);
      };
      return;
    }
    if (cmd === "reset") {
      const go = () => { localStorage.removeItem("ln_products"); localStorage.removeItem("ln_shopcfg"); location.reload(); };
      return DB.on ? DB.rpc("admin_reset", { p_pin: pin() }).then(go).catch(errT) : go();
    }
  });
  app.addEventListener("change", e => {
    const v = e.target.dataset.a2;
    if (v && v.startsWith("vis:")) { const id = +v.split(":")[1]; setP(LN.P.map(p => p.id === id ? { ...p, hidden: !e.target.checked } : p)); return LN.render(); }
    const f = e.target.files && e.target.files[0], M = window.LNMedia; if (!f) return;
    const done = fn => url => { e.target.value = ""; if (!url) return; readForm(); fn(state.aedit, url); LN.render(); };
    if (e.target.dataset.cfile) { const c = e.target.dataset.cfile; return M.pickImage(f).then(done((p, url) => { p.colorImgs = { ...(p.colorImgs || {}), [c]: url }; })); }
    if (e.target.id === "e_file") return M.pickImage(f).then(done((p, url) => { p.img = url; p.gallery = [url, ...(p.gallery || []).slice(1)]; }));
    if ("gadd" in e.target.dataset) return M.pickImage(f).then(done((p, url) => { p.gallery = [p.img || url, ...(p.gallery || []).slice(1), url]; if (!p.img) p.img = url; }));
    if ("vadd" in e.target.dataset) return M.pickVideo(f).then(done((p, url) => { p.video = url; }));
  });
  app.addEventListener("input", e => {
    if ("aq" in e.target.dataset) { state.aq = e.target.value; const pos = e.target.selectionStart; LN.render(); const s = document.querySelector("[data-aq]"); s.focus(); s.setSelectionRange(pos, pos); }
  });

  window.LNAdmin = { open };
})();
