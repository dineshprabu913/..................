"use strict";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const HAPPY_MESSAGES = [
  "You are magical, Priya! ✨",
  "Keep shining, beautiful soul! 💗",
  "You deserve all the happiness! 🌸",
  "Today is your day to sparkle! 🎀",
  "Never stop being wonderful! 🦋",
  "Sending you a pocket full of sunshine! ☀️"
];
const PRIZES = [
  "You are amazing! 💗", "A virtual hug for you! 🧸",
  "Take a little break! 🌸", "Keep smiling! 😊",
  "Sweet treat time! 🍰", "You are a superstar! ⭐"
];
const EMOJIS = ["🍓", "🍒", "🧁", "🐻", "🌸", "🍰", "🦋", "🍭"];
const QUESTIONS = [
  { q: "Which animal says meow?", options: ["🐶 Dog", "🐱 Cat", "🐰 Rabbit"], answer: 1 },
  { q: "Which one is a sweet dessert?", options: ["🍰 Cake", "🥦 Broccoli", "🥕 Carrot"], answer: 0 },
  { q: "Which planet do we live on?", options: ["🔴 Mars", "🌍 Earth", "🪐 Saturn"], answer: 1 },
  { q: "What comes after Friday?", options: ["Sunday", "Monday", "Saturday"], answer: 2 },
  { q: "Which one is a flower?", options: ["🌸 Cherry blossom", "🚗 Car", "⚽ Ball"], answer: 0 }
];

let score = Number(localStorage.getItem("priya-paradise-score") || 0);
let activeGame = "";
let toastTimer;
let memoryCards = [], flippedCards = [], matchedCards = [], memoryMoves = 0, memoryLock = false;
let bubbleCount = 0, bubbleTime = 20, bubbleInterval = null;
let wheelTimer = null;
let reactionTimer = null, reactionState = "idle", reactionStart = 0;
let quizIndex = 0, quizScore = 0, quizDone = false;
let petHappiness = 60, petLevel = 1, petName = "Mochi";
let giftOpened = false;

function updateScore() {
  $("#scoreValue").textContent = score;
  $("#statScore").textContent = score;
  localStorage.setItem("priya-paradise-score", String(score));
}
function earn(points, message) {
  score += points;
  updateScore();
  if (message) showToast(message);
}
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2000);
}
function goHome() {
  clearInterval(bubbleInterval);
  clearInterval(catchInterval);
  clearInterval(catchClock);
  clearTimeout(reactionTimer);
  clearTimeout(wheelTimer);
  activeGame = "";
  $("#activeGame").classList.add("hidden");
  $("#gamesGrid").classList.remove("hidden");
  $("#games").scrollIntoView({ behavior: "smooth", block: "start" });
}
function openGame(name) {
  clearInterval(bubbleInterval);
  clearInterval(catchInterval);
  clearInterval(catchClock);
  clearTimeout(reactionTimer);
  clearTimeout(wheelTimer);
  activeGame = name;
  $("#gamesGrid").classList.add("hidden");
  $("#activeGame").classList.remove("hidden");
  renderGame(name);
  $("#activeGame").scrollIntoView({ behavior: "smooth", block: "start" });
}
function gameHeader(emoji, eyebrow, title, description) {
  return `<div class="game-heading"><span class="game-emoji">${emoji}</span><div><p class="eyebrow">${eyebrow}</p><h2>${title}</h2><p>${description}</p></div></div>`;
}
function renderGame(name) {
  const content = $("#gameContent");
  const views = {
    tic: renderTic,
    memory: renderMemory,
    bubble: renderBubble,
    wheel: renderWheel,
    reaction: renderReaction,
    quiz: renderQuiz,
    pet: renderPet,
    gift: renderGift,
    catch: renderCatch,
    rps: renderRps,
    simon: renderSimon,
    number: renderNumber,
    compliment: renderCompliment,
    lucky: renderLucky,
    gallery: renderGallery
  };
  content.innerHTML = `<div class="game-panel">${(views[name] || renderTic)()}</div>`;
  bindGameEvents(name);
}

/* Tic Tac Toe */
let ticBoard = Array(9).fill("");
let ticPlayer = "X";
function ticWinner(squares) {
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  return lines.find(([a,b,c]) => squares[a] && squares[a] === squares[b] && squares[a] === squares[c]);
}
function renderTic() {
  ticBoard = Array(9).fill("");
  ticPlayer = "X";
  return `${gameHeader("⭕","TWO PLAYER GAME","Tic Tac Toe","Take turns and get three in a row.")}
    <div class="tic-status" id="ticStatus">Player X's turn</div>
    <div class="tic-board">${ticBoard.map((_,i) => `<button class="tic-cell" data-tic="${i}" aria-label="Square ${i+1}"></button>`).join("")}</div>
    <button class="primary-button" id="ticReset">Play again</button>`;
}
function playTic(index) {
  if (ticBoard[index] || ticWinner(ticBoard) || ticBoard.every(Boolean)) return;
  ticBoard[index] = ticPlayer;
  const cell = document.querySelector(`[data-tic="${index}"]`);
  cell.textContent = ticPlayer;
  cell.classList.toggle("x", ticPlayer === "X");
  cell.classList.toggle("o", ticPlayer === "O");
  const win = ticWinner(ticBoard);
  if (win) {
    $("#ticStatus").textContent = `Player ${ticPlayer} wins! 🎉`;
    earn(30, "You won! +30 points");
  } else if (ticBoard.every(Boolean)) {
    $("#ticStatus").textContent = "It's a draw! 💗";
  } else {
    ticPlayer = ticPlayer === "X" ? "O" : "X";
    $("#ticStatus").textContent = `Player ${ticPlayer}'s turn`;
  }
}
function resetTic() { renderGame("tic"); }

/* Memory Match */
function shuffle(items) { return [...items].sort(() => Math.random() - 0.5); }
function renderMemory() {
  memoryCards = shuffle([...EMOJIS, ...EMOJIS]);
  flippedCards = []; matchedCards = []; memoryMoves = 0; memoryLock = false;
  return `${gameHeader("🧠","MATCHING GAME","Memory Match","Find all 8 matching pairs.")}
    <div class="game-stats"><span>Moves: <b id="memoryMoves">0</b></span><span>Pairs: <b id="memoryPairs">0/8</b></span></div>
    <div class="memory-grid">${memoryCards.map((_,i) => `<button class="memory-card" data-memory="${i}" aria-label="Memory card ${i+1}">?</button>`).join("")}</div>
    <p id="memoryDone" class="success-message"></p>
    <button class="secondary-button" id="memoryReset">Shuffle and restart</button>`;
}
function flipMemory(index) {
  if (memoryLock || flippedCards.includes(index) || matchedCards.includes(index)) return;
  flippedCards.push(index);
  const button = document.querySelector(`[data-memory="${index}"]`);
  button.textContent = memoryCards[index];
  button.classList.add("revealed");
  if (flippedCards.length === 2) {
    memoryMoves++;
    $("#memoryMoves").textContent = memoryMoves;
    const [a,b] = flippedCards;
    if (memoryCards[a] === memoryCards[b]) {
      matchedCards.push(a,b);
      flippedCards = [];
      $("#memoryPairs").textContent = `${matchedCards.length / 2}/8`;
      if (matchedCards.length === 16) {
        $("#memoryDone").textContent = "Amazing! You found every pair! 🎉";
        earn(50, "All pairs found! +50 points");
      }
    } else {
      memoryLock = true;
      setTimeout(() => {
        [a,b].forEach(i => {
          const card = document.querySelector(`[data-memory="${i}"]`);
          if (card) { card.textContent = "?"; card.classList.remove("revealed"); }
        });
        flippedCards = [];
        memoryLock = false;
      }, 850);
    }
  }
}

/* Bubble Pop */
function renderBubble() {
  bubbleCount = 0; bubbleTime = 20;
  return `${gameHeader("🫧","20 SECOND CHALLENGE","Bubble Pop","Tap the big bubble as many times as possible.")}
    <div class="game-stats"><span>Time: <b id="bubbleTime">20s</b></span><span>Popped: <b id="bubbleCount">0</b></span></div>
    <button class="big-bubble bubble-idle" id="bubbleButton" disabled>🌸</button>
    <button class="primary-button" id="bubbleStart">Start popping!</button>
    <p class="soft-note" id="bubbleResult">Ready, Priya? 💗</p>`;
}
function startBubble() {
  bubbleCount = 0; bubbleTime = 20;
  $("#bubbleCount").textContent = "0";
  $("#bubbleTime").textContent = "20s";
  $("#bubbleButton").disabled = false;
  $("#bubbleButton").textContent = "🫧";
  $("#bubbleStart").disabled = true;
  $("#bubbleResult").textContent = "Keep going, Priya! 💗";
  clearInterval(bubbleInterval);
  bubbleInterval = setInterval(() => {
    bubbleTime--;
    $("#bubbleTime").textContent = `${bubbleTime}s`;
    if (bubbleTime <= 0) {
      clearInterval(bubbleInterval);
      $("#bubbleButton").disabled = true;
      $("#bubbleStart").disabled = false;
      $("#bubbleStart").textContent = "Play again";
      $("#bubbleResult").textContent = `Time's up! You popped ${bubbleCount} bubbles!`;
      earn(Math.floor(bubbleCount / 5) * 5, "Bubble game completed!");
    }
  }, 1000);
}
function popBubble() {
  if (bubbleTime <= 0) return;
  bubbleCount++;
  $("#bubbleCount").textContent = bubbleCount;
}

/* Lucky Wheel */
function renderWheel() {
  return `${gameHeader("🎡","A LITTLE LUCK","Lucky Wheel","Spin to reveal your happy message.")}
    <div class="wheel-art" id="wheelArt"><span>🎀</span><span>🌸</span><span>🧁</span><span>💗</span><span>⭐</span><span>🦋</span></div>
    <button class="primary-button" id="spinButton">Spin the wheel</button>
    <div id="wheelResult" class="result-card hidden"></div>`;
}
function spinWheel() {
  const button = $("#spinButton");
  button.disabled = true; button.textContent = "Spinning...";
  $("#wheelArt").classList.add("wheel-spin");
  wheelTimer = setTimeout(() => {
    const result = PRIZES[Math.floor(Math.random() * PRIZES.length)];
    $("#wheelResult").textContent = result;
    $("#wheelResult").classList.remove("hidden");
    $("#wheelArt").classList.remove("wheel-spin");
    button.disabled = false; button.textContent = "Spin again";
    earn(10, "Thanks for spinning! +10 points");
  }, 1500);
}

/* Reaction Test */
function renderReaction() {
  reactionState = "idle";
  return `${gameHeader("⚡","REFLEX CHALLENGE","Reaction Test","Wait for green, then tap as quickly as you can.")}
    <button class="reaction-zone" id="reactionZone">Tap to start</button>
    <div class="result-card hidden" id="reactionResult"></div>`;
}
function startReaction() {
  reactionState = "waiting";
  const zone = $("#reactionZone");
  zone.className = "reaction-zone waiting";
  zone.textContent = "Wait for green...";
  $("#reactionResult").classList.add("hidden");
  reactionTimer = setTimeout(() => {
    reactionState = "ready";
    zone.className = "reaction-zone ready";
    zone.textContent = "TAP NOW!";
    window.reactionStartTime = performance.now();
  }, 1800 + Math.random() * 3000);
}
function clickReaction() {
  const zone = $("#reactionZone");
  if (reactionState === "idle" || reactionState === "early" || reactionState === "done") {
    startReaction();
  } else if (reactionState === "waiting") {
    clearTimeout(reactionTimer);
    reactionState = "early";
    zone.className = "reaction-zone early";
    zone.textContent = "Too early! Tap to try again";
  } else if (reactionState === "ready") {
    const ms = Math.round(performance.now() - window.reactionStartTime);
    reactionState = "done";
    zone.className = "reaction-zone done";
    zone.textContent = "Great reaction! Tap to retry";
    $("#reactionResult").textContent = `Your time: ${ms} ms`;
    $("#reactionResult").classList.remove("hidden");
    earn(20, "Nice reflexes! +20 points");
  }
}

/* Emoji Quiz */
function renderQuiz() {
  quizIndex = 0; quizScore = 0; quizDone = false;
  return `${gameHeader("❓","QUICK QUIZ","Emoji Quiz","Choose the correct answer.")}
    <div id="quizArea"></div>`;
}
function showQuestion() {
  const area = $("#quizArea");
  if (quizDone) {
    area.innerHTML = `<div class="result-card quiz-result"><span style="font-size:40px">🏆</span><h3>Quiz completed!</h3><p>You got ${quizScore} out of ${QUESTIONS.length} correct.</p><button class="primary-button" id="quizAgain">Try again</button></div>`;
    $("#quizAgain").addEventListener("click", () => { quizIndex = 0; quizScore = 0; quizDone = false; showQuestion(); });
    return;
  }
  const item = QUESTIONS[quizIndex];
  area.innerHTML = `<div class="quiz-progress">Question ${quizIndex + 1} of ${QUESTIONS.length}</div>
    <h3 class="quiz-question">${item.q}</h3>
    <div class="quiz-options">${item.options.map((option,i) => `<button data-answer="${i}">${option}</button>`).join("")}</div>`;
  $$("[data-answer]").forEach(button => button.addEventListener("click", () => {
    const chosen = Number(button.dataset.answer);
    if (chosen === item.answer) { quizScore++; earn(10, "Correct answer! +10 points"); }
    if (quizIndex === QUESTIONS.length - 1) quizDone = true;
    else quizIndex++;
    showQuestion();
  }));
}

/* Virtual Pet */
function renderPet() {
  petHappiness = 60; petLevel = 1; petName = "Mochi";
  return `${gameHeader("🐻","YOUR LITTLE FRIEND","Virtual Pet","Give Mochi some love and care.")}
    <div class="pet-stage"><div class="pet-character">🐻</div><h3 id="petNameDisplay">Mochi</h3><p id="petMood">Level 1 · Feeling good!</p></div>
    <div class="happiness-label"><span>Happiness</span><b id="happinessValue">60%</b></div>
    <div class="happiness-track"><span id="happinessBar" style="width:60%"></span></div>
    <div class="pet-actions"><button data-care="10" data-label="Fed">🍓 Feed</button><button data-care="15" data-label="Played with">🎾 Play</button><button data-care="8" data-label="Cuddled">💗 Cuddle</button></div>
    <label class="field-label">Pet's name<input id="petNameInput" value="Mochi" maxlength="18"></label>`;
}
function updatePet(amount, label) {
  petHappiness = Math.min(100, petHappiness + amount);
  petLevel++;
  $("#happinessValue").textContent = `${petHappiness}%`;
  $("#happinessBar").style.width = `${petHappiness}%`;
  $("#petMood").textContent = `Level ${petLevel} · ${petHappiness >= 80 ? "Super happy!" : "Feeling good!"}`;
  earn(5, `${label} Mochi! +5 points`);
}

/* Mystery Gift, lucky message and gallery */
function renderGift() {
  giftOpened = false;
  return `${gameHeader("🎁","A SURPRISE FOR YOU","Mystery Gift","There is something sweet inside.")}
    <button class="gift-box" id="giftBox" aria-label="Open mystery gift">🎁</button>
    <button class="primary-button" id="openGiftButton">Open my gift</button>
    <div class="result-card hidden" id="giftResult"></div>`;
}
function openGift() {
  if (giftOpened) return;
  giftOpened = true;
  $("#giftBox").textContent = "💝";
  $("#giftBox").classList.add("opened");
  $("#giftResult").textContent = "Priya, you make the world a little brighter. Keep smiling! 💗✨";
  $("#giftResult").classList.remove("hidden");
  $("#openGiftButton").disabled = true;
  earn(15, "A little surprise for you! +15 points");
}
function renderLucky() {
  return `${gameHeader("💌","A NOTE FOR YOU","Lucky Message","Tap for a little dose of happiness.")}
    <div class="message-envelope">💌</div>
    <button class="primary-button" id="newMessage">Get a happy message</button>
    <div class="result-card hidden" id="luckyResult"></div>`;
}
function newLuckyMessage() {
  $("#luckyResult").textContent = HAPPY_MESSAGES[Math.floor(Math.random() * HAPPY_MESSAGES.length)];
  $("#luckyResult").classList.remove("hidden");
}
function renderGallery() {
  const saved = localStorage.getItem("priya-gallery-note") || "Little moments, big happiness! 💗";
  return `${gameHeader("📸","YOUR HAPPY CORNER","Memory Gallery","Add a little note to this pink paradise.")}
    <div class="gallery-grid"><div>🌷<small>Bloom</small></div><div>🧁<small>Sweet days</small></div><div>🦋<small>Dream big</small></div><div>🌈<small>Good vibes</small></div></div>
    <label class="field-label">Your happy note<textarea id="galleryNote" rows="3" maxlength="120">${escapeHTML(saved)}</textarea></label>
    <div class="result-card" id="galleryPreview">${escapeHTML(saved)}</div>
    <p class="soft-note">You can customize this gallery with your own photos later.</p>`;
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}


/* Extra games: Catch Hearts, Rock Paper Scissors, Color Memory, Number Guess, Compliment Machine */
let catchScore = 0, catchTime = 20, catchInterval = null, catchClock = null;
let simonPattern = [], simonInput = [], simonBusy = false, simonLevel = 0;
let secretNumber = 0, numberAttempts = 0;
const COMPLIMENTS = [
  "Your kindness makes ordinary days feel special. 💗",
  "You have a sparkle that is completely your own. ✨",
  "Your smile is a little sunshine on cloudy days. ☀️",
  "You are stronger, smarter and more wonderful than you know. 🌷",
  "The world is lucky to have your lovely energy. 🦋",
  "You make being yourself look beautiful. 🎀",
  "Never forget: you are one of a kind. 💕"
];
function renderCatch() {
  catchScore = 0; catchTime = 20;
  return `${gameHeader("💗","CATCHING CHALLENGE","Catch the Hearts","Catch as many floating hearts as you can in 20 seconds.")}
    <div class="game-stats"><span>Time: <b id="catchTime">20s</b></span><span>Caught: <b id="catchScore">0</b></span></div>
    <div class="catch-arena" id="catchArena"><p id="catchHint" style="padding:18px;color:#bb6b91;font-weight:800">Press start, then tap the hearts! 💕</p></div>
    <button class="primary-button" id="catchStart">Start catching!</button>
    <p class="soft-note" id="catchResult">Ready, set, catch! 🌸</p>`;
}
function spawnCatchHeart() {
  const arena = $("#catchArena");
  if (!arena || catchTime <= 0) return;
  const heart = document.createElement("button");
  heart.className = "catch-heart";
  heart.type = "button";
  heart.textContent = ["💗","💖","💕","💝","❤️"][Math.floor(Math.random()*5)];
  heart.style.left = `${Math.random()*82+5}%`;
  heart.style.top = "-35px";
  heart.setAttribute("aria-label","Catch heart");
  heart.addEventListener("click", () => {
    if (catchTime <= 0) return;
    catchScore++;
    $("#catchScore").textContent = catchScore;
    heart.remove();
  });
  arena.appendChild(heart);
  setTimeout(() => heart.remove(), 3900);
}
function startCatch() {
  catchScore = 0; catchTime = 20;
  $("#catchScore").textContent = "0"; $("#catchTime").textContent = "20s";
  $("#catchHint")?.remove();
  $("#catchStart").disabled = true;
  $("#catchStart").textContent = "Catch those hearts!";
  clearInterval(catchInterval); clearInterval(catchClock);
  spawnCatchHeart();
  catchInterval = setInterval(spawnCatchHeart, 550);
  catchClock = setInterval(() => {
    catchTime--;
    $("#catchTime").textContent = `${catchTime}s`;
    if (catchTime <= 0) {
      clearInterval(catchInterval); clearInterval(catchClock);
      $("#catchStart").disabled = false; $("#catchStart").textContent = "Play again";
      $("#catchResult").textContent = `You caught ${catchScore} hearts! You are a heart-catching superstar! 💗`;
      earn(catchScore, `You caught ${catchScore} hearts! +${catchScore} points`);
    }
  }, 1000);
}
function renderRps() {
  return `${gameHeader("✊","QUICK BATTLE","Rock Paper Scissors","Choose your move and challenge the pink bot!")}
    <div class="rps-choices"><button data-rps="rock" aria-label="Rock">✊</button><button data-rps="paper" aria-label="Paper">✋</button><button data-rps="scissors" aria-label="Scissors">✌️</button></div>
    <div class="result-card" id="rpsResult">Your move is waiting! 🌸</div>
    <p class="soft-note" id="rpsScore">Wins: 0 · Draws: 0 · Bot wins: 0</p>`;
}
let rpsWins = 0, rpsDraws = 0, rpsLosses = 0;
function playRps(player) {
  const moves = ["rock","paper","scissors"];
  const bot = moves[Math.floor(Math.random()*3)];
  const icons = {rock:"✊",paper:"✋",scissors:"✌️"};
  let outcome = "It's a draw!";
  if (player !== bot) {
    if ((player==="rock"&&bot==="scissors")||(player==="paper"&&bot==="rock")||(player==="scissors"&&bot==="paper")) {
      outcome = "You win this round! 🎉"; rpsWins++; earn(8,"You beat the bot! +8 points");
    } else { outcome = "The bot wins this round! Try again 💗"; rpsLosses++; }
  } else rpsDraws++;
  $("#rpsResult").textContent = `${icons[player]} You  ·  ${icons[bot]} Bot — ${outcome}`;
  $("#rpsScore").textContent = `Wins: ${rpsWins} · Draws: ${rpsDraws} · Bot wins: ${rpsLosses}`;
}
function renderSimon() {
  simonPattern=[]; simonInput=[]; simonBusy=false; simonLevel=0;
  return `${gameHeader("🎨","COLOR MEMORY","Color Memory","Watch the colors light up, then repeat the pattern.")}
    <div class="game-stats"><span>Level: <b id="simonLevel">0</b></span><span id="simonStatus">Ready?</span></div>
    <div class="color-pad">${["#f48fb1","#9b83c9","#83c9dc","#f4c66b"].map((color,i)=>`<button data-color="${i}" style="background:${color}" aria-label="Color ${i+1}" disabled></button>`).join("")}</div>
    <button class="primary-button" id="simonStart">Start pattern</button>
    <p class="soft-note" id="simonResult">Remember the sequence! 🧠</p>`;
}
function flashSimon(index) {
  const button = document.querySelector(`[data-color="${index}"]`);
  if (!button) return;
  button.classList.add("active");
  setTimeout(()=>button.classList.remove("active"),380);
}
function nextSimonRound() {
  simonLevel++; simonInput=[]; simonPattern.push(Math.floor(Math.random()*4));
  $("#simonLevel").textContent=simonLevel; $("#simonStatus").textContent="Watch closely!";
  simonBusy=true;
  $$("[data-color]").forEach(button=>button.disabled=true);
  simonPattern.forEach((color,i)=>setTimeout(()=>flashSimon(color),650+i*650));
  setTimeout(()=>{
    simonBusy=false; $("#simonStatus").textContent="Your turn!";
    $$("[data-color]").forEach(button=>button.disabled=false);
  },650+simonPattern.length*650);
}
function chooseSimon(index) {
  if(simonBusy) return;
  flashSimon(index); simonInput.push(index);
  const step=simonInput.length-1;
  if(simonInput[step]!==simonPattern[step]) {
    simonBusy=true; $("#simonStatus").textContent="Oops!";
    $("#simonResult").textContent=`You reached level ${Math.max(0,simonLevel-1)}. Try again, Priya! 💗`;
    $$("[data-color]").forEach(button=>button.disabled=true);
    if(simonLevel>1) earn((simonLevel-1)*5,`Color memory finished! +${(simonLevel-1)*5} points`);
    $("#simonStart").disabled=false; $("#simonStart").textContent="Try again";
    return;
  }
  if(simonInput.length===simonPattern.length) {
    earn(5,"Perfect pattern! +5 points");
    $("#simonStatus").textContent="Perfect! ✨";
    $$("[data-color]").forEach(button=>button.disabled=true);
    setTimeout(nextSimonRound,650);
  }
}
function renderNumber() {
  secretNumber=Math.floor(Math.random()*50)+1; numberAttempts=0;
  return `${gameHeader("🔢","MYSTERY NUMBER","Guess the Number","I am thinking of a number between 1 and 50. Can you find it?")}
    <form class="number-form" id="numberForm"><input class="number-input" id="numberGuess" type="number" min="1" max="50" placeholder="1–50" required><button class="primary-button">Guess!</button></form>
    <div class="result-card" id="numberResult">You have unlimited guesses. Good luck! 🍀</div>
    <p class="soft-note" id="numberAttempts">Attempts: 0</p>
    <button class="secondary-button" id="numberNew">New number</button>`;
}
function makeNumber() {
  secretNumber=Math.floor(Math.random()*50)+1; numberAttempts=0;
  $("#numberGuess").value=""; $("#numberGuess").disabled=false;
  $("#numberForm button").disabled=false;
  $("#numberResult").textContent="A new mystery number is ready! 🍀";
  $("#numberAttempts").textContent="Attempts: 0";
}
function submitNumber(event) {
  event.preventDefault();
  const value=Number($("#numberGuess").value);
  if(!Number.isInteger(value)||value<1||value>50) { $("#numberResult").textContent="Enter a number from 1 to 50, please!"; return; }
  numberAttempts++; $("#numberAttempts").textContent=`Attempts: ${numberAttempts}`;
  if(value===secretNumber) {
    $("#numberResult").textContent=`You found it in ${numberAttempts} ${numberAttempts===1?"guess":"guesses"}! You're a mind reader! 🎉`;
    $("#numberGuess").disabled=true; $("#numberForm button").disabled=true;
    earn(Math.max(5,30-numberAttempts*2),"You guessed it! Points added 💗");
  } else $("#numberResult").textContent=value<secretNumber?"A little higher! ⬆️":"A little lower! ⬇️";
}
function renderCompliment() {
  return `${gameHeader("💌","INSTANT HAPPY BOOST","Compliment Machine","A tiny reminder of how wonderful you are.")}
    <div class="compliment-card" id="complimentText">Press the button for a lovely little note. 💗</div>
    <button class="primary-button" id="complimentButton">Send me a compliment ✨</button>
    <p class="soft-note">A new kind thought, just for you.</p>`;
}
function newCompliment() {
  $("#complimentText").textContent=COMPLIMENTS[Math.floor(Math.random()*COMPLIMENTS.length)];
  earn(2,"A little happiness delivered! +2 points");
}

function bindGameEvents(name) {
  if (name === "tic") {
    $$("[data-tic]").forEach(button => button.addEventListener("click", () => playTic(Number(button.dataset.tic))));
    $("#ticReset").addEventListener("click", resetTic);
  }
  if (name === "memory") {
    $$("[data-memory]").forEach(button => button.addEventListener("click", () => flipMemory(Number(button.dataset.memory))));
    $("#memoryReset").addEventListener("click", () => renderGame("memory"));
  }
  if (name === "bubble") {
    $("#bubbleStart").addEventListener("click", startBubble);
    $("#bubbleButton").addEventListener("click", popBubble);
  }
  if (name === "wheel") $("#spinButton").addEventListener("click", spinWheel);
  if (name === "reaction") $("#reactionZone").addEventListener("click", clickReaction);
  if (name === "quiz") showQuestion();
  if (name === "pet") {
    $("#petNameInput").addEventListener("input", event => {
      petName = event.target.value.trim() || "Mochi";
      $("#petNameDisplay").textContent = petName;
    });
    $$("[data-care]").forEach(button => button.addEventListener("click", () => updatePet(Number(button.dataset.care), button.dataset.label)));
  }
  if (name === "gift") {
    $("#giftBox").addEventListener("click", openGift);
    $("#openGiftButton").addEventListener("click", openGift);
  }
  if (name === "lucky") $("#newMessage").addEventListener("click", newLuckyMessage);
  if (name === "gallery") {
    $("#galleryNote").addEventListener("input", event => {
      $("#galleryPreview").textContent = event.target.value;
      localStorage.setItem("priya-gallery-note", event.target.value);
    });
  }
  if (name === "catch") $("#catchStart").addEventListener("click", startCatch);
  if (name === "rps") {
    $$("[data-rps]").forEach(button => button.addEventListener("click", () => playRps(button.dataset.rps)));
  }
  if (name === "simon") {
    $("#simonStart").addEventListener("click", () => {
      simonPattern=[]; simonLevel=0; $("#simonStart").disabled=true;
      $("#simonStart").textContent="Watch the colors";
      nextSimonRound();
    });
    $$("[data-color]").forEach(button => button.addEventListener("click", () => chooseSimon(Number(button.dataset.color))));
  }
  if (name === "number") {
    $("#numberForm").addEventListener("submit", submitNumber);
    $("#numberNew").addEventListener("click", makeNumber);
  }
  if (name === "compliment") $("#complimentButton").addEventListener("click", newCompliment);
}

/* Main navigation */
$$("[data-game]").forEach(button => button.addEventListener("click", () => openGame(button.dataset.game)));
$$("[data-nav]").forEach(button => button.addEventListener("click", () => {
  const destination = button.dataset.nav;
  if (destination === "home") goHome();
  else openGame(destination);
}));
$$("[data-open]").forEach(button => button.addEventListener("click", () => openGame(button.dataset.open)));
$("#backButton").addEventListener("click", goHome);
$("#brandHome").addEventListener("click", event => { event.preventDefault(); goHome(); });
$("#floatingHome").addEventListener("click", goHome);
$("#exploreButton").addEventListener("click", () => $("#games").scrollIntoView({ behavior: "smooth" }));

updateScore();
