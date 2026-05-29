import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import './App.css'

type GameStatus = 'idle' | 'playing' | 'ended'

type GameState = {
  status: GameStatus
  score: number
  streak: number
  misses: number
  timeLeft: number
  targetIndex: number
  lastResult: string
}

const GAME_SECONDS = 45
const SHARD_COUNT = 14
const HIT_WINDOW = 0.34
const TARGET_ANGLE = Math.PI / 2

function angularDistance(a: number, b: number) {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
}

function targetAngleAt(index: number, elapsed: number) {
  const base = (index / SHARD_COUNT) * Math.PI * 2
  return base + elapsed * 0.78
}

function nextTarget(current: number) {
  return (current + 5) % SHARD_COUNT
}

function App() {
  const [game, setGame] = useState<GameState>({
    status: 'idle',
    score: 0,
    streak: 0,
    misses: 0,
    timeLeft: GAME_SECONDS,
    targetIndex: 0,
    lastResult: 'Press start. Lock crystals when the pulse reaches the top gate.',
  })
  const elapsedRef = useRef(0)
  const statusRef = useRef<GameStatus>('idle')
  const targetRef = useRef(0)

  useEffect(() => {
    statusRef.current = game.status
    targetRef.current = game.targetIndex
  }, [game.status, game.targetIndex])

  useEffect(() => {
    if (game.status !== 'playing') return

    const timer = window.setInterval(() => {
      setGame((current) => {
        if (current.status !== 'playing') return current
        const nextTime = current.timeLeft - 1
        if (nextTime <= 0) {
          return {
            ...current,
            status: 'ended',
            timeLeft: 0,
            lastResult:
              current.score >= 120
                ? 'System calibrated. Share the score.'
                : 'Calibration incomplete. Run it back.',
          }
        }
        return { ...current, timeLeft: nextTime }
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [game.status])

  const startGame = useCallback(() => {
    elapsedRef.current = 0
    setGame({
      status: 'playing',
      score: 0,
      streak: 0,
      misses: 0,
      timeLeft: GAME_SECONDS,
      targetIndex: 0,
      lastResult: 'Game on. Click or press Space when the pulsing shard hits the top gate.',
    })
  }, [])

  const lockCrystal = useCallback(() => {
    setGame((current) => {
      if (current.status !== 'playing') return current

      const angle = targetAngleAt(current.targetIndex, elapsedRef.current)
      const distance = angularDistance(angle, TARGET_ANGLE)
      const hit = distance <= HIT_WINDOW
      const close = distance <= HIT_WINDOW * 1.8
      const gained = hit ? 10 + Math.min(current.streak, 5) * 3 : 0

      return {
        ...current,
        score: current.score + gained,
        streak: hit ? current.streak + 1 : 0,
        misses: hit ? current.misses : current.misses + 1,
        targetIndex: hit || close ? nextTarget(current.targetIndex) : current.targetIndex,
        lastResult: hit
          ? `LOCKED +${gained}. Streak ${current.streak + 1}.`
          : close
            ? 'Near miss. New crystal armed.'
            : 'Miss. Wait for the top gate.',
      }
    })
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        event.preventDefault()
        lockCrystal()
      }
      if (event.code === 'Enter' && statusRef.current !== 'playing') {
        event.preventDefault()
        startGame()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lockCrystal, startGame])

  const progress = game.timeLeft / GAME_SECONDS

  return (
    <main className="game-shell">
      <div className="scene-layer" onPointerDown={lockCrystal} role="presentation">
        <Canvas camera={{ position: [0, 3.1, 7.2], fov: 42 }} dpr={[1, 1.8]}>
          <color attach="background" args={['#05060c']} />
          <CrystalGame
            status={game.status}
            targetIndex={game.targetIndex}
            elapsedRef={elapsedRef}
          />
        </Canvas>
      </div>

      <div className="grid-overlay" aria-hidden="true" />
      <div className="gate-reticle" aria-hidden="true">
        <span />
      </div>

      <section className="hud hud-top">
        <div className="brand-pill">
          <span className="brand-mark" />
          <span>Orbit Gate</span>
        </div>
        <div className="hud-stats" aria-label="Game stats">
          <div>
            <span>Score</span>
            <strong>{game.score}</strong>
          </div>
          <div>
            <span>Streak</span>
            <strong>{game.streak}</strong>
          </div>
          <div>
            <span>Time</span>
            <strong>{game.timeLeft}s</strong>
          </div>
        </div>
      </section>

      <section className="game-panel" aria-label="Orbit Gate game controls">
        <p className="eyebrow">Playable 3D app / one geometry constraint</p>
        <h1>Lock the pulsing crystal at the top gate.</h1>
        <p className="instructions">
          The active shard pulses as it orbits. Click, tap, or press Space exactly
          when it reaches the top reticle. Chain locks for streak bonuses before
          the 45-second timer expires.
        </p>

        <div className="result-line" aria-live="polite">
          {game.lastResult}
        </div>

        <div className="controls-row">
          {game.status === 'playing' ? (
            <button className="primary-button" type="button" onClick={lockCrystal}>
              Lock crystal
            </button>
          ) : (
            <button className="primary-button" type="button" onClick={startGame}>
              {game.status === 'ended' ? 'Play again' : 'Start game'}
            </button>
          )}
          <span className="key-hint">Space = lock · Enter = start</span>
        </div>

        <div className="meter" aria-label={`Time left ${game.timeLeft} seconds`}>
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>

        <div className="constraint-card">
          <span>Constraint</span>
          <strong>One geometry. One material.</strong>
          <p>
            Every 3D object in the game is the same icosahedron mesh with one
            shared material. Difficulty comes from timing, orbit speed, light,
            and motion — not asset spam.
          </p>
        </div>
      </section>

      <section className="hud hud-bottom">
        <div>
          <span>Target</span>
          <strong>Top gate ±19°</strong>
        </div>
        <div>
          <span>Goal</span>
          <strong>120+ points</strong>
        </div>
        <div>
          <span>Misses</span>
          <strong>{game.misses}</strong>
        </div>
      </section>
    </main>
  )
}

function CrystalGame({
  status,
  targetIndex,
  elapsedRef,
}: {
  status: GameStatus
  targetIndex: number
  elapsedRef: React.MutableRefObject<number>
}) {
  const rig = useRef<THREE.Group>(null)
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(1, 1), [])
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#8587ff',
        emissive: '#191a58',
        emissiveIntensity: 0.78,
        metalness: 0.36,
        roughness: 0.24,
        transparent: true,
        opacity: 0.94,
      }),
    [],
  )

  useFrame(({ clock, pointer }) => {
    const elapsed = clock.getElapsedTime()
    elapsedRef.current = status === 'playing' ? elapsed : elapsed * 0.45

    if (rig.current) {
      rig.current.rotation.x = -0.18 + pointer.y * 0.05
      rig.current.rotation.y = pointer.x * 0.08
    }
  })

  return (
    <>
      <fog attach="fog" args={['#05060c', 7, 17]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[-4, 5, 3]} intensity={1.6} color="#dfe2ff" />
      <pointLight position={[3.4, 3.8, 4.2]} intensity={5.6} color="#7170ff" distance={12} />
      <pointLight position={[-3.8, -1.8, -2.2]} intensity={3.2} color="#58f0ff" distance={10} />
      <spotLight position={[0, 6, 4]} angle={0.38} penumbra={0.8} intensity={4.6} color="#ffffff" />

      <group ref={rig}>
        <mesh geometry={geometry} material={material} scale={0.62} position={[0, 0, 0]} />

        {Array.from({ length: SHARD_COUNT }).map((_, index) => (
          <OrbitShard
            key={index}
            index={index}
            active={index === targetIndex}
            geometry={geometry}
            material={material}
            status={status}
          />
        ))}

        {Array.from({ length: 72 }).map((_, index) => {
          const angle = index * 1.618
          const radius = 4.2 + (index % 8) * 0.34
          return (
            <DriftShard
              key={`drift-${index}`}
              index={index}
              geometry={geometry}
              material={material}
              position={[
                Math.cos(angle) * radius,
                Math.sin(index * 0.87) * 1.8,
                Math.sin(angle) * radius - 1.8,
              ]}
            />
          )
        })}
      </group>

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        minPolarAngle={Math.PI * 0.3}
        maxPolarAngle={Math.PI * 0.68}
        rotateSpeed={0.35}
      />
    </>
  )
}

function OrbitShard({
  index,
  active,
  geometry,
  material,
  status,
}: {
  index: number
  active: boolean
  geometry: THREE.IcosahedronGeometry
  material: THREE.MeshStandardMaterial
  status: GameStatus
}) {
  const ref = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!ref.current) return
    const elapsed = status === 'playing' ? clock.getElapsedTime() : clock.getElapsedTime() * 0.45
    const angle = targetAngleAt(index, elapsed)
    const radius = 2.45
    const pulse = active ? 1 + Math.sin(clock.getElapsedTime() * 9) * 0.18 : 1

    ref.current.position.x = Math.cos(angle) * radius
    ref.current.position.y = Math.sin(angle) * 1.38
    ref.current.position.z = Math.sin(angle) * 0.52
    ref.current.rotation.x = elapsed * 1.1 + index
    ref.current.rotation.y = elapsed * 0.9 + index * 0.33
    ref.current.scale.setScalar((active ? 0.32 : 0.18) * pulse)
  })

  return <mesh ref={ref} geometry={geometry} material={material} />
}

function DriftShard({
  index,
  geometry,
  material,
  position,
}: {
  index: number
  geometry: THREE.IcosahedronGeometry
  material: THREE.MeshStandardMaterial
  position: [number, number, number]
}) {
  const ref = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!ref.current) return
    const elapsed = clock.getElapsedTime()
    ref.current.rotation.x = elapsed * (0.08 + (index % 5) * 0.018)
    ref.current.rotation.y = elapsed * (0.12 + (index % 7) * 0.014)
    ref.current.position.y = position[1] + Math.sin(elapsed * 0.8 + index) * 0.08
  })

  return (
    <mesh
      ref={ref}
      geometry={geometry}
      material={material}
      position={position}
      scale={0.045 + (index % 6) * 0.013}
    />
  )
}

export default App
