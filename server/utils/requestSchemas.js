import { z } from 'zod'
import { stripControlChars } from './jobFitHelpers.js'

const cleanString = (val) => (typeof val === 'string' ? stripControlChars(val).trim() : val)

export const emptyQuerySchema = z.object({}).strict()

export const emptyBodySchema = z.object({}).strict().default({})

export const quizQuestionsQuerySchema = z.object({
  career: z
    .string({ required_error: 'Career parameter is required.' })
    .trim()
    .min(1, 'Career parameter is required.')
    .max(120, 'Career parameter must be 120 characters or fewer.')
})

export const quizSubmitBodySchema = z.object({
  quizId: z
    .string({ required_error: 'quizId is required.' })
    .trim()
    .min(1, 'quizId is required.')
    .max(120, 'quizId is too long.'),
  answers: z.record(
    z.string().min(1),
    z.string({ invalid_type_error: 'Each selected answer must be text.' }).max(500),
    { required_error: 'answers object is required.', invalid_type_error: 'answers must be an object mapping question IDs to selected options.' }
  )
})

export const progressTaskUpdateBodySchema = z.object({
  taskId: z
    .string({ required_error: 'taskId is required.' })
    .trim()
    .min(1, 'taskId is required.')
    .max(120, 'taskId is too long.'),
  completed: z.boolean({
    required_error: 'completed status is required.',
    invalid_type_error: 'completed must be true or false.'
  })
})

export const roadmapTaskUpdateBodySchema = z.object({
  phaseIndex: z
    .number({
      required_error: 'phaseIndex is required.',
      invalid_type_error: 'phaseIndex must be an integer.'
    })
    .int('phaseIndex must be an integer.')
    .min(0, 'phaseIndex must be 0 or greater.'),
  taskIndex: z
    .number({
      required_error: 'taskIndex is required.',
      invalid_type_error: 'taskIndex must be an integer.'
    })
    .int('taskIndex must be an integer.')
    .min(0, 'taskIndex must be 0 or greater.'),
  completed: z.boolean({
    required_error: 'completed status is required.',
    invalid_type_error: 'completed must be true or false.'
  })
})

export const jobFitAnalyzeBodySchema = z.object({
  jobDescription: z.preprocess(
    cleanString,
    z
      .string({ required_error: 'Job description is required.' })
      .min(1, 'Job description is required.')
      .min(200, 'Job description must be at least 200 characters so we can extract meaningful requirements.')
      .max(8000, 'Job description must be 8,000 characters or fewer.')
  ),
  jobTitle: z.preprocess(
    (val) => (val === undefined || val === null ? '' : cleanString(val)),
    z.string({ invalid_type_error: 'Job title must be text.' }).max(120, 'Job title must be 120 characters or fewer.')
  ),
  company: z.preprocess(
    (val) => (val === undefined || val === null ? '' : cleanString(val)),
    z.string({ invalid_type_error: 'Company name must be text.' }).max(120, 'Company name must be 120 characters or fewer.')
  )
})
