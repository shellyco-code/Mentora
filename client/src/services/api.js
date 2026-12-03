import axios from 'axios'
import toast from 'react-hot-toast'
import { auth } from '../config/firebase'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const WAKEUP_DELAY_MS = 8000
const WAKEUP_TOAST_ID = 'mentora-server-wakeup'

const api = axios.create({
  baseURL: API_URL,
  timeout: 45000,
  headers: {
    'Content-Type': 'application/json'
  }
})

let serverAwake = false
let inflightRequests = 0
let wakeupTimer = null

const scheduleWakeupToast = () => {
  if (serverAwake || wakeupTimer) return
  wakeupTimer = setTimeout(() => {
    toast.loading('Waking up the server…', { id: WAKEUP_TOAST_ID })
  }, WAKEUP_DELAY_MS)
}

const settleWakeupToast = () => {
  inflightRequests = Math.max(0, inflightRequests - 1)
  if (!serverAwake) {
    serverAwake = true
  }
  if (wakeupTimer) {
    clearTimeout(wakeupTimer)
    wakeupTimer = null
  }
  toast.dismiss(WAKEUP_TOAST_ID)
}

api.interceptors.request.use(async (config) => {
  inflightRequests += 1
  scheduleWakeupToast()
  const user = auth?.currentUser
  if (user) {
    const token = await user.getIdToken()
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    settleWakeupToast()
    return response
  },
  async (error) => {
    settleWakeupToast()
    if (error.response?.status === 401) {
      try {
        if (auth) await auth.signOut()
      } catch { /* ignore signOut failure */ }
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    } else if (!error.response) {
      error.message = error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Unable to reach the server. Please check your connection and try again.'
    }
    return Promise.reject(error)
  }
)

export const profileAPI = {
  create: (data) => api.post('/profile', data),
  get: () => api.get('/profile'),
  update: (data) => api.put('/profile', data)
}

export const resumeAPI = {
  upload: (formData, onUploadProgress) => api.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress
  }),
  analyze: () => api.post('/resume/analyze'),
  getAnalysis: () => api.get('/resume/analysis')
}

export const quizAPI = {
  getQuestions: (career) => api.get('/quiz/questions', { params: { career } }),
  submit: (payload) => api.post('/quiz/submit', payload)
}

export const roadmapAPI = {
  generate: () => api.post('/roadmap/generate'),
  get: () => api.get('/roadmap'),
  updateTask: (phaseIndex, taskIndex, completed) => api.put('/roadmap/task', { phaseIndex, taskIndex, completed })
}

export const progressAPI = {
  get: () => api.get('/progress'),
  generate: () => api.post('/progress/generate'),
  update: (taskId, completed) => api.put('/progress/task', { taskId, completed })
}

export const jobsAPI = {
  getRecommendations: () => api.get('/jobs/recommendations')
}

export const jobFitAPI = {
  analyze: (payload) => api.post('/jobfit/analyze', payload),
  history: () => api.get('/jobfit/history')
}

export const recommendationsAPI = {
  getLearning: () => api.get('/recommendations')
}

export default api
