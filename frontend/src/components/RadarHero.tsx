/**
 * Decorative radar backdrop for the home hero: concentric rings, cross
 * hairs, a slowly rotating sweep sector and a few pulsing project blips.
 * Pure SVG + CSS animation (transform/opacity only); the sweep and blips
 * freeze under prefers-reduced-motion via index.css. aria-hidden and
 * pointer-events-none so it never competes with the hero text.
 */
const BLIPS = [
  { cx: 128, cy: 86, delay: '0s' },
  { cx: 262, cy: 140, delay: '1.4s' },
  { cx: 96, cy: 238, delay: '2.6s' },
  { cx: 238, cy: 268, delay: '0.8s' },
  { cx: 180, cy: 120, delay: '3.4s' },
];

export default function RadarHero() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden [mask-image:radial-gradient(closest-side,black,transparent)]"
    >
      <svg
        viewBox="0 0 360 360"
        className="h-[420px] w-[420px] max-w-none shrink-0 text-rust opacity-[0.16] dark:opacity-[0.22] sm:h-[520px] sm:w-[520px]"
        fill="none"
      >
        {[52, 96, 140, 176].map((r) => (
          <circle
            key={r}
            cx="180"
            cy="180"
            r={r}
            stroke="currentColor"
            strokeWidth="1"
          />
        ))}
        <line x1="180" y1="4" x2="180" y2="356" stroke="currentColor" strokeWidth="0.75" />
        <line x1="4" y1="180" x2="356" y2="180" stroke="currentColor" strokeWidth="0.75" />
        {/* Rotating sweep: a soft sector trailing a bright leading edge. */}
        <g className="radar-sweep">
          <path
            d="M180 180 L180 4 A176 176 0 0 1 304.5 55.5 Z"
            fill="currentColor"
            opacity="0.35"
          />
          <line x1="180" y1="180" x2="180" y2="4" stroke="currentColor" strokeWidth="1.5" />
        </g>
        {BLIPS.map((b) => (
          <g key={`${b.cx}-${b.cy}`}>
            <circle cx={b.cx} cy={b.cy} r="3" fill="currentColor" />
            <circle
              cx={b.cx}
              cy={b.cy}
              r="3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              className="radar-blip"
              style={{ animationDelay: b.delay }}
            />
          </g>
        ))}
        <circle cx="180" cy="180" r="4" fill="currentColor" />
      </svg>
    </div>
  );
}
