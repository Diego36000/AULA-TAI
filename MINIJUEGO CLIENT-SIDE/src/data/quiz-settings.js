const SMALL_BANK_LIMIT = 30;

const DIFFICULTY_SETTINGS = {
  easy: {
    smallBankFraction: 0.55,
    baseQuestionCount: 17,
    questionsPerScale: 10,
    maxQuestionCount: 40,
    questionsPerLife: 5,
    minLives: 3,
    maxStreakMultiplier: 1.33
  },
  normal: {
    smallBankFraction: 0.75,
    baseQuestionCount: 23,
    questionsPerScale: 13,
    maxQuestionCount: 50,
    questionsPerLife: 7,
    minLives: 3,
    maxStreakMultiplier: 1.5
  },
  hard: {
    smallBankFraction: 1,
    baseQuestionCount: 30,
    questionsPerScale: 15,
    maxQuestionCount: 60,
    questionsPerLife: 10,
    minLives: 2,
    maxStreakMultiplier: 1.75
  },
  exam: {
    fixedQuestionCount: 80,
    fixedLives: 8,
    maxStreakMultiplier: 1.5
  },
  ten: {
    fixedQuestionCount: 10,
    fixedLives: 3,
    maxStreakMultiplier: 1
  },
  "all-questions": {
    allQuestions: true,
    questionsPerLife: 10,
    minLives: 2,
    maxStreakMultiplier: 2
  }
};

export function getQuizSettings(availableQuestionCount, difficulty = "easy") {
  if (!Number.isSafeInteger(availableQuestionCount) || availableQuestionCount < 0) {
    throw new RangeError("El número de preguntas disponibles debe ser un entero no negativo.");
  }
  const settings = DIFFICULTY_SETTINGS[difficulty];
  if (!settings) throw new RangeError(`Dificultad no válida: ${difficulty}.`);
  if (settings.allQuestions) {
    return {
      questionCount: availableQuestionCount,
      lives: Math.max(settings.minLives, Math.ceil(availableQuestionCount / settings.questionsPerLife)),
      maxStreakMultiplier: settings.maxStreakMultiplier
    };
  }
  if (settings.fixedQuestionCount) {
    if (availableQuestionCount < settings.fixedQuestionCount) {
      throw new RangeError(`Esta dificultad requiere al menos ${settings.fixedQuestionCount} preguntas.`);
    }

    return {
      questionCount: settings.fixedQuestionCount,
      lives: settings.fixedLives,
      maxStreakMultiplier: settings.maxStreakMultiplier
    };
  }

  const scaledQuestionLimit = availableQuestionCount <= SMALL_BANK_LIMIT
    ? Math.max(1, Math.round(availableQuestionCount * settings.smallBankFraction))
    : Math.min(
      settings.maxQuestionCount,
      Math.round(
        settings.baseQuestionCount +
        settings.questionsPerScale * Math.log10(availableQuestionCount / SMALL_BANK_LIMIT)
      )
    );
  const questionCount = Math.min(availableQuestionCount, scaledQuestionLimit);

  return {
    questionCount,
    lives: Math.max(settings.minLives, Math.ceil(questionCount / settings.questionsPerLife)),
    maxStreakMultiplier: settings.maxStreakMultiplier
  };
}

export function getStreakMultiplier(difficulty, streak) {
  const settings = DIFFICULTY_SETTINGS[difficulty];
  if (!settings) throw new RangeError(`Dificultad no válida: ${difficulty}.`);
  if (!Number.isSafeInteger(streak) || streak < 0) {
    throw new RangeError("La racha debe ser un entero no negativo.");
  }

  return 1 + ((settings.maxStreakMultiplier - 1) * Math.min(streak, 5)) / 5;
}

export function getQuestionTimeLimit(question) {
  const hasLongAnswer = question.o.some(answer =>
    answer.trim().split(/\s+/).length > 35
  );
  return hasLongAnswer ? 45 : 30;
}
