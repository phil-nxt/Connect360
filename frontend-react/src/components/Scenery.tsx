import { useEffect, useMemo, useState } from 'react'

const PETAL_COUNT = 22

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min)
}

export function PetalField() {
  const petals = useMemo(
    () =>
      Array.from({ length: PETAL_COUNT }, (_, i) => ({
        id: i,
        left: randomBetween(0, 100),
        size: randomBetween(14, 26),
        duration: randomBetween(9, 19),
        delay: randomBetween(-18, 0),
        swayDuration: randomBetween(3, 6),
        opacity: randomBetween(0.55, 0.95),
      })),
    [],
  )

  return (
    <div className="petal-field" aria-hidden="true">
      {petals.map((p) => (
        <span
          key={p.id}
          className="petal"
          style={{
            left: `${p.left}%`,
            fontSize: p.size,
            opacity: p.opacity,
            animationDuration: `${p.duration}s, ${p.swayDuration}s`,
            animationDelay: `${p.delay}s, ${p.delay}s`,
          }}
        >
          🌸
        </span>
      ))}
    </div>
  )
}

export function SceneryBackdrop() {
  return (
    <div className="scenery-backdrop" aria-hidden="true">
      <svg viewBox="0 0 1600 700" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="scn-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f7c9d3" />
            <stop offset="45%" stopColor="#fbdfd0" />
            <stop offset="100%" stopColor="#fdf3ee" />
          </linearGradient>
          <linearGradient id="scn-hills-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c98fa0" />
            <stop offset="100%" stopColor="#9c6274" />
          </linearGradient>
          <linearGradient id="scn-hills-near" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8a4f5e" />
            <stop offset="100%" stopColor="#3a1f27" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="1600" height="700" fill="url(#scn-sky)" />
        <circle cx="1220" cy="170" r="105" fill="#f6e9d8" opacity="0.7" />

        {/* far rolling hills */}
        <path d="M0 480 Q 260 420 520 470 T 1040 460 T 1600 480 V700 H0 Z" fill="url(#scn-hills-far)" opacity="0.55" />

        {/* lone Red Dead-style frontier trees on the ridge */}
        <g opacity="0.75" fill="#3a1f27">
          <path d="M160 470 L166 420 L150 420 L162 400 L150 400 L168 372 L172 372 L190 400 L178 400 L190 420 L174 420 L180 470 Z" />
          <path d="M1370 460 L1375 418 L1362 418 L1372 400 L1361 400 L1376 376 L1379 376 L1394 400 L1383 400 L1393 418 L1380 418 L1385 460 Z" />
        </g>

        {/* near hill line */}
        <path d="M0 585 Q 300 540 600 585 T 1200 585 T 1600 585 V700 H0 Z" fill="url(#scn-hills-near)" opacity="0.65" />

        {/* foreground sakura tree, silhouette trunk with blossom canopy */}
        <g transform="translate(220,560)">
          <path d="M0 140 C -4 100 -2 70 2 40 C 6 20 0 0 -6 -10" stroke="#2c1a1f" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M2 40 C 20 30 34 10 44 -6" stroke="#2c1a1f" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M0 10 C -22 0 -36 -18 -44 -34" stroke="#2c1a1f" strokeWidth="6" fill="none" strokeLinecap="round" />
          <g fill="#ffb7c9" opacity="0.92">
            <circle cx="-6" cy="-38" r="34" />
            <circle cx="30" cy="-46" r="26" />
            <circle cx="-38" cy="-48" r="24" />
            <circle cx="-4" cy="-68" r="26" />
            <circle cx="20" cy="-20" r="18" fill="#f0c9d4" />
          </g>
        </g>
      </svg>
    </div>
  )
}

export function Vignette() {
  return <div className="grain-vignette" aria-hidden="true" />
}

export function ChapterCard({ title }: { title: string }) {
  const [key, setKey] = useState(0)

  useEffect(() => {
    setKey((k) => k + 1)
  }, [title])

  return (
    <div className="chapter-card" key={key} aria-hidden="true">
      <div className="chapter-card-inner">
        <span className="chapter-card-eyebrow">Connect360</span>
        <div className="chapter-card-title">{title}</div>
        <div className="chapter-card-rule" />
      </div>
    </div>
  )
}
