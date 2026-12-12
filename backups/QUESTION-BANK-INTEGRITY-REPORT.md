# Pre-redesign integrity snapshot — 2026-12-12

Repository: https://github.com/dvoltty/-DE-Immaculate-Model-Academy
Branch: main

## Protected source files
- index.html: Git blob SHA c253fbe306dc16d5664a2684b9767040e473be1c; 70339 characters.
- styles.css: Git blob SHA 66c4c143b20557322eee7afef8df8684c83ebaac; 38849 characters.
- app.js: Git blob SHA 63dd4999ad2d94d272e76c6798a87eb3d3dd6811; 47127 characters.
- app.js is copied unchanged to `backups/2026-12-12-pre-redesign-app.js`.

## Question-bank findings
- The source file contains a `BASE_QUESTIONS` array with 10 explicitly authored seed records.
- The array's original source block is preserved in `backups/2026-12-12-BASE_QUESTIONS.js.txt`.
- Existing `generateFullQuestionSet()` builds 120-question test sets by cycling/reusing matching seed questions (or the general seed pool). Therefore the visible "120 questions per year" test size does not establish 120 distinct original questions per year.
- Existing user/tutor-created exams, students and results are stored in browser `localStorage` keys including `dima_custom_exams`, `dima_students`, `dima_results`, `dima_tutors`, `dima_chat`, and `dima_notifications`.
- These per-browser records are not present in the GitHub repository and are not in the academy authentication D1 schema. They cannot be backed up or counted from GitHub. Each browser/device needs its own export before any storage migration.
- The current backend schema contains authentication users, sessions and activity logs; it does not contain a question-bank table.

## Preservation policy
- No existing question, option, answer, explanation, ID, year, subject, exam record, or localStorage data is edited by this snapshot.
- This is a source-level backup only. It is not a backup of students' individual browser storage or of records on any other device.
- A full cross-device integrity guarantee requires collecting and hashing exports from each device/browser that contains tutor-created exams or student records before migration.

## Important data-quality observation
The current implementation generates 120-item sessions from the seed pool; it does not contain 600 separately authored JAMB question records in `BASE_QUESTIONS`. This report documents the existing implementation without changing it.
