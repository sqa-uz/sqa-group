/** One closed guilloche curve: a circle whose radius breathes `n` times per turn. */
function ring(r: number, amp: number, n: number, phase: number) {
  let d = "";
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * Math.PI * 2;
    const q = r + amp * Math.sin(n * a + phase);
    d += `${i ? "L" : "M"}${(50 + q * Math.cos(a)).toFixed(2)} ${(50 + q * Math.sin(a)).toFixed(2)}`;
  }
  return `${d}Z`;
}
const RINGS = [0, 1, 2, 3].map((k) => ring(38, 6, 18, (k * Math.PI) / 2));

/**
 * "In our scope" stamp: guilloche rosette with a check. SQA's own search result
 * mark; deliberately not the Accreditation Centre's sign or the conformity mark.
 */
export default function Seal({ on }: { on: boolean }) {
  return (
    <span className="seal" data-on={on} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor">
        <circle className="seal-slot" cx="50" cy="50" r="45" strokeWidth="1" strokeDasharray="3 4" />
        <g className="seal-ink">
          {RINGS.map((d) => (
            <path key={d.slice(0, 24)} d={d} strokeWidth="0.8" />
          ))}
          <circle cx="50" cy="50" r="28" strokeWidth="1.5" />
          <path className="seal-check" pathLength={1} d="M37 51l9 9 18-20" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    </span>
  );
}
