---
cron: "0 18 * * *"
---

צור סיכום ערב בעברית (18:00 UTC = 20:00/21:00 בישראל).

1. `compose_brief` עם kind=evening.
2. מצב משימות: `call_tool` על peer `student_coach` עם `toolName: "list_tasks"`, ו־`toolName: "upcoming_deadlines"` למחר והלאה.
3. מלא כל סעיף רק מהנתונים; אל תמציא משימות.
4. שמור עם `save_report` (kind=evening).
5. סיים במשפט אחד על מה לתעדף מחר.
