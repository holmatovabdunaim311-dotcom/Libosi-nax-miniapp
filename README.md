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
