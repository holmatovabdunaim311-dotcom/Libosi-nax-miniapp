// Telegram bot (Supabase Edge Function "bot", JWT tekshiruvi o'chiq).
// Token kodda YO'Q: u shops jadvalida (admin panel orqali kiritiladi). Bitta funksiya bir nechta do'konga xizmat qiladi: ?shop=<shopId>
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (() => { try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); return j.default || Object.values(j)[0]; } catch { return ""; } })() as string;
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
async function q(path: string, init: RequestInit = {}) {
  const r = await fetch(SB + "/rest/v1/" + path, { ...init, headers: { ...H, Prefer: "return=representation", ...(init.headers || {}) } });
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const ST = ["Қабул шуд ✅", "Омода мешавад 📦", "Дар роҳ 🚚", "Расонида шуд 🎉"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const ok = (b: unknown = { ok: true }, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", ...CORS } });
const EXT: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = new URL(req.url), shopId = url.searchParams.get("shop") || "";
  if (url.searchParams.has("diag")) return ok({ env: Object.keys(Deno.env.toObject()).filter(k => k.startsWith("SUPABASE")), key: !!KEY });
  const rows = await q(`shops?shop=eq.${encodeURIComponent(shopId)}&select=*`);
  const shop = rows && rows[0];
  if (!shop) return ok({ error: "no shop" }, 404);

  // ---- admin: rasm/video yuklash uchun bir martalik havola (PIN bilan) ----
  if (url.searchParams.has("sign")) {
    const b = await req.json().catch(() => ({}));
    if (!b.pin || b.pin !== shop.admin_pin) { await new Promise(r => setTimeout(r, 1500)); return ok({ error: "pin" }, 403); }
    const ext = String(b.ext || "").toLowerCase();
    if (!EXT[ext]) return ok({ error: "type" }, 400);
    const path = `${shopId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const r = await fetch(`${SB}/storage/v1/object/upload/sign/media/${path}`, { method: "POST", headers: H, body: "{}" });
    const j = await r.json();
    if (!j.url) return ok({ error: "sign", detail: j }, 500);
    return ok({ upload: `${SB}/storage/v1${j.url}`, public: `${SB}/storage/v1/object/public/media/${path}`, type: EXT[ext] });
  }
  if (!shop.bot_token) return ok({ error: "no bot" }, 404);
  const tg = async (method: string, params: unknown) => {
    const r = await fetch(`https://api.telegram.org/bot${shop.bot_token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(params) });
    return r.json();
  };
  const name = shop.shop_name || "Мағоза";
  const appBtn = (text = "🛍 Каталогро кушодан") => ({ inline_keyboard: [[{ text, web_app: { url: shop.app_url } }]] });
  const sellerKb = (id: string, st: number | null) => st == null
    ? { inline_keyboard: [[{ text: "✅ Қабул", callback_data: `st:${id}:0` }, { text: "❌ Рад", callback_data: `st:${id}:-1` }]] }
    : st < 0 || st >= 3 ? { inline_keyboard: [] }
    : { inline_keyboard: [[1, 2, 3].filter(n => n > st).map(n => ({ text: ST[n], callback_data: `st:${id}:${n}` }))] };
  const body = await req.json().catch(() => ({}));

  // ---- admin: hamma mijozlarga xabar (rassilka). Telegram limiti ~25 xabar/s, bloklaganlar belgilanadi ----
  if (url.searchParams.has("bc")) {
    if (!body.pin || body.pin !== shop.admin_pin) { await new Promise(r => setTimeout(r, 1500)); return ok({ error: "pin" }, 403); }
    const text = String(body.text || "").trim().slice(0, body.img ? 1000 : 3800);
    if (!text) return ok({ error: "empty" }, 400);
    const send = async (chat_id: number) => {
      for (let i = 0; i < 3; i++) {
        const params = { chat_id, reply_markup: appBtn("🛍 Каталогро кушодан") };
        const r = body.img ? await tg("sendPhoto", { ...params, photo: body.img, caption: text }) : await tg("sendMessage", { ...params, text });
        if (r.ok) return "ok";
        if (r.error_code === 429) { await new Promise(res => setTimeout(res, ((r.parameters?.retry_after || 1) + 0.5) * 1000)); continue; }
        if (r.error_code === 403 || /chat not found|deactivated/i.test(r.description || "")) return "blocked";
        return "fail";
      }
      return "fail";
    };
    if (body.test) {
      if (!shop.seller_chat) return ok({ error: "noseller" }, 400);
      return ok({ test: await send(shop.seller_chat) });
    }
    const list: { tg_id: number }[] = (await q(`customers?shop=eq.${encodeURIComponent(shopId)}&blocked=not.is.true&select=tg_id`)) || [];
    const res = { total: list.length, sent: 0, blocked: 0, failed: 0 }, t0 = Date.now(), gone: number[] = [];
    for (const c of list) {
      if (Date.now() - t0 > 130000) { res.failed += list.length - (res.sent + res.blocked + res.failed); break; } // funksiya vaqti chegarasi
      const r = await send(c.tg_id);
      if (r === "ok") res.sent++; else if (r === "blocked") { res.blocked++; gone.push(c.tg_id); } else res.failed++;
      await new Promise(res2 => setTimeout(res2, 45));
    }
    if (gone.length) await q(`customers?shop=eq.${encodeURIComponent(shopId)}&tg_id=in.(${gone.join(",")})`, { method: "PATCH", body: JSON.stringify({ blocked: true }) });
    await q("kv", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ shop: shopId, key: "_lastbc", value: { ...res, at: new Date().toISOString() } }) });
    return ok(res);
  }

  // ---- bazadan (trigger) yoki admin paneldan kelgan so'rovlar ----
  if (req.headers.get("x-hook") === shop.hook_secret) {
    if (body.type === "setup") {
      const fn = `${SB}/functions/v1/bot?shop=${encodeURIComponent(shopId)}`;
      const me = await tg("getMe", {});
      await tg("setWebhook", { url: fn, secret_token: shop.hook_secret, allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
      await tg("setChatMenuButton", { menu_button: { type: "web_app", text: "Каталог", web_app: { url: shop.app_url } } });
      await tg("setMyCommands", { commands: [{ command: "start", description: "Оғоз / Начать" }] });
      await tg("setMyDescription", { description: `🛍 ${name} — мағозаи либос дар Telegram\n\n👗 Коллексияҳои нав ҳар ҳафта\n📏 Андоза ва ранги дилхоҳ\n🚚 Расонидан ба хона\n🎁 Аксияҳо ва промокодҳо\n\n«Оғоз»-ро пахш кунед ва каталогро кушоед 👇` });
      await tg("setMyShortDescription", { short_description: `${name} — либосҳои нав бо фармоиш дар Telegram. Каталог: тугмаи «Каталог» 👇` });
      // Bot avatari (Bot API setMyProfilePhoto): logotip mini app saytidan olinadi
      let photo: unknown = null;
      try {
        const img = await fetch(new URL("img/bot_avatar.jpg", shop.app_url).href);
        if (img.ok) {
          const fd = new FormData();
          fd.append("photo", JSON.stringify({ type: "static", photo: "attach://ava" }));
          fd.append("ava", new Blob([await img.arrayBuffer()], { type: "image/jpeg" }), "avatar.jpg");
          photo = await (await fetch(`https://api.telegram.org/bot${shop.bot_token}/setMyProfilePhoto`, { method: "POST", body: fd })).json();
        }
      } catch (e) { photo = { error: String(e) }; }
      await q("kv", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ shop: shopId, key: "_botinfo", value: me.ok ? { username: me.result.username, name: me.result.first_name, photo } : { error: me.description } }) });
      return ok({ me, photo });
    }
    const o = (await q(`orders?id=eq.${encodeURIComponent(body.id)}&shop=eq.${encodeURIComponent(shopId)}&select=*`))?.[0];
    if (!o) return ok({ ok: false });
    const st = o.status == null ? null : +o.status;
    if (body.type === "order") {
      if (shop.seller_chat) {
        const c = o.tg_id ? (await q(`customers?shop=eq.${encodeURIComponent(shopId)}&tg_id=eq.${o.tg_id}&select=username`))?.[0] : null;
        const who = c?.username ? `\n✈️ @${c.username}` : o.tg_id ? `\n✈️ tg://user?id=${o.tg_id}` : "";
        await tg("sendMessage", { chat_id: shop.seller_chat, text: (o.data.text || `🛍 Фармоиши №${o.id}`) + who, reply_markup: sellerKb(o.id, null) });
      }
      if (o.tg_id) await tg("sendMessage", { chat_id: o.tg_id, text: `🛍 Фармоиши №${o.id} ба ${name} фиристода шуд.\nФурӯшанда ба зудӣ тасдиқ мекунад, ҳолатро ин ҷо мебинед.`, reply_markup: appBtn("📦 Фармоишҳои ман") });
    }
    if (body.type === "status" && o.tg_id && st != null) {
      const t = st < 0 ? `😔 Фармоиши №${o.id} рад шуд. Барои маълумот ба фурӯшанда нависед.` : `Фармоиши №${o.id}: ${ST[st]}`;
      await tg("sendMessage", { chat_id: o.tg_id, text: t });
    }
    return ok();
  }

  // ---- Telegram webhook ----
  if (req.headers.get("x-telegram-bot-api-secret-token") !== shop.hook_secret) return new Response("forbidden", { status: 403 });
  const m = body.message, cb = body.callback_query;
  if (m && typeof m.text === "string") {
    const text = m.text.trim();
    if (text.startsWith("/admin")) {
      const pin = text.split(/\s+/)[1] || "";
      await tg("deleteMessage", { chat_id: m.chat.id, message_id: m.message_id });
      if (pin && pin === shop.admin_pin) {
        await q(`shops?shop=eq.${encodeURIComponent(shopId)}`, { method: "PATCH", body: JSON.stringify({ seller_chat: m.chat.id }) });
        await tg("sendMessage", { chat_id: m.chat.id, text: "✅ Тайёр! Акнун ҳамаи фармоишҳо ба ин чат меоянд." });
      } else await tg("sendMessage", { chat_id: m.chat.id, text: "❌ Пароли нодуруст." });
    } else {
      const first = m.from?.first_name || "";
      // botga yozgan har kim rassilka ro'yxatiga tushadi (qayta yozsa blok olib tashlanadi)
      if (m.chat?.type === "private") await q("customers?on_conflict=shop,tg_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ shop: shopId, tg_id: m.from.id, name: [m.from.first_name, m.from.last_name].filter(Boolean).join(" ").slice(0, 80), username: m.from.username || null, blocked: false }) });
      const caption = `Салом${first ? ", " + first : ""}! 👋\nХуш омадед ба <b>${name}</b>.\n\n👗 Либосҳои нав, андоза ва рангҳо\n🚚 Расонидан ба хона\n🎁 Аксияҳо ва промокодҳо\n\nКаталогро кушоед ва фармоиш диҳед 👇`;
      const kb = { inline_keyboard: [
        [{ text: "🛍 Каталогро кушодан", web_app: { url: shop.app_url } }],
        [{ text: "📦 Фармоишҳои ман", web_app: { url: shop.app_url.split("#")[0] + "#orders" } }, { text: "📞 Тамос", callback_data: "contact" }]] };
      const r = await tg("sendPhoto", { chat_id: m.chat.id, photo: new URL("img/bot_welcome.jpg", shop.app_url).href, caption, parse_mode: "HTML", reply_markup: kb });
      if (!r.ok) await tg("sendMessage", { chat_id: m.chat.id, text: caption, parse_mode: "HTML", reply_markup: kb });
    }
  }
  if (cb && cb.data === "contact") {
    const cfg = (await q(`kv?shop=eq.${encodeURIComponent(shopId)}&key=eq.shopcfg&select=value`))?.[0]?.value || {};
    const rows: unknown[][] = [];
    if (cfg.sellerUsername) rows.push([{ text: "✈️ Ба фурӯшанда навиштан", url: `https://t.me/${cfg.sellerUsername}` }]);
    if (cfg.whatsapp) rows.push([{ text: "💬 WhatsApp", url: `https://wa.me/${cfg.whatsapp}` }]);
    if (cfg.instagram) rows.push([{ text: "📸 Instagram", url: `https://instagram.com/${cfg.instagram}` }]);
    await tg("answerCallbackQuery", { callback_query_id: cb.id });
    await tg("sendMessage", { chat_id: cb.message.chat.id, text: `📞 ${name}${cfg.phone ? `\nТелефон: ${cfg.phone}` : ""}\n\nСаволҳо доред? Ба мо нависед, зуд ҷавоб медиҳем.`, reply_markup: { inline_keyboard: rows } });
    return ok();
  }
  if (cb && typeof cb.data === "string" && cb.data.startsWith("st:")) {
    if (cb.message?.chat?.id !== shop.seller_chat) { await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "⛔" }); return ok(); }
    const [, id, n] = cb.data.split(":");
    await q(`orders?id=eq.${encodeURIComponent(id)}&shop=eq.${encodeURIComponent(shopId)}`, { method: "PATCH", body: JSON.stringify({ status: n }) });
    const st = +n;
    await tg("editMessageText", { chat_id: cb.message.chat.id, message_id: cb.message.message_id,
      text: cb.message.text.replace(/\n\n— Ҳолат:.*$/s, "") + `\n\n— Ҳолат: ${st < 0 ? "Рад шуд ❌" : ST[st]}`, reply_markup: sellerKb(id, st) });
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: st < 0 ? "Рад шуд" : ST[st] });
  }
  return ok();
});
