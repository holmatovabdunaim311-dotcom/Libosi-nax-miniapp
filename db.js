// ===== Server bilan aloqa (Supabase RPC). Server sozlanmagan bo'lsa hamma narsa jim o'tadi =====
(() => {
  const S = window.SHOP;
  const on = !!(S.supabaseUrl && S.supabaseKey && S.shopId);
  async function rpc(fn, args) {
    if (!on) throw new Error("off");
    const r = await fetch(S.supabaseUrl + "/rest/v1/rpc/" + fn, {
      method: "POST", headers: { apikey: S.supabaseKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_shop: S.shopId, ...args })
    });
    const txt = await r.text();
    if (!r.ok) throw new Error(txt);
    return txt ? JSON.parse(txt) : null;
  }
  const safe = (fn, args) => rpc(fn, args).catch(() => null);
  window.DB = { on, rpc, safe };
})();
