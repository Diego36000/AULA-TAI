window.addEventListener("DOMContentLoaded", function() {
  const SECONDS_PER_QUESTION = 30;
  const STARTING_LIVES = 5;
  const MAX_QUESTIONS_PER_GAME = 15;
  const MAX_QUESTIONS_IN_FULL_GAME = 80;
  const FULL_GAME_LIVES = 10;
  const TICK_MS = 100;
  const app = document.querySelector("#app");
  const studyFieldId = app.dataset.field;
  const studyField = STUDY_FIELDS[studyFieldId];
  if (!studyField) throw new Error("Unknown study field: " + studyFieldId);
  const questions = studyField.questions;
  const STORAGE_PREFIX = studyField.storagePrefix === "path"
    ? "quiz-best-" + location.pathname.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-"
    : studyField.storagePrefix;
  let game;
  let timerId;
  let totalQuestions = MAX_QUESTIONS_PER_GAME;
  let currentCategory = "all";
  let bestScore = 0;
  const $ = selector => document.querySelector(selector);

  function showScreen(name) {
    const template = $("#tpl-" + name);
    if (!template) throw new Error("Missing screen template: " + name);
    app.replaceChildren(template.content.cloneNode(true));
  }

  function cloneFromTemplate(name) {
    const template = $("#tpl-" + name);
    if (!template) throw new Error("Missing element template: " + name);
    return template.content.firstElementChild.cloneNode(true);
  }

  function shuffled(array) {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function loadBestScore(category) {
    try {
      return Number(localStorage.getItem(STORAGE_PREFIX + category)) || 0;
    } catch (error) {
      return 0;
    }
  }

  function saveBestScore(category, score) {
    try {
      localStorage.setItem(STORAGE_PREFIX + category, score);
    } catch (error) {
      // The game remains playable when browser storage is unavailable.
    }
  }

  function getCategory(question) {
    if (question.c) return question.c;
    if (studyField.categoryMode !== "constitution") return "";

    const match = /\d+/.exec(question.a);
    if (!match) return "est";

    const article = Number(match[0]);
    if (article <= 9) return "pre";
    if (article <= 55) return "t1";
    if (article <= 65) return "t2";
    if (article <= 96) return "t3";
    if (article <= 107) return "t4";
    if (article <= 116) return "t5";
    if (article >= 159 && article <= 165) return "t9";
    return "";
  }

  function getQuestionPool(category) {
    return category === "all"
      ? questions
      : questions.filter(question => getCategory(question) === category);
  }

  function showMenu() {
    showScreen("menu");

    app.querySelectorAll(".opt").forEach(button => {
      const category = button.dataset.k;
      const count = getQuestionPool(category).length;
      const countElement = button.querySelector(".n");
      countElement.textContent = count;
      countElement.nextSibling.textContent = count === 1 ? " pregunta" : " preguntas";
      const record = loadBestScore(category);
      if (record) button.querySelector(".rec").textContent = " · récord " + record;
      button.onclick = () => startGame(category);
    });
  }

  function startGame(category) {
    const pool = getQuestionPool(category);
    if (!pool.length) throw new Error("No questions found for category: " + category);

    currentCategory = category;
    bestScore = loadBestScore(category);
    const gameSize = category === "all"
      ? MAX_QUESTIONS_IN_FULL_GAME
      : MAX_QUESTIONS_PER_GAME;
    totalQuestions = Math.min(gameSize, pool.length);
    game = {
      questions: shuffled(pool).slice(0, totalQuestions),
      index: 0,
      score: 0,
      correct: 0,
      streak: 0,
      lives: category === "all" ? FULL_GAME_LIVES : STARTING_LIVES,
      missed: [],
      secondsLeft: 0,
      answered: false
    };
    showQuestion();
  }

  function showQuestion() {
    const question = game.questions[game.index];
    game.secondsLeft = SECONDS_PER_QUESTION;
    game.answered = false;
    showScreen("game");

    $("#num").textContent = `Pregunta ${game.index + 1} de ${totalQuestions}`;
    $("#lives").textContent = "♥".repeat(game.lives) || "–";
    $("#lives").setAttribute("aria-label", "Vidas: " + game.lives);
    $("#score").textContent =
      game.score + " pts" + (game.streak > 1 ? " · racha ×" + game.streak : "");
    $("#q").textContent = question.q;

    const buttons = shuffled(question.o).map(answerText => {
      const button = cloneFromTemplate("opt");
      button.textContent = answerText;
      button.dataset.o = answerText;
      button.onclick = () => submitAnswer(answerText);
      return button;
    });
    $("#opts").append(...buttons);
    startTimer();
  }

  function startTimer() {
    clearInterval(timerId);
    timerId = setInterval(() => {
      game.secondsLeft -= TICK_MS / 1000;
      const percentLeft = Math.max(0, game.secondsLeft / SECONDS_PER_QUESTION * 100);
      $("#t").style.width = percentLeft + "%";
      if (game.secondsLeft <= 0) submitAnswer(null);
    }, TICK_MS);
  }

  function submitAnswer(pickedAnswer) {
    if (game.answered) return;
    game.answered = true;
    clearInterval(timerId);

    const question = game.questions[game.index];
    const correctAnswer = question.o[0];
    const isCorrect = pickedAnswer === correctAnswer;
    let pointsEarned = 0;
    if (isCorrect) {
      game.streak++;
      game.correct++;
      pointsEarned = 100 + Math.min(game.streak, 5) * 20 +
        Math.ceil(game.secondsLeft) * 5;
      game.score += pointsEarned;
    } else {
      game.streak = 0;
      game.lives--;
      game.missed.push(question);
    }

    app.querySelectorAll(".opt").forEach(button => {
      button.disabled = true;
      if (button.dataset.o === correctAnswer) {
        button.classList.add("ok");
      } else if (button.dataset.o === pickedAnswer) {
        button.classList.add("bad");
      }
    });

    const gameOver = game.lives <= 0 || game.index === totalQuestions - 1;
    $("#fb").hidden = false;
    $("#art").textContent = question.a;
    $("#verdict").textContent = isCorrect
      ? "Correcto, +" + pointsEarned + " puntos"
      : pickedAnswer === null ? "Se acabó el tiempo" : "Respuesta incorrecta";
    $("#verdict").style.color = isCorrect ? "var(--ok)" : "var(--red)";
    $("#exp").textContent = question.e;

    const nextButton = $("#nx");
    nextButton.textContent = gameOver ? "Ver resultado" : "Siguiente";
    nextButton.focus();
    nextButton.onclick = () => {
      if (gameOver) {
        showResults();
      } else {
        game.index++;
        showQuestion();
      }
    };
  }

  function showResults() {
    const isNewRecord = game.score > bestScore;
    if (isNewRecord) {
      bestScore = game.score;
      saveBestScore(currentCategory, bestScore);
    }
    const survived = game.lives > 0;
    const hasMisses = game.missed.length > 0;
    showScreen("end");

    $("#won").hidden = !survived;
    $("#lost").hidden = survived;
    $("#newrec").hidden = !isNewRecord;
    $("#oldrec").hidden = isNewRecord;
    $("#best").textContent = bestScore;
    $("#s-score").textContent = game.score;
    $("#s-ok").textContent = game.correct;
    $("#s-miss").textContent = game.missed.length;
    $("#rev").hidden = !hasMisses;
    $("#list").hidden = !hasMisses;
    $("#clean").hidden = hasMisses;

    const reviewItems = game.missed.map(question => {
      const item = cloneFromTemplate("miss");
      item.querySelector("b").textContent = question.a;
      item.querySelector(".q").textContent = question.q;
      item.querySelector(".mute").textContent = question.o[0];
      return item;
    });
    $("#list").append(...reviewItems);
    $("#again").onclick = () => startGame(currentCategory);
    $("#menu").onclick = showMenu;
  }

  showMenu();
});
