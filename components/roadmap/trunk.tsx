// The bend between two milestones. Milestones alternate sides down the page, so
// the trunk has to cross the board between them — a straight line would make
// the whole diagram a list again. One cubic bezier, stretched by
// preserveAspectRatio="none", so it needs no layout measurement: the endpoints
// are the two milestone columns (25% and 75% of the width) and the control
// points are directly below/above them, which is what gives the S its shoulders.
//
// Below `sm` the board is one column and there is nothing to cross, so the bend
// is replaced by a straight drop.
export function TrunkBend({ toRight }: { toRight: boolean }) {
  const from = toRight ? 25 : 75;
  const to = toRight ? 75 : 25;
  return (
    <>
      <svg
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="hidden h-24 w-full sm:block"
      >
        <path
          d={`M ${from} 0 C ${from} 55, ${to} 45, ${to} 100`}
          fill="none"
          stroke="var(--edge)"
          strokeWidth="4"
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
        />
      </svg>
      <span aria-hidden className="mx-auto block h-10 w-1 bg-edge sm:hidden" />
    </>
  );
}
