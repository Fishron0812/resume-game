import type { MemberKind, StageDefinition, StructuralMember } from '../types/game';

export const GRID_COLS = 8; // Nodes 0..8
export const GRID_ROWS = 5; // Nodes 0..5

export function makeEdgeId(ax: number, ay: number, bx: number, by: number): string {
  if (ax < bx || (ax === bx && ay < by)) {
    return `${ax},${ay}-${bx},${by}`;
  }
  return `${bx},${by}-${ax},${ay}`;
}

export function createMember(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  kind: MemberKind,
  locked = false
): StructuralMember {
  const ordered = ax < bx || (ax === bx && ay < by);
  const x1 = ordered ? ax : bx;
  const y1 = ordered ? ay : by;
  const x2 = ordered ? bx : ax;
  const y2 = ordered ? by : ay;
  return {
    id: `${x1},${y1}-${x2},${y2}`,
    ax: x1,
    ay: y1,
    bx: x2,
    by: y2,
    kind,
    locked,
  };
}

export const STAGES: StageDefinition[] = [
  {
    id: 1,
    code: 'Blueprint 01',
    title: 'River Crossing',
    shortTitle: 'Span Bridge',
    subtitle: 'Span the 4-bay canyon gap for the inspection truck',
    briefing:
      'Connect horizontal Beams across the river deck from bank to bank, then stiffen the span with Diagonal Braces or a center pier Column.',
    testActionLabel: 'Run Load Test',
    unlockSectionTitle: 'Academic Foundation',
    unlockSummary:
      'B.Eng. (Hons.) Civil Engineering at UTM (CGPA: 3.72), Sarawak Energy Scholar & SMK St. Thomas',
    budget: 16,
    anchors: [
      { x: 2, y: 3 },
      { x: 2, y: 4 },
      { x: 4, y: 5 },
      { x: 6, y: 3 },
      { x: 6, y: 4 },
    ],
    lockedMembers: [
      createMember(0, 3, 1, 3, 'beam', true),
      createMember(1, 3, 2, 3, 'beam', true),
      createMember(6, 3, 7, 3, 'beam', true),
      createMember(7, 3, 8, 3, 'beam', true),
    ],
    targetBeams: [
      { ax: 2, ay: 3, bx: 3, by: 3 },
      { ax: 3, ay: 3, bx: 4, by: 3 },
      { ax: 4, ay: 3, bx: 5, by: 3 },
      { ax: 5, ay: 3, bx: 6, by: 3 },
    ],
    hintMembers: [
      // Main road deck
      { ax: 2, ay: 3, bx: 3, by: 3, kind: 'beam' },
      { ax: 3, ay: 3, bx: 4, by: 3, kind: 'beam' },
      { ax: 4, ay: 3, bx: 5, by: 3, kind: 'beam' },
      { ax: 5, ay: 3, bx: 6, by: 3, kind: 'beam' },
      // Overhead truss top chord
      { ax: 3, ay: 2, bx: 4, by: 2, kind: 'beam' },
      { ax: 4, ay: 2, bx: 5, by: 2, kind: 'beam' },
      // Truss diagonals & center hanger
      { ax: 2, ay: 3, bx: 3, by: 2, kind: 'brace' },
      { ax: 3, ay: 2, bx: 4, by: 3, kind: 'brace' },
      { ax: 4, ay: 3, bx: 5, by: 2, kind: 'brace' },
      { ax: 5, ay: 2, bx: 6, by: 3, kind: 'brace' },
      { ax: 4, ay: 2, bx: 4, by: 3, kind: 'column' },
    ],
    buildBounds: {
      minX: 2,
      maxX: 6,
      minY: 1,
      maxY: 5,
    },
  },
  {
    id: 2,
    code: 'Blueprint 02',
    title: 'Dual-Deck Pavilion',
    shortTitle: '2-Story Frame',
    subtitle: 'Support a 2-story steel frame under live floor loads',
    briefing:
      'Place Beams along both dashed floor levels, carry loads down to the concrete pad with Columns, and add Diagonal Braces to stop frame sway.',
    testActionLabel: 'Run Load Test',
    unlockSectionTitle: 'Infrastructure & Fieldwork',
    unlockSummary:
      'Sarawak Energy Berhad internships (BFI Project Team & Transmission Line) and field experience',
    budget: 24,
    anchors: [
      { x: 2, y: 5 },
      { x: 3, y: 5 },
      { x: 4, y: 5 },
      { x: 5, y: 5 },
      { x: 6, y: 5 },
    ],
    lockedMembers: [],
    targetBeams: [
      // Level 1 deck
      { ax: 2, ay: 4, bx: 3, by: 4 },
      { ax: 3, ay: 4, bx: 4, by: 4 },
      { ax: 4, ay: 4, bx: 5, by: 4 },
      { ax: 5, ay: 4, bx: 6, by: 4 },
      // Level 2 roof
      { ax: 2, ay: 3, bx: 3, by: 3 },
      { ax: 3, ay: 3, bx: 4, by: 3 },
      { ax: 4, ay: 3, bx: 5, by: 3 },
      { ax: 5, ay: 3, bx: 6, by: 3 },
    ],
    hintMembers: [
      // Floor 1 beams
      { ax: 2, ay: 4, bx: 3, by: 4, kind: 'beam' },
      { ax: 3, ay: 4, bx: 4, by: 4, kind: 'beam' },
      { ax: 4, ay: 4, bx: 5, by: 4, kind: 'beam' },
      { ax: 5, ay: 4, bx: 6, by: 4, kind: 'beam' },
      // Floor 2 beams
      { ax: 2, ay: 3, bx: 3, by: 3, kind: 'beam' },
      { ax: 3, ay: 3, bx: 4, by: 3, kind: 'beam' },
      { ax: 4, ay: 3, bx: 5, by: 3, kind: 'beam' },
      { ax: 5, ay: 3, bx: 6, by: 3, kind: 'beam' },
      // Columns (3 lines: x=2, x=4, x=6)
      { ax: 2, ay: 4, bx: 2, by: 5, kind: 'column' },
      { ax: 2, ay: 3, bx: 2, by: 4, kind: 'column' },
      { ax: 4, ay: 4, bx: 4, by: 5, kind: 'column' },
      { ax: 4, ay: 3, bx: 4, by: 4, kind: 'column' },
      { ax: 6, ay: 4, bx: 6, by: 5, kind: 'column' },
      { ax: 6, ay: 3, bx: 6, by: 4, kind: 'column' },
      // Lateral sway braces
      { ax: 2, ay: 4, bx: 3, by: 5, kind: 'brace' },
      { ax: 5, ay: 5, bx: 6, by: 4, kind: 'brace' },
      { ax: 2, ay: 3, bx: 3, by: 4, kind: 'brace' },
      { ax: 5, ay: 4, bx: 6, by: 3, kind: 'brace' },
    ],
    buildBounds: {
      minX: 2,
      maxX: 6,
      minY: 2,
      maxY: 5,
    },
  },
  {
    id: 3,
    code: 'Blueprint 03',
    title: 'Seismic Tower',
    shortTitle: 'Shake Test',
    subtitle: 'Brace a 3-tier tower to survive a light earthquake shake test',
    briefing:
      'Build framed Columns up to the Roof Sensor Deck and lock every tier with Diagonal Braces so the tower holds steady during horizontal tremors.',
    testActionLabel: 'Run Load Test',
    unlockSectionTitle: 'Seismic & HVSR Research – FYP',
    unlockSummary:
      'UTM Final Year Project on Seismic Microzonation & HVSR Site Response Assessment in Johor',
    budget: 24,
    anchors: [
      { x: 2, y: 5 },
      { x: 3, y: 5 },
      { x: 4, y: 5 },
      { x: 5, y: 5 },
      { x: 6, y: 5 },
    ],
    lockedMembers: [],
    targetBeams: [
      { ax: 3, ay: 2, bx: 4, by: 2 },
      { ax: 4, ay: 2, bx: 5, by: 2 },
    ],
    hintMembers: [
      // Left & right main columns (x=3 and x=5)
      { ax: 3, ay: 4, bx: 3, by: 5, kind: 'column' },
      { ax: 3, ay: 3, bx: 3, by: 4, kind: 'column' },
      { ax: 3, ay: 2, bx: 3, by: 3, kind: 'column' },
      { ax: 5, ay: 4, bx: 5, by: 5, kind: 'column' },
      { ax: 5, ay: 3, bx: 5, by: 4, kind: 'column' },
      { ax: 5, ay: 2, bx: 5, by: 3, kind: 'column' },
      // Floor diaphragms (y=4, y=3, y=2)
      { ax: 3, ay: 4, bx: 4, by: 4, kind: 'beam' },
      { ax: 4, ay: 4, bx: 5, by: 4, kind: 'beam' },
      { ax: 3, ay: 3, bx: 4, by: 3, kind: 'beam' },
      { ax: 4, ay: 3, bx: 5, by: 3, kind: 'beam' },
      { ax: 3, ay: 2, bx: 4, by: 2, kind: 'beam' },
      { ax: 4, ay: 2, bx: 5, by: 2, kind: 'beam' },
      // Chevron seismic bracing across all 3 tiers
      { ax: 3, ay: 5, bx: 4, by: 4, kind: 'brace' },
      { ax: 4, ay: 4, bx: 5, by: 5, kind: 'brace' },
      { ax: 3, ay: 4, bx: 4, by: 3, kind: 'brace' },
      { ax: 4, ay: 3, bx: 5, by: 4, kind: 'brace' },
      { ax: 3, ay: 3, bx: 4, by: 2, kind: 'brace' },
      { ax: 4, ay: 2, bx: 5, by: 3, kind: 'brace' },
    ],
    buildBounds: {
      minX: 2,
      maxX: 6,
      minY: 1,
      maxY: 5,
    },
  },
];

export function isEdgeAllowedInStage(
  stage: StageDefinition,
  ax: number,
  ay: number,
  bx: number,
  by: number
): boolean {
  const { minX, maxX, minY, maxY } = stage.buildBounds;
  if (
    ax < minX ||
    ax > maxX ||
    bx < minX ||
    bx > maxX ||
    ay < minY ||
    ay > maxY ||
    by < minY ||
    by > maxY
  ) {
    return false;
  }

  // Stage 1: don't allow placing beams flat along riverbed y=5 or inside solid banks
  if (stage.id === 1) {
    if (ay === 5 && by === 5) return false;
    // Left bank below y=3 at x=2 is concrete abutment face, allow vertical/diagonal off (2,4) and (6,4)
    if (ax === 2 && bx === 2 && Math.max(ay, by) >= 4) return false;
    if (ax === 6 && bx === 6 && Math.max(ay, by) >= 4) return false;
  }

  // Stage 2 & 3: don't allow horizontal beams directly on concrete slab y=5 (already solid concrete)
  if ((stage.id === 2 || stage.id === 3) && ay === 5 && by === 5) {
    return false;
  }

  return true;
}
