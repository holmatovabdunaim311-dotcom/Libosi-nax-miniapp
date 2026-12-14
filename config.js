// ===== Do'kon sozlamalari (har yangi mijoz uchun faqat shu faylni o'zgartiring) =====
window.SHOP = {
  name: "Либоси Нав",
  slogan: { tg: "Либоси нав — кайфияти нав", ru: "Новая одежда — новое настроение" },
  currency: { tg: "сом.", ru: "сом." },
  // Buyurtma shu Telegram username'ga yuboriladi (do'kon egasi yoki menejer), @ belgisisiz
  appLink: "https://t.me/libosi_nav_bot/shop",  // mini app havolasi (BotFather /newapp) — ulashish uchun
  sellerUsername: "Suhayb_003",
  phone: "+992 93 606 05 47",
  whatsapp: "79165195413",             // masalan "992936060547" (bo'sh bo'lsa tugma ko'rinmaydi)
  instagram: "libosi_nav",    // @ belgisisiz (namuna)
  deliveryPrice: 15,          // shahar ichida yetkazish narxi
  freeDeliveryFrom: 500,      // shu summadan yuqori bo'lsa yetkazish bepul
  // Aksiya: tugash vaqti (taymer uchun), chegirma foizi
  sale: { percent: 20, hoursLeft: 36 },
  promoCodes: { "NAV10": 10, "SALOM": 5 },
  payments: ["cash", "alif", "dc", "milli"],
  defaultLang: "tg",
  demo: true,                 // namuna: kirish oynasida parol ko'rsatiladi. Mijoz do'koni uchun false
  adminPin: "1234",           // admin panel paroli (namuna)
  wipePin: "4321",            // hamma tovarni o'chirish paroli (alohida)

  // ---- Server (Supabase, bepul). Bo'sh qoldirilsa ilova serversiz (faqat telefonda) ishlaydi ----
  shopId: "libosi-nav",       // Supabase'dagi do'kon kodi (shops jadvalidagi qator)
  supabaseUrl: "https://oskqtdhtzhjyczbemivj.supabase.co",
  supabaseKey: "sb_publishable_c-Pzpy-MgvcMHg-FfzrRYw_WIVHfIrj"  // ommaviy kalit (maxfiy emas)
};
