import { useEffect, useState } from 'react'

/** Evening hanami/nomikai scene: bold slate-and-ember sky, Mt. Fuji, blossom trees, strung paper lanterns. */
export function SceneryBackdrop() {
  const lanternPositions = [220, 340, 460, 580, 700, 1020, 1140, 1260, 1380]

  return (
    <div className="scenery-backdrop" aria-hidden="true">
      <svg viewBox="0 0 1600 700" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="scn-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#304954" />
            <stop offset="45%" stopColor="#4c6b78" />
            <stop offset="100%" stopColor="#f7f3ee" />
          </linearGradient>
          <linearGradient id="scn-hills-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5f7b86" />
            <stop offset="100%" stopColor="#304954" />
          </linearGradient>
          <linearGradient id="scn-fuji" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#46606c" />
            <stop offset="100%" stopColor="#304954" />
          </linearGradient>
          <radialGradient id="lantern-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ce3515" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ce3515" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="1600" height="700" fill="url(#scn-sky)" />
        <circle cx="1250" cy="150" r="70" fill="#c8baaa" opacity="0.4" />

        {/* Mt. Fuji, kept as a quiet hint low in the skyline */}
        <g opacity="0.55">
          <path d="M780 330 L 980 500 L 580 500 Z" fill="url(#scn-fuji)" />
          <path d="M780 330 L 822 378 Q 800 392 780 390 Q 760 392 738 378 Z" fill="#c8baaa" opacity="0.85" />
        </g>

        {/* far hill line, suggesting a quiet park / riverside for hanami */}
        <path d="M0 500 Q 300 450 600 495 T 1200 490 T 1600 500 V700 H0 Z" fill="url(#scn-hills-far)" opacity="0.45" />

        {/* strung paper lanterns between the trees — nomikai string lights */}
        <path d="M120 300 Q 800 220 1480 300" stroke="#ce3515" strokeWidth="2" fill="none" opacity="0.5" />
        {lanternPositions.map((x, i) => {
          const y = 300 - Math.sin((i / (lanternPositions.length - 1)) * Math.PI) * 78
          return (
            <g key={x} transform={`translate(${x},${y})`}>
              <circle r="22" fill="url(#lantern-glow)" className="lantern-light" />
              <rect x="-7" y="-10" width="14" height="18" rx="7" fill="#ce3515" opacity="0.92" />
              <rect x="-7" y="-10" width="14" height="4" rx="2" fill="#8c2410" />
            </g>
          )
        })}

        {/* blossom trees framing the scene */}
        <g transform="translate(190,560)">
          <path d="M0 140 C -4 100 -2 70 2 40 C 6 20 0 0 -6 -10" stroke="#304954" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M2 40 C 20 30 34 10 44 -6" stroke="#304954" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M0 10 C -22 0 -36 -18 -44 -34" stroke="#304954" strokeWidth="6" fill="none" strokeLinecap="round" />
          <g fill="#c8baaa" opacity="0.9">
            <circle cx="-6" cy="-38" r="34" />
            <circle cx="30" cy="-46" r="26" />
            <circle cx="-38" cy="-48" r="24" />
            <circle cx="-4" cy="-68" r="26" />
            <circle cx="20" cy="-20" r="18" fill="#ce3515" opacity="0.55" />
          </g>
        </g>
        <g transform="translate(1410,565) scale(-0.85,0.85)">
          <path d="M0 140 C -4 100 -2 70 2 40 C 6 20 0 0 -6 -10" stroke="#304954" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M2 40 C 20 30 34 10 44 -6" stroke="#304954" strokeWidth="6" fill="none" strokeLinecap="round" />
          <g fill="#c8baaa" opacity="0.82">
            <circle cx="-6" cy="-38" r="30" />
            <circle cx="24" cy="-44" r="22" />
            <circle cx="-4" cy="-62" r="22" />
          </g>
        </g>

        {/* low mist / ground line */}
        <path d="M0 610 Q 400 590 800 610 T 1600 610 V700 H0 Z" fill="#c8baaa" opacity="0.4" />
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
    <div className="season-toast" key={key} aria-hidden="true">
      <span className="season-toast-icon">🏮</span>
      <span className="season-toast-title">{title}</span>
    </div>
  )
}
