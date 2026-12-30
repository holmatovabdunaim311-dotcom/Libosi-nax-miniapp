// ===== Do'kon sozlamalari (har yangi mijoz uchun faqat shu faylni o'zgartiring) =====
window.SHOP = {
  name: "Libosi Nav",
  slogan: { tg: "Yangi kiyim — yangi kayfiyat", ru: "Новая одежда — новое настроение" },
  currency: { tg: "so'm", ru: "сум" },
  // Buyurtma shu Telegram username'ga yuboriladi (do'kon egasi yoki menejer), @ belgisisiz
  appLink: "",  // mini app havolasi (BotFather /newapp) — ulashish uchun
  sellerUsername: "Suhayb_003",
  phone: "",
  whatsapp: "",             // masalan "992936060547" (bo'sh bo'lsa tugma ko'rinmaydi)
  instagram: "libosi_nav",    // @ belgisisiz (namuna)
  deliveryPrice: 20000,          // shahar ichida yetkazish narxi
  freeDeliveryFrom: 600000,      // shu summadan yuqori bo'lsa yetkazish bepul
  // Aksiya: tugash vaqti (taymer uchun), chegirma foizi
  sale: { percent: 20, hoursLeft: 36 },
  promoCodes: { "YANGI10": 10, "SALOM": 5 },
  payments: ["cash", "alif", "dc", "milli"],
  defaultLang: "tg",
  demo: true,                 // namuna: kirish oynasida parol ko'rsatiladi. Mijoz do'koni uchun false
  adminPin: "1234",           // admin panel paroli (namuna)

  // ---- Server (Supabase, bepul). Bo'sh qoldirilsa ilova serversiz (faqat telefonda) ishlaydi ----
  shopId: "",       // Supabase'dagi do'kon kodi (shops jadvalidagi qator)
  supabaseUrl: "",
  supabaseKey: ""  // ommaviy kalit (maxfiy emas)
};
