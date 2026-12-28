"use client";

import { useRef, useState } from "react";
import { placeSeal, removeSeal, saveSealPosition } from "@/lib/mutations";

type Placed = { x: number; y: number; size: number };

export function SealDesk({
  documentKind,
  documentId,
  placed,
  children,
}: {
  documentKind: string;
  documentId: string;
  placed: Placed | null;
  children: React.ReactNode;
}) {
  const board = useRef<HTMLDivElement>(null);
  const [seal, setSeal] = useState<Placed | null>(placed);
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  function point(event: React.PointerEvent<HTMLImageElement>) {
    const box = board.current?.getBoundingClientRect();
    if (!box || !seal) return null;
    return {
      x: ((event.clientX - box.left) / box.width) * 100,
      y: ((event.clientY - box.top) / box.height) * 100,
    };
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {seal ? (
          <>
            <form action={saveSealPosition}>
              <input type="hidden" name="documentKind" value={documentKind} />
              <input type="hidden" name="documentId" value={documentId} />
              <input type="hidden" name="x" value={seal.x.toFixed(2)} />
              <input type="hidden" name="y" value={seal.y.toFixed(2)} />
              <input type="hidden" name="size" value={seal.size.toFixed(2)} />
              <button type="submit" className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
                Save seal position
              </button>
            </form>
            <label className="flex items-center gap-2 text-sm text-gray-600">
              Size
              <input
                type="range"
                min={10}
                max={40}
                value={seal.size}
                onChange={(event) => setSeal({ ...seal, size: Number(event.target.value) })}
              />
            </label>
            <form action={removeSeal}>
              <input type="hidden" name="documentKind" value={documentKind} />
              <input type="hidden" name="documentId" value={documentId} />
              <button type="submit" className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Remove seal
              </button>
            </form>
            <p className="text-sm text-gray-500">Drag the seal on the document, then save.</p>
          </>
        ) : (
          <form action={placeSeal}>
            <input type="hidden" name="documentKind" value={documentKind} />
            <input type="hidden" name="documentId" value={documentId} />
            <button type="submit" className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600">
              Place company seal
            </button>
          </form>
        )}
      </div>
      <div ref={board} className="relative">
        {children}
        {seal ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/files/seal"
            onError={(event) => {
              event.currentTarget.src = "/brand/company-seal.png";
            }}
            alt="Company seal"
            draggable={false}
            className="absolute z-10 cursor-move touch-none select-none"
            style={{ left: `${seal.x}%`, top: `${seal.y}%`, width: `${seal.size}%` }}
            onPointerDown={(event) => {
              const current = point(event);
              if (!current) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { dx: current.x - seal.x, dy: current.y - seal.y };
            }}
            onPointerMove={(event) => {
              if (!drag.current) return;
              const current = point(event);
              if (!current) return;
              setSeal({
                ...seal,
                x: Math.min(92, Math.max(0, current.x - drag.current.dx)),
                y: Math.min(92, Math.max(0, current.y - drag.current.dy)),
              });
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
