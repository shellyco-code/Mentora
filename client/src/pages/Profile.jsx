import { useState, useEffect, useMemo } from 'react'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, X } from 'lucide-react'
import DashboardLayout from '../components/layout/DashboardLayout'
import {
  Button,
  Card,
  Badge,
  ProgressBar,
  PageHeader,
  Input,
  Textarea,
  Select,
  Modal,
  CardSkeleton
} from '../components/ui'
import { profileAPI } from '../services/api'

const ROLES = [
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Data Scientist',
  'DevOps Engineer',
  'Mobile Developer',
  'UI/UX Designer',
  'Machine Learning Engineer',
  'Cloud Engineer',
  'Cybersecurity Analyst'
]
const EXP_OPTIONS = ['< 1 Year', '1 Year', '2 Years', '3 Years', '4 Years', '5+ Years']
const PRONOUNS = ['He / Him', 'She / Her', 'They / Them', 'Prefer not to say']

const Section = ({ title, description, children }) => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-8 border-b border-line">
    <div>
      <h2 className="font-serif text-lg font-medium text-ink">{title}</h2>
      {description && <p className="text-[13px] text-muted mt-1 leading-relaxed">{description}</p>}
    </div>
    <div className="md:col-span-2 space-y-4">{children}</div>
  </div>
)

const TagChip = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1 pl-3 pr-1 py-1 bg-subtle border border-line rounded-lg text-[13px] text-ink">
    <span>{label}</span>
    <button
      type="button"
      onClick={() => onRemove(label)}
      aria-label={`Remove ${label}`}
      className="w-8 h-8 sm:w-6 sm:h-6 flex items-center justify-center rounded text-muted hover:text-ink transition-colors duration-150"
    >
      <X className="w-3.5 h-3.5" strokeWidth={1.75} />
    </button>
  </span>
)

const isValidUrl = (str) => {
  if (!str) return true
  try {
    const parsed = new URL(str)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const Profile = () => {
  const [initialLoading, setInitialLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const [about, setAbout] = useState({
    fullName: '',
    phone: '',
    location: '',
    primaryRole: '',
    yearsOfExperience: '',
    bio: '',
    pronouns: '',
    openRoles: []
  })
  const [openRoleInput, setOpenRoleInput] = useState('')
  const [skills, setSkills] = useState([])
  const [skillInput, setSkillInput] = useState('')
  const [experiences, setExperiences] = useState([])
  const [expModal, setExpModal] = useState(false)
  const [editExpIdx, setEditExpIdx] = useState(null)
  const [expForm, setExpForm] = useState({ company: '', title: '', startDate: '', endDate: '', current: false, description: '' })
  const [educations, setEducations] = useState([])
  const [eduModal, setEduModal] = useState(false)
  const [editEduIdx, setEditEduIdx] = useState(null)
  const [eduForm, setEduForm] = useState({ school: '', degree: '', field: '', startYear: '', endYear: '' })
  const [projects, setProjects] = useState([])
  const [projModal, setProjModal] = useState(false)
  const [editProjIdx, setEditProjIdx] = useState(null)
  const [projForm, setProjForm] = useState({ title: '', link: '', startDate: '', endDate: '', description: '' })
  const [social, setSocial] = useState({ website: '', linkedin: '', github: '', twitter: '' })
  const [accomplishments, setAccomplishments] = useState('')
  const [modalError, setModalError] = useState('')

  useEffect(() => {
    profileAPI.get()
      .then((res) => {
        if (!res.data) return
        const d = res.data
        setAbout({
          fullName: d.fullName || '',
          phone: d.phone || '',
          location: d.location || '',
          primaryRole: d.targetCareer || '',
          yearsOfExperience: d.yearsOfExperience || '',
          bio: d.bio || '',
          pronouns: d.pronouns || '',
          openRoles: d.openRoles || []
        })
        setSkills(d.skillsList || (d.skills ? d.skills.split(',').map(s => s.trim()).filter(Boolean) : []))
        setExperiences(d.experiences || [])
        setEducations(d.educations || [])
        setProjects(d.projects || [])
        setSocial(d.social || { website: '', linkedin: '', github: '', twitter: '' })
        setAccomplishments(d.accomplishments || '')
      })
      .catch((err) => {
        if (err?.response?.status !== 404) {
          toast.error('Could not load saved profile.')
        }
      })
      .finally(() => setInitialLoading(false))
  }, [])

  const completeness = useMemo(() => {
    const checks = [
      Boolean(about.fullName.trim()),
      Boolean(about.primaryRole.trim()),
      Boolean(about.yearsOfExperience),
      Boolean(about.bio.trim()),
      skills.length > 0,
      experiences.length > 0 || projects.length > 0,
      educations.length > 0,
      Boolean(social.github || social.linkedin || social.website)
    ]
    const completed = checks.filter(Boolean).length
    return Math.round((completed / checks.length) * 100)
  }, [about, skills, experiences, projects, educations, social])

  const handleSave = async () => {
    setSaving(true)
    setErrorMsg('')
    const nextErrors = {}

    if (about.fullName.trim().length > 120) {
      nextErrors.fullName = 'Full name must be 120 characters or fewer.'
    }
    const phoneClean = about.phone.replace(/[\s-]/g, '')
    if (phoneClean && phoneClean.length < 10) {
      nextErrors.phone = 'Phone number must be at least 10 digits.'
    } else if (about.phone.trim().length > 30) {
      nextErrors.phone = 'Phone number must be 30 characters or fewer.'
    }
    if (about.location.trim().length > 120) {
      nextErrors.location = 'Location must be 120 characters or fewer.'
    }
    if (about.primaryRole.trim().length > 120) {
      nextErrors.primaryRole = 'Primary role must be 120 characters or fewer.'
    }
    if (about.bio.trim().length > 2000) {
      nextErrors.bio = 'Bio must be 2,000 characters or fewer.'
    }
    for (const [key, label] of [
      ['website', 'Website'],
      ['linkedin', 'LinkedIn'],
      ['github', 'GitHub'],
      ['twitter', 'X / Twitter']
    ]) {
      const val = (social[key] || '').trim()
      if (val.length > 500) {
        nextErrors[key] = `${label} URL must be 500 characters or fewer.`
      } else if (!isValidUrl(val)) {
        nextErrors[key] = `${label} must start with http:// or https://.`
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      const firstMsg = Object.values(nextErrors)[0]
      setErrorMsg(firstMsg)
      toast.error(firstMsg)
      setSaving(false)
      return
    }
    setFieldErrors({})

    const payload = {
      fullName: about.fullName,
      phone: about.phone,
      location: about.location,
      targetCareer: about.primaryRole,
      yearsOfExperience: about.yearsOfExperience,
      bio: about.bio,
      pronouns: about.pronouns,
      openRoles: about.openRoles,
      skillsList: skills,
      skills: skills.join(', '),
      experiences,
      educations,
      projects,
      social,
      accomplishments
    }

    try {
      await profileAPI.create(payload)
      toast.success('Profile saved.')
    } catch (err) {
      const msg = err?.response?.data?.error || 'Error saving profile.'
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const addSkill = () => {
    const s = skillInput.trim().slice(0, 100)
    if (!s) return
    if (skills.length >= 50) {
      toast.error('You can add up to 50 skills.')
      return
    }
    if (!skills.includes(s)) setSkills([...skills, s])
    setSkillInput('')
  }

  const addOpenRole = (role) => {
    const clean = (role || '').trim().slice(0, 100)
    if (!clean) return
    if (about.openRoles.length >= 50) {
      toast.error('You can list up to 50 open roles.')
      return
    }
    if (!about.openRoles.includes(clean)) {
      setAbout({ ...about, openRoles: [...about.openRoles, clean] })
    }
    setOpenRoleInput('')
  }

  const openExpModal = (idx = null) => {
    setModalError('')
    setEditExpIdx(idx)
    setExpForm(idx !== null ? { ...experiences[idx] } : { company: '', title: '', startDate: '', endDate: '', current: false, description: '' })
    setExpModal(true)
  }

  const saveExp = () => {
    if (!expForm.company.trim() || !expForm.title.trim()) {
      return setModalError('Company and Title are required.')
    }
    if (expForm.startDate && expForm.endDate && !expForm.current) {
      if (new Date(expForm.startDate) > new Date(expForm.endDate)) {
        return setModalError('Start date cannot be after end date.')
      }
    }
    const updated = [...experiences]
    if (editExpIdx !== null) updated[editExpIdx] = expForm
    else updated.push(expForm)
    setExperiences(updated)
    setExpModal(false)
  }

  const openEduModal = (idx = null) => {
    setModalError('')
    setEditEduIdx(idx)
    setEduForm(idx !== null ? { ...educations[idx] } : { school: '', degree: '', field: '', startYear: '', endYear: '' })
    setEduModal(true)
  }

  const saveEdu = () => {
    if (!eduForm.school.trim()) {
      return setModalError('School or university is required.')
    }
    if (eduForm.startYear && eduForm.endYear) {
      if (parseInt(eduForm.startYear, 10) > parseInt(eduForm.endYear, 10)) {
        return setModalError('Start year cannot be after end year.')
      }
    }
    const updated = [...educations]
    if (editEduIdx !== null) updated[editEduIdx] = eduForm
    else updated.push(eduForm)
    setEducations(updated)
    setEduModal(false)
  }

  const openProjModal = (idx = null) => {
    setModalError('')
    setEditProjIdx(idx)
    setProjForm(idx !== null ? { ...projects[idx] } : { title: '', link: '', startDate: '', endDate: '', description: '' })
    setProjModal(true)
  }

  const saveProj = () => {
    if (!projForm.title.trim()) {
      return setModalError('Project title is required.')
    }
    if (projForm.startDate && projForm.endDate) {
      if (new Date(projForm.startDate) > new Date(projForm.endDate)) {
        return setModalError('Start date cannot be after end date.')
      }
    }
    if (!isValidUrl(projForm.link)) {
      return setModalError('Project link must be a valid URL starting with http:// or https://.')
    }
    const updated = [...projects]
    if (editProjIdx !== null) updated[editProjIdx] = projForm
    else updated.push(projForm)
    setProjects(updated)
    setProjModal(false)
  }

  if (initialLoading) {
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
      <div className="max-w-4xl space-y-6 pb-24">
        <PageHeader
          title="Profile setup"
          subtitle="Your target career and skills shape your quiz questions, roadmap, and job matches."
        />

        {/* Completeness meter */}
        <Card className="space-y-2.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-ink">Profile completeness</span>
            <Badge variant={completeness >= 75 ? 'success' : 'neutral'}>{completeness}% complete</Badge>
          </div>
          <ProgressBar
            value={completeness}
            tone={completeness >= 75 ? 'success' : 'accent'}
            label="Profile completeness"
          />
        </Card>

        {errorMsg && (
          <div role="alert" className="p-3.5 rounded-xl bg-danger/10 border border-danger/25 text-danger text-sm">
            {errorMsg}
          </div>
        )}

        <Card>
          {/* ABOUT */}
          <Section title="About" description="Basic contact information and your target career role.">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full name *"
                value={about.fullName}
                maxLength={120}
                error={fieldErrors.fullName}
                onChange={e => {
                  setAbout({ ...about, fullName: e.target.value })
                  if (fieldErrors.fullName) setFieldErrors(prev => ({ ...prev, fullName: '' }))
                }}
                placeholder="Your name"
              />
              <Input
                label="Phone"
                value={about.phone}
                maxLength={30}
                error={fieldErrors.phone}
                onChange={e => {
                  setAbout({ ...about, phone: e.target.value })
                  if (fieldErrors.phone) setFieldErrors(prev => ({ ...prev, phone: '' }))
                }}
                placeholder="+91 98765 43210"
              />
            </div>

            <Input
              label="Location"
              value={about.location}
              maxLength={120}
              error={fieldErrors.location}
              onChange={e => {
                setAbout({ ...about, location: e.target.value })
                if (fieldErrors.location) setFieldErrors(prev => ({ ...prev, location: '' }))
              }}
              placeholder="e.g. Bengaluru, Karnataka"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Input
                  label="Primary role / target career *"
                  value={about.primaryRole}
                  maxLength={120}
                  error={fieldErrors.primaryRole}
                  onChange={e => {
                    setAbout({ ...about, primaryRole: e.target.value })
                    if (fieldErrors.primaryRole) setFieldErrors(prev => ({ ...prev, primaryRole: '' }))
                  }}
                  placeholder="e.g. Full Stack Developer"
                  list="roles-list"
                />
                <datalist id="roles-list">
                  {ROLES.map(r => <option key={r} value={r} />)}
                </datalist>
              </div>

              <Select
                label="Years of experience"
                value={about.yearsOfExperience}
                onChange={e => setAbout({ ...about, yearsOfExperience: e.target.value })}
              >
                <option value="">Select</option>
                {EXP_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </Select>
            </div>

            <div className="space-y-2">
              <label htmlFor="open-role-input" className="block text-[13px] font-medium text-ink">
                Open to roles
              </label>
              {about.openRoles.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {about.openRoles.map(r => (
                    <TagChip
                      key={r}
                      label={r}
                      onRemove={role => setAbout({ ...about, openRoles: about.openRoles.filter(x => x !== role) })}
                    />
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    id="open-role-input"
                    value={openRoleInput}
                    onChange={e => setOpenRoleInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addOpenRole(openRoleInput.trim())
                      }
                    }}
                    placeholder="e.g. Backend Engineer, Platform Engineer"
                    list="roles-list"
                  />
                </div>
                <Button variant="secondary" onClick={() => addOpenRole(openRoleInput.trim())}>
                  Add
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Textarea
                label="Bio"
                rows={4}
                maxLength={2000}
                error={fieldErrors.bio}
                value={about.bio}
                onChange={e => {
                  setAbout({ ...about, bio: e.target.value })
                  if (fieldErrors.bio) setFieldErrors(prev => ({ ...prev, bio: '' }))
                }}
                placeholder="Briefly describe your background and what kind of work you are targeting."
              />
              <p className="text-right text-xs text-muted">{about.bio.length} / 2000</p>
            </div>

            <Select
              label="Pronouns"
              value={about.pronouns}
              onChange={e => setAbout({ ...about, pronouns: e.target.value })}
            >
              <option value="">Select</option>
              {PRONOUNS.map(p => <option key={p} value={p}>{p}</option>)}
            </Select>
          </Section>

          {/* SKILLS */}
          <Section title="Skills" description="Skills listed here are used to score job matches and calibrate recommendations.">
            {skills.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {skills.map(s => (
                  <TagChip key={s} label={s} onRemove={sk => setSkills(skills.filter(x => x !== sk))} />
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  aria-label="Add a skill"
                  value={skillInput}
                  onChange={e => setSkillInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addSkill()
                    }
                  }}
                  placeholder="e.g. Python, React, PostgreSQL"
                />
              </div>
              <Button variant="secondary" onClick={addSkill}>
                Add
              </Button>
            </div>
          </Section>

          {/* WORK EXPERIENCE */}
          <Section title="Work experience" description="Positions or internships you have held.">
            {experiences.length > 0 && (
              <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-canvas">
                {experiences.map((exp, i) => (
                  <div key={`${exp.company}-${exp.title}-${i}`} className="p-4 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{exp.title}</p>
                      <p className="text-[13px] text-muted">{exp.company}</p>
                      {(exp.startDate || exp.endDate || exp.current) && (
                        <p className="text-xs text-muted mt-0.5">
                          {exp.startDate} – {exp.current ? 'Present' : exp.endDate}
                        </p>
                      )}
                      {exp.description && (
                        <p className="text-[13px] text-muted mt-1.5 line-clamp-2">{exp.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => openExpModal(i)}
                        aria-label={`Edit ${exp.title}`}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors"
                      >
                        <Pencil className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExperiences(experiences.filter((_, j) => j !== i))}
                        aria-label={`Delete ${exp.title}`}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-muted hover:text-danger hover:bg-subtle transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button variant="secondary" size="sm" onClick={() => openExpModal()}>
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              Add work experience
            </Button>
          </Section>

          {/* EDUCATION */}
          <Section title="Education" description="Degrees, bootcamps, or schools you have attended.">
            {educations.length > 0 && (
              <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-canvas">
                {educations.map((edu, i) => (
                  <div key={`${edu.school}-${i}`} className="p-4 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{edu.school}</p>
                      <p className="text-[13px] text-muted">
                        {edu.degree}{edu.field ? `, ${edu.field}` : ''}
                      </p>
                      {(edu.startYear || edu.endYear) && (
                        <p className="text-xs text-muted mt-0.5">{edu.startYear} – {edu.endYear}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => openEduModal(i)}
                        aria-label={`Edit ${edu.school}`}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors"
                      >
                        <Pencil className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEducations(educations.filter((_, j) => j !== i))}
                        aria-label={`Delete ${edu.school}`}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-muted hover:text-danger hover:bg-subtle transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button variant="secondary" size="sm" onClick={() => openEduModal()}>
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              Add education
            </Button>
          </Section>

          {/* PROJECTS */}
          <Section title="Projects" description="Academic or personal projects you want to highlight.">
            {projects.length > 0 && (
              <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-canvas">
                {projects.map((proj, i) => (
                  <div key={`${proj.title}-${i}`} className="p-4 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{proj.title}</p>
                      {(proj.startDate || proj.endDate) && (
                        <p className="text-xs text-muted mt-0.5">{proj.startDate} – {proj.endDate}</p>
                      )}
                      {proj.link && (
                        <a href={proj.link} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline break-all">
                          {proj.link}
                        </a>
                      )}
                      {proj.description && (
                        <p className="text-[13px] text-muted mt-1 line-clamp-2">{proj.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => openProjModal(i)}
                        aria-label={`Edit ${proj.title}`}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors"
                      >
                        <Pencil className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setProjects(projects.filter((_, j) => j !== i))}
                        aria-label={`Delete ${proj.title}`}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-muted hover:text-danger hover:bg-subtle transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button variant="secondary" size="sm" onClick={() => openProjModal()}>
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              Add project
            </Button>
          </Section>

          {/* SOCIAL */}
          <Section title="Links" description="Where people can inspect your work online.">
            {[
              { key: 'website', label: 'Website', placeholder: 'https://yourportfolio.com' },
              { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/username' },
              { key: 'github', label: 'GitHub', placeholder: 'https://github.com/username' },
              { key: 'twitter', label: 'X / Twitter', placeholder: 'https://x.com/username' }
            ].map(({ key, label, placeholder }) => (
              <Input
                key={key}
                label={label}
                value={social[key]}
                maxLength={500}
                error={fieldErrors[key]}
                onChange={e => {
                  setSocial({ ...social, [key]: e.target.value })
                  if (fieldErrors[key]) setFieldErrors(prev => ({ ...prev, [key]: '' }))
                }}
                placeholder={placeholder}
              />
            ))}
          </Section>

          {/* ACCOMPLISHMENTS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8">
            <div>
              <h2 className="font-serif text-lg font-medium text-ink">Accomplishments</h2>
              <p className="text-[13px] text-muted mt-1 leading-relaxed">
                Certifications, awards, or notable open-source contributions.
              </p>
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <Textarea
                aria-label="Accomplishments"
                rows={4}
                maxLength={1000}
                value={accomplishments}
                onChange={e => setAccomplishments(e.target.value)}
                placeholder="Completed AWS Cloud Practitioner, contributed to open-source..."
              />
              <p className="text-right text-xs text-muted">{accomplishments.length} / 1000</p>
            </div>
          </div>
        </Card>

        {/* Sticky Save Bar */}
        <div className="sticky bottom-4 z-20 bg-surface border border-line rounded-xl px-5 py-3.5 shadow-popover flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[13px] text-muted">
            Save your profile to update recommendations and roadmap inputs.
          </p>
          <Button onClick={handleSave} loading={saving}>
            {saving ? 'Saving...' : 'Save profile'}
          </Button>
        </div>
      </div>

      {expModal && (
        <Modal
          title={editExpIdx !== null ? 'Edit experience' : 'Add experience'}
          onClose={() => setExpModal(false)}
          onSave={saveExp}
        >
          <div className="space-y-3">
            {modalError && (
              <p role="alert" className="text-danger text-xs bg-danger/10 p-2.5 rounded-lg border border-danger/25">
                {modalError}
              </p>
            )}
            <Input
              label="Company *"
              value={expForm.company}
              onChange={e => setExpForm({ ...expForm, company: e.target.value })}
              placeholder="Company name"
            />
            <Input
              label="Title *"
              value={expForm.title}
              onChange={e => setExpForm({ ...expForm, title: e.target.value })}
              placeholder="e.g. Software Engineer Intern"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start date"
                type="month"
                value={expForm.startDate}
                onChange={e => setExpForm({ ...expForm, startDate: e.target.value })}
              />
              <Input
                label="End date"
                type="month"
                value={expForm.endDate}
                disabled={expForm.current}
                onChange={e => setExpForm({ ...expForm, endDate: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={expForm.current}
                onChange={e => setExpForm({ ...expForm, current: e.target.checked })}
                className="w-4 h-4 accent-accent"
              />
              Currently working here
            </label>
            <Textarea
              label="Description"
              rows={3}
              value={expForm.description}
              onChange={e => setExpForm({ ...expForm, description: e.target.value })}
              placeholder="What did you build or maintain?"
            />
          </div>
        </Modal>
      )}

      {eduModal && (
        <Modal
          title={editEduIdx !== null ? 'Edit education' : 'Add education'}
          onClose={() => setEduModal(false)}
          onSave={saveEdu}
        >
          <div className="space-y-3">
            {modalError && (
              <p role="alert" className="text-danger text-xs bg-danger/10 p-2.5 rounded-lg border border-danger/25">
                {modalError}
              </p>
            )}
            <Input
              label="School / University *"
              value={eduForm.school}
              onChange={e => setEduForm({ ...eduForm, school: e.target.value })}
              placeholder="e.g. IIT Delhi"
            />
            <Input
              label="Degree"
              value={eduForm.degree}
              onChange={e => setEduForm({ ...eduForm, degree: e.target.value })}
              placeholder="e.g. B.Tech, BCA"
            />
            <Input
              label="Field of study"
              value={eduForm.field}
              onChange={e => setEduForm({ ...eduForm, field: e.target.value })}
              placeholder="e.g. Computer Science"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start year"
                type="number"
                min="1990"
                max="2035"
                value={eduForm.startYear}
                onChange={e => setEduForm({ ...eduForm, startYear: e.target.value })}
                placeholder="2021"
              />
              <Input
                label="End year"
                type="number"
                min="1990"
                max="2035"
                value={eduForm.endYear}
                onChange={e => setEduForm({ ...eduForm, endYear: e.target.value })}
                placeholder="2025"
              />
            </div>
          </div>
        </Modal>
      )}

      {projModal && (
        <Modal
          title={editProjIdx !== null ? 'Edit project' : 'Add project'}
          onClose={() => setProjModal(false)}
          onSave={saveProj}
        >
          <div className="space-y-3">
            {modalError && (
              <p role="alert" className="text-danger text-xs bg-danger/10 p-2.5 rounded-lg border border-danger/25">
                {modalError}
              </p>
            )}
            <Input
              label="Project title *"
              value={projForm.title}
              onChange={e => setProjForm({ ...projForm, title: e.target.value })}
              placeholder="e.g. Career Roadmap Planner"
            />
            <Input
              label="Project link"
              value={projForm.link}
              onChange={e => setProjForm({ ...projForm, link: e.target.value })}
              placeholder="https://github.com/..."
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start date"
                type="month"
                value={projForm.startDate}
                onChange={e => setProjForm({ ...projForm, startDate: e.target.value })}
              />
              <Input
                label="End date"
                type="month"
                value={projForm.endDate}
                onChange={e => setProjForm({ ...projForm, endDate: e.target.value })}
              />
            </div>
            <Textarea
              label="Description"
              rows={3}
              value={projForm.description}
              onChange={e => setProjForm({ ...projForm, description: e.target.value })}
              placeholder="What did you build and what problem did it solve?"
            />
          </div>
        </Modal>
      )}
    </DashboardLayout>
  )
}

export default Profile
