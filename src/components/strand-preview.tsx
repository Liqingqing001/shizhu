import { useId } from "react";
import { layoutStrand } from "@/lib/strand-layout";
import type { StrandType } from "@/lib/types";

type PreviewBead = {
  name: string;
  diameterMm: number;
  imageUrl: string;
};

export function StrandPreview({
  beads,
  type,
  targetMm,
  center,
}: {
  beads: PreviewBead[];
  type: StrandType;
  targetMm: number;
  center?: React.ReactNode;
}) {
  const uid = useId().replace(/:/g, "");
  const layout = layoutStrand(
    beads.map((bead) => bead.diameterMm),
    targetMm,
    type,
  );

  return (
    <div className={type === "necklace" ? "overflow-x-auto pb-2" : "relative"}>
      <svg
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        width={type === "bracelet" ? "100%" : layout.width}
        height={type === "bracelet" ? undefined : layout.height}
        role="img"
        aria-label={`${type === "necklace" ? "项链" : "手串"}预览，${beads.length} 颗`}
        className={type === "bracelet" ? "h-auto w-full" : "max-w-none"}
      >
        <defs>
          <filter id={`${uid}-shadow`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="1.2" stdDeviation="1.3" floodColor="#3a2416" floodOpacity="0.32" />
          </filter>
          {layout.beads.map((bead, index) => (
            <clipPath id={`${uid}-clip-${index}`} key={`clip-${index}`}>
              <circle cx={bead.x} cy={bead.y} r={bead.r} />
            </clipPath>
          ))}
        </defs>
        {layout.cord.kind === "circle" ? (
          <circle
            cx={layout.cord.cx}
            cy={layout.cord.cy}
            r={layout.cord.r}
            fill="none"
            stroke="#6b4428"
            strokeWidth="3"
          />
        ) : (
          <path d={layout.cord.d} fill="none" stroke="#6b4428" strokeWidth="3" strokeLinecap="round" />
        )}
        {layout.clasp ? (
          <g>
            <circle cx={layout.clasp.x} cy={layout.clasp.y} r="7" fill="#e7c98a" stroke="#8a6230" strokeWidth="1.4" />
            <circle cx={layout.clasp.x} cy={layout.clasp.y} r="2.4" fill="none" stroke="#8a6230" strokeWidth="1.2" />
          </g>
        ) : null}
        <g filter={`url(#${uid}-shadow)`}>
          {layout.beads.map((bead, index) => (
            <image
              key={`${beads[index]?.name ?? "bead"}-${index}`}
              href={beads[index]?.imageUrl}
              x={bead.x - bead.r}
              y={bead.y - bead.r}
              width={bead.r * 2}
              height={bead.r * 2}
              clipPath={`url(#${uid}-clip-${index})`}
              preserveAspectRatio="xMidYMid slice"
            >
              <title>{beads[index]?.name}</title>
            </image>
          ))}
        </g>
        {layout.beads.map((bead, index) => (
          <circle
            key={`ring-${index}`}
            cx={bead.x}
            cy={bead.y}
            r={bead.r}
            fill="none"
            stroke="#5c3b28"
            strokeOpacity="0.28"
            strokeWidth="1"
          />
        ))}
      </svg>
      {type === "bracelet" && center ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">{center}</div>
      ) : null}
    </div>
  );
}
