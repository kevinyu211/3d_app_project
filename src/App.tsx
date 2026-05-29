import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import './App.css'

type Shard = {
  position: [number, number, number]
  rotation: [number, number, number]
  scale: number
  speed: number
}

const featureCards = [
  {
    label: 'Scene',
    title: '<Canvas> fills the viewport',
    copy: 'Everything 3D lives in one full-screen React Three Fiber scene.',
  },
  {
    label: 'Camera',
    title: '[4, 3, 7] into the origin',
    copy: 'A deliberate perspective angle makes the crystal system readable instantly.',
  },
  {
    label: 'Mesh',
    title: 'One icosahedron, one material',
    copy: 'The entire world is copies of a single geometry with a single shared material.',
  },
  {
    label: 'Lights',
    title: 'Ambient + spot + point lights',
    copy: 'No black silhouettes: the drama comes from light direction, fog, and motion.',
  },
]

function makeShards(count: number): Shard[] {
  return Array.from({ length: count }, (_, index) => {
    const ring = index / count
    const radius = 4 + (index % 9) * 0.55
    const angle = ring * Math.PI * 2 * 5.7
    const y = Math.sin(index * 1.91) * 2.1

    return {
      position: [
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius - 1.4,
      ],
      rotation: [index * 0.31, index * 0.17, index * 0.23],
      scale: 0.065 + ((index % 6) * 0.018),
      speed: 0.16 + (index % 7) * 0.015,
    }
  })
}

function CrystalWorld() {
  const rig = useRef<THREE.Group>(null)
  const nucleus = useRef<THREE.Group>(null)
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(1, 1), [])
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#8b8dff',
        emissive: '#17194a',
        emissiveIntensity: 0.65,
        metalness: 0.42,
        roughness: 0.28,
        transparent: true,
        opacity: 0.94,
      }),
    [],
  )
  const shards = useMemo(() => makeShards(96), [])
  const orbitNodes = useMemo(() => makeShards(18), [])

  useFrame(({ clock, pointer }) => {
    const elapsed = clock.getElapsedTime()

    if (rig.current) {
      rig.current.rotation.y = elapsed * 0.075 + pointer.x * 0.12
      rig.current.rotation.x = -0.18 + pointer.y * 0.08
    }

    if (nucleus.current) {
      nucleus.current.rotation.x = elapsed * 0.32
      nucleus.current.rotation.y = elapsed * 0.46
      nucleus.current.rotation.z = Math.sin(elapsed * 0.6) * 0.08
    }
  })

  return (
    <>
      <fog attach="fog" args={['#060710', 6, 18]} />
      <ambientLight intensity={0.42} />
      <directionalLight position={[-4, 5, 3]} intensity={1.4} color="#dfe2ff" />
      <pointLight position={[4.5, 2.8, 3.5]} intensity={4.8} color="#7170ff" distance={12} />
      <pointLight position={[-3.5, -2.2, -2.5]} intensity={2.5} color="#58f0ff" distance={10} />
      <spotLight
        position={[0, 6, 4]}
        angle={0.42}
        penumbra={0.75}
        intensity={4.2}
        color="#ffffff"
      />

      <group ref={rig}>
        <group ref={nucleus} position={[0, 0.18, 0]}>
          <mesh geometry={geometry} material={material} scale={1.35} />
          <mesh geometry={geometry} material={material} scale={0.72} position={[1.03, 0.22, -0.2]} rotation={[0.5, 0.2, 1.1]} />
          <mesh geometry={geometry} material={material} scale={0.52} position={[-0.9, -0.42, 0.32]} rotation={[1.4, 0.2, -0.6]} />
          <mesh geometry={geometry} material={material} scale={0.38} position={[0.12, 1.08, 0.42]} rotation={[0.1, 1.1, 0.2]} />
        </group>

        <group rotation={[0.08, 0.1, -0.04]}>
          {orbitNodes.map((node, index) => {
            const angle = (index / orbitNodes.length) * Math.PI * 2
            const radius = 2.45 + (index % 3) * 0.52
            return (
              <mesh
                key={`orbit-${index}`}
                geometry={geometry}
                material={material}
                position={[Math.cos(angle) * radius, Math.sin(angle * 2) * 0.55, Math.sin(angle) * radius]}
                rotation={node.rotation}
                scale={0.16 + (index % 4) * 0.035}
              />
            )
          })}
        </group>

        {shards.map((shard, index) => (
          <FloatingShard
            key={`shard-${index}`}
            shard={shard}
            geometry={geometry}
            material={material}
            index={index}
          />
        ))}
      </group>

      <OrbitControls
        enablePan={false}
        minDistance={4.2}
        maxDistance={10}
        minPolarAngle={Math.PI * 0.22}
        maxPolarAngle={Math.PI * 0.78}
        autoRotate
        autoRotateSpeed={0.35}
      />
    </>
  )
}

function FloatingShard({
  shard,
  geometry,
  material,
  index,
}: {
  shard: Shard
  geometry: THREE.IcosahedronGeometry
  material: THREE.MeshStandardMaterial
  index: number
}) {
  const ref = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!ref.current) return
    const elapsed = clock.getElapsedTime()
    ref.current.rotation.x = shard.rotation[0] + elapsed * shard.speed
    ref.current.rotation.y = shard.rotation[1] + elapsed * (shard.speed * 1.35)
    ref.current.position.y = shard.position[1] + Math.sin(elapsed * 0.9 + index) * 0.08
  })

  return (
    <mesh
      ref={ref}
      geometry={geometry}
      material={material}
      position={shard.position}
      rotation={shard.rotation}
      scale={shard.scale}
    />
  )
}

function App() {
  return (
    <main className="app-shell">
      <div className="scene-layer" aria-hidden="true">
        <Canvas camera={{ position: [4, 3, 7], fov: 42 }} dpr={[1, 1.8]}>
          <color attach="background" args={['#060710']} />
          <CrystalWorld />
        </Canvas>
      </div>

      <div className="grain" aria-hidden="true" />
      <div className="halo halo-one" aria-hidden="true" />
      <div className="halo halo-two" aria-hidden="true" />

      <nav className="nav-bar" aria-label="Main navigation">
        <a className="brand" href="#top" aria-label="One Shape OS home">
          <span className="brand-mark" />
          <span>One Shape OS</span>
        </a>
        <div className="nav-links">
          <a href="#constraint">Constraint</a>
          <a href="#nouns">Four nouns</a>
          <a href="#brief">Brief</a>
        </div>
      </nav>

      <section id="top" className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="status-dot" />
            Beyond Vibe Coding / 3D constraint build
          </div>
          <h1>One geometry. One material. A whole interface.</h1>
          <p className="lede">
            A React Three Fiber website where every visible 3D object is the same
            icosahedron crystal. No models. No texture packs. Just scene, camera,
            mesh, lights, and taste.
          </p>
          <div className="hero-actions">
            <a className="primary-button" href="#constraint">See the constraint</a>
            <a className="ghost-button" href="#nouns">Read the build nouns</a>
          </div>
        </div>

        <aside className="mission-card" id="constraint">
          <p className="card-kicker">Chosen constraint</p>
          <h2>Aesthetic: one geometry, one material</h2>
          <p>
            The entire 3D world is copies of a single icosahedron geometry using
            one shared standard material. Shape is fixed; light, scale, rhythm,
            and camera do the storytelling.
          </p>
          <div className="mono-grid">
            <span>GEOMETRY</span>
            <strong>icosahedron</strong>
            <span>MATERIAL</span>
            <strong>shared MeshStandardMaterial</strong>
            <span>CAMERA</span>
            <strong>[4, 3, 7]</strong>
          </div>
        </aside>
      </section>

      <section id="nouns" className="cards-section" aria-label="Four nouns of the 3D app">
        {featureCards.map((card) => (
          <article className="feature-card" key={card.label}>
            <span>{card.label}</span>
            <h3>{card.title}</h3>
            <p>{card.copy}</p>
          </article>
        ))}
      </section>

      <section id="brief" className="brief-panel">
        <div>
          <p className="card-kicker">Why this is not just a spinning cube</p>
          <h2>Constraints make the app memorable.</h2>
        </div>
        <p>
          The Product Builders Club guide argues that specificity beats vague
          "make me a 3D thing" prompting. This page turns that into a concrete
          brief: a full-viewport Canvas, deliberate camera, one repeated mesh,
          visible lighting, OrbitControls, and a constraint strong enough that
          five builders would all make something different.
        </p>
      </section>
    </main>
  )
}

export default App
