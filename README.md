# splk>practice

Practice questions for three Splunk certification exams, in the browser. No backend, no login, no build step.

[Live site](https://alens19.github.io/SPLK-2002-Practice-Test-Page/)

| Exam | Questions |
|------|-----------|
| **SPLK-1004** Splunk Core Certified Advanced Power User | 95 main + 50 extended |
| **SPLK-2002** Splunk Enterprise Certified Architect | 90 main + 79 extended |
| **SPLK-3003** Splunk Core Certified Consultant | 85 |

## About the answers

- **SPLK-1004 main (95):** from a community study set that records both a stated answer and a community vote. Where the two disagree this bank follows the vote: 18 answers differ from the stated key, and 2 had a tied vote with no majority. Those 20 are labelled where they appear, with the letter the stated key gave. The remaining 75 keep the stated answer, and 35 of those had no vote recorded at all.
- **SPLK-1004 extended (50):** written for this site from Splunk documentation with AI assistance, spread across the exam blueprint. Not verified against any answer key.
- **SPLK-2002 main (90):** checked against community discussion and Splunk documentation.
- **SPLK-2002 extended (79):** answered with AI assistance and Splunk documentation. Not verified.
- **SPLK-3003 (85):** from a community study set whose answer key contained errors. 24 answers were corrected against Splunk documentation and 5 questions are marked as debated.

Treat everything here as a study aid and check the Splunk documentation before relying on an answer. A few explanations say plainly that the stated key looks wrong or that no option is fully correct; those are worth reading before the exam.

## Modes

| Mode | What it does |
|------|--------------|
| Quick drill | 10 random questions, with the answer and the reason after each one |
| Flashcards | Read the question, reveal the answer, move on. Nothing is scored |
| Full exam | Every question, timed and scored against a 70% practice target |
| Review answers | Every question with its answer and explanation, with a text filter |
| Extended drill / Review extended | SPLK-1004 and SPLK-2002: the same, for the extended bank |

The 70% target is a convention of this site, not an official pass mark.

Keyboard: `A` to `D` select an option and `Enter` checks or moves on. In flashcards, `Space` shows the answer and the arrow keys change card.

Full exam scores (last 10 per exam) are kept in your browser's `localStorage`. Nothing leaves your device.

## Files

```
index.html                   page structure
style.css                    styles (light and dark, follows the system setting)
app.js                       app logic
questions-1004.js            SPLK-1004 main bank: QUESTIONS_1004
questions-1004-extended.js   SPLK-1004 extended bank: EXTRA_QUESTIONS_1004
questions-2002.js            SPLK-2002 banks: QUESTIONS and EXTRA_QUESTIONS
questions-3003.js            SPLK-3003 bank: QUESTIONS_3003
```

All seven files must sit together in the root of the repository.

## Run or deploy

Open `index.html` in a browser, or publish with GitHub Pages: **Settings → Pages → Branch `main` → `/ (root)`**.

## Question format

```js
{
  q:       "Question text",
  code:    "optional exhibit, shown in a code block after q",
  q2:      "optional text shown after the exhibit",
  opts:    [{k:"A", t:"Option text"}, {k:"B", t:"..."}, {k:"C", t:"..."}, {k:"D", t:"..."}],
  ans:     [0],        // 0-based indices of the correct option(s)
  multi:   false,      // true for "select all that apply"
  explain: "Why the answer is correct",
  flag:    "corrected" // optional: "corrected" or "debated", with src and note
}
```

Text is written to the page as plain text, so `<` and `>` are safe to use in questions and options.

## Adding an exam

1. Drop a `questions-<code>.js` file in the root that defines one `const` array in the format above.
2. Add a `<script>` tag for it in `index.html`, before `app.js`.
3. Add an entry to the `EXAMS` array at the top of `app.js`: `id`, `code`, `name`, `main`, `extra` (or `null`) and a `keyNote()` describing how its answers were sourced.

## Disclaimer

Independent community study aid. It does not guarantee exam results and may contain errors. Splunk and related marks are trademarks of Splunk Inc. This project is not affiliated with or endorsed by Splunk Inc.
