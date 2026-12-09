"use client";

import { memo, type ReactNode, useState } from "react";

import { SignIcon } from "@/components/sign-icon";
import { signLabel, type Box } from "@/lib/labels";
import { VIEWER } from "@/lib/panoramax";
import type { LocatedSign, Selection, SignRay } from "@/lib/types";

// signs listed before "show more", the most seen first
const LIST_STEP = 40;
// pictures listed for a sign before "show all", the nearest first
const RAYS_SHOWN = 8;
const NUMBER = new Intl.NumberFormat("en");

export type MapStatus =
  | { kind: "loading" }
  | { kind: "counts"; signs: number }
  | { kind: "locating"; pending: number; total: number }
  | { kind: "ready" }
  | { kind: "error"; message: string };

const HEADING = "mb-2 px-1 text-xs font-medium tracking-wide text-muted uppercase";
// a card of the sidebar; the active one ringed in the accent
const CARD =
  "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors";
const CARD_IDLE = " border-transparent bg-raised/60 hover:bg-raised";
const CARD_ACTIVE = " border-accent bg-raised shadow-[0_0_0_3px_rgb(74_222_128/0.15)]";
const PILL =
  "inline-flex items-center gap-1.5 rounded-lg border border-line bg-raised px-2.5 py-1.5 text-xs hover:border-muted/60";

/** The pictogram of a sign on a white disc, as on the map. */
function Disc({ icon, size = "h-10 w-10" }: { icon?: string; size?: string }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-white`}>
      <SignIcon icon={icon} />
    </span>
  );
}

function CameraGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

/** The signs in view, how many in all: one line of text. */
function Summary({
  status,
  signs,
  cameras,
  total,
}: {
  status: MapStatus;
  signs: number;
  cameras: number;
  total: number | null;
}) {
  if (status.kind === "error") return <p className="text-red-400">{status.message}</p>;
  const all = total === null ? null : ` of ${NUMBER.format(total)}`;
  const count = status.kind === "counts" ? status.signs : signs;
  return (
    <p aria-live="polite" className="text-muted">
      <strong className="font-semibold text-foreground tabular-nums">
        {status.kind === "loading" ? "…" : NUMBER.format(count)}
      </strong>{" "}
      signs in view{all}
      {status.kind !== "counts" && (
        <>
          {" "}
          · {NUMBER.format(cameras)} pictures
          {status.kind === "locating" && " · loading…"}
        </>
      )}
    </p>
  );
}

/** The signs in view, as cards: a click opens the nearest picture of one. */
const SignList = memo(function SignList({
  located,
  onSign,
  onHoverSign,
}: {
  located: LocatedSign[];
  onSign: (id: string) => void;
  onHoverSign: (id: string | undefined) => void;
}) {
  const [shown, setShown] = useState(LIST_STEP);
  if (!located.length) return null;
  // numbered by the map: 1 the most seen
  const signs = located.toSorted((a, b) => a.number - b.number).slice(0, shown);
  return (
    <section className="mt-4">
      <h2 className={HEADING}>In view</h2>
      <ul className="space-y-2" onMouseLeave={() => onHoverSign(undefined)}>
        {signs.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onSign(s.id)}
              onMouseEnter={() => onHoverSign(s.id)}
              onFocus={() => onHoverSign(s.id)}
              className={CARD + CARD_IDLE}
            >
              <Disc icon={s.icon} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium" title={`${s.name} (${s.sign})`}>
                  {s.name}
                </span>
                <span className="block truncate text-xs text-muted">
                  #{s.number} · <span className="text-accent">{s.sign}</span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 rounded-md border border-line px-1.5 py-0.5 text-xs text-muted tabular-nums" title={`Seen in ${s.rays.length} pictures`}>
                <CameraGlyph />
                {s.rays.length}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {located.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + LIST_STEP)}
          className="mt-3 w-full rounded-xl border border-line py-2 text-xs text-muted hover:bg-raised hover:text-foreground"
        >
          Show more ({NUMBER.format(located.length - shown)} left)
        </button>
      )}
    </section>
  );
});

/** The sign the view was opened for, and the pictures that see it. */
function SignSection({
  sign,
  pictureId,
  onPicture,
}: {
  sign: LocatedSign;
  pictureId: string;
  onPicture: (ray: SignRay) => void;
}) {
  const [all, setAll] = useState(false);
  const rays = all ? sign.rays : sign.rays.slice(0, RAYS_SHOWN);
  return (
    <section className="mt-4">
      <div className={CARD + CARD_ACTIVE}>
        <Disc icon={sign.icon} size="h-12 w-12" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{signLabel(sign.number, sign.name)}</h2>
          <p className="truncate text-xs text-muted">
            <span className="text-accent">{sign.sign}</span> · seen in {sign.rays.length}{" "}
            {sign.rays.length === 1 ? "picture" : "pictures"}
          </p>
        </div>
      </div>
      <h3 className={HEADING + " mt-4"}>Pictures that see it</h3>
      <ul className="space-y-1">
        {rays.map((r) => {
          const active = r.pictureId === pictureId;
          return (
            <li key={`${r.pictureId}:${r.annotationId}`}>
              <button
                type="button"
                onClick={() => onPicture(r)}
                aria-pressed={active}
                className={
                  "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left " +
                  (active ? "bg-accent-soft text-accent" : "hover:bg-raised")
                }
              >
                <CameraGlyph />
                <span className="flex-1">{r.distance.toFixed(0)} m away</span>
                <span className="text-xs text-muted tabular-nums">{r.bearing.toFixed(0)}°</span>
              </button>
            </li>
          );
        })}
      </ul>
      {sign.rays.length > rays.length && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mt-1 px-2.5 text-xs text-accent hover:underline"
        >
          Show all {sign.rays.length} pictures
        </button>
      )}
    </section>
  );
}

/** The boxes of the open picture. */
function PictureSection({
  selected,
  boxes,
  onFocus,
}: {
  selected: Selection;
  boxes: Box[];
  onFocus: (annotationId: string) => void;
}) {
  return (
    <section className="mt-5">
      <h2 className={HEADING}>In this picture</h2>
      {boxes.length > 0 && (
        <ul className="space-y-2">
          {boxes.map((b) => {
            const active = b.annotationId === selected.focus;
            return (
              <li key={b.annotationId}>
                <button
                  type="button"
                  onClick={() => onFocus(b.annotationId)}
                  aria-pressed={active}
                  className={CARD + (active ? CARD_ACTIVE : CARD_IDLE)}
                >
                  <Disc icon={b.icon} size="h-9 w-9" />
                  <span className="min-w-0 flex-1">{b.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <a
        href={`${VIEWER}?pic=${selected.pictureId}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex w-full items-center justify-center rounded-xl border border-line py-2.5 text-sm hover:bg-raised"
      >
        Open in Panoramax ↗
      </a>
    </section>
  );
}

interface SignPanelProps {
  /** the place search, at the top */
  search: ReactNode;
  status: MapStatus;
  located: LocatedSign[];
  cameras: number;
  /** the signs of the whole world, once counted */
  total: number | null;
  selected: Selection | null;
  boxes: Box[];
  showRays: boolean;
  onShowRays: (show: boolean) => void;
  onSign: (id: string) => void;
  onHoverSign: (id: string | undefined) => void;
  onFocus: (annotationId: string) => void;
  onPicture: (ray: SignRay) => void;
  onClose: () => void;
}

export function SignPanel({
  search,
  status,
  located,
  cameras,
  total,
  selected,
  boxes,
  showRays,
  onShowRays,
  onSign,
  onHoverSign,
  onFocus,
  onPicture,
  onClose,
}: SignPanelProps) {
  // phones: a bottom sheet below the map, its details folded away by default
  const [expanded, setExpanded] = useState(false);
  const details = expanded ? "" : " max-md:hidden";
  const sign = selected && located.find((s) => s.id === selected.sign);
  return (
    // not scrolled itself: the search's list of places goes over the map on phones
    <aside className="relative z-10 flex max-h-[55dvh] shrink-0 flex-col border-t border-line bg-surface text-sm md:max-h-none md:w-[22rem] md:border-t-0">
      <header className="flex items-center gap-3 px-4 pt-3 md:pt-5">
        {selected ? (
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-foreground"
            aria-label="Back to the map (Esc)"
            title="Back to the map (Esc)"
          >
            ←
          </button>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- the app's own icon
          <img src="/icon.svg" alt="" className="h-9 w-9 rounded-lg bg-white object-contain p-1" />
        )}
        <h1 className="flex-1 text-lg font-semibold tracking-tight">panoloc</h1>
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="text-xs text-accent md:hidden"
        >
          {expanded ? "Less" : "More"}
        </button>
      </header>
      <div className="px-4 pt-3">{search}</div>
      <div className="panel min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-4">
        <Summary status={status} signs={located.length} cameras={cameras} total={total} />
        <div className={details}>
          {status.kind !== "counts" && (
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs text-muted">Show me:</span>
              <button
                type="button"
                onClick={() => onShowRays(!showRays)}
                aria-pressed={showRays}
                className={PILL + (showRays ? " border-accent/60 text-accent" : "")}
              >
                <span className={"h-1.5 w-1.5 rounded-full " + (showRays ? "bg-accent" : "bg-muted")} />
                Camera rays
              </button>
            </div>
          )}
          {selected ? (
            <>
              {sign && (
                <SignSection key={sign.id} sign={sign} pictureId={selected.pictureId} onPicture={onPicture} />
              )}
              <PictureSection selected={selected} boxes={boxes} onFocus={onFocus} />
            </>
          ) : status.kind === "counts" ? (
            <p className="mt-3 rounded-xl bg-raised/60 px-3 py-2.5 text-xs text-muted">
              Zoom in, or click a circle, to list the signs.
            </p>
          ) : (
            <SignList located={located} onSign={onSign} onHoverSign={onHoverSign} />
          )}
        </div>
      </div>
    </aside>
  );
}
