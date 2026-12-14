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

## בדיקות סטטיות לכל סוכן

```bash
for d in agents/*; do
  npx --yes "@grok/agent-sdk@0.7.10" validate --dir "$d"
  npx tsc --noEmit -p "$d"
done
```

## מה נשאר לשלב הבא (דורש אותך)
- חיבור Slack
- MCP ליומן/מייל אמיתי ב־`life-ops`
- Deploy מנוהל של ארבעת ה־slugs + אישור peers באותו team
