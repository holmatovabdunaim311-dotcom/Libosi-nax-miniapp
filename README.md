# Либоси Нав — Telegram Mini App (namuna)

Kiyim do'koni uchun Telegram mini app namunasi. Interfeys: tojikcha + ruscha.

## Fayllar
- `config.js` — do'kon nomi, buyurtma boradigan Telegram username, yetkazish narxi, aksiya, promokodlar. **Yangi mijoz uchun faqat shu fayl va tovarlar o'zgaradi.**
- `products.js` — tovarlar va kategoriyalar.
- `i18n.js` — tojik/rus matnlar.
- `app.js`, `style.css`, `index.html` — ilova.
- `img/` — tovar rasmlari.

## Funksiyalar
Katalog va kategoriyalar, qidiruv, aksiya banneri taymer bilan, «Кам монд: N адад», sevimlilar, rang/o'lcham tanlash,
o'lcham yordamchisi (bo'y/vazn), savatcha, promokod (NAV10, SALOM), yetkazish narxi va bepul yetkazish chegarasi,
buyurtma formasi (ism, telefon, manzil, to'lov usuli), buyurtma Telegram'da sotuvchiga, buyurtma holati va tarixi, qayta buyurtma.

## Kelajakdagi qo'shimchalar (kod tayyor joylar)
- `SHOP.orderWebhook` — backend (bot) manzili qo'yilsa, buyurtma to'g'ridan-to'g'ri do'kon guruhiga tushadi.
- Admin panel, statistika, AI admin, ommaviy xabar — alohida yangilanish sifatida.

## BotFather'da ulash
1. Telegram'da @BotFather → `/newbot` → bot nomi va username.
2. `/mybots` → botni tanlang → **Bot Settings → Menu Button → Configure menu button** → havolani yuboring → tugma nomi: `Каталог`.
3. (Ixtiyoriy) `/newapp` → botni tanlang → nom, tavsif, rasm (640x360) → havola → qisqa nom. Shunda `t.me/BOT/qisqanom` havolasi chiqadi.

## Server (Supabase, bepul)
- Loyiha: `libosi-nav` (Supabase, GitHub akkaunt orqali). Sxema: `supabase/schema.sql`.
- Jadvallarga to'g'ridan-to'g'ri kirish yopiq; ilova faqat funksiyalar (RPC) orqali ishlaydi. Admin amallari PIN bilan serverda tekshiriladi.
- Serverda: tovarlar, do'kon sozlamalari, buyurtmalar va holati, mijozlar (Telegram ismi, username, ID, til, tashriflar, ko'rgan tovarlari, savatchasi).
- `config.js` da `supabaseUrl/supabaseKey` bo'sh bo'lsa, ilova serversiz (faqat telefonda) ishlaydi.

## SHABLON: yangi do'kon qo'shish (≈15 daqiqa)
1. Bu repodan nusxa (yangi repo) oching, GitHub Pages'ni yoqing (`gh-pages` branch).
2. Supabase → SQL Editor'da yangi do'kon qatorini qo'shing (bitta Supabase loyihasi bir nechta do'konga yetadi):
   `insert into shops(shop, admin_pin, wipe_pin) values ('mir-odejdy', '7391', '7391');` (bitta parol: ikkalasi bir xil)
   Mijozga uzun, taxmin qilib bo'lmaydigan PIN bering (1234 faqat namuna uchun).
3. `config.js`: `demo: false` (kirish oynasida parol ko'rinmasin), `name`, `slogan`, `sellerUsername`, `phone`, `whatsapp`, `instagram`, `shopId` ('mir-odejdy'), yetkazish, aksiya, promo-kodlar, to'lov turlari.
4. `img/logo.png` va `img/` dagi rasmlar, `products.js` (boshlang'ich tovarlar; keyin mijoz o'zi admin paneldan o'zgartiradi).
5. Do'kon egasi parolni o'zi almashtiradi: admin → Мағоза → «Иваз кардани парол» (SQL: `supabase/pin.sql`).
6. `index.html` dagi `?v=` raqamini oshiring, push qiling, BotFather'da Mini App havolasini bering.

## Telegram bot (Supabase Edge Function `bot`)
- Kod: `supabase/functions/bot/index.ts` (dashboard → Edge Functions, «Verify JWT» O'CHIQ). SQL: `supabase/bot.sql`.
- Token kodda yoki repoda YO'Q: do'kon egasi uni admin panel → Мағоза → «Telegram-бот» maydoniga o'zi qo'yadi (serverda yopiq jadvalda saqlanadi).
- Ulangach avtomatik: webhook, «Каталог» menyu tugmasi, /start salomi, bot tavsifi.
- Sotuvchi botga `/admin <PIN>` yozadi → buyurtmalar shu chatga «Қабул / Рад» va holat tugmalari bilan keladi; mijozga holat xabari boradi.
- Bot avatari: ulash paytida avtomatik (`img/bot_avatar.jpg`, setMyProfilePhoto). /start rasmi: `img/bot_welcome.jpg`.
- Yangi do'kon: yangi bot token + admin panelda ulash. Funksiya bitta, `?shop=<shopId>` bilan ishlaydi.

## Media (v7)
- Rasm va videolar Supabase Storage'dagi `media` bucket'iga yuklanadi (bepul: 1 GB joy, fayl 50 MB gacha). SQL: `supabase/media.sql`.
- Yuklash havolasini `bot` funksiyasi PIN tekshirib beradi (`?sign=1`), kalitlar brauzerga chiqmaydi.
- Rasm: JPG/PNG/WebP/HEIC (HEIC brauzerda JPG'ga aylantiriladi) → qo'lda kesish → 1080×1080 JPG.
- Video: MP4/MOV/WebM, 50 MB gacha. iPhone'dagi HEVC .mov ba'zi Android/Windows'da o'ynamasligi mumkin — MP4 (H.264) tavsiya.
- Buyurtma berilganda serverdagi qoldiq avtomatik kamayadi (place_order).

## O'zbekcha namuna (uz/)
`uz/` — o'zbekcha (lotin) + ruscha, narxlar so'mda, serversiz (ma'lumot telefonda), +992 raqamsiz namuna do'kon.
Havola: https://holmatovabdunaim311-dotcom.github.io/Libosi-nax-miniapp/uz/
Asosiy kod o'zgarsa: `python3 tools/build_uz.py` (tarjimalar `tools/uz_tr.py`, aniq bo'laklar `tools/uz_extra.py`).
