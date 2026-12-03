const SIZE = 300
const CENTER = SIZE / 2
const RADIUS = 92
const RINGS = [25, 50, 75, 100]

const point = (index, count, value) => {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count
  const r = (RADIUS * value) / 100
  return [CENTER + r * Math.cos(angle), CENTER + r * Math.sin(angle)]
}

const toPath = (pts) => pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ') + ' Z'

const shorten = (label) => (label.length > 14 ? `${label.slice(0, 13)}…` : label)

/** Radar chart of skill proficiency (3 to 6 skills). Values are 0-100. */
const SkillRadar = ({ skills }) => {
  const items = skills.slice(0, 6)
  const count = items.length
  const dataPoints = items.map((s, i) => point(i, count, Math.max(6, Math.min(100, s.level))))
  const summary = items.map(s => `${s.skill} ${s.level} percent`).join(', ')

  return (
    <svg
      viewBox={`0 36 ${SIZE} ${SIZE - 66}`}
      className="w-full max-w-[380px] mx-auto"
      role="img"
      aria-label={`Skill radar chart: ${summary}`}
    >
      {RINGS.map(level => (
        <path
          key={level}
          d={toPath(items.map((_, i) => point(i, count, level)))}
          fill="none"
          stroke="rgb(var(--border-line))"
          strokeWidth="1"
          strokeDasharray={level === 100 ? undefined : '3 4'}
        />
      ))}
      {items.map((_, i) => {
        const [x, y] = point(i, count, 100)
        return <line key={i} x1={CENTER} y1={CENTER} x2={x} y2={y} stroke="rgb(var(--border-line))" strokeWidth="1" />
      })}

      <g className="radar-shape" style={{ transformOrigin: `${CENTER}px ${CENTER}px` }}>
        <path
          d={toPath(dataPoints)}
          fill="rgb(var(--accent) / 0.18)"
          stroke="rgb(var(--accent))"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {dataPoints.map(([x, y], i) => (
          <circle key={items[i].skill} cx={x} cy={y} r="4" fill="rgb(var(--highlight))" stroke="rgb(var(--accent))" strokeWidth="1.5">
            <title>{`${items[i].skill}: ${items[i].level}%`}</title>
          </circle>
        ))}
      </g>

      {items.map((s, i) => {
        const [x, y] = point(i, count, 100)
        const dx = x - CENTER
        const anchor = Math.abs(dx) < 8 ? 'middle' : dx > 0 ? 'start' : 'end'
        const lx = x + (Math.abs(dx) < 8 ? 0 : dx > 0 ? 8 : -8)
        const ly = y + (y < CENTER - 8 ? -9 : y > CENTER + 8 ? 15 : 4)
        return (
          <text key={s.skill} x={lx} y={ly} textAnchor={anchor} fontSize="12" fill="rgb(var(--text-ink))" fontWeight="500">
            {shorten(s.skill)}
          </text>
        )
      })}
    </svg>
  )
}

export default SkillRadar
