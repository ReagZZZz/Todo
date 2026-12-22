import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { daysBetween, fullDate, shortDate } from '../model/dates.ts';
import { decimal, signed } from '../model/numbers.ts';
import type { Day } from '../model/types.ts';
import { ticks } from './scale.ts';

export interface Point {
  day: Day;
  value: number;
}

const HEIGHT = 250;
const EDGE = { top: 18, right: 78, bottom: 32, left: 46 };

/** Une seule mesure à la fois, à sa vraie distance dans le temps. Le tableau en dessous donne les mêmes chiffres. */
export function Chart({ points, unit, label }: { points: Point[]; unit: string; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const values = points.map((point) => point.value);
  const scale = ticks(Math.min(...values), Math.max(...values), 4);
  const [low, high] = [scale[0], scale.at(-1)!];
  const [first, last] = [points[0], points.at(-1)!];
  const days = daysBetween(first.day, last.day) || 1;
  const inner = { width: width - EDGE.left - EDGE.right, height: HEIGHT - EDGE.top - EDGE.bottom };
  const x = (day: Day) => EDGE.left + (points.length === 1 ? inner.width / 2 : (daysBetween(first.day, day) / days) * inner.width);
  const y = (value: number) => EDGE.top + (1 - (value - low) / (high - low)) * inner.height;

  // Les dates des mesures servent de graduations, en partant de la dernière et sans se chevaucher.
  const labels: Point[] = [];
  for (const point of [...points].reverse()) if (!labels.length || x(labels.at(-1)!.day) - x(point.day) > 64) labels.push(point);

  const nearest = (event: PointerEvent<SVGSVGElement>) => {
    const at = event.clientX - event.currentTarget.getBoundingClientRect().left;
    setPicked(points.reduce((best, point, i) => (Math.abs(x(point.day) - at) < Math.abs(x(points[best].day) - at) ? i : best), 0));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (move) {
      event.preventDefault();
      setPicked((current) => Math.min(points.length - 1, Math.max(0, (current ?? (move > 0 ? -1 : points.length)) + move)));
    } else if (event.key === 'Escape') setPicked(null);
  };

  const point = picked === null ? null : points[picked];
  return (
    <div className="courbe" ref={box} role="group" aria-label={`${label}, du ${fullDate(first.day)} au ${fullDate(last.day)}. Flèches gauche et droite pour lire les mesures.`} tabIndex={0} onKeyDown={onKeyDown} onBlur={() => setPicked(null)}>
      <svg width={width} height={HEIGHT} aria-hidden="true" onPointerMove={nearest} onPointerDown={nearest} onPointerLeave={() => setPicked(null)}>
        {scale.map((tick) => (
          <g key={tick}>
            <line className="courbe-grille" x1={EDGE.left} x2={width - EDGE.right} y1={y(tick)} y2={y(tick)} />
            <text className="courbe-graduation" x={EDGE.left - 10} y={y(tick)} dy="0.32em" textAnchor="end">
              {decimal(tick)}
            </text>
          </g>
        ))}
        {labels.map(({ day }) => (
          <text key={day} className="courbe-graduation" x={x(day)} y={HEIGHT - 8} textAnchor="middle">
            {shortDate(day)}
          </text>
        ))}
        {point && <line className="courbe-repere" x1={x(point.day)} x2={x(point.day)} y1={EDGE.top} y2={HEIGHT - EDGE.bottom} />}
        <polyline className="courbe-trait" points={points.map((p) => `${x(p.day)},${y(p.value)}`).join(' ')} />
        {points.map((p, i) => (
          <circle key={p.day} className="courbe-point" cx={x(p.day)} cy={y(p.value)} r={i === picked ? 6 : 4.5} />
        ))}
        <text className="courbe-fin" x={x(last.day) + 12} y={y(last.value)} dy="0.32em">
          {decimal(last.value)} {unit}
        </text>
      </svg>
      <div className="courbe-bulle" role="status" hidden={!point} style={point ? { left: Math.min(width - 150, Math.max(0, x(point.day) - 70)), top: Math.max(0, y(point.value) - 82) } : undefined}>
        {point && (
          <>
            <strong>
              {decimal(point.value)} {unit}
            </strong>
            <span>{fullDate(point.day)}</span>
            {picked! > 0 && <span>{signed(point.value - first.value)} {unit} depuis le début</span>}
          </>
        )}
      </div>
    </div>
  );
}
