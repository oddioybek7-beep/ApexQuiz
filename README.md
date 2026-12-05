<p align="center">
  <a href="https://github.com/oddioybek7-beep/ApexQuiz"><img src=".github/banner.svg" width="100%" alt="ApexQuiz" /></a>
</p>

<p align="center">
  <a href="https://github.com/oddioybek7-beep/ApexQuiz"><img src=".github/preview.svg" width="100%" alt="Ko'rinish" /></a>
</p>

# ApexQuiz

Kahoot uslubidagi viktorina ilovasi (Windows, Electron). Ustoz kompyuterda o'yin boshlaydi, o'quvchilar
telefon kamerasi bilan QR kodni skanerlab, nik va avatar tanlab qo'shiladi.

**GitHub:** https://github.com/oddioybek7-beep/ApexQuiz

## Imkoniyatlar

- **O'yin:** QR kod orqali qo'shilish, 768 xil SVG avatar, 1–150 ishtirokchi, taymer (o'chirish yoki sozlash),
  birinchi to'g'ri javobga 1000 ball, avtomatik reyting va keyingi savol, g'oliblar shohsupasi.
- **Kutubxona:** 129 ta mavzu, 6 800+ savol — Bog'cha, Boshlang'ich, Geografiya, Kimyo, Tadbirkorlik, Universitet
  (fakultetlar). Savollar tasodifiy tanlanadi va takrorlanmaydi.
- **Ustoz paneli:** o'z testlarini yaratish va tahrirlash (avtomatik saqlash).
- **Server:** har bir kompyuterda o'z serveri; agent uni ilova ochilganda ishga tushiradi va nazorat qiladi.

## Ishga tushirish

```bash
git clone https://github.com/oddioybek7-beep/ApexQuiz.git
cd ApexQuiz
npm install
npm start
```

ZIP paket yasash: `npx electron-builder --win zip --x64`

## Xavfsizlik

- Server faqat `127.0.0.1` da tinglaydi; internetga Cloudflare tunnel orqali chiqadi (port ochilmaydi).
- Node Permission Model: server faqat o'z papkasini o'qiy/yoza oladi, cmd/shell va `eval` taqiqlangan.
- Boshqaruv API har ishga tushishda yangi 256-bit kalit bilan himoyalangan.
- QR kod ichida taxmin qilib bo'lmaydigan maxfiy kod; hujum aniqlansa himoya rejimi.

## Ma'lumot manbalari

- Geografiya va kimyo: [Wikidata](https://www.wikidata.org) (CC0) — `tools/wikidata.js`, `tools/build-banks.js`
- Bayroqlar: [flag-icons](https://github.com/lipis/flag-icons) (MIT)
- Matematika, fizika, iqtisodiyot masalalari: formula bo'yicha yaratiladi (`src/university.js`)

## Tuzilma

| Yo'l | Vazifasi |
|---|---|
| `main.js`, `preload.js` | Electron: oyna, server va tunnel boshqaruvi |
| `server/server.js` | O'yin serveri (tashqi kutubxonalarsiz) |
| `server/player.html` | O'quvchi telefonidagi sahifa |
| `src/` | Ilova interfeysi, kutubxona, avatarlar, bayroqlar |
| `tools/` | Wikidata'dan ma'lumot yuklash skriptlari |
