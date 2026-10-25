# Recall Drill

A spaced-repetition MCQ drill for UPSC/IFoS prelims revision. Plain HTML/CSS/JS, no framework, no build step.

## What it does
- 25 seeded prelims-style MCQs with instant feedback and a one-line explanation.
- Wrong answers reappear later in the same session, so misses get a second chance while they are fresh.
- Correct answers reschedule +3 days, so revision concentrates on what is due.
- Streak, best streak, accuracy and due-count are tracked, and all progress persists in the browser via localStorage.

## Run it
Open `index.html` in any modern browser, or serve the folder:

```
python3 -m http.server 8080
```

## Structure
- `index.html` - page shell
- `styles.css` - styling
- `questions.js` - seeded question bank
- `app.js` - session engine, scheduling and stats
- `devpost/` - planning docs written during the Learn AI Basics challenge

Built with the Devpost Learn Skill Pack (`npx skills add challengepost/learn-ai-basics --all -y`).
