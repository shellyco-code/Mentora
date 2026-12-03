import { useState, useEffect, useCallback, useRef } from 'react'
import toast from 'react-hot-toast'
import {
  FileText,
  Upload,
  Check,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  BookOpen,
  ArrowRight
} from 'lucide-react'
import DashboardLayout from '../components/layout/DashboardLayout'
import { Button, Card, Badge, ProgressBar, PageHeader, CardSkeleton } from '../components/ui'
import { resumeAPI, recommendationsAPI } from '../services/api'

const CACHE_KEYS = {
  analysis: 'mentora_resume_analysis',
  savedInfo: 'mentora_resume_savedInfo'
}

const getCache = (key) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const setCache = (key, value) => {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value))
    else localStorage.removeItem(key)
  } catch {
    // ignore storage errors
  }
}

const ResumeUpload = () => {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadPercent, setUploadPercent] = useState(0)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(() => getCache(CACHE_KEYS.analysis))
  const [savedInfo, setSavedInfo] = useState(() => getCache(CACHE_KEYS.savedInfo))
  const [resources, setResources] = useState([])
  const [loadingResources, setLoadingResources] = useState(false)
  const [loading, setLoading] = useState(() => !getCache(CACHE_KEYS.analysis))
  const [errorMsg, setErrorMsg] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const replaceInputRef = useRef(null)

  useEffect(() => {
    setCache(CACHE_KEYS.analysis, analysis)
  }, [analysis])

  useEffect(() => {
    setCache(CACHE_KEYS.savedInfo, savedInfo)
  }, [savedInfo])

  const fetchResources = useCallback(async () => {
    setLoadingResources(true)
    try {
      const res = await recommendationsAPI.getLearning()
      setResources(res.data.courses || [])
    } catch {
      // non-blocking
    } finally {
      setLoadingResources(false)
    }
  }, [])

  useEffect(() => {
    if (analysis) fetchResources()
  }, [])

  const loadSavedAnalysis = useCallback(async () => {
    try {
      const res = await resumeAPI.getAnalysis()
      setAnalysis(res.data.analysis)
      setSavedInfo({
        fileName: res.data.fileName,
        uploadedAt: res.data.uploadedAt,
        analyzedAt: res.data.analyzedAt
      })
      fetchResources()
    } catch (err) {
      if (err?.response?.status !== 404) {
        console.error('Failed to load saved resume analysis:', err)
      }
    } finally {
      setLoading(false)
    }
  }, [fetchResources])

  useEffect(() => {
    loadSavedAnalysis()
  }, [loadSavedAnalysis])

  const handleFile = (f) => {
    if (!f) return
    if (f.type === 'application/pdf') {
      if (f.size > 5 * 1024 * 1024) {
        setErrorMsg('File is too large. Maximum size is 5 MB.')
        return
      }
      setFile(f)
      setErrorMsg('')
    } else {
      setErrorMsg('Please select a PDF file.')
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setUploadPercent(10)
    setErrorMsg('')
    try {
      const formData = new FormData()
      formData.append('resume', file)
      await resumeAPI.upload(formData, (progressEvent) => {
        if (!progressEvent.total) return
        const pct = Math.round((progressEvent.loaded / progressEvent.total) * 50)
        setUploadPercent(Math.max(10, Math.min(50, pct)))
      })
      setUploadPercent(65)
      setAnalyzing(true)
      const res = await resumeAPI.analyze()
      setUploadPercent(100)
      setAnalysis(res.data)
      setSavedInfo({
        fileName: file.name,
        uploadedAt: new Date().toISOString(),
        analyzedAt: new Date().toISOString()
      })
      setFile(null)
      toast.success('Resume uploaded and analyzed.')
      fetchResources()
    } catch (err) {
      const msg = err?.response?.data?.error || 'Upload or analysis failed. Please try again.'
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setUploading(false)
      setAnalyzing(false)
      setUploadPercent(0)
    }
  }

  const handleReanalyze = async () => {
    setAnalyzing(true)
    setErrorMsg('')
    try {
      const res = await resumeAPI.analyze()
      setAnalysis(res.data)
      setSavedInfo(prev => ({ ...prev, analyzedAt: new Date().toISOString() }))
      toast.success('Resume re-analyzed.')
      fetchResources()
    } catch (err) {
      const msg = err?.response?.data?.error || 'Re-analysis failed. Please try again.'
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setAnalyzing(false)
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl space-y-6">
          <CardSkeleton lines={3} />
          <CardSkeleton lines={5} />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl space-y-6">
        <PageHeader
          title="Resume analysis"
          subtitle="Upload a PDF resume (up to 5 pages) to identify skills, proficiency levels, and gaps."
        />

        {errorMsg && (
          <div role="alert" className="p-3.5 rounded-xl bg-danger/10 border border-danger/25 text-danger text-sm">
            {errorMsg}
          </div>
        )}

        {/* Saved Resume Bar */}
        {savedInfo && analysis && (
          <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-success/10 border border-success/25 flex items-center justify-center text-success flex-shrink-0">
                <CheckCircle2 className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink truncate">{savedInfo.fileName}</p>
                {savedInfo.uploadedAt && (
                  <p className="text-xs text-muted">
                    Uploaded {new Date(savedInfo.uploadedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => replaceInputRef.current?.click()}
                disabled={uploading || analyzing}
              >
                <Upload className="w-4 h-4" strokeWidth={1.75} />
                Upload new PDF
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleReanalyze}
                loading={analyzing}
                disabled={uploading}
              >
                {!analyzing && <RefreshCw className="w-4 h-4" strokeWidth={1.75} />}
                {analyzing ? 'Re-analyzing...' : 'Re-analyze'}
              </Button>
            </div>
          </Card>
        )}

        <input
          ref={replaceInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={e => handleFile(e.target.files[0])}
          className="hidden"
          id="resume-upload-new"
        />

        {/* Drop Zone */}
        {(!analysis || file) && (
          <Card
            onDragOver={e => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed text-center py-10 transition-colors duration-150 ${
              dragOver ? 'border-accent bg-accent/5' : 'border-line'
            }`}
          >
            <div className="w-12 h-12 rounded-lg bg-subtle border border-line flex items-center justify-center mx-auto mb-4 text-muted">
              <FileText className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <p className="text-base font-medium text-ink mb-1">
              {file ? file.name : 'Drop your PDF resume here'}
            </p>
            <p className="text-sm text-muted mb-5">PDF format only, up to 5 MB and 5 pages</p>

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={e => handleFile(e.target.files[0])}
              className="hidden"
              id="resume-upload"
            />
            <div className="flex flex-wrap items-center justify-center gap-3">
              <label
                htmlFor="resume-upload"
                className="inline-flex items-center justify-center gap-2 rounded-lg font-medium text-sm px-4 py-2.5 min-h-[44px] sm:min-h-[40px] bg-surface text-ink border border-line hover:bg-subtle cursor-pointer transition-colors duration-150"
              >
                Browse file
              </label>
              {file && (
                <Button onClick={handleUpload} loading={uploading || analyzing}>
                  {uploading ? 'Uploading...' : analyzing ? 'Analyzing...' : 'Upload and analyze'}
                </Button>
              )}
            </div>
            {(uploading || analyzing) && (
              <div className="max-w-sm mx-auto mt-5 space-y-1.5 text-left">
                <div className="flex justify-between text-xs text-muted">
                  <span>{analyzing ? '2/2 Extracting skills & skill gaps...' : '1/2 Uploading PDF...'}</span>
                  <span>{uploadPercent || 50}%</span>
                </div>
                <ProgressBar value={uploadPercent || 50} label="Resume upload progress" />
              </div>
            )}
          </Card>
        )}

        {/* Analysis Results */}
        {analysis && (
          <div className="space-y-6">
            <Card className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-ink">Summary</h2>
              <p className="text-[15px] text-muted leading-relaxed">{analysis.summary}</p>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Strengths / Skills */}
              <Card className="space-y-4">
                <h2 className="font-serif text-xl font-medium text-ink">Identified skills</h2>
                {Array.isArray(analysis.skillLevels) && analysis.skillLevels.length > 0 ? (
                  <div className="space-y-3">
                    {analysis.skillLevels.map(item => (
                      <div key={item.skill} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium text-ink">{item.skill}</span>
                          <span className="text-muted">{item.level}%</span>
                        </div>
                        <ProgressBar value={item.level} tone="success" label={`${item.skill} level`} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {analysis.skills?.map(s => (
                      <Badge key={s} variant="accent">{s}</Badge>
                    ))}
                  </div>
                )}
              </Card>

              {/* Skill Gaps */}
              <Card className="space-y-4">
                <h2 className="font-serif text-xl font-medium text-ink">Skill gaps</h2>
                {Array.isArray(analysis.gapSeverity) && analysis.gapSeverity.length > 0 ? (
                  <ul className="space-y-2.5">
                    {analysis.gapSeverity.map(g => (
                      <li key={g.skill} className="flex items-center justify-between gap-3 text-sm">
                        <span className="inline-flex items-center gap-2 text-ink">
                          <ArrowRight className="w-4 h-4 text-warning flex-shrink-0" strokeWidth={1.75} />
                          {g.skill}
                        </span>
                        <Badge variant="warning">Importance {g.importance}/5</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ul className="space-y-2">
                    {analysis.skillGaps?.map(g => (
                      <li key={g} className="flex items-start gap-2 text-sm text-ink">
                        <ArrowRight className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" strokeWidth={1.75} />
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            {/* Recommendations */}
            <Card className="space-y-3">
              <h2 className="font-serif text-xl font-medium text-ink">Recommendations</h2>
              <ul className="space-y-2.5">
                {analysis.recommendations?.map((r, i) => (
                  <li key={`${r}-${i}`} className="flex items-start gap-2.5 text-[15px] text-ink">
                    <Check className="w-4 h-4 text-success mt-1 flex-shrink-0" strokeWidth={1.75} />
                    <span>
                      {r}{' '}
                      <a
                        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${r} tutorial`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-accent hover:underline whitespace-nowrap"
                      >
                        Search tutorials
                      </a>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Learning Resources */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-medium text-ink">Suggested learning videos</h2>
                {loadingResources && (
                  <span className="text-xs text-muted">Loading...</span>
                )}
              </div>

              {resources.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {resources.map(res => (
                    <a
                      key={res.link || res.title}
                      href={res.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex gap-3 p-3 rounded-xl border border-line bg-canvas hover:bg-subtle/60 transition-colors duration-150"
                    >
                      {res.thumbnail ? (
                        <img
                          src={res.thumbnail}
                          alt={res.title}
                          className="w-24 aspect-video object-cover rounded-lg border border-line flex-shrink-0"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-24 aspect-video rounded-lg border border-line bg-subtle flex items-center justify-center text-muted flex-shrink-0">
                          <BookOpen className="w-5 h-5" strokeWidth={1.75} />
                        </div>
                      )}
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-sm font-medium text-ink line-clamp-2">{res.title}</p>
                        <p className="text-xs text-muted truncate">{res.provider}</p>
                        {res.skill && <Badge variant="neutral">{res.skill}</Badge>}
                      </div>
                      <ExternalLink className="w-4 h-4 text-muted flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                    </a>
                  ))}
                </div>
              ) : (
                !loadingResources && (
                  <p className="text-sm text-muted py-4 text-center">
                    No video resources returned yet. Use the tutorial links above to search directly.
                  </p>
                )
              )}
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}

export default ResumeUpload
