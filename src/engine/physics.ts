import { makeEdgeId } from '../data/stages';
import type {
  GridPoint,
  StageChecklistItem,
  StageDefinition,
  StageEvaluation,
  StructuralMember,
} from '../types/game';

function nodeKey(x: number, y: number): string {
  return `${x},${y}`;
}

function buildAdjacency(members: StructuralMember[]): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>();
  for (const m of members) {
    const a = nodeKey(m.ax, m.ay);
    const b = nodeKey(m.bx, m.by);
    if (!adj.has(a)) adj.set(a, new Set());
    if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  }
  return adj;
}

function getGroundedNodes(members: StructuralMember[], anchors: GridPoint[]): Set<string> {
  const adj = buildAdjacency(members);
  const visited = new Set<string>();
  const queue: string[] = [];

  for (const anchor of anchors) {
    const k = nodeKey(anchor.x, anchor.y);
    visited.add(k);
    queue.push(k);
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const neighbors = adj.get(curr);
    if (!neighbors) continue;
    for (const next of neighbors) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }

  return visited;
}

function hasEdge(memberSet: Set<string>, ax: number, ay: number, bx: number, by: number): boolean {
  return memberSet.has(makeEdgeId(ax, ay, bx, by));
}

function computeEfficiency(used: number, budget: number): 'Master Builder' | 'Solid Design' | 'Code Compliant' {
  const ratio = used / budget;
  if (ratio <= 0.72) return 'Master Builder';
  if (ratio <= 0.9) return 'Solid Design';
  return 'Code Compliant';
}

export function evaluateStage(
  stage: StageDefinition,
  userMembers: StructuralMember[]
): StageEvaluation {
  const allMembers = [...stage.lockedMembers, ...userMembers];
  const edgeSet = new Set(allMembers.map((m) => m.id));
  const grounded = getGroundedNodes(allMembers, stage.anchors);
  const efficiencyRating = computeEfficiency(userMembers.length, stage.budget);

  if (stage.id === 1) {
    const deckComplete = stage.targetBeams.every((t) =>
      hasEdge(edgeSet, t.ax, t.ay, t.bx, t.by)
    );

    // Check reinforcement: braces or pier columns connected into the deck / grounded nodes
    const nonDeckMembers = userMembers.filter(
      (m) => !(m.kind === 'beam' && m.ay === 3 && m.by === 3)
    );
    const groundedNonDeck = nonDeckMembers.filter(
      (m) => grounded.has(nodeKey(m.ax, m.ay)) && grounded.has(nodeKey(m.bx, m.by))
    );

    const hasCenterPier =
      hasEdge(edgeSet, 4, 3, 4, 4) &&
      hasEdge(edgeSet, 4, 4, 4, 5);

    const braceCount = groundedNonDeck.filter((m) => m.kind === 'brace').length;

    // Check how many interior deck nodes (3,3), (4,3), (5,3) touch a non-deck grounded member
    const interiorDeckKeys = [nodeKey(3, 3), nodeKey(4, 3), nodeKey(5, 3)];
    const reinforcedInteriorNodes = interiorDeckKeys.filter((dk) =>
      groundedNonDeck.some((m) => nodeKey(m.ax, m.ay) === dk || nodeKey(m.bx, m.by) === dk)
    );

    const hasStiffness =
      (hasCenterPier && (braceCount >= 1 || groundedNonDeck.length >= 3)) ||
      (braceCount >= 2 && reinforcedInteriorNodes.length >= 2) ||
      (braceCount >= 3 && reinforcedInteriorNodes.length >= 1);

    const checklist: StageChecklistItem[] = [
      {
        id: 'deck',
        label: 'Connect all 4 deck beams across the river gap',
        satisfied: deckComplete,
      },
      {
        id: 'reinforce',
        label: 'Add truss braces or a center pier column to stiffen the span',
        satisfied: hasStiffness,
      },
    ];

    if (!deckComplete) {
      const missingPoints = stage.targetBeams
        .filter((t) => !hasEdge(edgeSet, t.ax, t.ay, t.bx, t.by))
        .map((t) => ({ x: (t.ax + t.bx) / 2, y: t.ay }));

      return {
        passed: false,
        headline: 'Bridge Deck Incomplete',
        feedback: 'Finish placing horizontal Beams across the entire dashed river span so the truck can cross.',
        weakPoints: missingPoints,
        checklist,
        efficiencyRating,
        maxStressPercent: 95,
      };
    }

    if (!hasStiffness) {
      return {
        passed: false,
        headline: 'Mid-Span Deflected Too Far',
        feedback:
          'A flat deck bends under heavy wheels! Add Diagonal Braces (truss above or below) or build a center Column pier down to the river footing.',
        weakPoints: [
          { x: 3, y: 3 },
          { x: 4, y: 3 },
          { x: 5, y: 3 },
        ],
        checklist,
        efficiencyRating,
        maxStressPercent: 100,
      };
    }

    const stress = Math.max(24, Math.min(58, 68 - braceCount * 6 - (hasCenterPier ? 12 : 0)));
    return {
      passed: true,
      headline: 'Bridge Passed Load Test',
      feedback: 'Smooth crossing! Your span carried the full truck axle load with crisp deflection control.',
      weakPoints: [],
      checklist,
      efficiencyRating,
      maxStressPercent: stress,
    };
  }

  if (stage.id === 2) {
    const level1Complete = [2, 3, 4, 5].every((x) => hasEdge(edgeSet, x, 4, x + 1, 4));
    const level2Complete = [2, 3, 4, 5].every((x) => hasEdge(edgeSet, x, 3, x + 1, 3));
    const decksComplete = level1Complete && level2Complete;

    // Count vertical column lines on Story 1 (y:4..5) and Story 2 (y:3..4)
    const story1Cols = [2, 3, 4, 5, 6].filter((x) => hasEdge(edgeSet, x, 4, x, 5));
    const story2Cols = [2, 3, 4, 5, 6].filter((x) => hasEdge(edgeSet, x, 3, x, 4));

    const story1Supported =
      story1Cols.length >= 3 &&
      story1Cols.some((x) => x <= 3) &&
      story1Cols.some((x) => x >= 5);

    const story2Supported =
      story2Cols.length >= 3 &&
      story2Cols.some((x) => x <= 3) &&
      story2Cols.some((x) => x >= 5);

    // Check max unsupported horizontal span between columns on each floor (allow up to 2 bays)
    const maxGap = (cols: number[]): number => {
      if (cols.length === 0) return 4;
      let worst = Math.max(cols[0] - 2, 6 - cols[cols.length - 1]);
      for (let i = 1; i < cols.length; i++) {
        worst = Math.max(worst, cols[i] - cols[i - 1]);
      }
      return worst;
    };

    const columnsSolid =
      story1Supported &&
      story2Supported &&
      maxGap(story1Cols) <= 2 &&
      maxGap(story2Cols) <= 2;

    const braces = userMembers.filter(
      (m) =>
        m.kind === 'brace' &&
        grounded.has(nodeKey(m.ax, m.ay)) &&
        grounded.has(nodeKey(m.bx, m.by))
    );
    const hasBracing = braces.length >= 2;

    const checklist: StageChecklistItem[] = [
      {
        id: 'decks',
        label: 'Place floor beams along both Level 1 and Level 2 decks',
        satisfied: decksComplete,
      },
      {
        id: 'columns',
        label: 'Support both stories with Columns down to the foundation',
        satisfied: columnsSolid,
      },
      {
        id: 'braces',
        label: 'Add at least 2 Diagonal Braces to prevent frame sway',
        satisfied: hasBracing,
      },
    ];

    if (!decksComplete) {
      const missing: GridPoint[] = [];
      if (!level1Complete) missing.push({ x: 4, y: 4 });
      if (!level2Complete) missing.push({ x: 4, y: 3 });
      return {
        passed: false,
        headline: 'Floor Slabs Unfinished',
        feedback: 'Complete the horizontal Beams across both dashed floor levels before dropping the live loads.',
        weakPoints: missing,
        checklist,
        efficiencyRating,
        maxStressPercent: 92,
      };
    }

    if (!columnsSolid) {
      const weak: GridPoint[] = [];
      if (!story1Supported || maxGap(story1Cols) > 2) weak.push({ x: 4, y: 4.5 });
      if (!story2Supported || maxGap(story2Cols) > 2) weak.push({ x: 4, y: 3.5 });
      return {
        passed: false,
        headline: 'Insufficient Column Support',
        feedback:
          'Heavy floor loads need steady vertical load paths! Add Columns on both stories (try the left, center, and right bays).',
        weakPoints: weak,
        checklist,
        efficiencyRating,
        maxStressPercent: 100,
      };
    }

    if (!hasBracing) {
      return {
        passed: false,
        headline: 'Frame Racked Sideways',
        feedback:
          'Unbraced rectangles lean under load! Add at least 2 Diagonal Braces inside the bays to lock the frame square.',
        weakPoints: [
          { x: 2.5, y: 4.5 },
          { x: 5.5, y: 4.5 },
        ],
        checklist,
        efficiencyRating,
        maxStressPercent: 88,
      };
    }

    const stress = Math.max(22, Math.min(54, 62 - braces.length * 5 - (story1Cols.length - 3) * 4));
    return {
      passed: true,
      headline: '2-Story Frame Held Firm',
      feedback: 'Clean gravity load path and crisp lateral bracing — both decks absorbed the test weights effortlessly!',
      weakPoints: [],
      checklist,
      efficiencyRating,
      maxStressPercent: stress,
    };
  }

  // Stage 3: Seismic Tower
  const roofComplete = hasEdge(edgeSet, 3, 2, 4, 2) && hasEdge(edgeSet, 4, 2, 5, 2);

  // Check continuous vertical column stacks from y=2 down to y=5 along x=3, 4, or 5
  const fullColumnLines = [3, 4, 5].filter(
    (x) =>
      hasEdge(edgeSet, x, 2, x, 3) &&
      hasEdge(edgeSet, x, 3, x, 4) &&
      hasEdge(edgeSet, x, 4, x, 5)
  );
  const columnsContinuous = fullColumnLines.length >= 2;

  // Check diaphragm / tie beams on intermediate floors (optional if well-braced, helpful visually)
  const tierBraces = (topY: number) =>
    userMembers.filter(
      (m) =>
        m.kind === 'brace' &&
        Math.min(m.ay, m.by) === topY &&
        Math.max(m.ay, m.by) === topY + 1 &&
        grounded.has(nodeKey(m.ax, m.ay)) &&
        grounded.has(nodeKey(m.bx, m.by))
    );

  const tier1Braces = tierBraces(4); // y: 4..5
  const tier2Braces = tierBraces(3); // y: 3..4
  const tier3Braces = tierBraces(2); // y: 2..3
  const totalBraces = tier1Braces.length + tier2Braces.length + tier3Braces.length;

  const allTiersBraced =
    tier1Braces.length >= 1 &&
    tier2Braces.length >= 1 &&
    tier3Braces.length >= 1 &&
    totalBraces >= 3;

  const checklist: StageChecklistItem[] = [
    {
      id: 'roof',
      label: 'Build the Roof Sensor Deck at the top target beams',
      satisfied: roofComplete,
    },
    {
      id: 'columns',
      label: 'Run at least 2 full vertical Column lines down to the shake-table',
      satisfied: columnsContinuous,
    },
    {
      id: 'seismic',
      label: 'Add Diagonal Braces in all 3 vertical tiers to resist shaking',
      satisfied: allTiersBraced,
    },
  ];

  if (!roofComplete) {
    return {
      passed: false,
      headline: 'Roof Platform Missing',
      feedback: 'Connect horizontal Beams across the dashed Roof Sensor Deck at the top of the tower.',
      weakPoints: [{ x: 4, y: 2 }],
      checklist,
      efficiencyRating,
      maxStressPercent: 90,
    };
  }

  if (!columnsContinuous) {
    return {
      passed: false,
      headline: 'Tower Legs Incomplete',
      feedback:
        'Connect continuous vertical Columns all the way from the Roof Deck down to the shake-table foundation on at least two sides.',
      weakPoints: [
        { x: 3, y: 3.5 },
        { x: 5, y: 3.5 },
      ],
      checklist,
      efficiencyRating,
      maxStressPercent: 98,
    };
  }

  if (!allTiersBraced) {
    const missingTier =
      tier1Braces.length === 0 ? 1 : tier2Braces.length === 0 ? 2 : 3;
    const weakY = missingTier === 1 ? 4.5 : missingTier === 2 ? 3.5 : 2.5;

    return {
      passed: false,
      headline: `Tier ${missingTier} Swayed Past Seismic Limit`,
      feedback: `Horizontal shaking whipped Tier ${missingTier}! Place at least one Diagonal Brace inside every tier (ground, middle, and top).`,
      weakTier: missingTier,
      weakPoints: [{ x: 4, y: weakY }],
      checklist,
      efficiencyRating,
      maxStressPercent: 100,
    };
  }

  const stress = Math.max(26, Math.min(60, 70 - totalBraces * 6));
  return {
    passed: true,
    headline: 'Seismic Shake Test Survived',
    feedback: 'Zero structural drift failure! Your cross-braced tower rode out the tremors cleanly.',
    weakPoints: [],
    checklist,
    efficiencyRating,
    maxStressPercent: stress,
  };
}

// Confetti particle system for joyful pass celebration
export interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  life: number;
}

const CONFETTI_COLORS = ['#FACC15', '#38BDF8', '#F97316', '#34D399', '#F8FAFC'];

export function createConfettiBurst(originX: number, originY: number, count = 72): ConfettiParticle[] {
  const particles: ConfettiParticle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const speed = 180 + Math.random() * 340;
    particles.push({
      x: originX + (Math.random() - 0.5) * 260,
      y: originY + (Math.random() - 0.5) * 40,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      size: 6 + Math.random() * 6,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 10,
      life: 1,
    });
  }
  return particles;
}

// Real-time 2D spring-damper deformation model for lively, forgiving visual physics
export interface SimNode {
  key: string;
  gx: number;
  gy: number;
  x: number;
  y: number;
  restX: number;
  restY: number;
  vx: number;
  vy: number;
  pinned: boolean;
}

export interface SimMember {
  id: string;
  aKey: string;
  bKey: string;
  restLen: number;
  kind: StructuralMember['kind'];
  locked: boolean;
  stress: number; // 0..1.5
  snapped: boolean;
}

export interface SimWorld {
  nodes: Map<string, SimNode>;
  members: SimMember[];
  elapsed: number;
  duration: number;
  truckX: number; // Logical grid X for Stage 1 truck
  weightProgress: number; // 0..1 for Stage 2 descending loads
  groundOffsetX: number; // Pixels for Stage 3 seismic shake
  seismoHistory: number[];
  evaluation: StageEvaluation;
  resolved: boolean;
  confetti: ConfettiParticle[];
}

export function createSimWorld(
  stage: StageDefinition,
  userMembers: StructuralMember[],
  evaluation: StageEvaluation,
  gridToPx: (gx: number, gy: number) => { x: number; y: number }
): SimWorld {
  const allMembers = [...stage.lockedMembers, ...userMembers];
  const anchorSet = new Set(stage.anchors.map((a) => nodeKey(a.x, a.y)));
  const nodes = new Map<string, SimNode>();

  const ensureNode = (gx: number, gy: number) => {
    const k = nodeKey(gx, gy);
    if (!nodes.has(k)) {
      const p = gridToPx(gx, gy);
      nodes.set(k, {
        key: k,
        gx,
        gy,
        x: p.x,
        y: p.y,
        restX: p.x,
        restY: p.y,
        vx: 0,
        vy: 0,
        pinned: anchorSet.has(k) || (stage.id === 1 && (gx <= 2 || gx >= 6) && gy === 3),
      });
    }
    return k;
  };

  const simMembers: SimMember[] = allMembers.map((m) => {
    const aKey = ensureNode(m.ax, m.ay);
    const bKey = ensureNode(m.bx, m.by);
    const na = nodes.get(aKey)!;
    const nb = nodes.get(bKey)!;
    const restLen = Math.hypot(nb.restX - na.restX, nb.restY - na.restY);
    return {
      id: m.id,
      aKey,
      bKey,
      restLen,
      kind: m.kind,
      locked: Boolean(m.locked),
      stress: 0,
      snapped: false,
    };
  });

  return {
    nodes,
    members: simMembers,
    elapsed: 0,
    duration: stage.id === 1 ? 3.2 : stage.id === 2 ? 2.7 : 3.4,
    truckX: 0.7,
    weightProgress: 0,
    groundOffsetX: 0,
    seismoHistory: [],
    evaluation,
    resolved: false,
    confetti: [],
  };
}

export function stepSimWorld(
  world: SimWorld,
  stage: StageDefinition,
  dt: number
): void {
  const clampedDt = Math.min(dt, 0.033);
  world.elapsed += clampedDt;
  const t = world.elapsed;
  const progress = Math.min(1, t / world.duration);
  const passed = world.evaluation.passed;

  // Stage-specific visual load drivers
  if (stage.id === 1) {
    const deckComplete = world.evaluation.checklist[0]?.satisfied ?? false;
    const targetEnd = passed ? 7.35 : deckComplete ? 4.05 : 2.15;
    const ease = progress < 0.85 ? progress / 0.85 : 1;
    world.truckX = 0.7 + (targetEnd - 0.7) * ease;
  } else if (stage.id === 2) {
    world.weightProgress = Math.min(1, t / 0.75);
  } else if (stage.id === 3) {
    const env = Math.sin(Math.min(1, progress) * Math.PI);
    const amp = 16 * env;
    world.groundOffsetX =
      (Math.sin(t * 17.5) * 0.72 + Math.sin(t * 27.3) * 0.28) * amp;
    world.seismoHistory.push(world.groundOffsetX / 18);
    if (world.seismoHistory.length > 90) {
      world.seismoHistory.shift();
    }
  }

  // Update node deformations using forgiving arcade structural dynamics
  const substeps = 6;
  const subDt = clampedDt / substeps;

  for (let s = 0; s < substeps; s++) {
    for (const node of world.nodes.values()) {
      if (node.pinned) {
        node.x = node.restX + (stage.id === 3 ? world.groundOffsetX : 0);
        node.y = node.restY;
        node.vx = 0;
        node.vy = 0;
        continue;
      }

      // Gentle elastic restoring spring toward ideal structural geometry
      const baseStiffness = passed ? 190 : 42;
      const targetX = node.restX + (stage.id === 3 ? world.groundOffsetX : 0);
      let fx = (targetX - node.x) * baseStiffness;
      let fy = (node.restY - node.y) * baseStiffness;

      // Apply stage external forces
      if (stage.id === 1) {
        // Gravity + localized truck wheel load
        const distFromTruck = Math.abs(node.gx - world.truckX);
        const wheelFactor = Math.max(0, 1 - distFromTruck / 1.35);
        const loadMag = passed ? 750 : 2850;
        fy += 95 + wheelFactor * loadMag;
      } else if (stage.id === 2) {
        // Descending floor weights
        const wp = world.weightProgress;
        const isLoadedDeck = node.gy <= 4;
        const downForce = isLoadedDeck ? wp * (passed ? 620 : 2100) : 0;
        fy += downForce;
        // Sideways racking if unbraced failure
        if (!passed && world.evaluation.checklist[2] && !world.evaluation.checklist[2].satisfied) {
          const heightFactor = 5 - node.gy;
          fx += wp * heightFactor * 1050;
        }
      } else if (stage.id === 3) {
        // Seismic inertial shear force on upper stories
        const heightFromBase = Math.max(0, 5 - node.gy);
        const wave = Math.sin(t * 17.5);
        const swayAmp = passed ? 260 : 1450;
        const weakBoost =
          !passed && world.evaluation.weakTier && node.gy <= 5 - world.evaluation.weakTier
            ? 1.75
            : 1;
        fx += -wave * heightFromBase * swayAmp * weakBoost;
        fy += passed ? 80 : 320;
      }

      // Integrate velocity with damping
      node.vx = (node.vx + fx * subDt) * Math.pow(0.06, subDt);
      node.vy = (node.vy + fy * subDt) * Math.pow(0.06, subDt);
      node.x += node.vx * subDt;
      node.y += node.vy * subDt;

      // Clamp maximum displacement so structure stays playfully readable
      const maxDx = passed ? 14 : 58;
      const maxDy = passed ? 14 : 68;
      const dx = node.x - targetX;
      const dy = node.y - node.restY;
      if (Math.abs(dx) > maxDx) node.x = targetX + Math.sign(dx) * maxDx;
      if (Math.abs(dy) > maxDy) node.y = node.restY + Math.sign(dy) * maxDy;
    }

    // Axial spring constraint between connected member endpoints
    for (const m of world.members) {
      const a = world.nodes.get(m.aKey);
      const b = world.nodes.get(m.bKey);
      if (!a || !b) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const diff = (dist - m.restLen) / dist;
      const stiffness = passed ? 0.32 : 0.14;

      if (!a.pinned && !b.pinned) {
        a.x += dx * diff * 0.5 * stiffness;
        a.y += dy * diff * 0.5 * stiffness;
        b.x -= dx * diff * 0.5 * stiffness;
        b.y -= dy * diff * 0.5 * stiffness;
      } else if (!a.pinned) {
        a.x += dx * diff * stiffness;
        a.y += dy * diff * stiffness;
      } else if (!b.pinned) {
        b.x -= dx * diff * stiffness;
        b.y -= dy * diff * stiffness;
      }

      // Compute stress color factor for visual feedback
      const strain = Math.abs(dist - m.restLen) / Math.max(1, m.restLen);
      const livePulse = passed
        ? Math.min(0.62, strain * 14 + 0.16 * Math.abs(Math.sin(t * 7 + a.gx)))
        : Math.min(1.25, strain * 24 + (t > 0.7 ? 0.48 : 0.2));
      m.stress = livePulse;
    }
  }

  // Step confetti particles if active
  for (const p of world.confetti) {
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.vy += 520 * clampedDt;
    p.vx *= 0.99;
    p.rotation += p.vRot * clampedDt;
    p.life = Math.max(0, p.life - clampedDt * 0.42);
  }
  world.confetti = world.confetti.filter((p) => p.life > 0);
}
