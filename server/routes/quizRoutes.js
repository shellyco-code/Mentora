import { getQuestions, submitQuiz } from '../controllers/quizController.js'
import { createQuizRouter } from './quizRouterFactory.js'

export default createQuizRouter({ getQuestions, submitQuiz })
