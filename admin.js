// ===== Admin panel. config.js da Supabase berilgan bo'lsa hamma narsa serverda, bo'lmasa shu qurilmada =====
(() => {
  const LN = window.LN, S = window.SHOP;
  const cats = () => LN.cats().filter(c => c.id !== "all");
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
  // Do'kon sozlamasini (shopcfg) qisman yangilab serverga saqlash
  function saveCfg(patch) {
    const full = { ...store.get("shopcfg", {}), sellerUsername: S.sellerUsername, phone: S.phone, whatsapp: S.whatsapp, instagram: S.instagram, ...patch };
    Object.assign(S, patch); store.set("shopcfg", full);
    if (DB.on) DB.rpc("admin_set", { p_pin: pin(), p_key: "shopcfg", p_value: full }).catch(errT);
  }
  const GN = { w: () => A("Занона", "Женская"), m: () => A("Мардона", "Мужская") };
  const enabledG = () => LN.Gs().map(g => g.id);
  const pad = n => String(n).padStart(2, "0");
  const dtLocal = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const curStories = () => S.stories || LN.defaultStories();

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
      ${S.demo ? `<p class="muted">${A("Намуна барои нишон додан: парол", "Для демонстрации: пароль")} <b>${esc(S.adminPin)}</b></p>` : ""}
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
        <div class="oh"><b>№${o.id}</b><span class="badge s${st == null ? "n" : st < 0 ? "x" : st}">${st == null ? "🆕 " + A("Нав", "Новый") : st < 0 ? A("Рад шуд", "Отклонён") : labels[st]}</span></div>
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
            ${c.username ? `<a class="btn sm" href="https://t.me/${esc(c.username)}?text=${encodeURIComponent((pr => A("Салом! Шумо дар сабад мол гузоштед", "Здравствуйте! У вас товар в корзине") + (pr ? A(` — тахфифи ${pr.pct}% бо коди ${pr.code} 🎁`, ` — скидка ${pr.pct}% по коду ${pr.code} 🎁`) : " 🛍"))(curPromos().find(p => (!p.from || p.from <= ymd(new Date())) && (!p.to || p.to >= ymd(new Date())))))}" target="_blank">✉️ ${A("Ёдрас кардан", "Напомнить")}</a>` : ""}` : ""}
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
          <div class="muted">${p.gender.map(g => window.LN_GI[g]).join("")} ${esc((c => c ? L(c.name[p.gender[0]] || c.name.w || c.name.m) : A("бе категория", "без категории"))(cats().find(c => c.id === p.cat)))}</div></div>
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

  function looks() {
    const G = enabledG(), sale = S.sale || {}, end = sale.end || Date.now() + 3 * 864e5;
    return `<div class="acard form">
      <h4>🧭 ${A("Бахшҳои мағоза", "Разделы магазина")}</h4>
      <p class="muted">${A("Агар мағоза танҳо барои як тараф бошад, дигарашро хомӯш кунед. Он гоҳ тугмаи Занона/Мардона пинҳон мешавад.", "Если магазин только для одной стороны, выключите другую. Тогда переключатель Женская/Мужская скроется.")}</p>
      ${["w", "m"].map(g => `<label class="trow">${window.LN_GI[g]} ${GN[g]()}<span class="tgl"><input type="checkbox" data-a2="gen:${g}" ${G.includes(g) ? "checked" : ""}><i></i></span></label>`).join("")}
    </div>
    <div class="acard form">
      <h4>🖼 ${A("Баннер ва аксия", "Баннер и акция")}</h4>
      ${G.map(g => { const w = window.GENDERS.find(x => x.id === g); return `<div class="bprev"><img src="${(S.banners || {})[g] || w.banner}" alt=""><span>${G.length > 1 ? GN[g]() : ""}</span>
        <label class="btn ghost sm">📷 ${A("Иваз кардан", "Заменить")}<input type="file" accept="image/*,.heic,.heif" data-bfile="${g}" hidden></label></div>`; }).join("")}
      <small class="hint">${A("Сурати уфуқӣ беҳтар аст. Баъд аз интихоб ҷои лозимиро бурида мегиред.", "Лучше горизонтальное фото. После выбора можно обрезать.")}</small>
      <label class="trow">🔥 ${A("Аксия фаъол", "Акция включена")}<span class="tgl"><input type="checkbox" id="s_son" ${sale.on !== false ? "checked" : ""}><i></i></span></label>
      <div class="row2"><label class="fl">${A("Тахфиф, %", "Скидка, %")}<input id="s_sale" type="number" min="0" max="90" value="${+sale.percent || 0}"></label>
        <label class="fl">${A("Аксия то", "Акция до")}<input id="s_end" type="datetime-local" value="${dtLocal(end)}"></label></div>
      <small class="hint">⏱ ${A("Дар баннер ҳисоби бозгашт то ҳамин вақт нишон дода мешавад. Вақт гузашт, аксия худаш пинҳон мешавад.", "На баннере идёт обратный отсчёт до этого времени. Когда время выйдет, акция скроется сама.")}</small>
      <button class="btn" data-a="savesale">💾 ${A("Захира", "Сохранить")}</button>
    </div>
    ${promoCard()}
    <div class="acard">
      <h4>🗂 ${A("Категорияҳо", "Категории")}</h4>
      <p class="muted">${A("Тугмаҳои болои каталог. «Ҳама» ҳамеша мемонад.", "Кнопки над каталогом. «Все» остаётся всегда.")}</p>
      ${cats().map((c, k) => `<div class="crow2"><div class="f1"><b>${esc(L(c.name[G[0]] || c.name.w || c.name.m || { tg: c.id }))}</b>
          <div class="muted">${G.map(g => c.name[g] ? GN[g]() : "").filter(Boolean).join(" · ") || A("Пинҳон", "Скрыта")} · ${LN.P.filter(p => !p.deleted && p.cat === c.id).length} ${A("мол", "тов.")}</div></div>
        <button class="iconb sm" data-a="cup:${k}" ${k ? "" : "disabled"}>↑</button><button class="iconb sm" data-a="cedit:${k}">✏️</button><button class="iconb sm" data-a="cdelc:${k}">🗑</button></div>`).join("")}
      <button class="btn ghost" data-a="cedit:new">＋ ${A("Категория", "Категория")}</button>
    </div>
    <div class="acard">
      <h4>⭕ ${A("Категорияҳои мудаввар", "Круглые подборки")}</h4>
      <p class="muted">${A("Доираҳои сурат дар саҳифаи асосӣ. Пахш кунанд, категорияи интихобшуда кушода мешавад.", "Круги с фото на главной. При нажатии открывается выбранная категория.")}</p>
      <div class="stlist">${curStories().map((s, k) => `<div class="st1"><span><img src="${s.img}" alt=""></span><small>${esc(L(s.name))}</small>${G.length > 1 && s.g ? `<em>${window.LN_GI[s.g]}</em>` : ""}<button data-a="sdel:${k}">✕</button></div>`).join("")}
        <button class="st1 add" data-a="sadd"><span>＋</span><small>${A("Илова", "Добавить")}</small></button></div>
    </div>`;
  }

  const curPromos = () => S.promos || Object.entries(S.promoCodes || {}).map(([code, pct]) => ({ code, pct }));
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fmtD = s => s ? s.split("-").reverse().slice(0, 2).join(".") : "";
  function promoCard() {
    const td = ymd(new Date());
    const st = p => p.to && p.to < td ? ["off", A("Тамом шуд", "Истёк")] : p.from && p.from > td ? ["soon", A("Ба зудӣ", "Скоро")] : ["on", A("Фаъол", "Активен")];
    return `<div class="acard">
      <h4>🏷 ${A("Промокодҳо", "Промокоды")}</h4>
      <p class="muted">${A("Мизоҷ кодро дар сабад менависад ва ба ҳамаи молҳо тахфиф мегирад. Код танҳо дар байни санаҳои интихобшуда кор мекунад.", "Клиент вводит код в корзине и получает скидку на все товары. Код работает только между выбранными датами.")}</p>
      ${curPromos().map((p, k) => { const [c, l] = st(p); return `<div class="crow2 promo-r ${c}"><div class="f1"><b>${esc(p.code)}</b> <span class="pbadge ${c}">${l}</span>
        <div class="muted">−${+p.pct}% · ${p.from || p.to ? `${fmtD(p.from) || "…"} — ${fmtD(p.to) || "…"}` : A("бе мӯҳлат", "без срока")}</div></div>
        <button class="iconb sm" data-a="pdel:${k}">🗑</button></div>`; }).join("") || `<p class="muted">${A("Ҳоло промокод нест.", "Промокодов пока нет.")}</p>`}
      <div class="pform">
        <div class="row2"><input id="pr_code" placeholder="${A("Код, масалан СОЛИ НАВ", "Код, например НОВЫЙ ГОД")}" maxlength="24" autocapitalize="characters"><input id="pr_pct" type="number" min="1" max="90" placeholder="%" inputmode="numeric"></div>
        <div class="row2"><label class="fl">${A("Аз", "С")}<input id="pr_from" type="date" value="${td}"></label><label class="fl">${A("То", "По")}<input id="pr_to" type="date"></label></div>
        <button class="btn ghost" data-a="padd">＋ ${A("Промокод илова кардан", "Добавить промокод")}</button>
      </div></div>`;
  }

  function catSheet(k) {
    const isNew = k === "new", list = cats(), c = isNew ? { id: "c" + Date.now().toString(36), name: {} } : list[+k], G = enabledG();
    const m = sheet(`<h3>🗂 ${isNew ? A("Категорияи нав", "Новая категория") : A("Таҳрири категория", "Редактировать категорию")}</h3>
      ${G.map(g => `<p class="muted">${G.length > 1 ? `${window.LN_GI[g]} ${A("Ном дар бахши", "Название в разделе")} «${GN[g]()}»` : A("Ном", "Название")}</p>
        <div class="row2"><input id="cn_${g}_tg" placeholder="Тоҷикӣ" value="${esc((c.name[g] || {}).tg)}"><input id="cn_${g}_ru" placeholder="Русский" value="${esc((c.name[g] || {}).ru)}"></div>`).join("")}
      ${G.length > 1 ? `<small class="hint">${A("Агар номро холӣ монед, категория дар он бахш намоён намешавад.", "Если оставить пустым, категория не покажется в этом разделе.")}</small>` : ""}
      <button class="btn" data-c="ok">💾 ${A("Захира", "Сохранить")}</button>`);
    m.addEventListener("click", e => {
      if (e.target.dataset.c !== "ok") return;
      const name = { ...c.name };
      G.forEach(g => { const tg = m.querySelector(`#cn_${g}_tg`).value.trim(), ru = m.querySelector(`#cn_${g}_ru`).value.trim(); name[g] = tg || ru ? { tg: tg || ru, ru: ru || tg } : null; });
      if (!G.some(g => name[g])) return toast(A("Номро нависед", "Введите название"));
      const nc = { ...c, name }; delete nc.icon;
      saveCfg({ cats: isNew ? [...list, nc] : list.map((x, i) => i === +k ? nc : x) });
      m.remove(); toast(A("Захира шуд ✓", "Сохранено ✓")); LN.render();
    });
  }

  function storySheet() {
    const G = enabledG();
    const m = sheet(`<h3>⭕ ${A("Доираи нав", "Новый круг")}</h3>
      <div class="row2"><input id="sn_tg" placeholder="${A("Ном (тоҷикӣ)", "Название (тадж.)")}"><input id="sn_ru" placeholder="${A("Ном (русӣ)", "Название (рус.)")}"></div>
      ${G.length > 1 ? `<label class="fl">${A("Бахш", "Раздел")}<select id="sn_g">${G.map(g => `<option value="${g}" ${g === state.gender ? "selected" : ""}>${GN[g]()}</option>`).join("")}</select></label>` : ""}
      <label class="fl">${A("Пахш кунанд, кадом категория кушода шавад", "Какую категорию открыть при нажатии")}<select id="sn_c"><option value="all">${A("Ҳама", "Все")}</option>${cats().map(c => `<option value="${c.id}">${esc(L(c.name[G[0]] || c.name.w || c.name.m || { tg: c.id }))}</option>`).join("")}</select></label>
      <label class="btn">📷 ${A("Сурат интихоб кунед ва захира", "Выбрать фото и сохранить")}<input type="file" accept="image/*,.heic,.heif" id="sn_f" hidden></label>`);
    m.querySelector("#sn_f").addEventListener("change", e => {
      const f = e.target.files[0]; if (!f) return;
      const tg = m.querySelector("#sn_tg").value.trim(), ru = m.querySelector("#sn_ru").value.trim();
      if (!tg && !ru) { e.target.value = ""; return toast(A("Номро нависед", "Введите название")); }
      const g = G.length > 1 ? m.querySelector("#sn_g").value : G[0], cat = m.querySelector("#sn_c").value;
      m.style.display = "none";
      window.LNMedia.pickImage(f, { out: 600 }).then(url => {
        m.remove(); if (!url) return;
        saveCfg({ stories: [...curStories(), { img: url, cat, g, name: { tg: tg || ru, ru: ru || tg } }] });
        toast(A("Илова шуд ✓", "Добавлено ✓")); LN.render();
      });
    });
  }

  function shop() {
    return `${botCard()}${looks()}<div class="acard form">
      <h4>🚚 ${A("Расондан", "Доставка")}</h4>
      <label class="fl">${A("Нархи расондан", "Цена доставки")}<input id="s_del" type="number" value="${S.deliveryPrice}"></label>
      <label class="fl">${A("Ройгон аз", "Бесплатно от")}<input id="s_free" type="number" value="${S.freeDeliveryFrom}"></label>
      <h4>📞 ${A("Тамос", "Контакты")}</h4>
      <label class="fl">${A("Телефон", "Телефон")}<input id="s_phone" value="${esc(S.phone)}"></label>
      <label class="fl">Telegram (${A("фармоишҳо меоянд", "сюда приходят заказы")})<input id="s_tg" value="${esc(S.sellerUsername)}"></label>
      <label class="fl">WhatsApp<input id="s_wa" value="${esc(S.whatsapp)}"></label>
      <button class="btn" data-a="saveshop">💾 ${A("Захира", "Сохранить")}</button>
    </div>
    <div class="acard form"><h4>📣 ${A("Паём ба ҳамаи мизоҷон", "Рассылка всем клиентам")}</h4>
      <p class="muted">${DB.on ? A(`Паём аз номи бот ба ҳамаи мизоҷоне меравад, ки ба бот навиштаанд ё мағозаро кушодаанд: <b>${(state.srvCust || []).filter(c => !c.blocked).length}</b> нафар.`, `Сообщение от бота уйдёт всем клиентам, кто писал боту или открывал магазин: <b>${(state.srvCust || []).filter(c => !c.blocked).length}</b> чел.`) : A("Барои рассылка сервер ва бот лозим аст.", "Для рассылки нужен сервер и бот.")}</p>
      <textarea id="bc" rows="4" maxlength="3800" placeholder="${A("Масалан: Коллексияи нави зимистона омад! −20% то ҷумъа", "Например: Новая зимняя коллекция! −20% до пятницы")}">${esc(state.bcText || "")}</textarea>
      ${state.bcImg ? `<div class="bcimg"><img src="${state.bcImg}" alt=""><button data-a="bcimgdel">✕</button></div>` : `<label class="btn ghost sm2">📷 ${A("Сурат илова кардан (ихтиёрӣ)", "Добавить фото (необязательно)")}<input type="file" accept="image/*,.heic,.heif" data-bcfile hidden></label>`}
      <div class="row2"><button class="btn ghost" data-a="bc:test">👁 ${A("Санҷиш ба худам", "Тест себе")}</button><button class="btn" data-a="bc:all">✈️ ${A("Ба ҳама фиристодан", "Отправить всем")}</button></div>
      <small class="hint">${A("Паём бо тугмаи «Каталогро кушодан» меравад. Мизоҷоне, ки ботро бастаанд, худкор хориҷ мешаванд. Аввал «Санҷиш ба худам»-ро пахш кунед.", "Сообщение уйдёт с кнопкой «Открыть каталог». Заблокировавшие бота исключаются автоматически. Сначала нажмите «Тест себе».")}</small>
      ${state.bcRes ? `<p class="bcres">${state.bcRes}</p>` : ""}</div>
    <div class="acard form"><h4>🔐 ${A("Иваз кардани парол", "Смена пароля")}</h4>
      <p class="muted">${A("Як парол барои ҳама: даромад ба панели идора, /admin дар бот ва нест кардани ҳамаи молҳо.", "Один пароль для всего: вход в админ-панель, /admin в боте и удаление всех товаров.")}</p>
      <input id="pw_old" type="password" inputmode="numeric" autocomplete="off" placeholder="${A("Пароли ҳозира", "Текущий пароль")}">
      <div class="row2"><input id="pw_new" type="password" inputmode="numeric" autocomplete="new-password" placeholder="${A("Пароли нав", "Новый пароль")}"><input id="pw_new2" type="password" inputmode="numeric" autocomplete="new-password" placeholder="${A("Боз як бор", "Ещё раз")}"></div>
      <button class="btn" data-a="setpin:admin">💾 ${A("Паролро иваз кардан", "Сменить пароль")}</button>
      <small class="hint">${A("Ақаллан 6 рақам ё ҳарф (масалан 6 рақами тасодуфӣ, на 123456). Паролро ба касе нагӯед.", "Минимум 6 символов (например, 6 случайных цифр, не 123456). Никому не сообщайте пароль.")}</small></div>
    <div class="acard danger"><h4>⚠️ ${A("Минтақаи хатарнок", "Опасная зона")}</h4>
      <p class="muted">${A("Ҳамаи молҳо нест карда мешаванд. Барои ин пароли махсус лозим аст.", "Все товары будут удалены. Нужен специальный пароль.")}</p>
      <button class="btn ghost red" data-a="wipe">🗑 ${A("Ҳамаи молҳоро нест кардан", "Удалить все товары")}</button></div>
    ${S.demo ? `<button class="btn ghost" data-a="reset">↺ ${A("Молҳоро ба ҳолати аввал баргардонидан", "Сбросить товары к исходным")}</button>` : ""}`;
  }

  function aedit() {
    const p = state.aedit, isNew = !LN.P.some(x => x.id === p.id);
    const cats_ = cats();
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
          <label class="fl">${A("Категория", "Категория")}<select id="e_cat">${cats_.some(c => c.id === p.cat) ? "" : `<option value="" selected>— ${A("интихоб кунед", "выберите")} —</option>`}${cats_.map(c => `<option value="${c.id}" ${p.cat === c.id ? "selected" : ""}>${esc(L(c.name[enabledG()[0]] || c.name.w || c.name.m))}</option>`).join("")}</select></label></div>
        ${enabledG().length > 1 ? `<div class="fl">${A("Барои кӣ", "Для кого")}<div class="pays"><button class="pay gbtn ${p.gender.includes("w") ? "on" : ""}" data-a="g:w">${window.LN_GI.w} ${A("Занона", "Женская")}</button><button class="pay gbtn ${p.gender.includes("m") ? "on" : ""}" data-a="g:m">${window.LN_GI.m} ${A("Мардона", "Мужская")}</button></div></div>` : ""}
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
    if (cmd === "new") { state.aedit = { id: Math.max(...LN.P.map(p => p.id)) + 1, gender: enabledG().length > 1 ? [state.gender] : ["w", "m"], cat: (cats()[0] || {}).id || "", img: "", price: 0, stock: 10, name: { tg: "", ru: "" }, desc: { tg: "", ru: "" }, colors: ["#1d1915"], sizes: ["S", "M", "L"] }; return LN.go("aedit"); }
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
      const cfg = { deliveryPrice: +$("#s_del").value || 0, freeDeliveryFrom: +$("#s_free").value || 0, phone: $("#s_phone").value.trim(), sellerUsername: $("#s_tg").value.trim().replace(/^@/, ""), whatsapp: $("#s_wa").value.replace(/\D/g, "") };
      saveCfg(cfg);
      return toast(A("Захира шуд ✓", "Сохранено ✓"));
    }
    if (cmd === "savesale") {
      const $ = s => document.querySelector(s), end = new Date($("#s_end").value).getTime();
      if (!end || end <= Date.now()) return toast(A("Вақти анҷоми аксия бояд дар оянда бошад", "Время окончания акции должно быть в будущем"));
      saveCfg({ sale: { ...S.sale, on: $("#s_son").checked, percent: Math.max(0, Math.min(90, +$("#s_sale").value || 0)), end } });
      toast(A("Захира шуд ✓", "Сохранено ✓")); return LN.render();
    }
    if (cmd === "setpin") {
      const v = id => (document.querySelector(id) || {}).value || "", W = x === "wipe";
      const nw = v(W ? "#pw_wnew" : "#pw_new"), nw2 = v(W ? "#pw_wnew2" : "#pw_new2"), old = v(W ? "#pw_wold" : "#pw_old");
      if (!old) return toast(A("Пароли ҳозираро нависед", "Введите текущий пароль"));
      if (nw.length < 6) return toast(A("Пароли нав ақаллан 6 аломат", "Новый пароль минимум 6 символов"));
      if (nw !== nw2) return toast(A("Паролҳои нав мувофиқ нестанд", "Новые пароли не совпадают"));
      if (!W && old !== pin()) return toast(A("Пароли ҳозира нодуруст", "Неверный текущий пароль"));
      if (!DB.on) return toast(A("Барои иваз кардани парол сервер лозим аст", "Для смены пароля нужен сервер"));
      return DB.rpc("admin_set_pin", { p_pin: pin(), p_new: nw, p_kind: W ? "wipe" : "admin", p_old_wipe: W ? old : null }).then(() => {
        if (!W) sessionStorage.setItem("ln_apin", nw);
        if (S.demo) saveCfg({ demo: false }); // haqiqiy parol qo'yildi — namuna parol endi ko'rsatilmaydi
        toast(A("Парол иваз шуд ✓", "Пароль изменён ✓")); LN.render();
      }).catch(e => toast(/wipe/.test(String(e)) ? A("Пароли нест кардани ҳозира нодуруст", "Неверный текущий пароль удаления") : A("Хато, дубора кӯшиш кунед", "Ошибка, попробуйте ещё раз")));
    }
    if (cmd === "padd") {
      const v = id => document.querySelector(id).value.trim();
      const code = v("#pr_code").toUpperCase().replace(/\s+/g, " "), pct = Math.round(+v("#pr_pct")), from = v("#pr_from"), to = v("#pr_to");
      if (!code) return toast(A("Номи кодро нависед", "Введите код"));
      if (!(pct >= 1 && pct <= 90)) return toast(A("Тахфиф аз 1 то 90%", "Скидка от 1 до 90%"));
      if (from && to && to < from) return toast(A("Санаи анҷом пеш аз оғоз аст", "Дата окончания раньше начала"));
      const list = curPromos().filter(p => p.code.toUpperCase() !== code);
      saveCfg({ promos: [...list, { code, pct, from: from || null, to: to || null }] });
      toast(A("Промокод илова шуд ✓", "Промокод добавлен ✓")); return LN.render();
    }
    if (cmd === "pdel") { saveCfg({ promos: curPromos().filter((_, i) => i !== +x) }); return LN.render(); }
    if (cmd === "cedit") return catSheet(x);
    if (cmd === "cup") { const l = cats(); [l[+x - 1], l[+x]] = [l[+x], l[+x - 1]]; saveCfg({ cats: l }); return LN.render(); }
    if (cmd === "cdelc") {
      const c = cats()[+x], n = LN.P.filter(p => !p.deleted && p.cat === c.id).length;
      const m = sheet(`<h3>🗑 ${A("Категорияро нест кардан?", "Удалить категорию?")}</h3>
        <p class="muted">${n ? A(`Дар он ${n} мол ҳаст. Молҳо нест намешаванд, онҳо дар «Ҳама» мемонанд. Баъд категорияи навашонро дар таҳрири мол интихоб кунед.`, `В ней ${n} товаров. Товары не удалятся, они останутся в «Все». Потом выберите им новую категорию в редактировании.`) : A("Дар он мол нест.", "Товаров в ней нет.")}</p>
        <div class="row2"><button class="btn ghost" data-c="no">${A("Не", "Нет")}</button><button class="btn red" data-c="ok">${A("Нест кардан", "Удалить")}</button></div>`);
      m.addEventListener("click", e => { const c2 = e.target.dataset.c; if (!c2) return; m.remove(); if (c2 === "ok") { saveCfg({ cats: cats().filter((_, i) => i !== +x) }); LN.render(); } });
      return;
    }
    if (cmd === "sadd") return storySheet();
    if (cmd === "sdel") { saveCfg({ stories: curStories().filter((_, i) => i !== +x) }); return LN.render(); }
    if (cmd === "bcimgdel") { state.bcText = document.querySelector("#bc").value; state.bcImg = null; return LN.render(); }
    if (cmd === "bc") {
      const text = document.querySelector("#bc").value.trim(); state.bcText = text;
      if (!text) return toast(A("Матни паёмро нависед", "Напишите текст сообщения"));
      if (!DB.on) return toast(A("Барои рассылка сервер лозим аст", "Для рассылки нужен сервер"));
      const run = () => {
        
        const btns = document.querySelectorAll('[data-a^="bc:"]'); btns.forEach(b => b.disabled = true);
        state.bcRes = x === "all" ? `⏳ ${A("Фиристода истодааст... (то 2 дақиқа)", "Отправляется... (до 2 минут)")}` : ""; if (x === "all") LN.render();
        fetch(`${S.supabaseUrl}/functions/v1/bot?shop=${encodeURIComponent(S.shopId)}&bc=1`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: pin(), text, img: state.bcImg || undefined, test: x === "test" }) })
          .then(r => r.json()).then(r => {
            if (r.error === "noseller") state.bcRes = `⚠️ ${A("Аввал ба бот /admin ПАРОЛ нависед, то паёмҳо ба шумо оянд.", "Сначала напишите боту /admin ПАРОЛЬ, чтобы получать сообщения.")}`;
            else if (r.error === "no bot") state.bcRes = `⚠️ ${A("Бот пайваст нашудааст.", "Бот не подключён.")}`;
            else if (r.error) state.bcRes = `⚠️ ${A("Хато", "Ошибка")}: ${esc(r.error)}`;
            else if (x === "test") state.bcRes = r.test === "ok" ? `✅ ${A("Паёми санҷишӣ ба Telegram-и шумо рафт. Нигаред, баъд ба ҳама фиристед.", "Тестовое сообщение пришло вам в Telegram. Проверьте и отправьте всем.")}` : `⚠️ ${A("Нарафт", "Не отправлено")}`;
            else { state.bcRes = `✅ ${A("Фиристода шуд", "Отправлено")}: <b>${r.sent}</b> / ${r.total}${r.blocked ? ` · 🚫 ${A("ботро бастаанд", "заблокировали бота")}: ${r.blocked}` : ""}${r.failed ? ` · ⚠️ ${A("нарафт", "не дошло")}: ${r.failed}` : ""}`; state.bcText = ""; state.bcImg = null; loadSrv(); }
          }).catch(() => { state.bcRes = `⚠️ ${A("Хатои шабака, дубора кӯшиш кунед", "Ошибка сети, попробуйте ещё раз")}`; })
          .finally(() => { LN.render(); });
      };
      if (x === "test") return run();
      const n = (state.srvCust || []).filter(c => !c.blocked).length;
      const m = sheet(`<h3>✈️ ${A("Ба ҳама фиристем?", "Отправить всем?")}</h3><p class="muted">${A(`Паём ба ${n} мизоҷ меравад. Онро баргардонидан мумкин нест.`, `Сообщение уйдёт ${n} клиентам. Отменить нельзя.`)}</p>
        <div class="row2"><button class="btn ghost" data-c="no">${A("Не", "Нет")}</button><button class="btn" data-c="ok">${A("Ҳа, фиристед", "Да, отправить")}</button></div>`);
      m.addEventListener("click", e2 => { const c = e2.target.dataset.c; if (!c) return; m.remove(); if (c === "ok") run(); });
      return;
    }
    if (cmd === "wipe") {
      const m = sheet(`<h3>🗑 ${A("Ҳамаи молҳоро нест кардан?", "Удалить все товары?")}</h3>
        <p class="muted">${A("Ин амалро бекор кардан мумкин нест. Барои тасдиқ пароли панели идораро ворид кунед.", "Это действие нельзя отменить. Для подтверждения введите пароль админ-панели.")}</p>
        <input id="wp" type="password" inputmode="numeric" placeholder="${A("Парол", "Пароль")}" autocomplete="off">
        
        <div class="row2"><button class="btn ghost" id="wc">${A("Бекор", "Отмена")}</button><button class="btn redbg" id="wok">${A("Нест кардан", "Удалить")}</button></div>`);
      m.querySelector("#wc").onclick = () => m.remove();
      m.querySelector("#wok").onclick = () => {
        const inp = m.querySelector("#wp");
        const bad = () => { inp.value = ""; inp.classList.add("shake"); setTimeout(() => inp.classList.remove("shake"), 400); toast(A("Парол нодуруст", "Неверный пароль")); };
        const done = () => { LN.P = []; m.remove(); toast(A("Ҳамаи молҳо нест карда шуданд", "Все товары удалены")); state.atab = "prods"; LN.go("admin"); };
        if (!DB.on) return inp.value === S.adminPin ? done() : bad();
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
    if (v && v.startsWith("gen:")) {
      const g = v.split(":")[1]; let G = enabledG(); G = e.target.checked ? [...new Set([...G, g])] : G.filter(x => x !== g);
      if (!G.length) { e.target.checked = true; return toast(A("Ақаллан як бахш лозим аст", "Нужен хотя бы один раздел")); }
      saveCfg({ genders: ["w", "m"].filter(x => G.includes(x)) }); return LN.render();
    }
    if ("bcfile" in e.target.dataset) {
      const f = e.target.files[0]; e.target.value = ""; if (!f) return; state.bcText = document.querySelector("#bc").value;
      return window.LNMedia.pickImage(f, { out: 1080 }).then(url => { if (!url) return; state.bcImg = url; LN.render(); });
    }
    if (e.target.dataset.bfile) {
      const g = e.target.dataset.bfile, f = e.target.files[0]; e.target.value = ""; if (!f) return;
      return window.LNMedia.pickImage(f, { ar: 2, out: 1200 }).then(url => { if (!url) return; saveCfg({ banners: { ...(S.banners || {}), [g]: url } }); toast(A("Баннер иваз шуд ✓", "Баннер заменён ✓")); LN.render(); });
    }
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
