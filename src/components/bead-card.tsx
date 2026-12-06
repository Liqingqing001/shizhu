import { Link } from "@/lib/nav";
import { formatCny } from "@/lib/format";
import type { CatalogBead } from "@/lib/types";

export function BeadCard({ bead }: { bead: CatalogBead }) {
  return (
    <Link
      href={`/beads/${bead.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10 transition hover:-translate-y-0.5 hover:ring-primary/40"
    >
      <div className="flex aspect-square items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#fffaf3,#f0ddc4)]">
        {/* User and seed images are served from /media, including SVG. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={bead.imageUrl}
          alt={bead.name}
          className="size-28 rounded-full shadow-md transition group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="font-serif text-base leading-snug">{bead.name}</h3>
        <p className="text-xs text-muted-foreground">
          {bead.material} · {bead.color} · {bead.diameterMm}mm
        </p>
        <div className="mt-auto flex items-baseline justify-between pt-3">
          <span className="font-medium text-primary">{formatCny(bead.priceCents)}/颗</span>
          <span className={`text-xs ${bead.stock === 0 ? "text-destructive" : "text-muted-foreground"}`}>
            库存 {bead.stock}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          {bead.shopName} · {bead.shopLocation}
        </p>
      </div>
    </Link>
  );
}
