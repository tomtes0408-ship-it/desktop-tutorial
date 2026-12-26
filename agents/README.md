# Agents swarm

ארבעה סוכני Agent SDK שעובדים יחד כנחיל:

| תיקייה | תפקיד |
| --- | --- |
| `hive/` | זירת הנחיל — ניתוב, רישום סוכנים, peers |
| `student-coach/` | משימות לימודים ותדריך |
| `study-brief/` | דיווחים מתוזמנים (בוקר/ערב UTC) |
| `life-ops/` | יומן + הערות מקומיים (בלי OAuth) |

## הרצה מקומית (כל הנחיל)

מהשורש של הריפו — חשוב להריץ את **תיקיית** `agents` (לא סוכן בודד), כדי ש־peers יימצאו:

```bash
npx --yes "@grok/agent-sdk@0.8.0" dev ./agents
```

קריאת כלי בלי מודל:

```bash
npx --yes "@grok/agent-sdk@0.8.0" tool call list_swarm --dir ./agents --slug hive --input '{}' --json
```

## איך הנחיל עובד

- `hive` הוא הכתובת היחידה למשתמש. `dispatch_task` שולח משימה לסוכן ומחזיר את התשובה שלו:
  - בלי `toolName`: שאלה חופשית לסוכן (`ask`, דורש מודל).
  - עם `toolName` (+`input`): הרצה ישירה של כלי של הסוכן (`call_tool`), בלי מודל ובלי עלות.
- כל משימה נשמרת. `dispatch_status` מציג היסטוריה וממשיך לעקוב אחרי משימה שעדיין רצה.
- `swarm_briefing` נותן סקירה יומית בקריאה אחת: משימות מ־`student-coach` ואירועי היום מ־`life-ops`, בלי מודל.
- התדריכים המתוזמנים של `study-brief` שולפים נתונים בהרצה ישירה של כלים (`call_tool`), לא בשיחה עם מודל.
- תאריכים ב־`student-coach` וב־`life-ops` מחושבים לפי שעון ישראל (`Asia/Jerusalem`). `life-ops` דוחה זמנים לא תקינים ומסנן אירועים לפי טווח תאריכים.

## איכות: יוצר ← מבקר ← תיקון

נוסף בעקבות SWARM STRESS TEST 01: בבדיקה, סימוני "עבר" שסוכנים נתנו לעצמם החזיקו רק ב־68% מהמקרים, ומבקר עצמאי מצא את רוב הטעויות האמיתיות.

- **`critic`** (subagent של `hive`, לא סוכן קבוע חדש): ביקורת עצמאית שמחזירה PASS / REVISE / BLOCKED עם הבדיקות שבוצעו. `hive` מפעיל אותו על כל תוכנית, מספר, תאריך או החלטה שהמשתמש יפעל לפיהם.
- **`review_dispatch`**: תשובה של peer נשמרת כ־`self-reported` עד שנרשמת ביקורת של בודק אחר. הסוכן שכתב את התשובה לא יכול לאשר אותה.
  גבול ידוע: ה־SDK לא מוסר לכלי מי קרא לו, ולכן הקוד לא יכול להוכיח שה־critic באמת רץ. הכלל מאכף רק שהבודק שונה מהכותב ושהוא מוכר (`critic`, `user` או סוכן רשום). כל verdict נשמר עם מזהה הסשן, והיסטוריית הבדיקות לא נמחקת.
- **`decision_log`**: קודם `rule` (איך נחליט), ורק בקריאה נפרדת `decide` מול ה־ruleId. אי אפשר לרשום החלטה בלי כלל קיים.
- **`fetch_page`**: קריאת דף מקור כדי לאמת עובדה, במקום סיכום של חיפוש. רק https, בלי redirects, ורק מהאתרים שב־`hive/bot/lib/fetch.ts`. הרשימה חייבת להיות זהה ל־`hosting.egressDomains` ב־`hive/bot/agent.ts`, ובדיקת העשן מוודאת את זה. אחרי שינוי ברשימה צריך לפרוס מחדש.

## בדיקת עשן לכל הנחיל (בלי מודל ובלי מפתחות)

```bash
for d in agents/*/; do [ -f "$d/package.json" ] && (cd "$d" && npm ci); done
agents/scripts/smoke.sh
```

אותה בדיקה רצה ב־GitHub Actions (`.github/workflows/agents-swarm.yml`) על כל שינוי ב־`agents/`.

## בדיקות סטטיות לכל סוכן

```bash
for d in agents/hive agents/student-coach agents/study-brief agents/life-ops; do
  npx --yes "@grok/agent-sdk@0.8.0" validate --dir "$d"
  npx tsc --noEmit -p "$d"
done
```

## מצב נוכחי (תמצית)
- `validate` + smoke כלים: ירוק מקומית
- SDK: `@grok/agent-sdk@0.8.0`
- Deploy מנוהל: עדיין לא (אין slugs ב־Cursor hosting)
- Workers Builds ב־Cloudflare: נפרד מהנחיל; דורש Build token ב־dashboard אם הצ׳ק אדום

## מה נשאר לשלב הבא (דורש אותך)
- חיבור Slack
- MCP ליומן/מייל אמיתי ב־`life-ops`
- Deploy מנוהל של ארבעת ה־slugs + אישור peers באותו team

## פריסה לענן (Cursor)

הפריסה רצה מ־GitHub Actions, ידנית בלבד:

1. שמור את מפתח ה־API של Cursor כסוד במאגר: **Settings ← Secrets and variables ← Actions ← New repository secret**, בשם `CURSOR_API_KEY`.
2. **Actions ← agents-deploy ← Run workflow**.

ה־workflow בודק את המפתח, ואז פורס לפי הסדר `student-coach`, `life-ops`, `study-brief`, `hive`. המאגר ציבורי, ולכן יומני Actions גלויים לכולם: טוקנים שהפריסה מדפיסה מוסתרים ביומן ולא נשמרים.

הסוכנים שנפרסו מופיעים ב־https://cursor.com/dashboard/deployed-agents.
