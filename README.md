# ☕ Ethio Quiz

**How well do you know Ethiopia?** A fast, fun quiz about Ethiopian history, people, culture & food, geography and sports, with 251 questions, a Daily Challenge and plenty of confetti.

The quiz is in **Amharic (አማርኛ)**. The earlier English version is kept in `english-original/`.

Built with plain **HTML, CSS and JavaScript**. No frameworks, no build step, nothing to install.

> 🔗 **Play it:** `https://<your-username>.github.io/<repo-name>/` *(replace with your link after turning on GitHub Pages, see below)*

<!-- Tip: add a screenshot here. Save one as docs/screenshot.png and uncomment the next line.
![Ethio Quiz home screen](docs/screenshot.png)
-->

---

## Features

- **5 categories + a Mix round:** History, People, Culture & Food, Geography & Nature, Sports. Each has about 50 questions.
- **10 random questions per game**, with the answers shuffled every time.
- **Scoring with a 20-second timer:** faster answers earn more points, and 3 correct in a row gives a 🔥 streak bonus.
- 🗓️ **Daily Challenge:** everyone gets the same 10 questions each day. It tracks your day streak and lets you share a 🟩🟥 result grid, Wordle-style.
- 🎯 **50/50 lifeline:** removes two wrong answers, once per game.
- 📖 **"What you missed":** the results screen lists each question you got wrong, with the right answer.
- 💡 **A fun fact after every question**, so you learn something either way.
- 🎉 **Reactions:** a mascot with jokes, sound effects made in code, confetti, and a smooth animated design in the colours of the Ethiopian flag.
- ⌨️ **Keyboard play:** `1`–`4` to answer, `5` for 50/50, `Enter` for the next question.
- 📱 **Works on phones, tablets and computers.**
- 💾 **High scores are saved in your browser.** No account needed.

## Run it locally

Download or clone the repository and **double-click `index.html`**. That's it.

```bash
git clone https://github.com/<your-username>/<repo-name>.git
```

## Put it online with GitHub Pages (free)

1. Push this repository to GitHub.
2. Open **Settings → Pages**.
3. Under *Build and deployment*, pick **Deploy from a branch**, choose `main` and `/ (root)`, then **Save**.
4. After a minute your quiz is live at `https://<your-username>.github.io/<repo-name>/`.

## Project structure

| File | What it does |
|---|---|
| `index.html` | The page: home, quiz and result screens |
| `style.css` | Colours, layout, animations and the phone layout |
| `questions.js` | All categories and questions. **Edit this to add your own!** |
| `effects.js` | Sounds (generated with the Web Audio API), confetti (canvas), 3D card tilt, click ripples, count-up numbers, safe saving |
| `script.js` | The game itself: timer, scoring, streaks, mascot, Daily Challenge, 50/50, results and sharing |

The scripts load in that order, so `script.js` can use what the first two define.

### How it works, in short

- **Picking questions:** each game shuffles the chosen category's questions (Fisher–Yates shuffle) and takes 10.
- **Daily Challenge:** the shuffle uses a *seeded* random number generator (mulberry32) with today's date as the seed. Every device produces the same "random" order on the same day, so everyone gets the same questions without any server.
- **Saving:** high scores, the daily result and the sound setting live in `localStorage` on your own device. If the browser blocks storage, the game still works; it just doesn't remember scores.
- **Performance:** animations use only `transform` and `opacity` where possible, so the graphics card can run them smoothly. Slower devices (or Data Saver mode) automatically get a lighter version, and the `prefers-reduced-motion` setting is respected.

## Add your own questions

Open `questions.js`, find a category and add a line:

```js
{ q: "ጥያቄ?", options: ["ትክክለኛው መልስ", "ስህተት", "ስህተት", "ስህተት"], fact: "አስገራሚ እውነታ።" },
```

For dates, write `ዓ.ም.` for the Ethiopian calendar and `እ.ኤ.አ.` for the Gregorian one.

Always put the **right answer first**. The game shuffles the options for you.

## Privacy

There are no accounts, no ads and no tracking. Nothing you do in the quiz is sent anywhere. The only outside requests are for the fonts from Google Fonts.

## Known limitations

- The Daily Challenge is saved only when you finish it, so quitting halfway and starting again shows the same questions.
- "Today" follows each player's own timezone, so friends in different countries may briefly have different daily questions.
- The questions were checked carefully, but mistakes are possible. If you spot one, please [open an issue](../../issues).

## How this was made

This project was built with the help of an AI assistant (Claude). I directed the ideas and design, then reviewed and tested the result.

## Using this project

You're welcome to play the quiz and read the code. The project has no open-source license, so please ask before copying or reusing it.
