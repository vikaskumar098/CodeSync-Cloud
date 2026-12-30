import { Component, useEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Environment, Float, Lightformer } from "@react-three/drei"
import * as THREE from "three"
import LavenderSculptureFallback from "./LavenderSculptureFallback"

function createPurpleRibbon(phase = 0, radius = 1.24, lobes = 3) {
  const pts = []
  const count = 90
  for (let i = 0; i < count; i += 1) {
    const t = (i / count) * Math.PI * 2
    const r = radius + 0.34 * Math.cos(lobes * t + phase)
    pts.push(
      new THREE.Vector3(
        r * Math.cos(t),
        0.58 * Math.sin(lobes * t + phase * 0.8),
        r * Math.sin(t) * 0.72 + 0.28 * Math.cos((lobes - 1) * t + phase)
      )
    )
  }
  return new THREE.CatmullRomCurve3(pts, true, "centripetal")
}

function PurpleMetallicScene({ mouseRef, reducedMotion }) {
  const groupRef = useRef(null)

  const knotGeo = useMemo(() => new THREE.TubeGeometry(createPurpleRibbon(0, 1.18, 3), 160, 0.29, 32, true), [])
  const ringGeo = useMemo(() => new THREE.TorusGeometry(1.68, 0.045, 24, 120), [])

  useEffect(() => {
    return () => {
      knotGeo.dispose()
      ringGeo.dispose()
    }
  }, [knotGeo, ringGeo])

  useFrame((state, delta) => {
    if (!groupRef.current || reducedMotion) return
    const dt = Math.min(delta, 0.05)
    const tx = mouseRef.current.y * 0.32 + Math.sin(state.clock.elapsedTime * 0.36) * 0.08
    const ty = state.clock.elapsedTime * 0.26 + mouseRef.current.x * 0.42
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, tx, dt * 2.5)
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, ty, dt * 1.9)
  })

  return (
    <>
      <Environment resolution={256} frames={1}>
        <Lightformer form="ring" intensity={2.4} position={[0, 7, 2]} rotation={[Math.PI / 2, 0, 0]} scale={12} color="#FFFFFF" />
        <Lightformer form="rect" intensity={3.6} position={[6, 3, 5]} rotation={[0, -Math.PI / 3, 0]} scale={[7, 9, 1]} color="#DCD9FA" />
        <Lightformer form="rect" intensity={2.8} position={[-6, -2, 3]} rotation={[0, Math.PI / 2.6, 0]} scale={[8, 6, 1]} color="#9E8DF0" />
        <Lightformer form="circle" intensity={2.2} position={[0, -5, -4]} rotation={[-Math.PI / 2, 0, 0]} scale={10} color="#6041D8" />
      </Environment>

      <ambientLight intensity={0.62} color="#F2F1FF" />
      <directionalLight position={[5, 6, 6]} intensity={2.0} color="#FFFFFF" />
      <directionalLight position={[-5, -2, 2]} intensity={1.1} color="#DCD9FA" />
      <pointLight position={[0, 0.5, 3]} intensity={1.1} distance={8} color="#8D73EE" />

      <Float speed={reducedMotion ? 0 : 1.5} rotationIntensity={reducedMotion ? 0 : 0.14} floatIntensity={reducedMotion ? 0 : 0.34}>
        <group ref={groupRef} scale={0.92}>
          {/* Sculpted satin purple chrome ribbon */}
          <mesh geometry={knotGeo}>
            <meshPhysicalMaterial
              color="#6041D8"
              metalness={0.82}
              roughness={0.16}
              clearcoat={1}
              clearcoatRoughness={0.08}
              envMapIntensity={1.9}
            />
          </mesh>

          {/* Frosted pearl orbital ring */}
          <mesh geometry={ringGeo} rotation={[0.92, 0.42, 0.2]}>
            <meshPhysicalMaterial
              color="#F2F1FF"
              metalness={0.45}
              roughness={0.14}
              clearcoat={1}
              transparent
              opacity={0.88}
              envMapIntensity={2.0}
            />
          </mesh>

          {/* Deep violet inner sphere */}
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.48, 40, 40]} />
            <meshPhysicalMaterial
              color="#4022A5"
              metalness={0.9}
              roughness={0.12}
              clearcoat={1}
              envMapIntensity={2.1}
            />
          </mesh>

          {/* Floating pearlescent droplets */}
          <mesh position={[1.72, 1.05, 0.25]}>
            <sphereGeometry args={[0.2, 32, 32]} />
            <meshPhysicalMaterial color="#FFFFFF" metalness={0.25} roughness={0.1} clearcoat={1} />
          </mesh>
          <mesh position={[-1.55, -0.92, 0.45]}>
            <sphereGeometry args={[0.15, 32, 32]} />
            <meshPhysicalMaterial color="#7C62E8" metalness={0.88} roughness={0.15} clearcoat={1} />
          </mesh>
        </group>
      </Float>
    </>
  )
}

class LavenderErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}

function LavenderSculpture({ className = "" }) {
  const mouseRef = useRef({ x: 0, y: 0 })
  const [webglAvailable, setWebglAvailable] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    setReducedMotion(Boolean(mq?.matches))
    const onMq = (e) => setReducedMotion(e.matches)
    mq?.addEventListener?.("change", onMq)

    try {
      const c = document.createElement("canvas")
      if (!(c.getContext("webgl2") || c.getContext("webgl"))) setWebglAvailable(false)
    } catch {
      setWebglAvailable(false)
    }

    const onMove = (e) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1
      mouseRef.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => {
      mq?.removeEventListener?.("change", onMq)
      window.removeEventListener("pointermove", onMove)
    }
  }, [])

  if (!webglAvailable) {
    return <LavenderSculptureFallback className={className} />
  }

  return (
    <div className={className}>
      <LavenderErrorBoundary fallback={<LavenderSculptureFallback className="w-full h-full" />}>
        <Canvas
          camera={{ position: [0, 0, 5.1], fov: 40 }}
          dpr={[1, 2]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault()
              setWebglAvailable(false)
            })
          }}
        >
          <PurpleMetallicScene mouseRef={mouseRef} reducedMotion={reducedMotion} />
        </Canvas>
      </LavenderErrorBoundary>
    </div>
  )
}

export default LavenderSculpture
