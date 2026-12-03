import { useEffect, useRef } from 'react'
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  CatmullRomCurve3,
  TubeGeometry,
  TorusGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  Mesh,
  Group,
  ShaderMaterial,
  MeshBasicMaterial,
  AdditiveBlending,
  NormalBlending,
  Vector3,
  Color,
  MathUtils
} from 'three'
import { useTheme } from '../../context/ThemeContext'

const STEP_COUNT = 4
const T_START = 0.04
const T_SPAN = 0.92
const PARTICLES = 1400

const PALETTE = {
  dark: { blue: '#60a5fa', yellow: '#facc15', additive: true, ringIdle: '#3b82f6' },
  light: { blue: '#2563eb', yellow: '#d99a00', additive: false, ringIdle: '#2563eb' }
}

const PATH_POINTS = [
  [0, 0, 6],
  [5, 1.6, -10],
  [-5, 3.2, -26],
  [4.5, 1.2, -42],
  [-4, 3.4, -58],
  [0, 1.5, -76]
]

const PATH_VERTEX = /* glsl */ `
  varying float vU;
  varying float vDepth;
  void main() {
    vU = uv.x;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

const PATH_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform vec3 uBlue;
  uniform vec3 uYellow;
  varying float vU;
  varying float vDepth;
  void main() {
    float pulse = smoothstep(0.0, 1.0, sin(vU * 90.0 - uTime * 3.0) * 0.5 + 0.5);
    float passed = smoothstep(uProgress + 0.01, uProgress - 0.01, vU);
    vec3 color = mix(uBlue, uYellow, passed * 0.85 + pulse * 0.15);
    float alpha = (0.45 + 0.55 * pulse) * smoothstep(70.0, 8.0, vDepth);
    gl_FragColor = vec4(color, alpha);
  }
`

const POINT_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute float aSeed;
  attribute float aMix;
  varying float vMix;
  varying float vTwinkle;
  varying float vDepth;
  void main() {
    vec3 p = position;
    p.y += sin(uTime * 0.6 + aSeed * 40.0) * 0.35;
    p.x += cos(uTime * 0.4 + aSeed * 25.0) * 0.3;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    vMix = aMix;
    vTwinkle = 0.55 + 0.45 * sin(uTime * 2.0 + aSeed * 60.0);
    gl_PointSize = (1.4 + aSeed * 2.8) * uScale * (22.0 / max(vDepth, 1.0));
    gl_Position = projectionMatrix * mv;
  }
`

const POINT_FRAGMENT = /* glsl */ `
  uniform vec3 uBlue;
  uniform vec3 uYellow;
  varying float vMix;
  varying float vTwinkle;
  varying float vDepth;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.0, d);
    vec3 color = mix(uBlue, uYellow, vMix);
    gl_FragColor = vec4(color, soft * vTwinkle * smoothstep(60.0, 6.0, vDepth));
  }
`

/**
 * Decorative 3D scene. The camera flies along a glowing path as the parent updates
 * progressRef.current (0 to 1). Four rings mark the steps; the camera passes through each.
 */
const JourneyScene = ({ progressRef, className = '' }) => {
  const containerRef = useRef(null)
  const apiRef = useRef(null)
  const { theme } = useTheme()

  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined

    let renderer
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      return undefined
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'
    container.appendChild(renderer.domElement)

    const scene = new Scene()
    const camera = new PerspectiveCamera(58, 1, 0.1, 140)

    const curve = new CatmullRomCurve3(PATH_POINTS.map(p => new Vector3(...p)), false, 'catmullrom', 0.5)

    const pathUniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uBlue: { value: new Color() },
      uYellow: { value: new Color() }
    }
    const pathMaterial = new ShaderMaterial({
      vertexShader: PATH_VERTEX,
      fragmentShader: PATH_FRAGMENT,
      uniforms: pathUniforms,
      transparent: true,
      depthWrite: false
    })
    const tubeGeometry = new TubeGeometry(curve, 600, 0.07, 6, false)
    scene.add(new Mesh(tubeGeometry, pathMaterial))

    // Particles scattered around the path
    const positions = new Float32Array(PARTICLES * 3)
    const seeds = new Float32Array(PARTICLES)
    const mixes = new Float32Array(PARTICLES)
    const tmp = new Vector3()
    for (let i = 0; i < PARTICLES; i++) {
      const t = Math.random()
      curve.getPointAt(t, tmp)
      const radius = 1.2 + Math.pow(Math.random(), 0.6) * 9
      const angle = Math.random() * Math.PI * 2
      positions[i * 3] = tmp.x + Math.cos(angle) * radius
      positions[i * 3 + 1] = tmp.y + (Math.random() - 0.5) * 8
      positions[i * 3 + 2] = tmp.z + Math.sin(angle) * radius * 0.6
      seeds[i] = Math.random()
      mixes[i] = Math.random() < 0.28 ? 1 : 0
    }
    const pointGeometry = new BufferGeometry()
    pointGeometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    pointGeometry.setAttribute('aSeed', new Float32BufferAttribute(seeds, 1))
    pointGeometry.setAttribute('aMix', new Float32BufferAttribute(mixes, 1))
    const pointUniforms = {
      uTime: { value: 0 },
      uScale: { value: renderer.getPixelRatio() },
      uBlue: { value: new Color() },
      uYellow: { value: new Color() }
    }
    const pointMaterial = new ShaderMaterial({
      vertexShader: POINT_VERTEX,
      fragmentShader: POINT_FRAGMENT,
      uniforms: pointUniforms,
      transparent: true,
      depthWrite: false
    })
    scene.add(new Points(pointGeometry, pointMaterial))

    // Gate rings, one per step, centred on the path and facing along it
    const ringGeometry = new TorusGeometry(1.9, 0.045, 12, 96)
    const innerGeometry = new TorusGeometry(1.25, 0.025, 8, 72)
    const rings = []
    const ringGroup = new Group()
    for (let i = 0; i < STEP_COUNT; i++) {
      const t = T_START + T_SPAN * ((i + 0.5) / STEP_COUNT)
      const pos = curve.getPointAt(t)
      const ahead = curve.getPointAt(Math.min(1, t + 0.01))
      const group = new Group()
      group.position.copy(pos)
      group.lookAt(ahead)
      const outer = new Mesh(ringGeometry, new MeshBasicMaterial({ transparent: true, depthWrite: false }))
      const inner = new Mesh(innerGeometry, new MeshBasicMaterial({ transparent: true, depthWrite: false }))
      group.add(outer, inner)
      ringGroup.add(group)
      rings.push({ group, outer, inner })
    }
    scene.add(ringGroup)

    const applyPalette = (mode) => {
      const p = PALETTE[mode] || PALETTE.light
      const blending = p.additive ? AdditiveBlending : NormalBlending
      pathUniforms.uBlue.value.set(p.blue)
      pathUniforms.uYellow.value.set(p.yellow)
      pointUniforms.uBlue.value.set(p.blue)
      pointUniforms.uYellow.value.set(p.yellow)
      pathMaterial.blending = blending
      pointMaterial.blending = blending
      pathMaterial.needsUpdate = true
      pointMaterial.needsUpdate = true
      rings.forEach(r => {
        r.outer.material.blending = blending
        r.inner.material.blending = blending
        r.outer.material.needsUpdate = true
        r.inner.material.needsUpdate = true
      })
      rings.palette = p
    }
    applyPalette(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
    apiRef.current = { applyPalette }

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = container
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.setViewOffset(w, h, 0, Math.round(h * 0.22), w, h)
      camera.updateProjectionMatrix()
    }
    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    const onPointer = (e) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('pointermove', onPointer, { passive: true })

    let rafId = null
    let visible = true
    let camT = T_START
    const start = performance.now()
    const look = new Vector3()
    const pos = new Vector3()
    const yellow = new Color()
    const idle = new Color()

    const frame = (now) => {
      rafId = visible && !document.hidden ? requestAnimationFrame(frame) : null
      const time = (now - start) / 1000
      const progress = MathUtils.clamp(progressRef.current ?? 0, 0, 1)
      const targetT = T_START + T_SPAN * progress
      camT += (targetT - camT) * 0.07

      pointer.x += (pointer.tx - pointer.x) * 0.05
      pointer.y += (pointer.ty - pointer.y) * 0.05

      curve.getPointAt(MathUtils.clamp(camT, 0, 1), pos)
      curve.getPointAt(MathUtils.clamp(camT + 0.035, 0, 1), look)
      camera.position.set(pos.x + pointer.x * 0.7, pos.y + 0.35 - pointer.y * 0.45, pos.z)
      camera.lookAt(look)
      camera.rotation.z += Math.sin(time * 0.3) * 0.004 - pointer.x * 0.02

      pathUniforms.uTime.value = time
      pathUniforms.uProgress.value = camT
      pointUniforms.uTime.value = time

      const palette = rings.palette
      yellow.set(palette.yellow)
      idle.set(palette.ringIdle)
      rings.forEach((r, i) => {
        const t = T_START + T_SPAN * ((i + 0.5) / STEP_COUNT)
        const dist = Math.abs(camT - t)
        const near = MathUtils.clamp(1 - dist / 0.11, 0, 1)
        r.outer.material.color.copy(idle)
        r.inner.material.color.copy(yellow)
        r.outer.material.opacity = 0.3 + 0.7 * near
        r.inner.material.opacity = 0.12 + 0.88 * near
        const scale = 1 + near * 0.12
        r.group.scale.setScalar(scale)
        r.group.rotation.z = time * (0.25 + i * 0.05) * (i % 2 ? -1 : 1)
      })

      renderer.render(scene, camera)
    }

    const run = () => { if (rafId === null) rafId = requestAnimationFrame(frame) }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) run()
    })
    intersection.observe(container)
    const onVisibility = () => { if (!document.hidden) run() }
    document.addEventListener('visibilitychange', onVisibility)
    run()

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointermove', onPointer)
      intersection.disconnect()
      resizeObserver.disconnect()
      tubeGeometry.dispose()
      pointGeometry.dispose()
      ringGeometry.dispose()
      innerGeometry.dispose()
      pathMaterial.dispose()
      pointMaterial.dispose()
      rings.forEach(r => { r.outer.material.dispose(); r.inner.material.dispose() })
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
      apiRef.current = null
    }
  }, [progressRef])

  useEffect(() => {
    apiRef.current?.applyPalette(theme)
  }, [theme])

  return <div ref={containerRef} aria-hidden="true" className={`pointer-events-none ${className}`} />
}

export default JourneyScene
