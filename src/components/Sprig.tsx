import { arabicNumber, treesPhrase } from "@/lib/text";

const LEAVES: [x: number, y: number, turn: number][] = [
  [14, 25.5, 128], [21, 23, -58], [29, 22, 128], [37, 20.5, -55], [45, 19.5, 126], [53, 18, -52], [61, 16.5, 122], [69, 14.5, -48], [77, 12, 112], [84, 9.5, 28],
];

/** Counts gifts as leaves on a branch: every ten trees complete a sprig and begin another. */
export function Sprig({ count }: { count: number }) {
  const filled = count === 0 ? 0 : ((count - 1) % 10) + 1;
  return (
    <div className="flex items-center gap-2.5" role="img" aria-label={`في هذه المزرعة ${treesPhrase(count)}`}>
      {count === 0 ? <span className="text-sm text-ink-soft">بانتظار أول شجرة</span> : <span className="font-sign text-[1.7rem] leading-none text-olive">{arabicNumber(count)}</span>}
      <svg viewBox="0 0 96 40" className="h-8 w-[4.8rem] -scale-x-100" aria-hidden="true">
        <path d="M4 28C28 24 60 20 85 9" fill="none" stroke="#7a5433" strokeWidth="1.7" strokeLinecap="round" />
        {LEAVES.map(([x, y, turn], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <path className="leaf-draw" style={{ transform: i < filled ? "scale(1)" : "scale(.62)", transformOrigin: "0% 50%" }}
              d="M0 0C3.5-5.2 10-5.2 14 0 10 5.2 3.5 5.2 0 0Z" fill={i < filled ? (i % 2 ? "#6f8a3c" : "#4f6330") : "#dccba5"} />
          </g>
        ))}
      </svg>
    </div>
  );
}
