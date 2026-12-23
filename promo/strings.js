/* eslint-disable @typescript-eslint/no-unused-vars -- shared with film.js as page globals */
/* Every word on screen, per language. index.html?lang=en picks one; Hebrew is the default.
   In captions: "|" breaks the line, "*" before a word highlights it. */
const STRINGS = {
  he: {
    dir: "rtl",
    names: ["נועה", "איתי", "יובל", "מאיה", "דנה", "עומר"], anonymous: "אנונימי",
    fields: ["ממה אני שמח", "ממה הייתי עצוב", "מה למדתי", "דבר שצריך להימנע ממנו"],
    insight: "כשכותבים בדיקות לפני המיזוג, הדיפלוי עובר חלק.",
    notes: ["השקנו את הפיצ'ר בזמן!", "ה-PR שלי חיכה שלושה ימים", "דיפלוי ביום חמישי בערב", "הקאש החדש חסך לנו שעות", "פגישה ארוכה, אפס החלטות", "פיצ'ר פלאג עדיף על ענף ארוך", "לדלג על קוד ריוויו כשלחוץ"],
    hook: [["עוד 5 דקות", "רטרו."], "מישהו זוכר<br>מה קרה <span class=\"hl\">בספרינט?</span>", ["הרגעים החשובים", "כבר נשכחו."]],
    notif: ["רטרו ספרינט", "מתחיל בעוד 5 דקות"],
    tag: ["הצוות כותב תובנות", "לאורך הספרינט,", "והרטרו *כבר *מוכן."],
    write: ["כותבים *ברגע|*שזה *קורה", "כמה שניות, ישר מהטלפון"],
    anon: ["גם *בלי *שם.", "אפשר לשלוח בעילום שם מלא"],
    collect: ["*הכול *נאסף|במקום אחד", "מכל הצוות, לאורך כל הספרינט"],
    ready: ["הרטרו *כבר *מוכן", "הכול מסודר לפי נושאים, עם שם ותמונה"],
    together: "עוברים *יחד,|תובנה אחרי תובנה",
    improve: ["מצאתם מה לשפר?", "לחיצה אחת, והתובנה הופכת למשימה"],
    tasksCap: "והתובנות הופכות|*למשימות", doneCap: "ומה שסוכם|*באמת *קורה.",
    team: "צוות פלטפורמה", hey: "היי נועה 👋 <b>מה בא לך לשתף?</b>",
    nav: ["דיווח", "הישגים", "תובנות", "משימות", "הגדרות"],
    sendAnon: "שליחה אנונימית", cancel: "ביטול", send: "שליחה ✨", sent: "נשלח באנונימיות, תודה!",
    day: (n) => `יום ${n} מתוך 14`,
    summary: "סיכום", total: (n) => `שבועיים אחרונים · ${n} דיווחים`, start: "התחלת רטרו",
    quote: "השקנו את הפיצ'ר בזמן, בלי אף תקלה!", create: "יצירת Action Item", prev: "→ הקודם", next: "המשך ←",
    newTask: "להוסיף בדיקות חובה לכל PR", newTaskBack: "להוסיף בדיקות חובה<br>לכל PR",
    tasks: "המשימות שלנו", otherTasks: ["לקבוע שעה יומית לקוד ריוויו", "בלי דיפלויים בחמישי בערב"],
    done: "✓ בוצע", progress: (n) => `${n} מתוך 3 בוצעו`,
    steps: [["כותבים", "לאורך הספרינט"], ["מדברים", "ברטרו שכבר מוכן"], ["משפרים", "כבר בספרינט הבא"]],
    end: ["הרטרו הבא שלכם", "מתחיל עכשיו."], cta: "פותחים צוות ומתחילים",
    google: "כניסה מהירה עם חשבון Google",
  },
  en: {
    dir: "ltr",
    names: ["Emma", "Liam", "Alex", "Maya", "Dana", "Omar"], anonymous: "Anonymous",
    fields: ["What made me happy", "What made me sad", "What I learned", "Something to avoid"],
    insight: "Tests before merging keep deploys calm.",
    notes: ["We shipped on time!", "My PR waited three days", "Deploying on a Friday evening", "The new cache saved us hours", "Long meeting, zero decisions", "Feature flags beat long branches", "Skipping code review in a rush"],
    hook: [["Retro in", "5 minutes."], "Who remembers<br><span class=\"hl\">this sprint?</span>", ["What mattered", "is forgotten."]],
    notif: ["Sprint retro", "Starts in 5 minutes"],
    tag: ["Capture team insights", "all sprint long,", "so your retro *is *ready."],
    write: ["Write it down|*when *it *happens", "A few seconds, right from your phone"],
    anon: ["Even *anonymously.", "Send it with no name attached"],
    collect: ["*Everything *lands|in one place", "From the whole team, all sprint long"],
    ready: ["Your retro *is *ready", "Sorted by topic, with names and photos"],
    together: "Review it *together,|one insight at a time",
    improve: ["Time to improve?", "One tap turns the insight into a task"],
    tasksCap: "Insights become|*tasks", doneCap: "What you agree on|*actually *gets *done.",
    team: "Platform Team", hey: "Hi Emma 👋 <b>What's on your mind?</b>",
    nav: ["Report", "Badges", "Insights", "Tasks", "Settings"],
    sendAnon: "Send anonymously", cancel: "Cancel", send: "Send ✨", sent: "Sent anonymously, thanks!",
    day: (n) => `Day ${n} of 14`,
    summary: "Summary", total: (n) => `Last two weeks · ${n} entries`, start: "Start retro",
    quote: "We shipped on time, without a single bug!", create: "Create Action Item", prev: "← Back", next: "Next →",
    newTask: "Require tests on every PR", newTaskBack: "Require tests<br>on every PR",
    tasks: "Our tasks", otherTasks: ["Daily code review hour", "No Friday evening deploys"],
    done: "✓ Done", progress: (n) => `${n} of 3 done`,
    steps: [["Write", "all sprint long"], ["Talk", "in a retro that's ready"], ["Improve", "by the next sprint"]],
    end: ["Your next retro", "starts now."], cta: "Create your team",
    google: "Sign in with your Google account",
  },
};
const LANG = new URLSearchParams(location.search).get("lang") ?? "he";
const L = STRINGS[LANG];
document.documentElement.lang = LANG;
/** ?format=square lays the same film out for 1080x1080. */
const SQ = new URLSearchParams(location.search).get("format") === "square";
/** +1 in Hebrew, -1 in left-to-right languages: mirrors sideways motion and positions. */
const D = L.dir === "rtl" ? 1 : -1;
