// ===== Rasm/video: HEIC → JPG, qo'lda kesish oynasi, serverga (Supabase Storage) yuklash =====
(() => {
  const S = window.SHOP, DB = window.DB;
  const lang = () => (window.LN && window.LN.state.lang) || "tg";
  const A = (tg, ru) => lang() === "tg" ? tg : ru;
  const toast = m => window.LN && window.LN.toast(m);
  const pin = () => sessionStorage.getItem("ln_apin") || "";
  const FN = () => S.supabaseUrl + "/functions/v1/bot?shop=" + encodeURIComponent(S.shopId) + "&sign=1";

  // --- yuklash jarayoni ko'rsatkichi ---
  let busyEl;
  function busy(on, text) {
    if (on) { if (!busyEl) { busyEl = document.createElement("div"); busyEl.className = "mbusy"; document.body.appendChild(busyEl); } busyEl.innerHTML = `<div><i></i><span>${text || ""}</span></div>`; }
    else if (busyEl) { busyEl.remove(); busyEl = null; }
  }

  // --- HEIC (iPhone formati) → JPG ---
  const isHeic = f => /image\/hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name || "");
  let heicLib;
  function loadHeic() {
    if (window.heic2any) return Promise.resolve();
    return heicLib || (heicLib = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); }));
  }
  async function toDecodable(file) {
    if (!isHeic(file)) return file;
    busy(true, A("HEIC ба JPG табдил мешавад...", "Конвертация HEIC в JPG..."));
    try { await loadHeic(); const b = await window.heic2any({ blob: file, toType: "image/jpeg", quality: 0.9 }); return Array.isArray(b) ? b[0] : b; }
    finally { busy(false); }
  }
  function loadImg(blob) {
    return new Promise((ok, no) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => ok(im); im.onerror = () => { URL.revokeObjectURL(u); no(new Error("decode")); }; im.src = u; });
  }

  // --- Kesish oynasi: surish (barmoq/sichqoncha), kattalashtirish (slayder, g'ildirak, ikki barmoq) ---
  function cropper(img, out = 1080, ar = 1) {
    return new Promise(resolve => {
      const m = document.createElement("div"); m.className = "crop";
      m.innerHTML = `<div class="crop-in"><h3>✂️ ${A("Ҷои лозимиро интихоб кунед", "Выберите нужную часть")}</h3>
        <div class="crop-f"><img draggable="false" alt=""></div>
        <p class="muted">${A("Суратро кашед ва бо слайдер калон кунед", "Двигайте фото и увеличивайте ползунком")}</p>
        <input type="range" min="1" max="4" step="0.01" value="1">
        <div class="row2"><button class="btn ghost" data-c="no">${A("Бекор", "Отмена")}</button><button class="btn" data-c="ok">✓ ${A("Тайёр", "Готово")}</button></div></div>`;
      document.body.appendChild(m);
      const fr = m.querySelector(".crop-f"), im = m.querySelector("img"), rg = m.querySelector("input");
      im.src = img.src; fr.style.aspectRatio = String(ar);
      const F = () => fr.clientWidth, FH = () => fr.clientWidth / ar;
      const base = () => Math.max(F() / img.width, FH() / img.height); // "cover" masshtabi
      let z = 1, x = 0, y = 0;
      const clamp = () => { const s = base() * z, w = img.width * s, h = img.height * s; x = Math.min(0, Math.max(F() - w, x)); y = Math.min(0, Math.max(FH() - h, y)); };
      const draw = () => { clamp(); const s = base() * z; im.style.width = img.width * s + "px"; im.style.height = img.height * s + "px"; im.style.transform = `translate(${x}px,${y}px)`; };
      const zoomTo = (nz, cx = F() / 2, cy = FH() / 2) => { nz = Math.min(4, Math.max(1, nz)); const k = nz / z; x = cx - (cx - x) * k; y = cy - (cy - y) * k; z = nz; rg.value = z; draw(); };
      requestAnimationFrame(() => { const s = base(); x = (F() - img.width * s) / 2; y = (FH() - img.height * s) / 2; draw(); });
      const pts = new Map(); let pinch0 = 0, z0 = 1;
      fr.addEventListener("pointerdown", e => { fr.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = z; } });
      fr.addEventListener("pointermove", e => {
        if (!pts.has(e.pointerId)) return; const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 1) { x += e.clientX - prev[0]; y += e.clientY - prev[1]; draw(); }
        else if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()], r = fr.getBoundingClientRect(); zoomTo(z0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch0, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); }
      });
      const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0; };
      fr.addEventListener("pointerup", up); fr.addEventListener("pointercancel", up);
      fr.addEventListener("wheel", e => { e.preventDefault(); const r = fr.getBoundingClientRect(); zoomTo(z * (e.deltaY < 0 ? 1.08 : 0.92), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
      rg.oninput = () => zoomTo(+rg.value);
      m.addEventListener("click", e => {
        const c = e.target.dataset.c; if (!c) return;
        if (c === "no") { m.remove(); return resolve(null); }
        const s = base() * z, cv = document.createElement("canvas"); cv.width = out; cv.height = Math.round(out / ar);
        const sx = -x / s, sy = -y / s, sw = F() / s, sh = FH() / s;
        cv.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
        cv.toBlob(b => { m.remove(); resolve(b); }, "image/jpeg", 0.85);
      });
    });
  }

  // --- Serverga yuklash (yoki serversiz rejimda data-URL) ---
  async function upload(blob, ext) {
    if (!DB.on) {
      if (!/^image/.test(blob.type)) throw new Error("noserver");
      return await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
    }
    const s = await fetch(FN(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: pin(), ext }) }).then(r => r.json());
    if (!s.upload) throw new Error(s.error || "sign");
    const r = await fetch(s.upload, { method: "PUT", headers: { "Content-Type": s.type, "x-upsert": "false" }, body: blob });
    if (!r.ok) throw new Error("upload " + r.status);
    return s.public;
  }

  // Rasm: tanlash → (HEIC) → kesish → yuklash → URL
  async function pickImage(file, opt = {}) {
    let img;
    try { img = await loadImg(await toDecodable(file)); }
    catch (e) { toast(A("Ин суратро кушода нашуд. JPG ё PNG интихоб кунед.", "Не удалось открыть фото. Выберите JPG или PNG.")); return null; }
    const blob = await cropper(img, opt.out || 1080, opt.ar || 1); if (!blob) return null;
    busy(true, A("Сурат бор мешавад...", "Загрузка фото..."));
    try { return await upload(blob, "jpg"); }
    catch (e) { toast(A("Хатои боркунӣ, дубора кӯшиш кунед", "Ошибка загрузки, попробуйте ещё раз")); return null; }
    finally { busy(false); }
  }

  // Video: MP4/WebM/MOV, 50 MB gacha (bepul server cheklovi)
  async function pickVideo(file) {
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const okExt = { mp4: "mp4", m4v: "mp4", webm: "webm", mov: "mov" }[ext] || ({ "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" }[file.type]);
    if (!okExt) { toast(A("Формат: MP4, MOV ё WebM", "Формат: MP4, MOV или WebM")); return null; }
    if (file.size > 50 * 1024 * 1024) { toast(A("Видео аз 50 МБ калон аст. Кӯтоҳтар ё сифаташро пасттар кунед.", "Видео больше 50 МБ. Сократите или уменьшите качество.")); return null; }
    if (!DB.on) { toast(A("Барои видео сервер лозим аст", "Для видео нужен сервер")); return null; }
    busy(true, A("Видео бор мешавад...", "Загрузка видео...") + ` (${Math.round(file.size / 1048576)} MB)`);
    try { return await upload(file, okExt); }
    catch (e) { toast(A("Хатои боркунӣ, дубора кӯшиш кунед", "Ошибка загрузки, попробуйте ещё раз")); return null; }
    finally { busy(false); }
  }

  window.LNMedia = { pickImage, pickVideo };
})();
