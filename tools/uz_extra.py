# Qo'shimcha almashtirishlar (aniq matn bo'laklari)
EXTRA = {
 "config.js": [
  (r'\n  name: "[^"]*"', '\n  name: "Libosi Nav"'),
  (r'currency: \{ tg: "[^"]*", ru: "[^"]*" \}', 'currency: { tg: "so\'m", ru: "сум" }'),
  (r'phone: "[^"]*"', 'phone: ""'),
  (r'whatsapp: "[^"]*"', 'whatsapp: ""'),
  (r'appLink: "[^"]*"', 'appLink: ""'),
  (r'deliveryPrice: \d+', 'deliveryPrice: 20000'),
  (r'freeDeliveryFrom: \d+', 'freeDeliveryFrom: 600000'),
  (r'shopId: "[^"]*"', 'shopId: ""'),
  (r'supabaseUrl: "[^"]*"', 'supabaseUrl: ""'),
  (r'supabaseKey: "[^"]*"', 'supabaseKey: ""'),
  (r'"NAV10": 10, "SALOM": 5', '"YANGI10": 10, "SALOM": 5'),
 ],
 "app.js": [
  ('${t("delivery")} ${t("free")} ${state.lang === "tg" ? "dan" : "от"} ${money(S.freeDeliveryFrom)}', '${state.lang === "tg" ? `${money(S.freeDeliveryFrom)}dan yetkazish bepul` : `${t("delivery")} ${t("free")} от ${money(S.freeDeliveryFrom)}`}'),
  ('${t("delivery")}: ${t("free")} ${state.lang === "tg" ? "dan" : "от"} ${money(S.freeDeliveryFrom)}', '${state.lang === "tg" ? `${money(S.freeDeliveryFrom)}dan yetkazish bepul` : `${t("delivery")}: ${t("free")} от ${money(S.freeDeliveryFrom)}`}'),
  ('"+992 ..."', '"+998 ..."'),
  ('${t("phone")} +992', '${t("phone")} +998'),
  ("` · то ${to}`", "` · ${to} gacha`"),
  ('data-setlang="tg">Тоҷикӣ<', 'data-setlang="tg">O\'zbekcha<'),
  ("🛍 Фармоиши нав №${id}", "🛍 Yangi buyurtma №${id}"),
  ("💰 Ҳамагӣ: ${T.total} сом.", "💰 Jami: ${T.total} so'm"),
  ("💳 Пардохт:", "💳 To'lov:"),
  ("= ${pp(p) * i.qty} сом.", "= ${pp(p) * i.qty} so'm"),
 ],
 "admin.js": [
  ('["Яш", "Дш", "Сш", "Чш", "Пш", "Ju", "Шб"]', '["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"]'),
  ("` — тахфифи ${pr.pct}% бо коди ${pr.code} 🎁`", "` — ${pr.code} kodi bilan ${pr.pct}% chegirma 🎁`"),
  ("A(`Паём аз номи бот ба ҳамаи мизоҷоне меравад, ки ба бот навиштаанд ё мағозаро кушодаанд: <b>${(state.srvCust || []).filter(c => !c.blocked).length}</b> нафар.`", "A(`Xabar bot nomidan botga yozgan yoki do'konni ochgan barcha mijozlarga boradi: <b>${(state.srvCust || []).filter(c => !c.blocked).length}</b> kishi.`"),
  ("A(`Дар он ${n} мол ҳаст. Молҳо нест намешаванд, онҳо дар «Ҳама» мемонанд. Баъд категорияи навашонро дар таҳрири мол интихоб кунед.`", "A(`Unda ${n} ta tovar bor. Tovarlar o'chmaydi, «Hammasi»da qoladi. Keyin ularga tovar tahririda yangi kategoriya tanlang.`"),
  ("A(`Паём ба ${n} мизоҷ меравад. Онро баргардонидан мумкин нест.`", "A(`Xabar ${n} ta mijozga boradi. Uni qaytarib bo'lmaydi.`"),
 ],
 "i18n.js": [
  ('dc: "Dushanbe City"', 'dc: "Payme"'),
  ('alif: "Alif"', 'alif: "Click"'),
 ],
}
