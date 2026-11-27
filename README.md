# Encore — Cinematic Quiz Platform

A polished, single-page quiz platform prototype for creating quizzes, hosting a room, and playing a timed quiz. The interface is responsive and runs entirely in the browser—no build tools or package installation required.

## Run it

Open `index.html` in a modern browser, or serve the project locally:

```bash
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## What you can do

- Browse sample quizzes and templates from the dashboard and quiz library.
- Create, edit, preview, duplicate, and save quizzes in browser local storage.
- Create a simulated host room, share its code, and play through timed questions.
- Join the locally simulated room, view scores, and replay a quiz.
- Toggle sound and motion effects.

## Prototype notes

Quiz data is saved in the current browser using `localStorage`. Hosting, player presence, and multiplayer gameplay are simulated locally; rooms are not shared across devices and there is no account or backend service. The page loads fonts from Google Fonts and creates QR codes through an external QR-code service.
