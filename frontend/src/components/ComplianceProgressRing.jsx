export default function ComplianceProgressRing({ completed, total }) {
  const safeTotal = total || 3;
  const safeCompleted = Math.min(completed, safeTotal);
  const pct = safeTotal ? safeCompleted / safeTotal : 0;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct);

  return (
    <div className="relative flex h-48 w-48 shrink-0 items-center justify-center lg:h-52 lg:w-52">
      <div className="absolute inset-6 rounded-full bg-agave-green/10 blur-2xl" />
      <svg className="relative h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="#3DDC84"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
          style={{ filter: "drop-shadow(0 0 10px rgba(61, 220, 132, 0.65))" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="text-4xl font-bold leading-none text-white">
          {safeCompleted}/{safeTotal}
        </p>
        <p className="mt-2 max-w-[7rem] text-[10px] font-semibold uppercase leading-tight tracking-wider text-slate-400">
          Vendor requirements complete
        </p>
      </div>
    </div>
  );
}
