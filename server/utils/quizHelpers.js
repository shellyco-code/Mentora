export const validateQuizQuestions = (rawQuestions) => {
  if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
    throw new Error('Questions must be a non-empty array')
  }

  const normalized = rawQuestions.map((q, idx) => {
    if (!q || typeof q !== 'object') {
      throw new Error(`Question at index ${idx} is invalid`)
    }

    const questionText = typeof q.question === 'string' ? q.question.trim() : ''
    if (!questionText) {
      throw new Error(`Question at index ${idx} is missing question text`)
    }

    if (!Array.isArray(q.options) || q.options.length !== 4) {
      throw new Error(`Question at index ${idx} must have exactly 4 options`)
    }

    const options = q.options.map(opt => (typeof opt === 'string' ? opt.trim() : '')).filter(Boolean)
    if (options.length !== 4) {
      throw new Error(`Question at index ${idx} contains empty or non-string options`)
    }

    const correctAnswer = typeof q.correctAnswer === 'string' ? q.correctAnswer.trim() : ''
    if (!options.includes(correctAnswer)) {
      throw new Error(`Question at index ${idx} has correctAnswer not matching any option`)
    }

    const topic = typeof q.topic === 'string' && q.topic.trim() ? q.topic.trim() : 'General'
    const rawId = typeof q.id === 'string' ? q.id.trim() : ''

    return {
      id: rawId,
      question: questionText,
      options,
      correctAnswer,
      topic
    }
  })

  const ids = normalized.map(q => q.id)
  const hasMissingOrDuplicateId = ids.some(id => !id) || new Set(ids).size !== ids.length

  if (hasMissingOrDuplicateId) {
    return normalized.map((q, idx) => ({ ...q, id: `q${idx + 1}` }))
  }

  return normalized
}

export const gradeQuiz = (questions, answers) => {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('Questions must be a non-empty array')
  }

  const safeAnswers = answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {}
  const topicStats = {}

  const review = questions.map((q) => {
    const rawAnswer = safeAnswers[q.id]
    const yourAnswer = typeof rawAnswer === 'string' ? rawAnswer.trim() : null
    const isCorrect = yourAnswer !== null && yourAnswer === q.correctAnswer
    const topic = q.topic || 'General'

    if (!topicStats[topic]) {
      topicStats[topic] = { total: 0, correct: 0, incorrect: 0 }
    }
    topicStats[topic].total += 1
    if (isCorrect) topicStats[topic].correct += 1
    else topicStats[topic].incorrect += 1

    return {
      id: q.id,
      question: q.question,
      options: q.options,
      yourAnswer,
      correctAnswer: q.correctAnswer,
      isCorrect,
      topic
    }
  })

  const total = questions.length
  const correctCount = review.filter(r => r.isCorrect).length
  const score = Math.round((correctCount / total) * 100)

  return { score, correctCount, total, topicStats, review }
}

export const buildDeterministicQuizFeedback = (topicStats, score) => {
  const entries = Object.entries(topicStats || {})
  const strongTopics = entries
    .filter(([, s]) => s.total > 0 && s.correct / s.total >= 0.7)
    .map(([topic, s]) => `Strong performance in ${topic} (${s.correct}/${s.total} correct)`)

  const weakEntries = entries
    .filter(([, s]) => s.incorrect > 0)
    .sort((a, b) => (b[1].incorrect / b[1].total) - (a[1].incorrect / a[1].total))

  const weaknesses = weakEntries.length > 0
    ? weakEntries.map(([topic, s]) => `Needs improvement in ${topic} (${s.correct}/${s.total} correct)`)
    : ['No major weak areas identified in this assessment']

  const recommendations = weakEntries.length > 0
    ? weakEntries.map(([topic]) => `Review core concepts and solve practical exercises in ${topic}`)
    : ['Continue advancing to more complex real-world problems across these topics']

  const strengths = strongTopics.length > 0
    ? strongTopics
    : [score >= 50
        ? 'Completed the assessment with partial coverage across tested topics'
        : 'Completed the assessment to establish a baseline for targeted study']

  const feedback = score >= 70
    ? 'Great job! You have a solid understanding of the topics covered.'
    : 'Good effort! Focus on the missed topics below to strengthen your score.'

  return {
    feedback,
    strengths,
    weaknesses,
    recommendations
  }
}
