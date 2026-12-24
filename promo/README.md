# סרטון הפרומו של Mirror

**הגרסה הנוכחית (v2):** 40 שניות, דבר אחד על המסך בכל רגע, וכמעט בלי מלל.

| | עברית | אנגלית |
|---|---|---|
| לאורך, 1080x1920 | `mirror-promo-v2.mp4` | `mirror-promo-v2-en.mp4` |
| ריבוע, 1080x1080 | `mirror-promo-v2-square.mp4` | `mirror-promo-v2-square-en.mp4` |

הגרסה הראשונה (48 שניות) נבנתה מהקוד בקומיט `9320606`: אותם שמות בלי `v2`.

| קובץ | תפקיד |
|---|---|
| `CUES.md` | טבלת התזמונים המשותפת לתמונה ולסאונד |
| `strings.js` | כל הטקסטים, בעברית ובאנגלית |
| `film.js` | הסצנות והאנימציות |
| `engine.js` | ציר זמן, והרמת אלמנט מהמסך השטוח לתלת־ממד (`lift`) |
| `styles.css`, `index.html` | עיצוב, לפי צבעי המערכת |
| `make_soundtrack.py` | מסנתז את המוזיקה והאפקטים (numpy, scipy) |
| `render.mjs` | מצלם כל פריים ב-Chromium ומרכיב MP4 |

```bash
npm install                                   # lottie-web
python3 promo/make_soundtrack.py /tmp/soundtrack.wav
node promo/render.mjs --audio /tmp/soundtrack.wav --out promo/mirror-promo-v2.mp4
# אפשר להוסיף ‎--lang en, ‎--format square, או את שניהם
node promo/render.mjs --stills 13,28.5,37 --out /tmp/stills   # בדיקת פריימים בודדים
```

`render.mjs` צריך Playwright עם Chromium, ו-ffmpeg. שמות האנשים והתובנות בסרטון בדויים.

אימוג'י: Noto Emoji Animation של Google, ‏CC BY 4.0.
