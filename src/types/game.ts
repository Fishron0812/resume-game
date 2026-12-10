export type MemberKind = 'beam' | 'column' | 'brace';
export type ToolType = MemberKind | 'erase';

export type GameScreen = 'title' | 'play' | 'summary';
export type SimStatus = 'idle' | 'testing' | 'passed' | 'failed';

export interface GridPoint {
  x: number;
  y: number;
}

export interface StructuralMember {
  id: string;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  kind: MemberKind;
  locked?: boolean;
}

export interface StageChecklistItem {
  id: string;
  label: string;
  satisfied: boolean;
}

export interface StageEvaluation {
  passed: boolean;
  headline: string;
  feedback: string;
  weakTier?: number; // 1, 2, or 3 for Stage 3 highlight
  weakPoints: GridPoint[];
  checklist: StageChecklistItem[];
  efficiencyRating: 'Master Builder' | 'Solid Design' | 'Code Compliant';
  maxStressPercent: number;
}

export interface StageCompletionStats {
  stageId: number;
  membersUsed: number;
  budget: number;
  efficiencyRating: 'Master Builder' | 'Solid Design' | 'Code Compliant';
  maxStressPercent: number;
}

export interface StageDefinition {
  id: 1 | 2 | 3;
  code: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  briefing: string;
  testActionLabel: string;
  unlockSectionTitle: string;
  unlockSummary: string;
  budget: number;
  anchors: GridPoint[];
  lockedMembers: StructuralMember[];
  targetBeams: Array<{ ax: number; ay: number; bx: number; by: number }>;
  hintMembers: Array<{ ax: number; ay: number; bx: number; by: number; kind: MemberKind }>;
  buildBounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
}

export interface EngineerProfileConfig {
  identity: {
    name: string;
    role: string;
    scholarship: string;
    location: string;
    avatarUrl: string;
    tagline: string;
    availability: string;
  };
  contact: {
    email: string;
    phone: string;
    phoneHref: string;
    linkedinLabel: string;
    linkedinUrl: string;
    githubLabel?: string;
    githubUrl?: string;
    portfolioLabel?: string;
    portfolioUrl?: string;
  };
  education: {
    sectionTitle: string;
    university: string;
    degree: string;
    period: string;
    cgpa: string;
    honors: string;
    previousEducation: {
      institution: string;
      location: string;
      qualifications: string;
    };
  };
  experience: {
    sectionTitle: string;
    items: Array<{
      role: string;
      organization: string;
      period: string;
      location?: string;
      highlights: string[];
    }>;
  };
  research: {
    sectionTitle: string;
    projectTitle: string;
    roleLabel: string;
    institution: string;
    period: string;
    location: string;
    summary: string;
    highlights: string[];
  };
  toolkit: {
    sectionTitle: string;
    categories: Array<{
      group: string;
      items: string[];
      secondaryLabel?: string;
      secondaryItems?: string[];
    }>;
  };
}
