/** A string of lights along the top of the hero; pure decoration. */
const SWAGS = 18;
const BULBS = [
  { x: 27, y: 17.5, a: 14 },
  { x: 80, y: 25, a: 0 },
  { x: 133, y: 17.5, a: -14 },
];
const COLORS = ["#ff8a1c", "#ffe9c7", "#8fb4ff", "#ffd166"];

export default function Garland({ paused }: { paused: boolean }) {
  return (
    <div className="garland" data-paused={paused} data-testid="garland">
      {Array.from({ length: SWAGS }, (_, s) => (
        <svg key={s} width="160" height="46" viewBox="0 0 160 46">
          <path d="M0 0Q80 50 160 0" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.5" />
          {BULBS.map((b, i) => {
            const n = s * 3 + i;
            return (
              <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.a})`}>
                <rect x="-2.5" y="0" width="5" height="4" fill="#fff" fillOpacity=".6" />
                <path className={n % 2 ? "garland-b" : "garland-a"} d="M0 17C-5 12-5 8-3 4H3C5 8 5 12 0 17Z" fill={COLORS[n % COLORS.length]} />
              </g>
            );
          })}
        </svg>
      ))}
    </div>
  );
}
