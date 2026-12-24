/* eslint-disable @typescript-eslint/no-unused-vars -- shared with film.js as page globals */
/* Every word on screen, per language. index.html?lang=en picks one; Hebrew is the default.
   "*" before a word highlights it. */
const STRINGS = {
  he: {
    dir: "rtl", initials: ["נ", "א", "י", "מ", "ד", "ע"],
    hook: ["עוד 5 דקות", "רטרו.", "מישהו זוכר", "מה קרה?"],
    tag: "הרטרו *כבר *מוכן.",
    titles: ["כותבים.", "מדברים.", "משפרים."],
    learned: "מה למדתי", insight: "בדיקות לפני מיזוג חוסכות תקלות.", send: "שליחה ✨",
    create: "יצירת משימה", task: "בדיקות חובה לכל PR", taskBack: "בדיקות חובה<br>לכל PR",
    end: ["הרטרו הבא שלכם", "מתחיל עכשיו."], cta: "פותחים צוות ומתחילים", google: "כניסה מהירה עם חשבון Google",
  },
  en: {
    dir: "ltr", initials: ["E", "L", "A", "M", "D", "O"],
    hook: ["Retro in", "5 minutes.", "Who remembers", "what happened?"],
    tag: "Your retro *is *ready.",
    titles: ["Write.", "Talk.", "Improve."],
    learned: "What I learned", insight: "Tests before merging prevent outages.", send: "Send ✨",
    create: "Create a task", task: "Tests on every PR", taskBack: "Tests<br>on every PR",
    end: ["Your next retro", "starts now."], cta: "Create your team", google: "Sign in with your Google account",
  },
};
const LANG = new URLSearchParams(location.search).get("lang") ?? "he";
const L = STRINGS[LANG];
document.documentElement.lang = LANG;
/** ?format=square lays the same film out for 1080x1080. */
const SQ = new URLSearchParams(location.search).get("format") === "square";
/** +1 in Hebrew, -1 in left-to-right languages: mirrors sideways motion and positions. */
const D = L.dir === "rtl" ? 1 : -1;
