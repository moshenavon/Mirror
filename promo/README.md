# סרטון הפרומו של Mirror

`mirror-promo.mp4`: סרטון לאורך (1080x1920, ‏60fps, ‏48 שניות) עם פסקול מקורי.

| קובץ | תפקיד |
|---|---|
| `CUES.md` | טבלת התזמונים המשותפת לתמונה ולסאונד |
| `film.js` | הסצנות, הטקסטים והאנימציות |
| `engine.js` | ציר זמן, והרמת אלמנט מהמסך השטוח לתלת־ממד (`lift`) |
| `styles.css`, `index.html` | עיצוב, לפי צבעי המערכת |
| `make_soundtrack.py` | מסנתז את המוזיקה והאפקטים (numpy, scipy) |
| `render.mjs` | מצלם כל פריים ב-Chromium ומרכיב MP4 |

```bash
npm install                                   # lottie-web
python3 promo/make_soundtrack.py /tmp/soundtrack.wav
node promo/render.mjs --audio /tmp/soundtrack.wav --out promo/mirror-promo.mp4
node promo/render.mjs --stills 13,28.5,37 --out /tmp/stills   # בדיקת פריימים בודדים
```

`render.mjs` צריך Playwright עם Chromium, ו-ffmpeg. שמות האנשים והתובנות בסרטון בדויים.

אימוג'י: Noto Emoji Animation של Google, ‏CC BY 4.0.
