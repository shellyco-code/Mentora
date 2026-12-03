import { useEffect, useRef } from 'react'
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  BufferGeometry,
  Float32BufferAttribute,
  Uint32BufferAttribute,
  LineSegments,
  ShaderMaterial,
  Color
} from 'three'
import { useTheme } from '../../context/ThemeContext'
import { useReducedMotion } from './useReducedMotion'

const ROWS = 28
const COLS = 90
const HALF_WIDTH = 16
const NEAR_Z = 4
const FAR_Z = -32

const COLORS = {
  light: { blue: '#2563eb', yellow: '#e0a800', opacity: 0.85 },
  dark: { blue: '#60a5fa', yellow: '#facc15', opacity: 1 }
}

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uAmp;
  varying float vH;
  varying float vFade;
  varying float vEdge;

  void main() {
    vec3 p = position;
    float w1 = sin(p.x * 0.35 + uTime * 0.8 + p.z * 0.18);
    float w2 = sin(p.x * 0.9 - uTime * 1.1 + p.z * 0.45) * 0.45;
    float w3 = sin(p.x * 0.18 + p.z * 0.32 + uTime * 0.5) * 0.9;
    float h = (w1 + w2 + w3) * uAmp;
    p.y = h;
    vH = h / uAmp;
    vFade = clamp(1.0 - (-p.z) / ${Math.abs(FAR_Z).toFixed(1)}, 0.0, 1.0);
    vEdge = 1.0 - smoothstep(0.62, 1.0, abs(p.x) / ${HALF_WIDTH.toFixed(1)});
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uBlue;
  uniform vec3 uYellow;
  uniform float uOpacity;
  varying float vH;
  varying float vFade;
  varying float vEdge;

  void main() {
    float crest = smoothstep(0.55, 1.5, vH);
    vec3 color = mix(uBlue, uYellow, crest);
    float alpha = (0.16 + 0.74 * vFade) * vEdge * uOpacity;
    alpha = mix(alpha, min(1.0, alpha * 1.7), crest);
    gl_FragColor = vec4(color, alpha);
  }
`

const buildGeometry = () => {
  const positions = new Float32Array(ROWS * COLS * 3)
  for (let r = 0; r < ROWS; r++) {
    const z = NEAR_Z + (FAR_Z - NEAR_Z) * (r / (ROWS - 1))
    for (let c = 0; c < COLS; c++) {
      const x = -HALF_WIDTH + (2 * HALF_WIDTH * c) / (COLS - 1)
      const i = (r * COLS + c) * 3
      positions[i] = x
      positions[i + 1] = 0
      positions[i + 2] = z
    }
  }
  const indices = new Uint32Array(ROWS * (COLS - 1) * 2)
  let k = 0
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      indices[k++] = r * COLS + c
      indices[k++] = r * COLS + c + 1
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(new Uint32BufferAttribute(indices, 1))
  return geometry
}

/**
 * Flowing blue and yellow wave lines rendered with three.js.
 * Decorative only: hidden from assistive tech, paused when off screen,
 * and drawn once (no animation) when the user prefers reduced motion.
 */
const WaveBackground = ({ amplitude = 0.55, className = '' }) => {
  const containerRef = useRef(null)
  const materialRef = useRef(null)
  const renderRef = useRef(null)
  const { theme } = useTheme()
  const reducedMotion = useReducedMotion()

  const applyTheme = (material, mode) => {
    const palette = COLORS[mode] || COLORS.light
    material.uniforms.uBlue.value.set(palette.blue)
    material.uniforms.uYellow.value.set(palette.yellow)
    material.uniforms.uOpacity.value = palette.opacity
  }

  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined

    let renderer
    try {
      renderer = new WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'low-power' })
    } catch {
      return undefined // WebGL unavailable: the page still looks fine without it
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setClearColor(new Color(0x000000), 0)
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const scene = new Scene()
    const camera = new PerspectiveCamera(48, 1, 0.1, 100)
    camera.position.set(0, 3.4, 9)
    camera.lookAt(0, 0, -9)

    const geometry = buildGeometry()
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uAmp: { value: amplitude },
        uBlue: { value: new Color() },
        uYellow: { value: new Color() },
        uOpacity: { value: 1 }
      }
    })
    applyTheme(material, document.documentElement.classList.contains('dark') ? 'dark' : 'light')
    materialRef.current = material
    scene.add(new LineSegments(geometry, material))

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = container
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const resizeObserver = new ResizeObserver(() => {
      resize()
      renderOnce()
    })
    resizeObserver.observe(container)

    let rafId = null
    let visible = true
    const clock = { start: performance.now(), offset: reducedMotion ? 6 : 0 }

    function renderOnce(now = performance.now()) {
      material.uniforms.uTime.value = reducedMotion ? clock.offset : (now - clock.start) / 1000 + clock.offset
      renderer.render(scene, camera)
    }
    renderRef.current = renderOnce

    const loop = (now) => {
      rafId = visible && !document.hidden ? requestAnimationFrame(loop) : null
      renderOnce(now)
    }
    const start = () => {
      if (reducedMotion || rafId !== null) return
      rafId = requestAnimationFrame(loop)
    }

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) start()
    })
    intersection.observe(container)
    const onVisibility = () => { if (!document.hidden) start() }
    document.addEventListener('visibilitychange', onVisibility)

    renderOnce()
    start()

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      document.removeEventListener('visibilitychange', onVisibility)
      intersection.disconnect()
      resizeObserver.disconnect()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
      materialRef.current = null
      renderRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amplitude, reducedMotion])

  useEffect(() => {
    if (!materialRef.current) return
    applyTheme(materialRef.current, theme)
    renderRef.current?.()
  }, [theme])

  return <div ref={containerRef} aria-hidden="true" className={`pointer-events-none ${className}`} />
}

export default WaveBackground
