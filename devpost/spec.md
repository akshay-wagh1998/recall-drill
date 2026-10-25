# Recall Drill - technical spec

Stack: plain HTML, CSS and JavaScript. No framework, no build step, no server.

Data model (localStorage key `recall-drill-state-v1`):
- `cards[id]`: { due, seen, right, wrong }
- `stats`: { answered, correct, streak, best, sessions }

Session engine:
- Start: collect cards with `due <= now`, cap at 25.
- Wrong answer: card is pushed to a requeue and reappears later in the same session; streak resets.
- Correct answer: `due = now + 3 days`; streak increments; best streak updates.
- End: session summary with right count and cards to revisit.

UI: header chips for streak/best/accuracy/due, progress bar, question card, feedback panel, summary panel.
