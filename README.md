# Touchwand Voice 💡

**שליטה קולית בתאורה של הבית דרך ChatGPT במחשב או דרך Siri באייפון.**  
פרויקט עצמאי למערכות Touchwand. כל דירה מתחברת לבקר שלה בלבד.

אפשר לשאול ״אילו אורות דולקים?״, לבקש ״כבה את כל האורות חוץ מהמטבח״ או ״עמעם את האור בסלון ל־30%״. דוגמאות אלה מיועדות לתוסף ChatGPT. הפקודות ש־Siri מבינה תלויות בשמות ובחדרים שהגדרתם באפליקציית ״הבית״.

**גרסת ניסיון.** הבדיקות בוצעו עם בקרים מדומים. החיבור לדירה נוספת והפקודות הקוליות בפועל עדיין לא נבדקו. ההתקנה חד־פעמית ודורשת מחשב בבית. אין צורך באתר או בשרת של מישהו אחר.

## התקנה

צריך מחשב Mac או Linux שמחובר לרשת הביתית, [Node.js 24](https://nodejs.org/en/download), כתובת מקומית של בקר Touchwand ופרטי כניסה לבקר. ייתכן שפרטי הכניסה לאפליקציית הענן שונים. אם חסרים פרטים, פנו למתקין. אל תשלחו סיסמאות בצ׳אט.

[להורדת הקוד כקובץ ZIP](https://github.com/guibor/touchwand-voice/archive/refs/heads/main.zip) — חלצו את הקובץ, פתחו מסוף בתיקייה שחילצתם והריצו את הפקודות הבאות אחת אחרי השנייה.

```sh
npm ci --ignore-scripts
npm run setup
npm run check
```

1. הזינו את כתובת הבקר המלאה, כולל http או https ומספר היציאה אם יש, ואז שם משתמש וסיסמה. השתמשו רק ברשת ביתית מהימנה. בחיבור HTTP פרטי הכניסה עוברים ברשת המקומית ללא הצפנה.
2. התוכנה תציג את החדרים והמפסקים. בחרו ברווח **רק מפסקים שאתם יודעים ששולטים בתאורה**. דלגו על דוד, תריסים וכל מפסק לא מוכר. לחצו Enter. אפשר לתת לכל אור שם בעברית.
3. אשרו את הרשימה. הפקודה האחרונה בודקת את המצב בלי לשנות דבר. עכשיו בחרו איך תרצו לדבר עם האורות.

### ChatGPT במחשב

במחשב עם [Codex CLI](https://developers.openai.com/codex/cli/) הריצו בתיקיית הפרויקט

```sh
npm run plugin
```

פתחו מחדש את אפליקציית ChatGPT במחשב. פתחו שיחה מקומית חדשה ב־Codex ובדקו שהתוסף **Touchwand Voice** מופעל. בחרו במצב קולי ושאלו ״מה דולק בבית?״. לפני פעולה אמיתית נסו ״תראה לי אילו אורות היית מכבה במטבח בלי לבצע״. אחרי שבדקתם את הרשימה, נסו אור אחד שאפשר לראות.

אפשר גם לפתוח את התיקייה ביישום במחשב ולבחור בתוסף מתוך רשימת התוספים המקומית, אם האפשרות זמינה בחשבון. [הוראות לתוספים מקומיים](https://developers.openai.com/plugins/build/plugins) · [מצב קולי במחשב](https://help.openai.com/en/articles/20001275-chatgpt-work-and-codex)

### מהטלפון דרך ChatGPT

אם יש לכם Remote, אפשר לחבר את הטלפון למחשב האישי לפי [הוראות החיבור של OpenAI](https://developers.openai.com/training/walkthroughs/working-on-your-phone). פתחו בטלפון את אותה שיחת Codex דרך Remote, הכתיבו בקשה במיקרופון של המקלדת ושלחו. המחשב צריך להישאר ער ומחובר. החיבור מרחוק נותן גישה למשימות במחשב מעבר לתאורה, אז חברו רק מכשיר אישי מהימן. אין כאן התקנה ישירה של תוסף לשיחה רגילה בטלפון.

### Siri באייפון

אפשר להשתמש במסלול הזה גם בלי ChatGPT. במחשב הביתי הריצו

```sh
npm run siri
```

באייפון באותה רשת פתחו ״הבית״, לחצו על הפלוס ובחרו בהוספת אביזר. בחרו באפשרויות נוספות, חפשו **Touchwand Lights** והקלידו את הקוד הפרטי שמופיע במסוף. זהו גשר עצמאי שאינו מאושר על ידי Apple. שייכו את האורות לחדרים ותנו להם שמות שקל לומר. נסו ״היי סירי, תדליקי את האור במטבח״.

השאירו את התהליך פועל ואת המחשב ער. אחרי הפעלה מחדש הריצו שוב את אותה פקודה. לסיום לחצו Ctrl+C. [הוספת אביזר לבית](https://support.apple.com/en-mide/guide/iphone/iph125110541/ios) · [שליטה קולית עם Siri](https://support.apple.com/en-ie/guide/iphone/iph6d2882a8f/ios)

## פרטיות

פרטי הבקר נשמרים בקובץ מקומי בתיקייה הפרטית של המשתמש. אל תשתפו את הקובץ או את קוד הצימוד. לבחירה מחדש של האורות עצרו את הגשר, הריצו שוב את ההגדרה והפעילו מחדש. ב־ChatGPT שמות האורות והמצב שלהם עשויים להישלח לשירות כחלק מהשיחה. משתמשים שיש להם גישה לבית ב־Apple יוכלו לשלוט באורות שנבחרו.

---

## English quick start

Unofficial local integration for Touchwand controllers with a compatible LAN API. Requires macOS or Linux, Node 24, and the local controller's private IPv4 URL and credentials. No shared backend. Clone and run each command separately.

```sh
git clone https://github.com/guibor/touchwand-voice.git
cd touchwand-voice
npm ci --ignore-scripts
npm run setup
npm run check
```

Select only confirmed lights with Space, then Enter. Give them spoken names. The check previews targets without changing them. Use HTTPS where supported. HTTP sends credentials unencrypted in the login query on your LAN. Use only a trusted network. Never expose the controller or bridge through port forwarding.

* **Local ChatGPT desktop / Codex** — Install the [Codex CLI](https://developers.openai.com/codex/cli/) and run `npm run plugin`. Keep the checkout. Restart the desktop app and open a new local Codex chat. Verify Touchwand Voice is enabled. Use Voice to ask which lights are on. A compatible client must be able to run Node on the home network. Alternatively, after setup, install the plugin from the GitHub marketplace with the commands below.
* **Phone** — In [ChatGPT Remote](https://developers.openai.com/training/walkthroughs/working-on-your-phone), open that desktop task and use keyboard dictation. This requires a paired, awake computer and grants broader desktop task access. A regular mobile cloud chat cannot run this local plugin directly.
* **Hands-free iPhone** — Run `npm run siri` on an awake home computer. In Apple Home choose Add Accessory → More Options → Touchwand Lights. Use the displayed private code, assign rooms and try one visible light with Siri. This unofficial bridge may be marked uncertified. Allow local Bonjour discovery and TCP 51847 on the home network. Keep the process running. No Codex installation required for Siri.

```sh
codex plugin marketplace add https://github.com/guibor/touchwand-voice.git --ref main
codex plugin add touchwand@touchwand-voice
```

### Limits and removal

* Setup reads metadata from a supplied controller address. It cannot infer LAN credentials from the cloud app. If a device changes identity, review the selection again. A dimmer uses 99 for full brightness. Start with a status check and one visible light.
* The login is plaintext in `~/.touchwand-voice/config.json` with owner-only permissions. Protect this folder, including Apple pairing data. Never paste its contents into chat. Approved device names and states can enter the model's context. Anyone authorized in your Apple Home may control bridged lights. Stop the bridge before reconfiguration.
* To remove, stop Siri with Ctrl+C, remove the bridge from Apple Home, uninstall Touchwand Voice in Codex, and remove its marketplace. Delete the private settings folder only if you also want to discard the login and pairing.
* Run `npm test` for isolated simulations. No physical controller, microphone, phone pairing or live voice session is exercised. [Implementation notes](design.md).
