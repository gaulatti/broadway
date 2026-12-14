/**
 * Staff archetype chart: geometry shared by the preview (SVG) and the PDF
 * (@react-pdf Svg), plus the block's fixed height for sidebar pagination.
 *
 * The four archetypes sit on the corners of a square, clockwise from the
 * top-left, in the order the JSON lists them. Each score (0–5) is plotted
 * along the diagonal from the centre to its corner, so 0 is the centre and
 * 5 is the corner. Labels sit in a row above (corners 1, 2) and below
 * (corners 4, 3) the chart; the ranking is shown by label weight and colour,
 * not by extra text.
 */

import type { ResumeStaffArchetype } from './TemplateResumeLetterP1';

export const ARCHETYPE_SCORE_MAX = 5;

/** Every height is fixed so the sidebar budget can reserve the block exactly. */
export const ARCHETYPE_LAYOUT = {
  labelFontSize: 7,
  labelRowHeight: 9,
  chartHeight: 72,
  /** Side of the outer (score 5) square, centred in the chart box. */
  chartSide: 66,
  rowGap: 3,
  legendGap: 5,
  legendFontSize: 6.5,
  legendRowHeight: 9
} as const;

export const ARCHETYPE_MUTED = '#8c8c8c';

export const ARCHETYPE_LEGEND = { demonstrated: 'Demonstrated', affinity: 'Next-role affinity' } as const;

/** Sidebar section heading (8px × 1.5 line + 6px gap) and the 16px gap below the block. */
const HEADING_HEIGHT = 8 * 1.5 + 6;
const SECTION_GAP = 16;

export const STAFF_ARCHETYPE_BLOCK_HEIGHT =
  HEADING_HEIGHT +
  ARCHETYPE_LAYOUT.labelRowHeight +
  ARCHETYPE_LAYOUT.rowGap +
  ARCHETYPE_LAYOUT.chartHeight +
  ARCHETYPE_LAYOUT.rowGap +
  ARCHETYPE_LAYOUT.labelRowHeight +
  ARCHETYPE_LAYOUT.legendGap +
  ARCHETYPE_LAYOUT.legendRowHeight +
  SECTION_GAP;

export type ArchetypeRank = 'primary' | 'secondary' | 'other';

export const archetypeRank = (staff: ResumeStaffArchetype, id: string): ArchetypeRank =>
  id === staff.primary ? 'primary' : staff.secondary && id === staff.secondary ? 'secondary' : 'other';

type Point = [number, number];

const round = (value: number) => Math.round(value * 100) / 100;
const pointsAttr = (points: Point[]) => points.map(([x, y]) => `${round(x)},${round(y)}`).join(' ');

/** Chart geometry for a chart box `width` wide and ARCHETYPE_LAYOUT.chartHeight tall. */
export const archetypeChartGeometry = (width: number) => {
  const half = ARCHETYPE_LAYOUT.chartSide / 2;
  const cx = width / 2;
  const cy = ARCHETYPE_LAYOUT.chartHeight / 2;
  // Top-left, top-right, bottom-right, bottom-left.
  const corners: Point[] = [
    [cx - half, cy - half],
    [cx + half, cy - half],
    [cx + half, cy + half],
    [cx - half, cy + half]
  ];
  const at = (corner: Point, score: number): Point => {
    const t = Math.max(0, Math.min(ARCHETYPE_SCORE_MAX, score)) / ARCHETYPE_SCORE_MAX;
    return [cx + (corner[0] - cx) * t, cy + (corner[1] - cy) * t];
  };
  return {
    cx,
    cy,
    corners,
    /** Grid square at a whole score, e.g. ring(5) is the outer square. */
    ring: (score: number) => pointsAttr(corners.map((corner) => at(corner, score))),
    /** Polygon for four scores in corner order. */
    shape: (scores: number[]) => pointsAttr(corners.map((corner, index) => at(corner, scores[index] ?? 0)))
  };
};
