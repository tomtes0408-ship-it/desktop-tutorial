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
npx --yes "@grok/agent-sdk@0.7.10" dev ./agents
```

קריאת כלי בלי מודל:

```bash
npx --yes "@grok/agent-sdk@0.7.10" tool call list_swarm --dir ./agents --slug hive --input '{}' --json
```

## איך הנחיל עובד

- `hive` הוא הכתובת היחידה למשתמש. `dispatch_task` שולח משימה לסוכן ומחזיר את התשובה שלו:
  - בלי `toolName`: שאלה חופשית לסוכן (`ask`, דורש מודל).
  - עם `toolName` (+`input`): הרצה ישירה של כלי של הסוכן (`call_tool`), בלי מודל ובלי עלות.
- כל משימה נשמרת. `dispatch_status` מציג היסטוריה וממשיך לעקוב אחרי משימה שעדיין רצה.
- `swarm_briefing` נותן סקירה יומית בקריאה אחת: משימות מ־`student-coach` ואירועי היום מ־`life-ops`, בלי מודל.
- התדריכים המתוזמנים של `study-brief` שולפים נתונים בהרצה ישירה של כלים (`call_tool`), לא בשיחה עם מודל.
- תאריכים ב־`student-coach` וב־`life-ops` מחושבים לפי שעון ישראל (`Asia/Jerusalem`). `life-ops` דוחה זמנים לא תקינים ומסנן אירועים לפי טווח תאריכים.

## בדיקת עשן לכל הנחיל (בלי מודל ובלי מפתחות)

```bash
for d in agents/*/; do [ -f "$d/package.json" ] && (cd "$d" && npm ci); done
agents/scripts/smoke.sh
```

אותה בדיקה רצה ב־GitHub Actions (`.github/workflows/agents-swarm.yml`) על כל שינוי ב־`agents/`.

## בדיקות סטטיות לכל סוכן

```bash
for d in agents/hive agents/student-coach agents/study-brief agents/life-ops; do
  npx --yes "@grok/agent-sdk@0.7.10" validate --dir "$d"
  npx tsc --noEmit -p "$d"
done
```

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
