// ===== Admin panel (namuna). Ma'lumotlar shu qurilmada saqlanadi; backend ulanganda serverga yoziladi =====
(() => {
  const LN = window.LN, S = window.SHOP, C = window.CATEGORIES;
  const { state, store, views, money, toast, sheet } = LN;
  const A = (tg, ru) => state.lang === "tg" ? tg : ru;
  const L = o => o[state.lang] || o.tg;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ST = () => [A("Қабул шуд", "Принят"), A("Омода мешавад", "Собирается"), A("Дар роҳ", "В пути"), A("Расонида шуд", "Доставлен")];
  state.atab = state.atab || "stats";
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
    if (sessionStorage.getItem("ln_admin") === "1") return LN.go("admin");
    const m = sheet(`<h3>🔐 ${A("Воридшавӣ ба панели админ", "Вход в админ-панель")}</h3>
      <input id="pin" type="password" inputmode="numeric" placeholder="${A("Парол", "Пароль")}" autocomplete="off">
      <p class="muted">${A("Намуна барои нишон додан: парол", "Для демонстрации: пароль")} <b>1234</b></p>
      <button class="btn" id="go">${A("Ворид шудан", "Войти")}</button>`);
    const inp = m.querySelector("#pin"); setTimeout(() => inp.focus(), 300);
    const tryIn = () => {
      if (inp.value === S.adminPin) { sessionStorage.setItem("ln_admin", "1"); m.remove(); LN.go("admin"); }
      else { inp.value = ""; inp.classList.add("shake"); setTimeout(() => inp.classList.remove("shake"), 400); toast(A("Парол нодуруст", "Неверный пароль")); }
    };
    m.querySelector("#go").onclick = tryIn;
    inp.onkeydown = e => { if (e.key === "Enter") tryIn(); };
  }

  // ---------- views ----------
  function admin() {
    const tabs = [["stats", "📊", A("Омор", "Статистика")], ["orders", "🧾", A("Фармоишҳо", "Заказы")], ["prods", "👗", A("Молҳо", "Товары")], ["shop", "🏪", A("Мағоза", "Магазин")]];
    const body = { stats, orders, prods, shop }[state.atab]();
    return `
      <div class="ahead"><div><small>${S.name}</small><h2>${A("Панели идора", "Админ-панель")}</h2></div>
        <button class="iconb" data-a="exit">✕</button></div>
      <div class="atabs">${tabs.map(([k, i, l]) => `<button class="${state.atab === k ? "on" : ""}" data-a="tab:${k}"><span>${i}</span>${l}</button>`).join("")}</div>
      ${body}
      <p class="muted center demo">ℹ️ ${A("Намуна: маълумот дар ҳамин дастгоҳ нигоҳ дошта мешавад. Дар версияи пурра ҳама чиз дар сервер ва фармоишҳо ба гурӯҳи Telegram меояд.", "Демо: данные хранятся на этом устройстве. В полной версии всё на сервере, а заказы приходят в Telegram-группу.")}</p>`;
  }

  function stats() {
    const O = state.orders, now = new Date();
    const dayKey = d => new Date(d).toDateString();
    const today = O.filter(o => dayKey(o.time) === now.toDateString());
    const rev = O.reduce((a, o) => a + o.total, 0);
    const days = [...Array(7)].map((_, i) => { const d = new Date(now); d.setDate(d.getDate() - 6 + i); const sum = O.filter(o => dayKey(o.time) === d.toDateString()).reduce((a, o) => a + o.total, 0); return { d, sum }; });
    const max = Math.max(1, ...days.map(x => x.sum));
    const cnt = {}; O.forEach(o => o.items.forEach(i => cnt[i.id] = (cnt[i.id] || 0) + i.qty));
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const low = LN.P.filter(p => !p.deleted && p.stock <= 3);
    const wd = state.lang === "tg" ? ["Яш", "Дш", "Сш", "Чш", "Пш", "Ҷм", "Шб"] : ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
    return `
      <div class="kpis">
        <div class="kpi dark"><small>${A("Имрӯз", "Сегодня")}</small><b>${money(today.reduce((a, o) => a + o.total, 0))}</b><span>${today.length} ${A("фармоиш", "заказов")}</span></div>
        <div class="kpi"><small>${A("Ҳамагӣ", "Всего")}</small><b>${money(rev)}</b><span>${O.length} ${A("фармоиш", "заказов")}</span></div>
        <div class="kpi"><small>${A("Чеки миёна", "Средний чек")}</small><b>${money(O.length ? Math.round(rev / O.length) : 0)}</b></div>
        <div class="kpi ${low.length ? "warn" : ""}"><small>${A("Кам монд", "Мало осталось")}</small><b>${low.length}</b><span>${A("мол", "товаров")}</span></div>
      </div>
      <div class="acard"><h4>${A("Фурӯш дар 7 рӯз", "Продажи за 7 дней")}</h4>
        <div class="bars">${days.map(x => `<div><i style="height:${Math.max(4, x.sum / max * 100)}%"><em>${x.sum ? x.sum : ""}</em></i><small>${wd[x.d.getDay()]}</small></div>`).join("")}</div></div>
      <div class="acard"><h4>🏆 ${A("Беҳтарин молҳо", "Топ товары")}</h4>
        ${top.length ? top.map(([id, n], k) => { const p = LN.byId(+id); return p ? `<div class="arow"><span class="rk">${k + 1}</span><img src="${p.img}" alt=""><div class="f1">${esc(L(p.name))}</div><b>${n} ${A("адад", "шт")}</b></div>` : ""; }).join("") : `<p class="muted">${A("Ҳоло фурӯш нест. Аз рӯи мағоза фармоиш диҳед — ин ҷо пайдо мешавад.", "Продаж пока нет. Оформите заказ в магазине — он появится здесь.")}</p>`}</div>
      ${low.length ? `<div class="acard"><h4>⚠️ ${A("Тамом шуда истодааст", "Заканчивается")}</h4>${low.map(p => `<div class="arow" data-a="edit:${p.id}"><img src="${p.img}" alt=""><div class="f1">${esc(L(p.name))}</div><b class="red">${p.stock} ${A("адад", "шт")}</b></div>`).join("")}</div>` : ""}`;
  }

  function orders() {
    if (!state.orders.length) return `<div class="emptyst">🧾<p>${A("Фармоиш нест", "Заказов нет")}</p></div>`;
    return state.orders.slice().reverse().map(o => {
      const st = LN.orderStatus(o), labels = ST();
      return `<div class="acard ord">
        <div class="oh"><b>№${o.id}</b><span class="badge s${st}">${labels[st]}</span></div>
        <div class="muted">${new Date(o.time).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} · ${esc(window.I18N[state.lang][o.pay] || o.pay)}</div>
        <div class="cust">👤 ${esc(o.name)}<br>📞 <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>📍 ${esc(o.addr)}${o.com ? `<br>💬 ${esc(o.com)}` : ""}</div>
        ${o.items.map(i => { const p = LN.byId(i.id); return p ? `<div class="arow"><img src="${p.img}" alt=""><div class="f1">${esc(L(p.name))}<small class="muted">${i.size} · ×${i.qty}</small></div><b>${money(p.price * i.qty)}</b></div>` : ""; }).join("")}
        <div class="oh tot"><span>${A("Ҳамагӣ", "Итого")}</span><b>${money(o.total)}</b></div>
        <div class="stbtns">${labels.map((l, k) => `<button class="${k === st ? "on" : ""}" data-a="st:${o.id}:${k}">${l}</button>`).join("")}</div>
      </div>`;
    }).join("");
  }

  function prods() {
    const q = (state.aq || "").toLowerCase();
    const list = LN.P.filter(p => !p.deleted && (!q || L(p.name).toLowerCase().includes(q)));
    return `
      <div class="sbar"><input class="search" placeholder="🔍 ${A("Ҷустуҷӯи мол", "Поиск товара")}" value="${esc(state.aq || "")}" data-aq><button class="iconb f add" data-a="new">＋ ${A("Мол", "Товар")}</button></div>
      <p class="muted">${list.length} ${A("мол", "товаров")}</p>
      ${list.map(p => `<div class="acard prow ${p.hidden ? "off" : ""}">
        <img src="${p.img}" alt="" data-a="edit:${p.id}">
        <div class="f1" data-a="edit:${p.id}"><b>${esc(L(p.name))}</b><div class="muted">${money(p.price)}${p.old ? ` · <s>${money(p.old)}</s>` : ""}</div>
          <div class="muted">${p.gender.map(g => window.LN_GI[g]).join("")} ${esc(L(C.find(c => c.id === p.cat).name[p.gender[0]] || { tg: p.cat, ru: p.cat }))}</div></div>
        <div class="stk"><small>${A("Қолдиқ", "Остаток")}</small><div class="qty"><button data-a="stk:${p.id}:-1">−</button><span class="${p.stock <= 3 ? "red" : ""}">${p.stock}</span><button data-a="stk:${p.id}:1">+</button></div>
          <label class="tgl mini2"><input type="checkbox" data-a2="vis:${p.id}" ${p.hidden ? "" : "checked"}><i></i></label></div>
      </div>`).join("")}`;
  }

  function shop() {
    return `<div class="acard form">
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
        <label class="photo"><img id="e_img" src="${p.img || ""}" alt="" ${p.img ? "" : "hidden"}><span>${p.img ? "" : "📷 "}${A("Сурат илова кардан", "Добавить фото")}</span><input type="file" accept="image/*" id="e_file"></label>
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
  const setP = list => { LN.P = list; };
  function readForm() {
    const p = state.aedit, $ = s => document.querySelector(s);
    p.name = { tg: $("#e_ntg").value.trim(), ru: $("#e_nru").value.trim() || $("#e_ntg").value.trim() };
    p.price = +$("#e_price").value || 0; p.old = +$("#e_old").value || undefined; p.stock = +$("#e_stock").value || 0;
    p.cat = $("#e_cat").value; p.sizes = $("#e_sizes").value.split(",").map(s => s.trim()).filter(Boolean);
    p.colors = [...document.querySelectorAll("[data-ci]")].map(i => i.value);
    const d = $("#e_desc").value.trim(); p.desc = { ...p.desc, [state.lang]: d }; if (!p.desc.tg) p.desc.tg = d; if (!p.desc.ru) p.desc.ru = d;
    p.hit = $("#e_hit").checked; p.isNew = $("#e_new").checked;
  }
  function resize(file, cb) {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(img.width, img.height), cv = document.createElement("canvas"); cv.width = cv.height = 640;
      cv.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 640, 640);
      cb(cv.toDataURL("image/jpeg", 0.8)); URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  // ---------- events ----------
  const app = document.getElementById("app");
  app.addEventListener("click", e => {
    const el = e.target.closest("[data-a]"); if (!el) return;
    const [cmd, x, y] = el.dataset.a.split(":");
    if (cmd === "exit") { sessionStorage.removeItem("ln_admin"); return LN.go("settings"); }
    if (cmd === "tab") { state.atab = x; return LN.go("admin"); }
    if (cmd === "st") { const o = state.orders.find(o => o.id === +x); o.status = +y; LN.save(); toast("✓ " + ST()[+y]); return LN.render(); }
    if (cmd === "stk") { const list = LN.P.map(p => p.id === +x ? { ...p, stock: Math.max(0, p.stock + +y) } : p); setP(list); return LN.render(); }
    if (cmd === "new") { state.aedit = { id: Math.max(...LN.P.map(p => p.id)) + 1, gender: ["w"], cat: "daily", img: "", price: 0, stock: 10, name: { tg: "", ru: "" }, desc: { tg: "", ru: "" }, colors: ["#1d1915"], sizes: ["S", "M", "L"] }; return LN.go("aedit"); }
    if (cmd === "edit") { state.aedit = JSON.parse(JSON.stringify(LN.byId(+x))); return LN.go("aedit"); }
    if (cmd === "back") { state.atab = "prods"; return LN.go("admin"); }
    if (cmd === "g") { readForm(); const g = state.aedit.gender; state.aedit.gender = g.includes(x) ? (g.length > 1 ? g.filter(v => v !== x) : g) : [...g, x]; return LN.render(); }
    if (cmd === "cadd") { readForm(); return pickColor(c => { state.aedit.colors.push(c); LN.render(); }); }
    if (cmd === "cset") { readForm(); return pickColor(c => { const p = state.aedit, old = p.colors[+x]; p.colors[+x] = c; if (p.colorImgs && p.colorImgs[old]) { p.colorImgs[c] = p.colorImgs[old]; delete p.colorImgs[old]; } LN.render(); }); }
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
      Object.assign(S, cfg); store.set("shopcfg", cfg); return toast(A("Захира шуд ✓", "Сохранено ✓"));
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
        if (inp.value !== S.wipePin) { inp.value = ""; inp.classList.add("shake"); setTimeout(() => inp.classList.remove("shake"), 400); return toast(A("Парол нодуруст", "Неверный пароль")); }
        setP(LN.P.map(p => ({ ...p, deleted: true, hidden: true }))); m.remove(); toast(A("Ҳамаи молҳо нест карда шуданд", "Все товары удалены")); state.atab = "prods"; LN.go("admin");
      };
      return;
    }
    if (cmd === "reset") { localStorage.removeItem("ln_products"); localStorage.removeItem("ln_shopcfg"); location.reload(); }
  });
  app.addEventListener("change", e => {
    const v = e.target.dataset.a2;
    if (v && v.startsWith("vis:")) { const id = +v.split(":")[1]; setP(LN.P.map(p => p.id === id ? { ...p, hidden: !e.target.checked } : p)); return LN.render(); }
    if (e.target.dataset.cfile && e.target.files[0]) { const c = e.target.dataset.cfile; return resize(e.target.files[0], url => { readForm(); const p = state.aedit; p.colorImgs = { ...(p.colorImgs || {}), [c]: url }; LN.render(); }); }
    if (e.target.id === "e_file" && e.target.files[0]) resize(e.target.files[0], url => { readForm(); state.aedit.img = url; if (state.aedit.gallery) state.aedit.gallery[0] = url; LN.render(); });
  });
  app.addEventListener("input", e => {
    if ("aq" in e.target.dataset) { state.aq = e.target.value; const pos = e.target.selectionStart; LN.render(); const s = document.querySelector("[data-aq]"); s.focus(); s.setSelectionRange(pos, pos); }
  });

  window.LNAdmin = { open };
})();
