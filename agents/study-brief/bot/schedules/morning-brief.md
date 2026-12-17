---
cron: "0 6 * * *"
---

צור תדריך בוקר בעברית (06:00 UTC = 08:00/09:00 בישראל).

1. `compose_brief` עם kind=morning.
2. נתוני לימודים: `call_tool` על peer `student_coach` עם `toolName: "daily_briefing"` (בלי `ask` — זה מהיר וללא עלות).
3. יומן להיום: `call_tool` על peer `life_ops` עם `toolName: "list_events"` ו־`input: { fromDate: <today>, toDate: <today> }`, כש־today הוא `today` מתוך `daily_briefing`.
4. מלא כל סעיף רק מהנתונים. peer שלא ענה — ציין זאת במשפט אחד והמשך.
5. שמור עם `save_report` (kind=morning) וכתוב תשובה קצרה.
