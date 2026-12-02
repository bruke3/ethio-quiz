// =========================================================
// THE GAME
// Uses CATEGORIES and QUESTIONS from questions.js
// and the sound/confetti functions from effects.js
// =========================================================


// ---------------------------------------------------------
// 1. SETTINGS (try changing these!)
// ---------------------------------------------------------
const QUESTIONS_PER_GAME = 10;
const SECONDS_PER_QUESTION = 20;
const POINTS_FOR_CORRECT = 100;
const POINTS_PER_SECOND_LEFT = 5;   // speed bonus
const STREAK_BONUS = 50;            // extra points from 3 correct in a row

// The Daily Challenge isn't in CATEGORIES, so we describe it here
const DAILY = { id: "daily", name: "Daily Challenge", icon: "🗓️", color: "#2c6fc4" };


// ---------------------------------------------------------
// 2. WHAT THE MASCOT SAYS
// A random line is picked each time, so it stays fresh.
// ---------------------------------------------------------
const START_LINES = [
  "Let's go! Show me what you know 💪",
  "Coffee is ready, brain is ready? ☕",
  "Ishi! 10 questions, no pressure... 😅",
  "I believe in you! Mostly. 😄"
];

const DAILY_START_LINES = [
  "Daily Challenge! Everyone gets these same questions today 🗓️",
  "One try only today — make it count! 🎯",
  "Your friends are playing these too... no pressure 👀"
];

const CORRECT_LINES = [
  "Gobez! (Well done!) 🎉",
  "Betam konjo! That was beautiful ✨",
  "Menelik II would be proud! 👑",
  "Big brain energy! 🧠",
  "You're on fire like berbere! 🌶️",
  "Correct! Somebody get this person some buna ☕",
  "Wow! Did you live in Aksum? 🏛️",
  "Yes! Eskista dance time! 💃🏾"
];

const WRONG_LINES = [
  "Ayyy... even Kaldi's goats knew that one 🐐",
  "Oops! That answer needs more berbere 🌶️",
  "Wah wah... the injera is disappointed 🫓",
  "Lucy waited 3.2 million years for THAT? 🦴",
  "Nope! But you look great trying 😅",
  "Close... in another universe 🌌",
  "That answer took the wrong bus to Merkato 🚌",
  "Don't worry, I won't tell your grandmother 🤫"
];

const TIMEOUT_LINES = [
  "Hellooo? Did you fall asleep? 😴",
  "Too slow! The coffee got cold ☕🥶",
  "Time's up! Were you making injera? 🫓",
  "The timer won that one ⏰"
];

const STREAK_LINES = [
  "STREAK! You're unstoppable 🔥",
  "Like Haile Gebrselassie — nobody can catch you! 🏃🏾",
  "Hat-trick! The crowd goes wild 📣"
];

const FIFTY_LINES = [
  "Poof! Two wrong answers gone 🎯",
  "Now it's a coin flip... choose wisely 🪙",
  "I helped. You're welcome. 😎"
];

const MASCOT_FACES = { idle: "🙂", happy: "🤩", sad: "🫣", sleepy: "😴", fire: "🥳", wink: "😉" };


// ---------------------------------------------------------
// 3. GRAB THE HTML ELEMENTS
// ---------------------------------------------------------
// A short helper so we don't type document.getElementById 30 times
function $(id) {
  return document.getElementById(id);
}

const screens = {
  home: $("home-screen"),
  quiz: $("quiz-screen"),
  result: $("result-screen")
};


// ---------------------------------------------------------
// 4. GAME STATE (everything that changes while playing)
// ---------------------------------------------------------
let game = null;      // filled in by startGame()
let timerId = null;   // the running countdown


// ---------------------------------------------------------
// 5. SMALL HELPERS
// ---------------------------------------------------------
function showScreen(name) {
  Object.values(screens).forEach(function (screen) {
    screen.classList.remove("active");
  });
  screens[name].classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Pick one random item from a list
function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// Return a shuffled copy of a list (Fisher–Yates shuffle).
// "random" is the function that makes random numbers. Normally it's
// Math.random, but the Daily Challenge passes a "seeded" one (see below).
function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// High scores are saved in the browser
// (storageGet / storageSet are in effects.js: they keep working if saving is blocked)
function getHighScore(categoryId) {
  return Number(storageGet("ethioQuiz.best." + categoryId)) || 0;
}
function saveHighScore(categoryId, points) {
  storageSet("ethioQuiz.best." + categoryId, points);
}

// Restart a CSS animation on an element (remove class, force reflow, add again)
function replayAnimation(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}

// Make the quiz card react: "flash-right" (green glow) or "shake" (red glow + shake)
function cardReact(className) {
  const card = $("quiz-card");
  card.classList.remove("flash-right", "shake");
  replayAnimation(card, className);
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(function () { toast.classList.remove("show"); }, 2200);
}

// Make the mascot react: mood is one of the MASCOT_FACES keys
function mascotSays(mood, text) {
  const face = $("mascot-face");
  const bubble = $("mascot-bubble");
  face.textContent = MASCOT_FACES[mood];
  face.classList.remove("happy", "sad");
  if (mood === "happy" || mood === "fire" || mood === "wink") replayAnimation(face, "happy");
  if (mood === "sad" || mood === "sleepy") replayAnimation(face, "sad");
  bubble.textContent = text;
  replayAnimation(bubble, "bubble");
}

// Open the phone's share menu, or copy the text on computers
function shareText(text) {
  const fullText = text + "\n" + window.location.href;
  if (navigator.share) {
    navigator.share({ title: "Ethio Quiz", text: fullText }).catch(function () {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(fullText).then(function () {
      showToast("📋 Copied! Paste it to your friends");
    });
  } else {
    showToast("Sharing isn't supported in this browser");
  }
}


// ---------------------------------------------------------
// 6. DAILY CHALLENGE HELPERS
// ---------------------------------------------------------

// Today's date as text, e.g. "2026-11-28"
function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}
function todayKey() {
  return dateKey(new Date());
}
function yesterdayKey() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return dateKey(date);
}

// A "seeded" random number maker: give it the same text (today's date)
// and it produces the SAME "random" numbers on every phone and computer.
// That's how everyone gets the same Daily Challenge questions.
// (You don't need to understand the maths inside — it's a well-known
//  little algorithm called "mulberry32".)
function seededRandom(text) {
  let seed = 0;
  for (const char of text) {
    seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  }
  return function () {
    seed = (seed + 0x6D2B79F5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Today's saved result, or null if not played yet
function getTodaysDaily() {
  try {
    const saved = JSON.parse(storageGet("ethioQuiz.daily." + todayKey()));
    // Only trust it if it looks like a result we saved ourselves
    // (the grid is shown with innerHTML, so it may only contain 🟩 and 🟥)
    if (saved && typeof saved.grid === "string" && /^[🟩🟥]*$/u.test(saved.grid) &&
        Number.isFinite(saved.correct) && Number.isFinite(saved.points)) return saved;
  } catch (error) {
    // Damaged data: treat it as "not played yet"
  }
  return null;
}

// How many days in a row the player has done the Daily Challenge
function getDailyStreak() {
  const last = storageGet("ethioQuiz.dailyLast");
  const streak = Number(storageGet("ethioQuiz.dailyStreak")) || 0;
  // The streak only counts if they played today or yesterday
  if (last === todayKey() || last === yesterdayKey()) return streak;
  return 0;
}

function saveDailyResult(result) {
  storageSet("ethioQuiz.daily." + todayKey(), JSON.stringify(result));

  const last = storageGet("ethioQuiz.dailyLast");
  const newStreak = last === yesterdayKey() ? getDailyStreak() + 1 : 1;
  storageSet("ethioQuiz.dailyStreak", newStreak);
  storageSet("ethioQuiz.dailyLast", todayKey());
}

// The text people share, e.g.
//   Ethio Quiz Daily 🗓️ 2026-11-28
//   🟩🟩🟥🟩🟩🟩🟥🟩🟩🟩
//   8/10 · 1650 pts
function dailyShareText(result) {
  return "Ethio Quiz Daily 🗓️ " + todayKey() + "\n" +
    result.grid + "\n" +
    result.correct + "/" + QUESTIONS_PER_GAME + " · " + result.points + " pts";
}


// ---------------------------------------------------------
// 7. HOME SCREEN: daily card + category cards
// ---------------------------------------------------------
function renderDaily() {
  const card = $("daily-card");
  const today = getTodaysDaily();
  const streak = getDailyStreak();
  const streakHtml = streak > 0 ? '<span class="daily-streak">🔥 ' + streak + "-day streak</span>" : "";

  if (today) {
    card.classList.add("done");
    card.innerHTML =
      '<span class="daily-icon">✅</span>' +
      '<span class="daily-text">' +
        '<span class="daily-title">Daily Challenge done!</span>' +
        '<span class="daily-desc">' + today.grid + " &nbsp;" + today.correct + "/" + QUESTIONS_PER_GAME + " · New questions tomorrow</span>" +
        streakHtml +
      "</span>" +
      '<span class="daily-cta">📤 Share result</span>';
  } else {
    card.classList.remove("done");
    card.innerHTML =
      '<span class="daily-icon">🗓️</span>' +
      '<span class="daily-text">' +
        '<span class="daily-title">Daily Challenge</span>' +
        '<span class="daily-desc">Same 10 questions for everyone today. One try — then compare with friends!</span>' +
        streakHtml +
      "</span>" +
      '<span class="daily-cta">Play today →</span>';
  }
}

function renderCategories() {
  const grid = $("category-grid");
  grid.innerHTML = "";

  CATEGORIES.forEach(function (category) {
    const card = document.createElement("button");
    card.className = "category-card";
    card.style.setProperty("--accent", category.color);

    const best = getHighScore(category.id);
    card.innerHTML =
      '<span class="cat-icon">' + category.icon + "</span>" +
      '<span class="cat-name">' + category.name + "</span>" +
      '<span class="cat-desc">' + category.description + "</span>" +
      '<span class="cat-best">' + (best ? "🏆 High score: " + best : "✨ Not played yet") + "</span>";

    card.addEventListener("click", function () {
      playClickSound();
      startGame(category.id);
    });
    grid.appendChild(card);
  });
}

// "mix" and "daily" use every question from every category
function getQuestionBank(categoryId) {
  if (categoryId === "mix" || categoryId === "daily") {
    return Object.values(QUESTIONS).flat();
  }
  return QUESTIONS[categoryId];
}


// ---------------------------------------------------------
// 8. START A GAME
// ---------------------------------------------------------
function startGame(categoryId) {
  const isDaily = categoryId === "daily";
  const category = isDaily ? DAILY : CATEGORIES.find(function (c) { return c.id === categoryId; });

  // Daily Challenge: same "random" order for everyone today.
  // Normal games: truly random every time.
  const random = isDaily ? seededRandom(todayKey()) : Math.random;

  // Take 10 random questions and shuffle each question's options.
  // Remember: in questions.js the FIRST option is always the right one.
  const picked = shuffle(getQuestionBank(categoryId), random).slice(0, QUESTIONS_PER_GAME);
  const questions = picked.map(function (item) {
    return {
      text: item.q,
      correctAnswer: item.options[0],
      options: shuffle(item.options, random),
      fact: item.fact
    };
  });

  game = {
    category: category,
    isDaily: isDaily,
    questions: questions,
    results: [],          // what happened on each question (for the review & share grid)
    index: 0,
    points: 0,
    correctCount: 0,
    streak: 0,
    bestStreak: 0,
    timeLeft: SECONDS_PER_QUESTION,
    answered: false,
    fiftyUsed: false
  };

  // Use the category colour for accents on the quiz screen
  document.documentElement.style.setProperty("--accent", category.color);
  $("quiz-category").textContent = category.icon + " " + category.name;
  $("points").textContent = "⭐ 0";
  $("points").dataset.countTo = 0; // stops any count-up still running from the last game
  $("streak").classList.add("hidden");
  $("fifty-btn").classList.remove("used");

  // Create one progress dot per question
  const dots = $("dots");
  dots.innerHTML = "";
  questions.forEach(function () {
    const dot = document.createElement("span");
    dot.className = "dot";
    dots.appendChild(dot);
  });

  mascotSays("idle", pickRandom(isDaily ? DAILY_START_LINES : START_LINES));
  showScreen("quiz");
  showQuestion();
}


// ---------------------------------------------------------
// 9. SHOW A QUESTION
// ---------------------------------------------------------
function showQuestion() {
  const question = game.questions[game.index];
  game.answered = false;

  $("question-number").textContent = (game.index + 1) + " of " + game.questions.length;
  $("fifty-btn").disabled = game.fiftyUsed;

  // Highlight the current dot
  const dots = $("dots").children;
  dots[game.index].classList.add("current");

  // Question text (replay its slide-in animation)
  const questionText = $("question-text");
  questionText.textContent = question.text;
  replayAnimation(questionText, "visible");

  // Hide the fact and Next button until the player answers
  $("fact").classList.add("hidden");
  $("next-btn").classList.add("hidden");

  // Build the 4 answer buttons
  const answers = $("answers");
  answers.innerHTML = "";
  question.options.forEach(function (option, i) {
    const button = document.createElement("button");
    button.className = "answer-btn";

    const key = document.createElement("span");
    key.className = "key";
    key.textContent = i + 1;

    const label = document.createElement("span");
    label.textContent = option;

    button.appendChild(key);
    button.appendChild(label);
    button.addEventListener("click", function () {
      chooseAnswer(button, option);
    });
    answers.appendChild(button);
  });

  startTimer();
}


// ---------------------------------------------------------
// 10. THE TIMER
// ---------------------------------------------------------
function startTimer() {
  stopTimer();
  game.timeLeft = SECONDS_PER_QUESTION;
  updateTimerDisplay();

  timerId = setInterval(function () {
    game.timeLeft--;
    updateTimerDisplay();

    if (game.timeLeft > 0 && game.timeLeft <= 5) playTickSound();
    if (game.timeLeft <= 0) {
      stopTimer();
      timeUp();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

function updateTimerDisplay() {
  const percent = (game.timeLeft / SECONDS_PER_QUESTION) * 100;
  $("timer-text").textContent = game.timeLeft;
  // scaleX instead of width: the graphics card can animate it smoothly
  $("timer-fill").style.transform = "scaleX(" + (percent / 100) + ")";

  const hurry = game.timeLeft <= 5;
  $("timer").classList.toggle("danger", hurry);
  $("timer-fill").classList.toggle("danger", hurry);
}


// ---------------------------------------------------------
// 11. THE 50/50 LIFELINE (once per game)
// ---------------------------------------------------------
function useFiftyFifty() {
  if (game.answered || game.fiftyUsed) return;
  game.fiftyUsed = true;

  const fiftyButton = $("fifty-btn");
  fiftyButton.disabled = true;
  fiftyButton.classList.add("used");

  // Find the wrong answers and remove two of them at random
  const question = game.questions[game.index];
  const buttons = [...$("answers").querySelectorAll(".answer-btn")];
  const wrongButtons = buttons.filter(function (button) {
    return button.lastChild.textContent !== question.correctAnswer;
  });
  shuffle(wrongButtons).slice(0, 2).forEach(function (button) {
    button.disabled = true;
    button.classList.add("removed");
  });

  playNote(500, 0, 0.12, "sine", 0.15, 900); // a little "whoosh"
  mascotSays("wink", pickRandom(FIFTY_LINES));
}


// ---------------------------------------------------------
// 12. CHECKING ANSWERS
// ---------------------------------------------------------
function chooseAnswer(clickedButton, chosenOption) {
  if (game.answered) return; // ignore double clicks
  game.answered = true;
  stopTimer();

  const question = game.questions[game.index];
  const isCorrect = chosenOption === question.correctAnswer;

  revealAnswers(clickedButton);

  if (isCorrect) {
    handleCorrect(clickedButton);
  } else {
    handleWrong();
  }

  finishQuestion(isCorrect, chosenOption);
}

// Colour the buttons: right one green, clicked wrong one red, others faded
function revealAnswers(clickedButton) {
  const question = game.questions[game.index];
  const buttons = $("answers").querySelectorAll(".answer-btn");
  $("fifty-btn").disabled = true;

  buttons.forEach(function (button) {
    button.disabled = true;
    const text = button.lastChild.textContent;
    if (text === question.correctAnswer) {
      button.classList.add("correct");
    } else if (button === clickedButton) {
      button.classList.add("wrong");
    } else {
      button.classList.add("faded");
    }
  });
}

function handleCorrect(button) {
  game.correctCount++;
  game.streak++;
  game.bestStreak = Math.max(game.bestStreak, game.streak);

  // Work out the points: base + speed bonus + streak bonus
  let gained = POINTS_FOR_CORRECT + game.timeLeft * POINTS_PER_SECOND_LEFT;
  if (game.streak >= 3) gained += STREAK_BONUS;
  const oldPoints = game.points;
  game.points += gained;
  countUp($("points"), oldPoints, game.points, "⭐ ");
  replayAnimation($("points"), "bump");
  cardReact("flash-right");

  // 🎉 The fun part!
  const box = button.getBoundingClientRect();
  confettiBurst(box.left + box.width / 2, box.top + box.height / 2);
  floatText("+" + gained, box.left + box.width / 2, box.top - 10);
  playCorrectSound();

  if (game.streak >= 3) {
    const streak = $("streak");
    streak.textContent = "🔥 " + game.streak + " in a row!";
    streak.classList.remove("hidden");
    replayAnimation(streak, "streak");
    playStreakSound();
    mascotSays("fire", pickRandom(STREAK_LINES));
  } else {
    mascotSays("happy", pickRandom(CORRECT_LINES));
  }
}

function handleWrong() {
  game.streak = 0;
  $("streak").classList.add("hidden");

  // 😅 The funny part!
  playWrongSound();
  cardReact("shake");
  emojiRain(["🐐", "🫣", "🙈", "😅", "🌶️"], 8);
  mascotSays("sad", pickRandom(WRONG_LINES));
}

// Called when the timer reaches 0
function timeUp() {
  if (game.answered) return;
  game.answered = true;
  game.streak = 0;
  $("streak").classList.add("hidden");

  revealAnswers(null);
  playWrongSound();
  cardReact("shake");
  emojiRain(["😴", "⏰", "💤"], 8);
  mascotSays("sleepy", pickRandom(TIMEOUT_LINES));

  finishQuestion(false, null); // null = no answer given
}

// Remember the result, update the dot, show the fun fact and the Next button
function finishQuestion(isCorrect, chosenOption) {
  const question = game.questions[game.index];
  game.results.push({
    question: question.text,
    correctAnswer: question.correctAnswer,
    chosen: chosenOption,
    isCorrect: isCorrect
  });

  const dot = $("dots").children[game.index];
  dot.classList.remove("current");
  dot.classList.add(isCorrect ? "right" : "wrong");

  const fact = $("fact");
  fact.textContent = "💡 " + question.fact;
  fact.classList.remove("hidden");

  const nextButton = $("next-btn");
  const isLast = game.index === game.questions.length - 1;
  nextButton.textContent = isLast ? "See my results 🏁" : "Next question →";
  nextButton.classList.remove("hidden");
  nextButton.focus({ preventScroll: true });

  // On small screens, gently scroll so the Next button is visible
  // ("nearest" means: don't scroll at all if it's already on screen)
  nextButton.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function nextQuestion() {
  playClickSound();
  game.index++;
  if (game.index < game.questions.length) {
    window.scrollTo({ top: 0, behavior: "smooth" }); // back to the top for the new question
    showQuestion();
  } else {
    showResults();
  }
}


// ---------------------------------------------------------
// 13. RESULTS
// ---------------------------------------------------------

// One square per question: 🟩 right, 🟥 wrong
function getEmojiGrid() {
  return game.results.map(function (r) { return r.isCorrect ? "🟩" : "🟥"; }).join("");
}

function showResults() {
  stopTimer();
  const total = game.questions.length;
  const correct = game.correctCount;
  const grid = getEmojiGrid();

  // Messages depending on how many were right
  let emoji, title, message, stars;
  if (correct === total) {
    emoji = "👑"; title = "Legend of Aksum!"; stars = 3;
    message = "A perfect score! The emperors would put your face on a coin.";
  } else if (correct >= 8) {
    emoji = "🌟"; title = "Gobez! Brilliant!"; stars = 3;
    message = "You really know your stuff. A perfect score is so close!";
  } else if (correct >= 5) {
    emoji = "☕"; title = "Not bad at all!"; stars = 2;
    message = "Solid game! Grab another buna and go again.";
  } else if (correct >= 2) {
    emoji = "🐐"; title = "Kaldi's goats are worried"; stars = 1;
    message = "Check what you missed below — you'll be surprised how fast you learn!";
  } else {
    emoji = "🦴"; title = "Even Lucy scored more!"; stars = 0;
    message = "And she's 3.2 million years old. Rematch? 😄";
  }

  // Daily Challenge: save today's result (only the first try counts)
  // Normal games: check for a new high score
  let isNewBest = false;
  if (game.isDaily) {
    if (!getTodaysDaily()) {
      saveDailyResult({ grid: grid, correct: correct, points: game.points });
    }
    $("stat-best-label").textContent = "Day streak";
    $("stat-best").textContent = "🔥 " + getDailyStreak();
    $("again-btn").textContent = "🎲 Play the Mix round";
  } else {
    const oldBest = getHighScore(game.category.id);
    isNewBest = game.points > oldBest && game.points > 0;
    if (isNewBest) saveHighScore(game.category.id, game.points);
    $("stat-best-label").textContent = "High score";
    $("stat-best").textContent = Math.max(oldBest, game.points);
    $("again-btn").textContent = "🔄 Play again";
  }

  $("result-emoji").textContent = emoji;
  replayAnimation($("result-emoji"), "result-emoji");
  $("result-title").textContent = title;
  $("result-message").textContent = message;

  $("stars").innerHTML = "";
  for (let i = 0; i < 3; i++) {
    const star = document.createElement("span");
    star.textContent = "⭐";
    if (i >= stars) star.className = "off";
    $("stars").appendChild(star);
  }

  $("emoji-grid").textContent = grid;
  $("stat-correct").textContent = correct + "/" + total;
  $("stat-points").textContent = "0";
  setTimeout(function () { countUp($("stat-points"), 0, game.points, "", 1400); }, 400);
  $("stat-streak").textContent = game.bestStreak;
  $("new-best").classList.toggle("hidden", !isNewBest);

  renderReview();
  showScreen("result");

  if (stars >= 2 || isNewBest) {
    playFanfare();
    confettiRain();
  } else {
    playWrongSound();
  }
}

// Build the "What you missed" list
function renderReview() {
  const missed = game.results.filter(function (r) { return !r.isCorrect; });
  const review = $("review");
  const list = $("review-list");
  list.innerHTML = "";

  if (missed.length === 0) {
    review.classList.add("hidden");
    return;
  }
  review.classList.remove("hidden");
  review.open = false; // start closed
  $("review-title").textContent = "📖 What you missed (" + missed.length + ") — tap to learn";

  missed.forEach(function (r) {
    const item = document.createElement("li");

    const question = document.createElement("p");
    question.className = "review-q";
    question.textContent = r.question;

    const yours = document.createElement("p");
    if (r.chosen === null) {
      yours.className = "review-wrong timeout";
      yours.textContent = "⏰ No answer (time ran out)";
    } else {
      yours.className = "review-wrong";
      yours.textContent = "❌ " + r.chosen;
    }

    const right = document.createElement("p");
    right.className = "review-right";
    right.textContent = "✅ " + r.correctAnswer;

    item.append(question, yours, right);
    list.appendChild(item);
  });
}

// Share the score with the 🟩🟥 grid
function shareScore() {
  if (game.isDaily) {
    shareText(dailyShareText({ grid: getEmojiGrid(), correct: game.correctCount, points: game.points }));
    return;
  }
  shareText(
    "Ethio Quiz 🇪🇹 " + game.category.icon + " " + game.category.name + "\n" +
    getEmojiGrid() + "\n" +
    game.correctCount + "/" + game.questions.length + " · " + game.points + " pts — can you beat me?"
  );
}

function goHome() {
  stopTimer();
  renderDaily();            // refresh the daily card
  renderCategories();       // refresh the high scores on the cards
  showScreen("home");
}


// ---------------------------------------------------------
// 14. BUTTONS & KEYBOARD
// ---------------------------------------------------------
$("next-btn").addEventListener("click", nextQuestion);
$("fifty-btn").addEventListener("click", useFiftyFifty);
$("quit-btn").addEventListener("click", function () { playClickSound(); goHome(); });
$("logo").addEventListener("click", goHome);
$("home-btn").addEventListener("click", function () { playClickSound(); goHome(); });
$("share-btn").addEventListener("click", shareScore);

$("again-btn").addEventListener("click", function () {
  playClickSound();
  // After the Daily Challenge, "play again" starts a Mix round instead
  startGame(game.isDaily ? "mix" : game.category.id);
});

$("daily-card").addEventListener("click", function () {
  playClickSound();
  const today = getTodaysDaily();
  if (today) {
    shareText(dailyShareText(today));  // already played: share the result
  } else {
    startGame("daily");
  }
});

const soundButton = $("sound-btn");
soundButton.textContent = soundOn ? "🔊" : "🔇";
soundButton.addEventListener("click", function () {
  soundButton.textContent = toggleSound() ? "🔊" : "🔇";
});

// Keys 1–4 pick an answer, 5 uses the 50/50, Enter goes to the next question
document.addEventListener("keydown", function (event) {
  if (!screens.quiz.classList.contains("active")) return;
  // Ctrl+1, Cmd+2 etc. are browser shortcuts (switch tabs), not answers
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const number = Number(event.key);
  if (number >= 1 && number <= 4 && !game.answered) {
    const button = $("answers").children[number - 1];
    if (button) button.click();
  }
  if (event.key === "5") useFiftyFifty();

  if (event.key === "Enter" && game.answered && document.activeElement !== $("next-btn")) {
    nextQuestion();
  }
});


// ---------------------------------------------------------
// 15. START!
// ---------------------------------------------------------
renderDaily();
renderCategories();
