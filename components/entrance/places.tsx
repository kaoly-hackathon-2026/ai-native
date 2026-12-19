import { Shadow, Volume, at, onLeftWall, onRightWall, onRoof } from "./iso";

/** Each place stands on the bottom centre of its drawing, so the page can pin it to a point of the route. */
const FRAME = "block overflow-visible fill-none stroke-ink [stroke-width:1.2]";

const PHONE = "M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2z";

/** The customer: a restaurant front with its awning, and a phone ringing above the roof. */
export function Restaurant({ className = "" }: { className?: string }) {
  const stripes = [0, 1, 2, 3, 4, 5];
  return (
    <svg aria-hidden viewBox="-90 -124 180 164" className={`${FRAME} ${className}`} strokeLinejoin="round" strokeLinecap="round">
      <Shadow x={-42} y={-32} w={84} d={64} />
      <Volume x={-42} y={-32} w={84} d={64} h={62} />
      <g transform={onRightWall(42, -32)}>
        <rect x={7} y={0} width={16} height={30} rx={1.5} className="fill-page" />
        <rect x={29} y={11} width={28} height={19} rx={1.5} className="fill-page" />
        <path d="M43 11v19M19 15v2" />
      </g>
      <g transform={onLeftWall(-42, 32)}>
        <rect x={14} y={24} width={22} height={18} rx={1.5} className="fill-page" />
        <rect x={48} y={24} width={22} height={18} rx={1.5} className="fill-page" />
      </g>
      {stripes.map((i) => {
        const y = -30 + i * 10;
        const strip = [at(42, y, 46), at(42, y + 10, 46), at(60, y + 10, 36), at(60, y, 36)].map((p) => p.join(",")).join(" ");
        return <polygon key={i} points={strip} className={i % 2 ? "fill-line" : "fill-page"} />;
      })}
      <circle cx={0} cy={-96} r={17} className="origin-center animate-ring fill-none stroke-live [transform-box:fill-box]" />
      <circle cx={0} cy={-96} r={17} className="fill-page" />
      <path d={PHONE} transform="translate(-10.5 -106.5) scale(0.875)" className="stroke-live [stroke-width:1.8]" />
      <path d="M0 -79v14" className="stroke-ink/40" />
    </svg>
  );
}

/** The technician: the van, driving up the route. */
export function Van({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="-62 -76 124 112" className={`${FRAME} ${className}`} strokeLinejoin="round" strokeLinecap="round">
      <Shadow x={-18} y={-42} w={36} d={84} reach={7} />
      <g transform={onRightWall(18, -42)} className="fill-ink">
        <circle cx={17} cy={8} r={8.5} />
        <circle cx={66} cy={8} r={8.5} />
      </g>
      <Volume x={-18} y={-42} z={6} w={36} d={28} h={32} />
      <Volume x={-18} y={-14} z={6} w={36} d={56} h={46} />
      <g transform={onRightWall(18, -42, 6)}>
        <rect x={5} y={17} width={19} height={11} rx={2} className="fill-page" />
        <rect x={28} y={23} width={56} height={7} className="fill-live stroke-none" />
        <path d="M28 0v46" />
      </g>
      <g transform={onRightWall(18, -42)}>
        <circle cx={17} cy={8} r={8.5} className="fill-ink" />
        <circle cx={66} cy={8} r={8.5} className="fill-ink" />
        <circle cx={17} cy={8} r={3} className="fill-line stroke-none" />
        <circle cx={66} cy={8} r={3} className="fill-line stroke-none" />
      </g>
      <g transform={onLeftWall(-18, 42, 6)}>
        <path d="M18 2v42M14 22h1.5M21 22h1.5" />
        <rect x={0} y={23} width={36} height={7} className="fill-live stroke-none" />
        <path d="M18 2v42" />
      </g>
    </svg>
  );
}

/** The office: a building with the day's screen on its wall. */
export function Office({ className = "" }: { className?: string }) {
  const windows = [14, 36, 58, 80].flatMap((v) => [10, 33, 56].map((u) => ({ u, v })));
  return (
    <svg aria-hidden viewBox="-78 -146 156 192" className={`${FRAME} ${className}`} strokeLinejoin="round" strokeLinecap="round">
      <Shadow x={-40} y={-40} w={80} d={80} reach={14} />
      <Volume x={-40} y={-40} w={80} d={80} h={100} />
      <g transform={onRightWall(40, -40)}>
        {windows.map(({ u, v }) => (
          <rect key={`${u}-${v}`} x={u} y={v} width={14} height={11} rx={1.5} className="fill-page" />
        ))}
      </g>
      <g transform={onLeftWall(-40, 40)}>
        <rect x={31} y={0} width={18} height={24} rx={1.5} className="fill-page" />
        <rect x={9} y={40} width={62} height={46} rx={4} className="fill-ink" />
        <path d="M17 52l12 9 10-5 12 14 12-4" className="stroke-live [stroke-width:3.5]" />
        <circle cx={63} cy={66} r={3.5} className="fill-page stroke-none" />
      </g>
    </svg>
  );
}

/** The accounts desk: invoices and reminders, a letter standing open on it. */
export function Desk({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="-90 -96 180 146" className={`${FRAME} ${className}`} strokeLinejoin="round" strokeLinecap="round">
      <Shadow x={-52} y={-42} w={104} d={84} reach={6} />
      <Volume x={-52} y={-42} w={104} d={84} h={5} />
      <Shadow x={-34} y={-18} w={68} d={36} reach={5} />
      <Volume x={-34} y={-18} z={5} w={5} d={36} h={26} />
      <Volume x={29} y={-18} z={5} w={5} d={36} h={26} />
      <Volume x={-36} y={-20} z={31} w={72} d={40} h={4} />
      <g transform={onRoof(-36, -20, 35)}>
        <rect x={40} y={10} width={24} height={20} rx={1.5} className="fill-page" />
        <path d="M40 10l12 10 12-10" />
      </g>
      <rect x={-19} y={-90} width={38} height={50} rx={4} className="fill-page" />
      <image href="/brand/mark.svg" x={-10} y={-85} width={20} height={20} />
      <path d="M-11 -59h22M-11 -53h22M-11 -47h13" className="stroke-ink/45" />
    </svg>
  );
}
