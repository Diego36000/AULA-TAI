import assert from "node:assert/strict";
import test from "node:test";
import { getQuestionTimeLimit, getQuizSettings, getStreakMultiplier } from "./quiz-settings.js";

test("uses difficulty-based fractions of small banks", () => {
  assert.deepEqual(getQuizSettings(8), {
    questionCount: 4,
    lives: 3,
    maxStreakMultiplier: 1.33
  });
  assert.deepEqual(getQuizSettings(8, "normal"), {
    questionCount: 5,
    lives: 3,
    maxStreakMultiplier: 1.5
  });
  assert.deepEqual(getQuizSettings(8, "hard"), {
    questionCount: 6,
    lives: 2,
    maxStreakMultiplier: 1.75
  });
  assert.deepEqual(
    ["easy", "normal", "hard"].map(difficulty => getQuizSettings(20, difficulty).questionCount),
    [11, 14, 17]
  );
});

test("sets distinct question counts, lives, and streak multipliers by difficulty", () => {
  assert.deepEqual(getQuizSettings(131, "easy"), {
    questionCount: 18,
    lives: 4,
    maxStreakMultiplier: 1.33
  });
  assert.deepEqual(getQuizSettings(131, "normal"), {
    questionCount: 31,
    lives: 5,
    maxStreakMultiplier: 1.5
  });
  assert.deepEqual(getQuizSettings(131, "hard"), {
    questionCount: 40,
    lives: 4,
    maxStreakMultiplier: 1.75
  });
});

test("scales large banks further and caps each difficulty independently", () => {
  assert.deepEqual(getQuizSettings(1231, "easy"), {
    questionCount: 21,
    lives: 5,
    maxStreakMultiplier: 1.33
  });
  assert.deepEqual(getQuizSettings(1231, "normal"), {
    questionCount: 44,
    lives: 7,
    maxStreakMultiplier: 1.5
  });
  assert.deepEqual(getQuizSettings(1231, "hard"), {
    questionCount: 54,
    lives: 6,
    maxStreakMultiplier: 1.75
  });
  assert.equal(getQuizSettings(20000, "easy").questionCount, 24);
  assert.equal(getQuizSettings(20000, "normal").questionCount, 50);
  assert.equal(getQuizSettings(20000, "hard").questionCount, 60);
});

test("keeps the easy mode less forgiving than before for the combined CE bank", () => {
  assert.deepEqual(getQuizSettings(425, "easy"), {
    questionCount: 19,
    lives: 4,
    maxStreakMultiplier: 1.33
  });
});

test("sets the mixed practice exam to eighty questions, eight lives, and a 1.5 multiplier", () => {
  assert.deepEqual(getQuizSettings(1231, "exam"), {
    questionCount: 80,
    lives: 8,
    maxStreakMultiplier: 1.5
  });
  assert.equal(getStreakMultiplier("exam", 5), 1.5);
  assert.throws(() => getQuizSettings(79, "exam"), RangeError);
});

test("supports a fixed ten-question mode without a streak multiplier", () => {
  assert.deepEqual(getQuizSettings(25, "ten"), {
    questionCount: 10,
    lives: 3,
    maxStreakMultiplier: 1
  });
  assert.equal(getStreakMultiplier("ten", 5), 1);
  assert.throws(() => getQuizSettings(9, "ten"), RangeError);
});

test("caps easy, normal, and hard questions at their share of the bank", () => {
  const caps = { easy: 0.55, normal: 0.7, hard: 0.85 };
  for (const availableQuestionCount of [1, 2, 8, 20, 31, 131, 1231, 20000]) {
    for (const [difficulty, maximumFraction] of Object.entries(caps)) {
      const { questionCount } = getQuizSettings(availableQuestionCount, difficulty);
      assert.ok(
        questionCount <= Math.floor(availableQuestionCount * maximumFraction),
        `${difficulty} exceeds its ${maximumFraction * 100}% cap for ${availableQuestionCount} questions`
      );
    }
  }
});

test("keeps all questions as a separate full-bank mode with an x2 streak multiplier", () => {
  assert.deepEqual(getQuizSettings(32, "all-questions"), {
    questionCount: 32,
    lives: 5,
    maxStreakMultiplier: 2
  });
  assert.equal(getQuizSettings(1231, "all-questions").lives, 5);
  assert.equal(getStreakMultiplier("all-questions", 5), 2);
});

test("adds fifteen seconds when any answer exceeds thirty-five words", () => {
  const words = count => Array(count).fill("palabra").join(" ");

  assert.equal(getQuestionTimeLimit({ o: ["respuesta", words(35)] }), 30);
  assert.equal(getQuestionTimeLimit({ o: ["respuesta", words(36)] }), 45);
});

test("rejects invalid available-question counts", () => {
  assert.throws(() => getQuizSettings(-1), RangeError);
  assert.throws(() => getQuizSettings(1.5), RangeError);
  assert.throws(() => getQuizSettings(10, "impossible"), RangeError);
});

test("raises streak multipliers gradually and caps them at the difficulty maximum", () => {
  assert.equal(getStreakMultiplier("easy", 5), 1.33);
  assert.equal(getStreakMultiplier("normal", 5), 1.5);
  assert.equal(getStreakMultiplier("hard", 5), 1.75);
  assert.equal(getStreakMultiplier("hard", 10), 1.75);
});
