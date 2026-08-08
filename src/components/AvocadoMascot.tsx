/**
 * NomNom's mascot: a smiling halved avocado.
 * Pear-shaped — narrow at the top, wide and rounded at the bottom.
 * Brown pit sits low like a round belly; the face (eyes + warm smile)
 * lives above the pit in the upper flesh. True-to-life colors:
 * dark-green skin, greenish-yellow flesh, brown pit.
 */
export function AvocadoMascot({ size = 64, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      role="img"
      aria-label="NomNom avocado mascot"
    >
      {/* Skin (dark green, glossy) — pear: narrow top, wide rounded bottom */}
      <path
        d="M24 3 C18 3 10 13 9 34 C9 42 16 45 24 45 C32 45 39 42 39 34 C38 13 30 3 24 3 Z"
        fill="#2f5e1c"
      />
      <path
        d="M24 3 C18 3 10 13 9 34 C9 42 16 45 24 45 C32 45 39 42 39 34 C38 13 30 3 24 3 Z"
        fill="url(#nn-sheen)"
        opacity="0.45"
      />
      {/* Flesh (greenish-yellow) */}
      <path
        d="M24 7 C19.5 7 13.5 15 12.5 33 C12.5 39 17.5 41.5 24 41.5 C30.5 41.5 35.5 39 35.5 33 C34.5 15 28.5 7 24 7 Z"
        fill="#d9e44d"
      />
      <path
        d="M24 7 C19.5 7 13.5 15 12.5 33 C12.5 39 17.5 41.5 24 41.5 C30.5 41.5 35.5 39 35.5 33 C34.5 15 28.5 7 24 7 Z"
        fill="none"
        stroke="#c4d52f"
        strokeWidth="0.8"
      />
      {/* Pit (brown) — round belly, low in the flesh */}
      <ellipse cx="24" cy="34.5" rx="7.2" ry="6.2" fill="#7c4a1e" />
      <ellipse cx="24" cy="34.5" rx="7.2" ry="6.2" fill="url(#nn-pit-shade)" />
      {/* Twinkling eyes — spaced wide, ABOVE the pit */}
      <circle cx="18.6" cy="20.5" r="1.45" fill="#15201a" />
      <circle cx="29.4" cy="20.5" r="1.45" fill="#15201a" />
      <circle cx="19.1" cy="20" r="0.5" fill="#ffffff" />
      <circle cx="29.9" cy="20" r="0.5" fill="#ffffff" />
      {/* Warm smile — arcs upward, just above the pit */}
      <path
        d="M19.3 24.6 c1.7 1.9 5.7 1.9 7.4 0"
        fill="none"
        stroke="#15201a"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="nn-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5a8c2e" />
          <stop offset="0.5" stopColor="#3f6e1f" />
          <stop offset="1" stopColor="#244a14" />
        </linearGradient>
        <radialGradient id="nn-pit-shade" cx="0.35" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#a06a2e" />
          <stop offset="1" stopColor="#5e3314" />
        </radialGradient>
      </defs>
    </svg>
  )
}