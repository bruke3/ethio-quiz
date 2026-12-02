// =========================================================
// EFFECTS: sounds, confetti, floating points and falling emoji
//
// Everything here is made with code — there are no sound or
// image files to download, which keeps the app light and fast.
// =========================================================


// ---------------------------------------------------------
// 1. SOUNDS (using the browser's built-in Web Audio API)
// ---------------------------------------------------------

// ---------------------------------------------------------
// 0. SAFE SAVING (used by this file and script.js)
// The browser's localStorage can be blocked (some privacy settings, or
// "block all cookies") and then every use of it throws an error. These
// helpers make the game keep working; it just won't remember scores.
// ---------------------------------------------------------
function storageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    // Storage blocked or full: nothing we can do, and the game still works
  }
}


// Remember if the player turned the sound off last time
let soundOn = storageGet("ethioQuiz.sound") !== "off";
let audioContext = null;

// Browsers only allow sound after the user clicks something.
//
// PERFORMANCE: starting the audio "engine" opens the computer's sound device,
// which can freeze the page for up to a second the first time. So we never
// start it in the middle of a click. Instead, right AFTER the first click has
// been drawn on screen, we start it in the background. (Only that very first
// little click sound is skipped; every sound after it plays normally.)
let audioStarting = false;

function startAudioEngine() {
  if (audioContext || audioStarting) return;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return; // very old browser: no sound, no problem
  audioStarting = true;
  // requestAnimationFrame + setTimeout = "after the next frame has been painted"
  requestAnimationFrame(function () {
    setTimeout(function () {
      audioContext = new AudioEngine();
      audioStarting = false;
    }, 0);
  });
}

// The first click or key press anywhere starts the engine (after the click is drawn)
document.addEventListener("click", startAudioEngine, { once: true });
document.addEventListener("keydown", startAudioEngine, { once: true });

function getAudio() {
  if (!audioContext) {
    startAudioEngine();
    return null; // not ready yet: skip this one sound
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

// Play one musical note.
//   frequency -> how high the note is (440 = the note A)
//   delay     -> seconds to wait before playing
//   length    -> how long the note lasts (seconds)
//   wave      -> "sine" (soft), "triangle" (bright), "square"/"sawtooth" (buzzy)
//   slideTo   -> optional: slide the pitch to this frequency (for "wah-wah")
function playNote(frequency, delay, length, wave = "sine", volume = 0.2, slideTo = null) {
  if (!soundOn) return;
  const audio = getAudio();
  if (!audio) return;

  const start = audio.currentTime + delay;
  const oscillator = audio.createOscillator(); // makes the tone
  const gain = audio.createGain();             // controls the volume

  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + length);

  // Fade in quickly, then fade out (avoids "clicking" noises)
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);

  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + length + 0.05);
}

// Happy rising "ding-ding-ding-DING!"
function playCorrectSound() {
  [523, 659, 784, 1047].forEach(function (freq, i) {
    playNote(freq, i * 0.08, 0.3, "triangle", 0.2);
  });
}

// Funny sad trombone: "wah... wah... wahhhh"
function playWrongSound() {
  playNote(311, 0.00, 0.35, "sawtooth", 0.07, 294);
  playNote(294, 0.35, 0.35, "sawtooth", 0.07, 277);
  playNote(277, 0.70, 0.90, "sawtooth", 0.07, 196);
}

// Short tick for the last seconds of the timer
function playTickSound() {
  playNote(1200, 0, 0.05, "square", 0.04);
}

// Extra sparkly sound for streaks
function playStreakSound() {
  [784, 988, 1175, 1568, 1976].forEach(function (freq, i) {
    playNote(freq, 0.3 + i * 0.06, 0.25, "sine", 0.12);
  });
}

// Little victory tune for the results screen
function playFanfare() {
  const melody = [523, 523, 523, 659, 784, 659, 784, 1047];
  const times  = [0, 0.12, 0.24, 0.36, 0.6, 0.75, 0.9, 1.1];
  melody.forEach(function (freq, i) {
    playNote(freq, times[i], 0.3, "triangle", 0.18);
  });
}

// Gentle click when tapping buttons
function playClickSound() {
  playNote(600, 0, 0.06, "sine", 0.08);
}

function toggleSound() {
  soundOn = !soundOn;
  storageSet("ethioQuiz.sound", soundOn ? "on" : "off");
  if (soundOn) playClickSound();
  return soundOn;
}


// ---------------------------------------------------------
// 2. CONFETTI (little coloured papers drawn on a <canvas>)
// ---------------------------------------------------------
// People who turn off animations in their device settings get a calmer app
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// "Lite mode" for slower devices: few CPU cores, little memory, or Data Saver on.
// The CSS then stops the never-ending background animations (see style.css section 14)
// and we throw less confetti.
const isLite = reduceMotion ||
  (navigator.hardwareConcurrency || 8) <= 4 ||
  (navigator.deviceMemory || 8) <= 4 ||
  (navigator.connection && navigator.connection.saveData) === true;
if (isLite) document.documentElement.classList.add("lite");

const canvas = document.getElementById("confetti-canvas");
const ctx = canvas.getContext("2d");
// Bright colours that glow on the dark background
const CONFETTI_COLORS = ["#2fd27a", "#ffc53d", "#ff5a4e", "#4c8dff", "#ffe07a", "#ffffff"];
const MAX_PIECES = isLite ? 150 : 400;   // a hard cap, so quick clicking can't pile up thousands
let confettiPieces = [];
let confettiRunning = false;
let lastFrameTime = 0;

// Make the canvas the same size as the window.
// Resizing wipes the canvas, so only do it when the size really changed.
function resizeCanvas() {
  if (canvas.width !== window.innerWidth) canvas.width = window.innerWidth;
  if (canvas.height !== window.innerHeight) canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas, { passive: true });

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

// How many pieces we may still add without going over the cap
function confettiRoom(amount) {
  if (isLite) amount = Math.round(amount / 2);
  return Math.max(0, Math.min(amount, MAX_PIECES - confettiPieces.length));
}

// Explode confetti from one point (x, y) — used for correct answers
function confettiBurst(x, y, amount = 70) {
  amount = confettiRoom(amount);
  for (let i = 0; i < amount; i++) {
    confettiPieces.push({
      x: x,
      y: y,
      speedX: randomBetween(-9, 9),
      speedY: randomBetween(-13, -4),
      size: randomBetween(6, 11),
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rotation: randomBetween(0, Math.PI * 2),
      spin: randomBetween(-0.3, 0.3),
      round: Math.random() < 0.3,   // 30% little circles, the rest paper strips
      life: 140
    });
  }
  startConfetti();
}

// Let confetti rain from the top of the screen — used for great results
function confettiRain(amount = 180) {
  amount = confettiRoom(amount);
  for (let i = 0; i < amount; i++) {
    confettiPieces.push({
      x: randomBetween(0, canvas.width),
      y: randomBetween(-canvas.height, 0),
      speedX: randomBetween(-2, 2),
      speedY: randomBetween(2, 5),
      size: randomBetween(6, 11),
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rotation: randomBetween(0, Math.PI * 2),
      spin: randomBetween(-0.2, 0.2),
      round: Math.random() < 0.3,
      life: 400
    });
  }
  startConfetti();
}

function startConfetti() {
  if (!confettiRunning) {
    confettiRunning = true;
    lastFrameTime = performance.now();
    requestAnimationFrame(drawConfetti);
  }
}

// Runs once per screen refresh while there is confetti on screen.
// "step" makes the movement depend on TIME, not on frames, so confetti falls
// at the same speed on a 60Hz phone, a 120Hz laptop, or a slow old device.
function drawConfetti(now) {
  const step = Math.min(3, (now - lastFrameTime) / (1000 / 60)); // 1 = one 60fps frame
  lastFrameTime = now;
  const drag = Math.pow(0.99, step);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Update + draw every piece, and keep only the ones still alive
  // (done "in place" so we don't create a new array 60 times a second)
  let alive = 0;
  for (let i = 0; i < confettiPieces.length; i++) {
    const p = confettiPieces[i];
    p.speedY += 0.3 * step;   // gravity pulls it down
    p.speedX *= drag;         // air slows it a little
    p.x += p.speedX * step;
    p.y += p.speedY * step;
    p.rotation += p.spin * step;
    p.life -= step;
    if (p.life <= 0 || p.y > canvas.height + 30) continue; // finished or off screen

    // setTransform moves + rotates in one cheap call (no save/restore needed)
    const cos = Math.cos(p.rotation);
    const sin = Math.sin(p.rotation);
    ctx.setTransform(cos, sin, -sin, cos, p.x, p.y);
    ctx.globalAlpha = Math.min(1, p.life / 40); // fade out at the end
    ctx.fillStyle = p.color;
    if (p.round) {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Squash the strip with the rotation so it looks like it flips in 3D
      const flip = Math.cos(p.rotation * 2);
      ctx.fillRect(-p.size / 2, -p.size / 4 * flip, p.size, p.size / 2 * flip);
    }
    confettiPieces[alive++] = p;
  }
  confettiPieces.length = alive;

  if (alive > 0) {
    requestAnimationFrame(drawConfetti);
  } else {
    confettiRunning = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}


// ---------------------------------------------------------
// 3. FLOATING POINTS ("+150" that flies up and fades)
// ---------------------------------------------------------
function floatText(text, x, y) {
  const el = document.createElement("div");
  el.className = "float-points";
  el.textContent = text;
  el.style.left = x + "px";
  el.style.top = y + "px";
  document.body.appendChild(el);
  // Remove it from the page when its animation ends
  el.addEventListener("animationend", function () { el.remove(); });
}


// ---------------------------------------------------------
// 4. FALLING EMOJI (for funny wrong-answer reactions)
// ---------------------------------------------------------
function emojiRain(emojis, amount = 10) {
  if (isLite) amount = Math.ceil(amount / 2);
  // Build them all off-page first, then add them in ONE go (one layout instead of many)
  const batch = document.createDocumentFragment();
  for (let i = 0; i < amount; i++) {
    const el = document.createElement("div");
    el.className = "falling-emoji";
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.left = randomBetween(0, 95) + "vw";
    el.style.animationDuration = randomBetween(1.6, 2.8) + "s";
    el.style.animationDelay = randomBetween(0, 0.5) + "s";
    el.addEventListener("animationend", function () { el.remove(); });
    batch.appendChild(el);
  }
  document.body.appendChild(batch);
}


// ---------------------------------------------------------
// 5. MOTION: background parallax, 3D card tilt, click ripples
// ---------------------------------------------------------

// Mice can fire pointermove hundreds of times a second, more than the screen
// can show. So we only REMEMBER the newest position here, and do the work
// once per screen refresh in updateMotion().
const background = document.getElementById("bg");
const TILT_CARDS = ".category-card, .daily-card";
let latestPointer = null;
let motionQueued = false;
let tiltedCard = null;

function resetTilt(card) {
  card.style.setProperty("--rx", "0deg");
  card.style.setProperty("--ry", "0deg");
}

document.addEventListener("pointermove", function (event) {
  if (event.pointerType !== "mouse") return;   // touch screens: no tilt or parallax
  latestPointer = event;
  if (!motionQueued) {
    motionQueued = true;
    requestAnimationFrame(updateMotion);
  }
}, { passive: true });

function updateMotion() {
  motionQueued = false;
  const event = latestPointer;

  // 1. The background lights drift a little with the mouse
  if (!isLite) {
    background.style.setProperty("--px", (event.clientX / window.innerWidth - 0.5).toFixed(3));
    background.style.setProperty("--py", (event.clientY / window.innerHeight - 0.5).toFixed(3));
  }

  // 2. The card under the mouse tilts towards it, and a soft spotlight follows
  const card = event.target.closest && event.target.closest(TILT_CARDS);
  if (tiltedCard && tiltedCard !== card) resetTilt(tiltedCard); // mouse moved off it
  tiltedCard = card;
  if (!card) return;
  const box = card.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;   // 0 = left edge, 1 = right edge
  const y = (event.clientY - box.top) / box.height;   // 0 = top, 1 = bottom
  card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
  card.style.setProperty("--my", (y * 100).toFixed(1) + "%");

  if (reduceMotion) return;
  const strength = card.classList.contains("daily-card") ? 0.3 : 1; // the wide card tilts less
  card.style.setProperty("--rx", ((0.5 - y) * 10 * strength).toFixed(2) + "deg");
  card.style.setProperty("--ry", ((x - 0.5) * 12 * strength).toFixed(2) + "deg");
}

document.addEventListener("pointerout", function (event) {
  const card = event.target.closest && event.target.closest(TILT_CARDS);
  if (card && !card.contains(event.relatedTarget)) {
    resetTilt(card);
    if (tiltedCard === card) tiltedCard = null;
  }
}, { passive: true });

// A ripple of light spreads from where you click a button
document.addEventListener("pointerdown", function (event) {
  if (reduceMotion) return;
  const target = event.target.closest && event.target.closest(".btn, .answer-btn, .category-card, .daily-card");
  if (!target || target.disabled) return;

  const box = target.getBoundingClientRect();
  const size = Math.max(box.width, box.height) * 2;
  const ripple = document.createElement("span");
  ripple.className = "ripple";
  ripple.style.width = size + "px";
  ripple.style.height = size + "px";
  ripple.style.left = (event.clientX - box.left - size / 2) + "px";
  ripple.style.top = (event.clientY - box.top - size / 2) + "px";
  // Put it FIRST inside the button: script.js reads the answer text from the last child
  target.prepend(ripple);
  ripple.addEventListener("animationend", function () { ripple.remove(); });
}, { passive: true });


// ---------------------------------------------------------
// 6. COUNT-UP NUMBERS (points tick up instead of jumping)
// ---------------------------------------------------------
function countUp(element, from, to, prefix = "", duration = 900) {
  if (reduceMotion || from === to) {
    element.textContent = prefix + to;
    return;
  }
  // Remember the newest target, so a quick second call wins over an older one
  element.dataset.countTo = to;
  const start = performance.now();

  function step(now) {
    if (Number(element.dataset.countTo) !== to) return; // a newer count took over
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);        // fast at first, then slows down
    element.textContent = prefix + Math.round(from + (to - from) * eased);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
