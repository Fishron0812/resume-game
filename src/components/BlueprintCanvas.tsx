import React, { useEffect, useRef, useState } from 'react';
import {
  GRID_COLS,
  GRID_ROWS,
  createMember,
  isEdgeAllowedInStage,
  makeEdgeId,
} from '../data/stages';
import {
  createConfettiBurst,
  createSimWorld,
  stepSimWorld,
  type SimWorld,
} from '../engine/physics';
import type {
  MemberKind,
  SimStatus,
  StageDefinition,
  StageEvaluation,
  StructuralMember,
  ToolType,
} from '../types/game';

interface BlueprintCanvasProps {
  stage: StageDefinition;
  members: StructuralMember[];
  activeTool: ToolType;
  simStatus: SimStatus;
  evaluation: StageEvaluation | null;
  showHint: boolean;
  onPlaceMember: (member: StructuralMember) => void;
  onRemoveMember: (id: string) => void;
  onSimComplete: (evaluation: StageEvaluation) => void;
}

const LOGICAL_W = 860;
const LOGICAL_H = 500;
const PAD_X = 68;
const PAD_TOP = 54;
const PAD_BOTTOM = 66;
const CELL_W = (LOGICAL_W - PAD_X * 2) / GRID_COLS;
const CELL_H = (LOGICAL_H - PAD_TOP - PAD_BOTTOM) / GRID_ROWS;

interface CandidateEdge {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  kind: MemberKind;
  id: string;
}

function gridToPx(gx: number, gy: number): { x: number; y: number } {
  return {
    x: PAD_X + gx * CELL_W,
    y: PAD_TOP + gy * CELL_H,
  };
}

function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function getAllCandidateEdges(stage: StageDefinition, tool: ToolType): CandidateEdge[] {
  const candidates: CandidateEdge[] = [];
  const { minX, maxX, minY, maxY } = stage.buildBounds;

  if (tool === 'beam') {
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x < maxX; x++) {
        if (isEdgeAllowedInStage(stage, x, y, x + 1, y)) {
          candidates.push({ ax: x, ay: y, bx: x + 1, by: y, kind: 'beam', id: makeEdgeId(x, y, x + 1, y) });
        }
      }
    }
  } else if (tool === 'column') {
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y < maxY; y++) {
        if (isEdgeAllowedInStage(stage, x, y, x, y + 1)) {
          candidates.push({ ax: x, ay: y, bx: x, by: y + 1, kind: 'column', id: makeEdgeId(x, y, x, y + 1) });
        }
      }
    }
  } else if (tool === 'brace') {
    for (let x = minX; x < maxX; x++) {
      for (let y = minY; y < maxY; y++) {
        if (isEdgeAllowedInStage(stage, x, y, x + 1, y + 1)) {
          candidates.push({
            ax: x,
            ay: y,
            bx: x + 1,
            by: y + 1,
            kind: 'brace',
            id: makeEdgeId(x, y, x + 1, y + 1),
          });
        }
        if (isEdgeAllowedInStage(stage, x, y + 1, x + 1, y)) {
          candidates.push({
            ax: x,
            ay: y + 1,
            bx: x + 1,
            by: y,
            kind: 'brace',
            id: makeEdgeId(x, y + 1, x + 1, y),
          });
        }
      }
    }
  }

  return candidates;
}

function getMemberBaseColors(kind: MemberKind, locked?: boolean): {
  fill: string;
  highlight: string;
  stroke: string;
} {
  if (locked) {
    return { fill: '#475569', highlight: '#94A3B8', stroke: '#0F172A' };
  }
  if (kind === 'beam') {
    return { fill: '#FACC15', highlight: '#FEF08A', stroke: '#071529' };
  }
  if (kind === 'column') {
    return { fill: '#38BDF8', highlight: '#BAE6FD', stroke: '#071529' };
  }
  return { fill: '#FB923C', highlight: '#FED7AA', stroke: '#071529' };
}

function drawMemberBeam(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: MemberKind,
  options: {
    locked?: boolean;
    stress?: number;
    alpha?: number;
    dashed?: boolean;
  } = {}
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const angle = Math.atan2(dy, dx);

  const base = getMemberBaseColors(kind, options.locked);
  let fill = base.fill;
  let highlight = base.highlight;

  if (options.stress !== undefined && options.stress > 0.65 && !options.locked) {
    fill = options.stress > 0.95 ? '#EF4444' : '#F97316';
    highlight = '#FED7AA';
  }

  const thickness = kind === 'brace' ? 9 : 13;

  ctx.save();
  ctx.globalAlpha = options.alpha ?? 1;
  ctx.translate(x1, y1);
  ctx.rotate(angle);

  if (options.dashed) {
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = fill;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(len - 4, 0);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Outer dark drafting ink contour
  ctx.fillStyle = base.stroke;
  ctx.beginPath();
  ctx.roundRect(2, -thickness / 2 - 1.5, len - 4, thickness + 3, 3);
  ctx.fill();

  // Main structural steel fill
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(4, -thickness / 2, len - 8, thickness, 2);
  ctx.fill();

  // Top specular flange line
  ctx.fillStyle = highlight;
  ctx.fillRect(6, -thickness / 2 + 1.5, Math.max(0, len - 12), 2.5);

  // Subtle center web stripe for I-beams and columns
  if (kind !== 'brace') {
    ctx.fillStyle = 'rgba(7, 21, 41, 0.24)';
    ctx.fillRect(8, -1.5, Math.max(0, len - 16), 3);
  }

  // End rivets
  ctx.fillStyle = base.stroke;
  ctx.beginPath();
  ctx.arc(9, 0, 2, 0, Math.PI * 2);
  ctx.arc(len - 9, 0, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawConcreteBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = '#1E3A5F';
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.stroke();

  // Architectural diagonal concrete hatching
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 2, y + 2, w - 4, h - 4);
  ctx.clip();
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.22)';
  ctx.lineWidth = 1.25;
  for (let i = -h; i < w + h; i += 14) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i - h, y + h);
    ctx.stroke();
  }
  ctx.restore();

  // Top safety edge curb
  ctx.fillStyle = '#334155';
  ctx.fillRect(x, y, w, 6);
  ctx.restore();
}

function drawInspectionTruck(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tiltAngle: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tiltAngle);

  // Suspension bounce
  const bounce = Math.sin(time * 16) * 1.1;
  ctx.translate(0, bounce);

  // Truck cargo bed
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#071529';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-34, -32, 42, 22, 4);
  ctx.fill();
  ctx.stroke();

  // Hazard stripe on cargo bed
  ctx.fillStyle = '#0B2545';
  ctx.fillRect(-30, -18, 34, 5);
  ctx.fillStyle = '#F97316';
  for (let i = -28; i < 2; i += 8) {
    ctx.fillRect(i, -18, 4, 5);
  }

  // Cab
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.roundRect(8, -28, 22, 18, 4);
  ctx.fill();
  ctx.stroke();

  // Windshield
  ctx.fillStyle = '#BAE6FD';
  ctx.beginPath();
  ctx.roundRect(14, -25, 12, 9, 2);
  ctx.fill();
  ctx.stroke();

  // Roof beacon
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(14, -31, 4, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  // Wheels
  const drawWheel = (wx: number) => {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(wx, -8, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(wx, -8, 3.5, 0, Math.PI * 2);
    ctx.stroke();
  };
  drawWheel(-20);
  drawWheel(16);

  ctx.restore();
}

function drawLoadWeightBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string
): void {
  ctx.save();
  ctx.translate(x, y);

  // Lifting hook ring
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -34, 6, Math.PI, 0);
  ctx.stroke();

  // Main weight block
  ctx.fillStyle = '#F97316';
  ctx.strokeStyle = '#071529';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-24, -30, 48, 28, 4);
  ctx.fill();
  ctx.stroke();

  // Top highlight band
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-20, -26, 40, 5);

  // Weight label
  ctx.fillStyle = '#071529';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, -11);

  ctx.restore();
}

export const BlueprintCanvas: React.FC<BlueprintCanvasProps> = ({
  stage,
  members,
  activeTool,
  simStatus,
  evaluation,
  showHint,
  onPlaceMember,
  onRemoveMember,
  onSimComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<CandidateEdge | null>(null);
  const [hoveredEraseId, setHoveredEraseId] = useState<string | null>(null);

  const simWorldRef = useRef<SimWorld | null>(null);
  const isPointerDownRef = useRef(false);
  const dragModeRef = useRef<'place' | 'erase' | null>(null);
  const lastDragEdgeIdRef = useRef<string | null>(null);
  const onSimCompleteRef = useRef(onSimComplete);
  onSimCompleteRef.current = onSimComplete;

  const renderStateRef = useRef({
    stage,
    members,
    activeTool,
    simStatus,
    evaluation,
    showHint,
    hoveredEdge,
    hoveredEraseId,
  });
  renderStateRef.current = {
    stage,
    members,
    activeTool,
    simStatus,
    evaluation,
    showHint,
    hoveredEdge,
    hoveredEraseId,
  };

  // Initialize / clear simulation world when simStatus changes
  useEffect(() => {
    if (simStatus === 'testing' && evaluation) {
      simWorldRef.current = createSimWorld(stage, members, evaluation, gridToPx);
    } else if (simStatus === 'idle') {
      simWorldRef.current = null;
    } else if (simStatus === 'passed' && simWorldRef.current) {
      if (simWorldRef.current.confetti.length === 0) {
        simWorldRef.current.confetti = createConfettiBurst(LOGICAL_W / 2, LOGICAL_H * 0.36, 85);
      }
    }
  }, [simStatus, evaluation, stage, members]);

  // Helper to convert pointer client coordinates into logical canvas space
  const getLogicalCoords = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((clientY - rect.top) / rect.height) * LOGICAL_H,
    };
  };

  const findNearestTarget = (
    px: number,
    py: number,
    forceErase = false,
    isTouch = false
  ) => {
    const mode = forceErase ? 'erase' : activeTool;
    const snapRadius = isTouch ? 46 : 38;

    if (mode === 'erase') {
      let bestId: string | null = null;
      let bestDist = snapRadius;
      for (const m of members) {
        if (m.locked) continue;
        const p1 = gridToPx(m.ax, m.ay);
        const p2 = gridToPx(m.bx, m.by);
        const d = distToSegment(px, py, p1.x, p1.y, p2.x, p2.y);
        if (d < bestDist) {
          bestDist = d;
          bestId = m.id;
        }
      }
      return { candidate: null, eraseId: bestId };
    }

    const candidates = getAllCandidateEdges(stage, mode);
    let bestCandidate: CandidateEdge | null = null;
    let bestDist = snapRadius;

    for (const c of candidates) {
      const p1 = gridToPx(c.ax, c.ay);
      const p2 = gridToPx(c.bx, c.by);
      const d = distToSegment(px, py, p1.x, p1.y, p2.x, p2.y);
      if (d < bestDist) {
        bestDist = d;
        bestCandidate = c;
      }
    }

    return { candidate: bestCandidate, eraseId: null };
  };

  const applyInteraction = (
    px: number,
    py: number,
    isDrag: boolean,
    forceErase = false,
    isTouch = false
  ) => {
    if (simStatus !== 'idle') return;
    const { candidate, eraseId } = findNearestTarget(px, py, forceErase, isTouch);

    if (eraseId) {
      if (lastDragEdgeIdRef.current === eraseId && isDrag) return;
      lastDragEdgeIdRef.current = eraseId;
      onRemoveMember(eraseId);
      return;
    }

    if (candidate) {
      if (lastDragEdgeIdRef.current === candidate.id && isDrag) return;
      lastDragEdgeIdRef.current = candidate.id;
      const existing = members.find((m) => m.id === candidate.id);

      if (!isDrag) {
        if (existing) {
          dragModeRef.current = 'erase';
          onRemoveMember(existing.id);
        } else {
          dragModeRef.current = 'place';
          onPlaceMember(
            createMember(candidate.ax, candidate.ay, candidate.bx, candidate.by, candidate.kind)
          );
        }
      } else {
        if (dragModeRef.current === 'erase' && existing) {
          onRemoveMember(existing.id);
        } else if (dragModeRef.current === 'place' && !existing) {
          onPlaceMember(
            createMember(candidate.ax, candidate.ay, candidate.bx, candidate.by, candidate.kind)
          );
        }
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (simStatus !== 'idle') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getLogicalCoords(e.clientX, e.clientY);
    if (!pt) return;

    const isRightClick = e.button === 2;
    const isTouch = e.pointerType === 'touch';
    isPointerDownRef.current = true;
    lastDragEdgeIdRef.current = null;
    dragModeRef.current = isRightClick || activeTool === 'erase' ? 'erase' : null;
    applyInteraction(pt.x, pt.y, false, isRightClick, isTouch);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getLogicalCoords(e.clientX, e.clientY);
    if (!pt) return;

    if (simStatus !== 'idle') {
      if (hoveredEdge) setHoveredEdge(null);
      if (hoveredEraseId) setHoveredEraseId(null);
      return;
    }

    const isTouch = e.pointerType === 'touch';
    const { candidate, eraseId } = findNearestTarget(pt.x, pt.y, false, isTouch);
    setHoveredEdge(candidate);
    setHoveredEraseId(eraseId);

    if (isPointerDownRef.current) {
      applyInteraction(pt.x, pt.y, true, dragModeRef.current === 'erase', isTouch);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDownRef.current = false;
    dragModeRef.current = null;
    lastDragEdgeIdRef.current = null;
    if (e.pointerType === 'touch') {
      setHoveredEdge(null);
      setHoveredEraseId(null);
    }
  };

  const handlePointerLeave = () => {
    setHoveredEdge(null);
    setHoveredEraseId(null);
    isPointerDownRef.current = false;
    dragModeRef.current = null;
  };

  // Main 60fps render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const elapsedSec = now / 1000;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(LOGICAL_W * dpr);
      const targetH = Math.round(LOGICAL_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const {
        stage: curStage,
        members: curMembers,
        activeTool: curTool,
        simStatus: curSimStatus,
        evaluation: curEval,
        showHint: curShowHint,
        hoveredEdge: curHoveredEdge,
        hoveredEraseId: curHoveredEraseId,
      } = renderStateRef.current;

      // Step physics if testing or post-test
      const sim = simWorldRef.current;
      if (
        sim &&
        (curSimStatus === 'testing' || curSimStatus === 'passed' || curSimStatus === 'failed')
      ) {
        if (curSimStatus === 'testing') {
          stepSimWorld(sim, curStage, dt);
          if (sim.elapsed >= sim.duration && !sim.resolved) {
            sim.resolved = true;
            if (sim.evaluation.passed) {
              sim.confetti = createConfettiBurst(LOGICAL_W / 2, LOGICAL_H * 0.35, 90);
            }
            onSimCompleteRef.current(sim.evaluation);
          }
        } else {
          // Keep confetti and gentle settle motion alive after completion
          for (const p of sim.confetti) {
            p.x += p.vx * Math.min(dt, 0.033);
            p.y += p.vy * Math.min(dt, 0.033);
            p.vy += 520 * Math.min(dt, 0.033);
            p.rotation += p.vRot * Math.min(dt, 0.033);
            p.life = Math.max(0, p.life - Math.min(dt, 0.033) * 0.38);
          }
          sim.confetti = sim.confetti.filter((p) => p.life > 0);
        }
      }

      const groundShiftX = curStage.id === 3 && sim ? sim.groundOffsetX : 0;

      // 1. Blueprint drafting background
      ctx.fillStyle = '#0A2240';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle minor drafting grid (half-cells)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID_COLS * 2; i++) {
        const x = PAD_X + (i * CELL_W) / 2;
        ctx.beginPath();
        ctx.moveTo(x, PAD_TOP);
        ctx.lineTo(x, PAD_TOP + GRID_ROWS * CELL_H);
        ctx.stroke();
      }
      for (let j = 0; j <= GRID_ROWS * 2; j++) {
        const y = PAD_TOP + (j * CELL_H) / 2;
        ctx.beginPath();
        ctx.moveTo(PAD_X, y);
        ctx.lineTo(PAD_X + GRID_COLS * CELL_W, y);
        ctx.stroke();
      }

      // Major blueprint structural grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID_COLS; i++) {
        const x = PAD_X + i * CELL_W;
        ctx.beginPath();
        ctx.moveTo(x, PAD_TOP);
        ctx.lineTo(x, PAD_TOP + GRID_ROWS * CELL_H);
        ctx.stroke();
      }
      for (let j = 0; j <= GRID_ROWS; j++) {
        const y = PAD_TOP + j * CELL_H;
        ctx.beginPath();
        ctx.moveTo(PAD_X, y);
        ctx.lineTo(PAD_X + GRID_COLS * CELL_W, y);
        ctx.stroke();
      }

      // Drafting coordinate labels (top A..I, left elevation)
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const colLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
      for (let i = 0; i <= GRID_COLS; i++) {
        ctx.fillText(colLetters[i], PAD_X + i * CELL_W, PAD_TOP - 22);
      }
      ctx.textAlign = 'right';
      for (let j = 0; j <= GRID_ROWS; j++) {
        const elev = (GRID_ROWS - j) * 3;
        ctx.fillText(`${elev}m`, PAD_X - 14, PAD_TOP + j * CELL_H);
      }

      // 2. Stage-specific environment artwork
      if (curStage.id === 1) {
        // Stylized blueprint river canyon water
        const riverLeft = gridToPx(2, 4.15).x;
        const riverRight = gridToPx(6, 4.15).x;
        const waterTop = gridToPx(2, 4.25).y;
        const waterBottom = LOGICAL_H - 18;

        ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
        ctx.fillRect(riverLeft, waterTop, riverRight - riverLeft, waterBottom - waterTop);

        // Animated water surface wave lines
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let wx = riverLeft; wx <= riverRight; wx += 8) {
          const wy = waterTop + Math.sin(wx * 0.055 + elapsedSec * 3) * 3;
          if (wx === riverLeft) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();

        // Left & right concrete canyon abutments
        const leftAbut = gridToPx(0, 3);
        const rightAbut = gridToPx(6, 3);
        drawConcreteBlock(ctx, leftAbut.x - 24, leftAbut.y + 4, CELL_W * 2 + 24, CELL_H * 2 + 34);
        drawConcreteBlock(ctx, rightAbut.x, rightAbut.y + 4, CELL_W * 2 + 24, CELL_H * 2 + 34);

        // Center rocky river footing at (4, 5)
        const footing = gridToPx(4, 5);
        drawConcreteBlock(ctx, footing.x - 26, footing.y - 4, 52, 34);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.75)';
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PIER FOOTING', footing.x, footing.y + 42);
      } else if (curStage.id === 2) {
        // Wide concrete foundation slab
        const fLeft = gridToPx(1.75, 5);
        const fWidth = CELL_W * 4.5;
        drawConcreteBlock(ctx, fLeft.x, fLeft.y + 4, fWidth, 34);

        // Floor elevation guide labels on right margin
        ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        const l1 = gridToPx(6.2, 4);
        const l2 = gridToPx(6.2, 3);
        ctx.fillText('LEVEL 1 DECK', l1.x, l1.y);
        ctx.fillText('LEVEL 2 ROOF', l2.x, l2.y);
      } else if (curStage.id === 3) {
        // Hydraulic seismic shake table mounted on tracks
        const baseY = gridToPx(2, 5).y;
        const leftTrackX = gridToPx(1.7, 5).x;
        const trackW = CELL_W * 4.6;

        // Fixed steel roller rail underneath
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.fillRect(leftTrackX - 18, baseY + 34, trackW + 36, 12);
        ctx.strokeRect(leftTrackX - 18, baseY + 34, trackW + 36, 12);

        // Hydraulic actuator piston on left side
        ctx.strokeStyle = '#F97316';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(leftTrackX - 30, baseY + 18);
        ctx.lineTo(leftTrackX + groundShiftX, baseY + 18);
        ctx.stroke();

        // Moving shake-table concrete deck
        drawConcreteBlock(ctx, leftTrackX + groundShiftX, baseY + 4, trackW, 28);

        // Tier labels on left side
        ctx.fillStyle = 'rgba(186, 230, 253, 0.7)';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText('TIER 3', gridToPx(2.7, 2.5).x, gridToPx(2.7, 2.5).y);
        ctx.fillText('TIER 2', gridToPx(2.7, 3.5).x, gridToPx(2.7, 3.5).y);
        ctx.fillText('TIER 1', gridToPx(2.7, 4.5).x, gridToPx(2.7, 4.5).y);
      }

      // 3. Target deck dashed guides (highlight where required deck beams belong)
      const userEdgeSet = new Set(curMembers.map((m) => m.id));
      for (const tb of curStage.targetBeams) {
        const id = makeEdgeId(tb.ax, tb.ay, tb.bx, tb.by);
        if (userEdgeSet.has(id) && curSimStatus === 'idle') continue;
        if (curSimStatus !== 'idle') continue;

        const p1 = gridToPx(tb.ax, tb.ay);
        const p2 = gridToPx(tb.bx, tb.by);
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(p1.x + 6, p1.y);
        ctx.lineTo(p2.x - 6, p2.y);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Optional Hint Blueprint Ghost Overlay
      if (curShowHint && curSimStatus === 'idle') {
        for (const h of curStage.hintMembers) {
          const id = makeEdgeId(h.ax, h.ay, h.bx, h.by);
          if (userEdgeSet.has(id)) continue;
          const p1 = gridToPx(h.ax, h.ay);
          const p2 = gridToPx(h.bx, h.by);
          drawMemberBeam(ctx, p1.x, p1.y, p2.x, p2.y, h.kind, {
            alpha: 0.42,
            dashed: true,
          });
        }
      }

      // 5. Render placed structural members (static or deformed via physics)
      if (sim && curSimStatus !== 'idle') {
        for (const sm of sim.members) {
          const na = sim.nodes.get(sm.aKey);
          const nb = sim.nodes.get(sm.bKey);
          if (!na || !nb) continue;
          drawMemberBeam(ctx, na.x, na.y, nb.x, nb.y, sm.kind, {
            locked: sm.locked,
            stress: sm.stress,
          });
        }
      } else {
        const allStatic = [...curStage.lockedMembers, ...curMembers];
        for (const m of allStatic) {
          const p1 = gridToPx(m.ax, m.ay);
          const p2 = gridToPx(m.bx, m.by);
          const isEraseTarget = curHoveredEraseId === m.id && curTool === 'erase';
          drawMemberBeam(ctx, p1.x, p1.y, p2.x, p2.y, m.kind, {
            locked: m.locked,
            stress: isEraseTarget ? 1.2 : 0,
            alpha: isEraseTarget ? 0.55 : 1,
          });
        }
      }

      // 6. Interactive Hover Ghost Preview in build mode
      if (curSimStatus === 'idle' && curHoveredEdge && curTool !== 'erase') {
        const p1 = gridToPx(curHoveredEdge.ax, curHoveredEdge.ay);
        const p2 = gridToPx(curHoveredEdge.bx, curHoveredEdge.by);
        const exists = userEdgeSet.has(curHoveredEdge.id);
        drawMemberBeam(ctx, p1.x, p1.y, p2.x, p2.y, curHoveredEdge.kind, {
          alpha: exists ? 0.35 : 0.68,
          stress: exists ? 1.1 : 0,
        });
      }

      // 7. Structural Joint Nodes & Grounded Anchor Supports
      const activeNodeMap = new Map<string, { x: number; y: number; isAnchor: boolean }>();
      const anchorKeySet = new Set(curStage.anchors.map((a) => `${a.x},${a.y}`));

      // Show anchors always
      for (const a of curStage.anchors) {
        const key = `${a.x},${a.y}`;
        if (sim && sim.nodes.has(key)) {
          const sn = sim.nodes.get(key)!;
          activeNodeMap.set(key, { x: sn.x, y: sn.y, isAnchor: true });
        } else {
          const p = gridToPx(a.x, a.y);
          activeNodeMap.set(key, { x: p.x + groundShiftX, y: p.y, isAnchor: true });
        }
      }

      // Show all connected member joint pins
      if (sim && curSimStatus !== 'idle') {
        for (const [k, sn] of sim.nodes.entries()) {
          activeNodeMap.set(k, { x: sn.x, y: sn.y, isAnchor: anchorKeySet.has(k) });
        }
      } else {
        for (const m of [...curStage.lockedMembers, ...curMembers]) {
          const k1 = `${m.ax},${m.ay}`;
          const k2 = `${m.bx},${m.by}`;
          if (!activeNodeMap.has(k1)) {
            const p = gridToPx(m.ax, m.ay);
            activeNodeMap.set(k1, { x: p.x, y: p.y, isAnchor: anchorKeySet.has(k1) });
          }
          if (!activeNodeMap.has(k2)) {
            const p = gridToPx(m.bx, m.by);
            activeNodeMap.set(k2, { x: p.x, y: p.y, isAnchor: anchorKeySet.has(k2) });
          }
        }
      }

      // Subtle buildable grid dots so players see snap intersections clearly
      if (curSimStatus === 'idle') {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
        for (let gx = curStage.buildBounds.minX; gx <= curStage.buildBounds.maxX; gx++) {
          for (let gy = curStage.buildBounds.minY; gy <= curStage.buildBounds.maxY; gy++) {
            const p = gridToPx(gx, gy);
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      for (const node of activeNodeMap.values()) {
        if (node.isAnchor) {
          // Fixed triangular pin support icon
          ctx.fillStyle = '#38BDF8';
          ctx.strokeStyle = '#071529';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(node.x, node.y + 1);
          ctx.lineTo(node.x - 10, node.y + 13);
          ctx.lineTo(node.x + 10, node.y + 13);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(node.x, node.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = '#F8FAFC';
          ctx.strokeStyle = '#071529';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // 8. Stage Dynamic Test Props (Truck, Hanging Weights, Seismic Roof Dish + Seismograph)
      if (curStage.id === 1) {
        const tx = sim ? sim.truckX : 0.9;
        // Sample deck vertical deflection beneath the truck
        let ty = gridToPx(tx, 3).y - 6;
        let tilt = 0;
        if (sim) {
          const leftGx = Math.max(0, Math.min(7, Math.floor(tx)));
          const rightGx = leftGx + 1;
          const frac = tx - leftGx;
          const nL = sim.nodes.get(`${leftGx},3`);
          const nR = sim.nodes.get(`${rightGx},3`);
          if (nL && nR) {
            ty = nL.y + (nR.y - nL.y) * frac - 6;
            tilt = Math.atan2(nR.y - nL.y, nR.x - nL.x);
          }
        }
        const truckPx = gridToPx(tx, 3).x;
        drawInspectionTruck(ctx, truckPx, ty, tilt, sim ? sim.elapsed : 0);
      } else if (curStage.id === 2) {
        const wp = sim ? sim.weightProgress : 0;
        const dropOffset = (1 - wp) * 44;

        const sampleY = (gx: number, gy: number) => {
          if (sim && sim.nodes.has(`${gx},${gy}`)) {
            return sim.nodes.get(`${gx},${gy}`)!.y;
          }
          return gridToPx(gx, gy).y;
        };
        const sampleX = (gx: number, gy: number) => {
          if (sim && sim.nodes.has(`${gx},${gy}`)) {
            return sim.nodes.get(`${gx},${gy}`)!.x;
          }
          return gridToPx(gx, gy).x;
        };

        const p3 = { x: sampleX(3, 3), y: sampleY(3, 3) - 6 - dropOffset };
        const p5 = { x: sampleX(5, 3), y: sampleY(5, 3) - 6 - dropOffset };
        const p4 = { x: sampleX(4, 4), y: sampleY(4, 4) - 6 - dropOffset * 0.4 };

        // Dashed load guide arrows in idle mode
        if (curSimStatus === 'idle') {
          ctx.save();
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 2;
          [p3, p5].forEach((pt) => {
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y + 4);
            ctx.lineTo(pt.x, pt.y + 38);
            ctx.stroke();
          });
          ctx.restore();
        }

        drawLoadWeightBlock(ctx, p3.x, p3.y, '12 kN');
        drawLoadWeightBlock(ctx, p5.x, p5.y, '12 kN');
        if (curSimStatus !== 'idle') {
          drawLoadWeightBlock(ctx, p4.x, p4.y, '8 kN');
        }
      } else if (curStage.id === 3) {
        // Roof Sensor Beacon perched on (4, 2)
        const roofNode = sim?.nodes.get('4,2');
        const bx = roofNode ? roofNode.x : gridToPx(4, 2).x;
        const by = roofNode ? roofNode.y : gridToPx(4, 2).y;

        ctx.save();
        ctx.translate(bx, by - 7);
        // Sensor tower mast
        ctx.fillStyle = '#E2E8F0';
        ctx.strokeStyle = '#071529';
        ctx.lineWidth = 2;
        ctx.fillRect(-10, -14, 20, 14);
        ctx.strokeRect(-10, -14, 20, 14);

        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(0, -32);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Beacon top dome
        ctx.fillStyle =
          curSimStatus === 'passed'
            ? '#34D399'
            : curSimStatus === 'failed'
              ? '#EF4444'
              : '#FACC15';
        ctx.strokeStyle = '#071529';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -35, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Live Seismograph panel in upper right of canvas
        const sx = LOGICAL_W - 190;
        const sy = 16;
        const sw = 170;
        const sh = 62;
        ctx.save();
        ctx.fillStyle = 'rgba(7, 21, 41, 0.88)';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(sx, sy, sw, sh, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#BAE6FD';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('SEISMOGRAPH  3.8 Mw', sx + 10, sy + 15);

        // Baseline
        const midY = sy + 40;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx + 10, midY);
        ctx.lineTo(sx + sw - 10, midY);
        ctx.stroke();

        // Live waveform trace
        const hist = sim?.seismoHistory ?? [];
        ctx.strokeStyle = curSimStatus === 'failed' ? '#F97316' : '#FACC15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (hist.length > 1) {
          for (let i = 0; i < hist.length; i++) {
            const px = sx + 10 + (i / 90) * (sw - 20);
            const py = midY + hist[i] * 14;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
        } else {
          ctx.moveTo(sx + 10, midY);
          ctx.lineTo(sx + sw - 10, midY);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 9. Fail weak-spot warning callouts on canvas
      if (curSimStatus === 'failed' && curEval && curEval.weakPoints.length > 0) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 8);
        for (const wp of curEval.weakPoints) {
          const p = gridToPx(wp.x, wp.y);
          ctx.save();
          ctx.strokeStyle = `rgba(249, 115, 22, ${0.5 + pulse * 0.5})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 18 + pulse * 9, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#071529';
          ctx.font = '800 13px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', p.x, p.y + 1);
          ctx.restore();
        }
      }

      // 10. Confetti burst on pass!
      if (sim && sim.confetti.length > 0) {
        for (const p of sim.confetti) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, p.life * 1.4);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
          ctx.restore();
        }
      }

      // Subtle architectural corner scale ticks
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      // Top-left & bottom-right blueprint frame marks
      ctx.beginPath();
      ctx.moveTo(14, 28);
      ctx.lineTo(14, 14);
      ctx.lineTo(28, 14);
      ctx.moveTo(LOGICAL_W - 28, LOGICAL_H - 14);
      ctx.lineTo(LOGICAL_W - 14, LOGICAL_H - 14);
      ctx.lineTo(LOGICAL_W - 14, LOGICAL_H - 28);
      ctx.stroke();

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const cursorClass =
    simStatus !== 'idle'
      ? 'cursor-wait'
      : activeTool === 'erase'
        ? hoveredEraseId
          ? 'cursor-pointer'
          : 'cursor-crosshair'
        : hoveredEdge
          ? 'cursor-pointer'
          : 'cursor-crosshair';

  return (
    <div className="relative w-full overflow-hidden rounded-xl border-2 border-[#38BDF8]/40 bg-[#0A2240] shadow-[0_8px_0_#051122]">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onContextMenu={(e) => e.preventDefault()}
        className={`block w-full aspect-[860/500] touch-none select-none ${cursorClass}`}
        aria-label={`${stage.title} interactive structural blueprint grid`}
      />

      {/* Quiet bottom-left blueprint legend overlay inside canvas frame */}
      <div className="pointer-events-none absolute bottom-2.5 left-3.5 hidden sm:flex items-center gap-4 text-[11px] font-mono text-[#BAE6FD]/80">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-xs bg-[#FACC15] border border-[#071529]" />
          Beam
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-xs bg-[#38BDF8] border border-[#071529]" />
          Column
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 rounded-xs bg-[#FB923C] border border-[#071529]" />
          Brace
        </span>
        <span className="text-[#94A3B8]">Click or drag to build · Right-click to erase</span>
      </div>

      {/* Compact mobile touch helper bar */}
      <div className="border-t border-[#38BDF8]/20 bg-[#081C36]/90 px-3 py-1.5 text-center font-mono text-[10px] text-[#94A3B8] sm:hidden">
        Tap or drag grid to build · Tap member again to remove
      </div>
    </div>
  );
};
