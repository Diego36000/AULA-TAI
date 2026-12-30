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
    questionCount: 6,
    lives: 3,
    maxStreakMultiplier: 1.5
  });
  assert.deepEqual(getQuizSettings(8, "hard"), {
    questionCount: 8,
    lives: 2,
    maxStreakMultiplier: 1.75
  });
  assert.deepEqual(
    ["easy", "normal", "hard"].map(difficulty => getQuizSettings(20, difficulty).questionCount),
    [11, 15, 20]
  );
});

test("sets distinct question counts, lives, and streak multipliers by difficulty", () => {
  assert.deepEqual(getQuizSettings(131, "easy"), {
    questionCount: 23,
    lives: 5,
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
    questionCount: 33,
    lives: 7,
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
  assert.equal(getQuizSettings(20000, "easy").questionCount, 40);
  assert.equal(getQuizSettings(20000, "normal").questionCount, 50);
  assert.equal(getQuizSettings(20000, "hard").questionCount, 60);
});

test("keeps the easy mode less forgiving than before for the combined CE bank", () => {
  assert.deepEqual(getQuizSettings(425, "easy"), {
    questionCount: 29,
    lives: 6,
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

test("supports all available questions with a streak multiplier up to x2", () => {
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
