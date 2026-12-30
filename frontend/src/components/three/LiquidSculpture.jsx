import { Component, useEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Environment, Float, Lightformer } from "@react-three/drei"
import * as THREE from "three"
import SculptureFallback from "./SculptureFallback"

function createOrganicRibbonCurve(phase = 0, radius = 1.38, lobes = 3, twist = 1.15) {
  const points = []
  const count = 96
  for (let i = 0; i < count; i += 1) {
    const t = (i / count) * Math.PI * 2
    const r = radius + 0.36 * Math.cos(lobes * t + phase)
    const x = r * Math.cos(t) + 0.16 * Math.sin(2 * t + phase)
    const y = 0.62 * Math.sin(lobes * t + phase * 0.7) + 0.24 * Math.cos(2 * t)
    const z = r * Math.sin(t) * twist * 0.72 + 0.3 * Math.cos((lobes - 1) * t + phase)
    points.push(new THREE.Vector3(x, y, z))
  }
  return new THREE.CatmullRomCurve3(points, true, "centripetal")
}

function MetallicSculptureScene({ mouseRef, reducedMotion }) {
  const groupRef = useRef(null)
  const coreRef = useRef(null)
  const goldRef = useRef(null)
  const orbsRef = useRef(null)

  const emeraldGeo = useMemo(() => {
    const curve = createOrganicRibbonCurve(0, 1.32, 3, 1.08)
    return new THREE.TubeGeometry(curve, 180, 0.32, 36, true)
  }, [])

  const goldGeo = useMemo(() => {
    const curve = createOrganicRibbonCurve(Math.PI * 0.42, 1.48, 3, 1.14)
    return new THREE.TubeGeometry(curve, 180, 0.115, 28, true)
  }, [])

  const haloGeo = useMemo(() => {
    const curve = createOrganicRibbonCurve(Math.PI * 0.9, 1.88, 2, 0.92)
    return new THREE.TubeGeometry(curve, 140, 0.022, 16, true)
  }, [])

  useEffect(() => {
    return () => {
      emeraldGeo.dispose()
      goldGeo.dispose()
      haloGeo.dispose()
    }
  }, [emeraldGeo, goldGeo, haloGeo])

  useFrame((state, delta) => {
    if (!groupRef.current) return
    const dt = Math.min(delta, 0.05)

    if (!reducedMotion) {
      const targetRotX = mouseRef.current.y * 0.34 + Math.sin(state.clock.elapsedTime * 0.35) * 0.08
      const targetRotY = state.clock.elapsedTime * 0.22 + mouseRef.current.x * 0.42

      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        dt * 2.4
      )
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        dt * 1.8
      )

      if (coreRef.current) {
        coreRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.28) * 0.14
      }
      if (goldRef.current) {
        goldRef.current.rotation.z = -Math.sin(state.clock.elapsedTime * 0.34) * 0.18
      }
      if (orbsRef.current) {
        orbsRef.current.rotation.y = -state.clock.elapsedTime * 0.18
      }
    }
  })

  return (
    <>
      {/* Studio environment using local procedural Lightformers (no external HDR fetch) */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="ring"
          intensity={2.4}
          position={[0, 8, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={12}
          color="#F5F0E6"
        />
        <Lightformer
          form="rect"
          intensity={4.2}
          position={[6, 2, 5]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[6, 10, 1]}
          color="#DBC39A"
        />
        <Lightformer
          form="rect"
          intensity={3.0}
          position={[-7, -1, 3]}
          rotation={[0, Math.PI / 2.6, 0]}
          scale={[8, 6, 1]}
          color="#A7DCC5"
        />
        <Lightformer
          form="circle"
          intensity={3.5}
          position={[0, -6, -4]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={10}
          color="#0D6E5C"
        />
        <Lightformer
          form="rect"
          intensity={2.6}
          position={[0, 2, -8]}
          rotation={[0, 0, 0]}
          scale={[14, 4, 1]}
          color="#DBC39A"
        />
      </Environment>

      <ambientLight intensity={0.28} color="#A7DCC5" />
      <directionalLight position={[5, 6, 5]} intensity={2.2} color="#F5E5C7" />
      <directionalLight position={[-6, -3, 2]} intensity={1.3} color="#A7DCC5" />
      <pointLight position={[0, 0, 3.2]} intensity={1.4} distance={9} color="#DBC39A" />

      <Float
        speed={reducedMotion ? 0 : 1.4}
        rotationIntensity={reducedMotion ? 0 : 0.16}
        floatIntensity={reducedMotion ? 0 : 0.35}
      >
        <group ref={groupRef} scale={0.96}>
          {/* Primary deep emerald liquid-chrome ribbon */}
          <mesh ref={coreRef} geometry={emeraldGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#074F42"
              metalness={0.86}
              roughness={0.14}
              clearcoat={1}
              clearcoatRoughness={0.07}
              reflectivity={1}
              envMapIntensity={2.0}
            />
          </mesh>

          {/* Champagne gold sweeping metallic ribbon */}
          <mesh ref={goldRef} geometry={goldGeo}>
            <meshPhysicalMaterial
              color="#E0C89E"
              metalness={0.97}
              roughness={0.15}
              clearcoat={0.8}
              clearcoatRoughness={0.1}
              envMapIntensity={2.25}
            />
          </mesh>

          {/* Delicate orbital hairline accent */}
          <mesh geometry={haloGeo} rotation={[0.55, 0.25, 0.1]}>
            <meshPhysicalMaterial
              color="#DBC39A"
              metalness={1}
              roughness={0.18}
              transparent
              opacity={0.72}
              envMapIntensity={2.4}
            />
          </mesh>

          {/* Inner emerald core orb */}
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.54, 48, 48]} />
            <meshPhysicalMaterial
              color="#052E27"
              metalness={0.92}
              roughness={0.1}
              clearcoat={1}
              clearcoatRoughness={0.06}
              envMapIntensity={2.2}
            />
          </mesh>

          {/* Floating metallic droplets */}
          <group ref={orbsRef}>
            <mesh position={[2.05, 1.08, 0.35]}>
              <sphereGeometry args={[0.17, 32, 32]} />
              <meshPhysicalMaterial
                color="#0A6656"
                metalness={0.9}
                roughness={0.08}
                clearcoat={1}
                envMapIntensity={2.2}
              />
            </mesh>
            <mesh position={[-1.95, -0.92, 0.6]}>
              <sphereGeometry args={[0.13, 32, 32]} />
              <meshPhysicalMaterial
                color="#DBC39A"
                metalness={0.96}
                roughness={0.14}
                envMapIntensity={2.2}
              />
            </mesh>
            <mesh position={[0.45, -1.78, -0.35]}>
              <sphereGeometry args={[0.2, 32, 32]} />
              <meshPhysicalMaterial
                color="#084B3F"
                metalness={0.88}
                roughness={0.12}
                clearcoat={1}
                envMapIntensity={2.0}
              />
            </mesh>
          </group>
        </group>
      </Float>
    </>
  )
}

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

function LiquidSculpture() {
  const mouseRef = useRef({ x: 0, y: 0 })
  const [webglAvailable, setWebglAvailable] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    setReducedMotion(Boolean(mq?.matches))
    const onMqChange = (e) => setReducedMotion(e.matches)
    mq?.addEventListener?.("change", onMqChange)

    try {
      const canvas = document.createElement("canvas")
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl")
      if (!gl) setWebglAvailable(false)
    } catch {
      setWebglAvailable(false)
    }

    const onMouseMove = (event) => {
      mouseRef.current.x = (event.clientX / window.innerWidth) * 2 - 1
      mouseRef.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener("pointermove", onMouseMove, { passive: true })

    return () => {
      mq?.removeEventListener?.("change", onMqChange)
      window.removeEventListener("pointermove", onMouseMove)
    }
  }, [])

  if (!webglAvailable) {
    return <SculptureFallback />
  }

  return (
    <div className="relative w-full h-[360px] sm:h-[460px] lg:h-[580px]">
      <div
        className="pointer-events-none absolute inset-10 rounded-full bg-[radial-gradient(circle,rgba(6,59,50,0.68)_0%,rgba(219,195,154,0.12)_45%,transparent_72%)] blur-3xl"
        aria-hidden="true"
      />
      <CanvasErrorBoundary fallback={<SculptureFallback />}>
        <Canvas
          camera={{ position: [0, 0, 5.2], fov: 42 }}
          dpr={[1, 2]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.15,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault()
              setWebglAvailable(false)
            })
          }}
        >
          <MetallicSculptureScene mouseRef={mouseRef} reducedMotion={reducedMotion} />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  )
}

export default LiquidSculpture
