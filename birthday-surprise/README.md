# Birthday Surprise — سورپرایز تولد زهرا

Designed & Created by **Mohammad Mehdi**

یک تجربه‌ی تعاملی، سینمایی و احساسی برای تولد زهرا — با انیمیشن چشم کاراکتری و قلب ساخته‌شده از حروف و نمادها.

## ساختار پروژه

```
birthday-surprise/
├── index.html
├── css/
│   ├── style.css
│   └── animations.css
├── js/
│   ├── main.js
│   ├── navigation.js
│   ├── ascii-generator.js
│   ├── eye-animation.js
│   ├── heart-animation.js
│   ├── birthday-message.js
│   └── audio.js
├── assets/
│   └── favicon.svg
└── README.md
```

## مراحل تجربه

1. **Welcome** — «این رو محمد مهدی ساخته» + «یه چیز کوچولو برات آماده کردم...» + دکمه «بریم ببینیم؟»
2. **Question** — «دوستم داری؟» با دکمه‌های «آره ❤️» و «نه» (دکمه‌ی نه فراری است!)
3. **Gift** — قلب + «عالیه!» + «این تقدیم به تو ❤️» + «یه سورپرایز از طرف محمد مهدی» + دکمه «ببینیم چی توشه»
4. **Eye Scene** — زوم سینمایی روی چشم کاراکتری: پوست ← چشم ← عنبیه ← مردمک ← نقطه قرمز ← تشکیل قلب
5. **Message** — قلب به بالا می‌رود و پیام تولد تایپ می‌شود:
   - «تولدتتت مبارککک زهراا ❤️»
   - «ایشالا بمونیم براممم»

## نحوه‌ی اجرا

هیچ build یا نصبی لازم نیست. کافی است فایل `index.html` را در مرورگر باز کنید، یا از یک سرور محلی ساده استفاده کنید:

```bash
cd birthday-surprise
python -m http.server 8080
# then open http://localhost:8080
```

یا با Node:

```bash
npx serve birthday-surprise
```

## انتشار (Deploy)

این پروژه یک سایت استاتیک است و روی هر یک از این پلتفرم‌ها بدون تنظیمات خاصی کار می‌کند:

- **Vercel** — پوشه را import کنید (Framework Preset: Other). Output Directory: `.`
- **Netlify** — پوشه را drag & drop کنید یا به Git وصل کنید. Publish directory: `.`
- **GitHub Pages** — فایل‌ها را در branch `main` پوش کنید و از Settings → Pages فعال کنید.

## موسیقی پس‌زمینه

فعلاً هیچ فایل صوتی‌ای بارگذاری نشده و پلیر مخفی است. ساختار آماده است؛ برای فعال‌سازی، کافی است در `js/main.js` (بعد از `BS.Audio.init()`) این خط را اضافه کنید:

```js
BS.Audio.configure('assets/audio/music.mp3');
```

و فایل MP3 را در `assets/audio/music.mp3` قرار دهید. پلیر با کنترل پخش/توقف و ولوم به‌صورت خودکار نمایش داده می‌شود.

## نکات فنی

- **بدون وابستگی npm** — فقط GSAP از CDN.
- **Mobile-first** — بهینه برای موبایل (Android/iOS) و دسکتاپ.
- **Canvas کاراکتری** — تصاویر چشم و قلب از هزاران کاراکتر رنگی Monospace ساخته می‌شوند (نه عکس).
- **کیفیت تطبیقی** — در صورت افت FPS، تراکم کاراکترها به‌صورت هوشمند کم می‌شود.
- **مدیریت مراحل** — ترتیب مراحل توسط `navigation.js` قفل است و با کلیک تصادفی به هم نمی‌ریزد.
- **RTL و فارسی** — با فونت Vazirmatn.
