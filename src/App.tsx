import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eraser,
  Lightbulb,
  Play,
  RotateCcw,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BlueprintCanvas } from './components/BlueprintCanvas';
import { BlueprintUnlockModal } from './components/BlueprintUnlockModal';
import { MasterResumeSummary } from './components/MasterResumeSummary';
import { TitleScreen } from './components/TitleScreen';
import { RESUME_CONFIG } from './data/resumeConfig';
import { STAGES, createMember } from './data/stages';
import { evaluateStage } from './engine/physics';
import type {
  GameScreen,
  SimStatus,
  StageCompletionStats,
  StageEvaluation,
  StructuralMember,
  ToolType,
} from './types/game';
import { soundFX } from './utils/sound';

const STORAGE_KEY = 'structurize_blueprint_progress_v1';

interface SavedProgress {
  unlockedStages: number[];
  stageStats: Record<number, StageCompletionStats>;
}

function loadSavedProgress(): SavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { unlockedStages: [], stageStats: {} };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      unlockedStages: Array.isArray(parsed.unlockedStages) ? parsed.unlockedStages : [],
      stageStats: parsed.stageStats && typeof parsed.stageStats === 'object' ? parsed.stageStats : {},
    };
  } catch {
    return { unlockedStages: [], stageStats: {} };
  }
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('title');
  const [currentStageId, setCurrentStageId] = useState<1 | 2 | 3>(1);
  const [activeTool, setActiveTool] = useState<ToolType>('beam');
  const [membersByStage, setMembersByStage] = useState<Record<number, StructuralMember[]>>({
    1: [],
    2: [],
    3: [],
  });
  const [historyByStage, setHistoryByStage] = useState<Record<number, StructuralMember[][]>>({
    1: [],
    2: [],
    3: [],
  });
  const [simStatus, setSimStatus] = useState<SimStatus>('idle');
  const [evaluation, setEvaluation] = useState<StageEvaluation | null>(null);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [muted, setMuted] = useState(false);

  const [unlockedStages, setUnlockedStages] = useState<number[]>(
    () => loadSavedProgress().unlockedStages
  );
  const [stageStats, setStageStats] = useState<Record<number, StageCompletionStats>>(
    () => loadSavedProgress().stageStats
  );

  const membersByStageRef = useRef(membersByStage);
  membersByStageRef.current = membersByStage;
  const unlockModalTimerRef = useRef<number | null>(null);

  const clearUnlockModalTimer = useCallback(() => {
    if (unlockModalTimerRef.current !== null) {
      window.clearTimeout(unlockModalTimerRef.current);
      unlockModalTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearUnlockModalTimer, [clearUnlockModalTimer]);

  // Sync progress to localStorage
  useEffect(() => {
    try {
      const payload: SavedProgress = { unlockedStages, stageStats };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [unlockedStages, stageStats]);

  const currentStage = useMemo(
    () => STAGES.find((s) => s.id === currentStageId) ?? STAGES[0],
    [currentStageId]
  );

  const currentMembers = membersByStage[currentStageId] ?? [];

  // Live preview checklist while building
  const liveEvaluation = useMemo(
    () => evaluateStage(currentStage, currentMembers),
    [currentStage, currentMembers]
  );

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFX.setMuted(next);
    if (!next) soundFX.playClick();
  };

  const selectStage = useCallback(
    (stageId: 1 | 2 | 3) => {
      clearUnlockModalTimer();
      soundFX.playClick();
      setCurrentStageId(stageId);
      setScreen('play');
      setSimStatus('idle');
      setEvaluation(null);
      setShowUnlockModal(false);
      setShowHint(false);
      setActiveTool('beam');
    },
    [clearUnlockModalTimer]
  );

  const handlePlaceMember = useCallback(
    (member: StructuralMember) => {
      if (simStatus !== 'idle') return;
      const list = membersByStageRef.current[currentStageId] ?? [];
      if (list.some((m) => m.id === member.id)) return;
      if (list.length >= currentStage.budget) {
        soundFX.playErase();
        return;
      }
      const nextList = [...list, member];
      membersByStageRef.current = {
        ...membersByStageRef.current,
        [currentStageId]: nextList,
      };
      setHistoryByStage((h) => ({
        ...h,
        [currentStageId]: [...(h[currentStageId] ?? []).slice(-19), list],
      }));
      setMembersByStage((prev) => ({
        ...prev,
        [currentStageId]: nextList,
      }));
      soundFX.playPlace(member.kind);
    },
    [currentStageId, currentStage.budget, simStatus]
  );

  const handleRemoveMember = useCallback(
    (id: string) => {
      if (simStatus !== 'idle') return;
      const list = membersByStageRef.current[currentStageId] ?? [];
      if (!list.some((m) => m.id === id)) return;
      const nextList = list.filter((m) => m.id !== id);
      membersByStageRef.current = {
        ...membersByStageRef.current,
        [currentStageId]: nextList,
      };
      setHistoryByStage((h) => ({
        ...h,
        [currentStageId]: [...(h[currentStageId] ?? []).slice(-19), list],
      }));
      setMembersByStage((prev) => ({
        ...prev,
        [currentStageId]: nextList,
      }));
      soundFX.playErase();
    },
    [currentStageId, simStatus]
  );

  const handleUndo = useCallback(() => {
    if (simStatus !== 'idle') return;
    const stack = historyByStage[currentStageId] ?? [];
    if (stack.length === 0) return;
    const previous = stack[stack.length - 1];
    soundFX.playClick();
    setHistoryByStage((h) => ({
      ...h,
      [currentStageId]: stack.slice(0, -1),
    }));
    setMembersByStage((prev) => ({
      ...prev,
      [currentStageId]: previous,
    }));
  }, [currentStageId, historyByStage, simStatus]);

  const handleClearStage = useCallback(() => {
    if (simStatus !== 'idle') return;
    if (currentMembers.length === 0) return;
    soundFX.playErase();
    setHistoryByStage((h) => ({
      ...h,
      [currentStageId]: [...(h[currentStageId] ?? []).slice(-19), currentMembers],
    }));
    setMembersByStage((prev) => ({
      ...prev,
      [currentStageId]: [],
    }));
  }, [currentStageId, currentMembers, simStatus]);

  const handleApplyHintBlueprint = useCallback(() => {
    if (simStatus !== 'idle') return;
    soundFX.playTestStart();
    setHistoryByStage((h) => ({
      ...h,
      [currentStageId]: [...(h[currentStageId] ?? []).slice(-19), currentMembers],
    }));
    const filled = currentStage.hintMembers.map((hm) =>
      createMember(hm.ax, hm.ay, hm.bx, hm.by, hm.kind)
    );
    setMembersByStage((prev) => ({
      ...prev,
      [currentStageId]: filled,
    }));
  }, [currentStageId, currentMembers, currentStage.hintMembers, simStatus]);

  const handleRunLoadTest = useCallback(() => {
    if (simStatus === 'testing') return;
    const result = evaluateStage(currentStage, currentMembers);
    setEvaluation(result);
    setSimStatus('testing');
    setShowUnlockModal(false);
    soundFX.playTestStart();
  }, [currentStage, currentMembers, simStatus]);

  const handleResetTest = useCallback(() => {
    clearUnlockModalTimer();
    soundFX.playClick();
    setSimStatus('idle');
    setEvaluation(null);
    setShowUnlockModal(false);
  }, [clearUnlockModalTimer]);

  const handleSimComplete = useCallback(
    (result: StageEvaluation) => {
      if (result.passed) {
        soundFX.playPass();
        setSimStatus('passed');
        setUnlockedStages((prev) =>
          prev.includes(currentStageId) ? prev : [...prev, currentStageId].sort((a, b) => a - b)
        );
        setStageStats((prev) => ({
          ...prev,
          [currentStageId]: {
            stageId: currentStageId,
            membersUsed: currentMembers.length,
            budget: currentStage.budget,
            efficiencyRating: result.efficiencyRating,
            maxStressPercent: result.maxStressPercent,
          },
        }));
        clearUnlockModalTimer();
        unlockModalTimerRef.current = window.setTimeout(() => {
          unlockModalTimerRef.current = null;
          setShowUnlockModal(true);
        }, 700);
      } else {
        soundFX.playFail();
        setSimStatus('failed');
      }
    },
    [clearUnlockModalTimer, currentStageId, currentMembers.length, currentStage.budget]
  );

  const handleContinueFromModal = useCallback(() => {
    clearUnlockModalTimer();
    soundFX.playClick();
    setShowUnlockModal(false);
    if (currentStageId < 3) {
      const nextId = (currentStageId + 1) as 1 | 2 | 3;
      setCurrentStageId(nextId);
      setSimStatus('idle');
      setEvaluation(null);
      setShowHint(false);
      setActiveTool('beam');
    } else {
      setSimStatus('idle');
      setScreen('summary');
    }
  }, [clearUnlockModalTimer, currentStageId]);

  const handlePlayAgain = useCallback(() => {
    clearUnlockModalTimer();
    soundFX.playClick();
    setMembersByStage({ 1: [], 2: [], 3: [] });
    setHistoryByStage({ 1: [], 2: [], 3: [] });
    setUnlockedStages([]);
    setStageStats({});
    setCurrentStageId(1);
    setSimStatus('idle');
    setEvaluation(null);
    setShowUnlockModal(false);
    setShowHint(false);
    setActiveTool('beam');
    setScreen('play');
  }, [clearUnlockModalTimer]);

  const handleUnlockAllPreview = useCallback(() => {
    soundFX.playPass();
    setUnlockedStages([1, 2, 3]);
  }, []);

  // Keyboard shortcuts during play (1-4 tools, Ctrl/Cmd+Z undo, Enter to test)
  useEffect(() => {
    if (screen !== 'play' || showUnlockModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '1') setActiveTool('beam');
      else if (e.key === '2') setActiveTool('column');
      else if (e.key === '3') setActiveTool('brace');
      else if (e.key === '4') setActiveTool('erase');
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Enter' && simStatus === 'idle') {
        handleRunLoadTest();
      } else if (e.key === 'Escape' && simStatus !== 'idle') {
        handleResetTest();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, showUnlockModal, simStatus, handleUndo, handleRunLoadTest, handleResetTest]);

  const tools: Array<{
    id: ToolType;
    label: string;
    shortcut: string;
    swatchClass: string;
  }> = [
    { id: 'beam', label: 'Beam', shortcut: '1', swatchClass: 'bg-[#FACC15]' },
    { id: 'column', label: 'Column', shortcut: '2', swatchClass: 'bg-[#38BDF8]' },
    { id: 'brace', label: 'Brace', shortcut: '3', swatchClass: 'bg-[#FB923C]' },
    { id: 'erase', label: 'Erase', shortcut: '4', swatchClass: 'bg-[#94A3B8]' },
  ];

  const budgetFull = currentMembers.length >= currentStage.budget;

  return (
    <div className="blueprint-surface min-h-screen flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print border-b-2 border-[#38BDF8]/25 bg-[#081C36]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:gap-6 sm:px-6 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              clearUnlockModalTimer();
              soundFX.playClick();
              setSimStatus('idle');
              setScreen('title');
            }}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white hover:text-[#FACC15] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="xl:hidden">Structurize</span>
            <span className="hidden xl:inline">Structurize: Engineer&apos;s Blueprint</span>
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Stages and dossier"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#CBD5E1]"
          >
            {STAGES.map((st) => {
              const isCurrent = screen === 'play' && currentStageId === st.id;
              const isDone = unlockedStages.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => selectStage(st.id)}
                  className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCurrent
                      ? 'text-[#FACC15] underline decoration-2 underline-offset-8 font-bold'
                      : 'hover:text-white'
                  }`}
                >
                  Stage {st.id}
                  {isDone ? ' ✓' : ''}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                clearUnlockModalTimer();
                soundFX.playClick();
                setSimStatus('idle');
                setScreen('summary');
              }}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                screen === 'summary'
                  ? 'text-[#FACC15] underline decoration-2 underline-offset-8 font-bold'
                  : 'hover:text-white'
              }`}
            >
              Resume Dossier
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {screen === 'summary' ? (
              <button
                type="button"
                onClick={() => selectStage(currentStageId)}
                className="arcade-btn rounded-lg border-2 border-[#071529] bg-[#FACC15] px-4 py-2 text-xs font-extrabold text-[#0B2545] shadow-[0_3px_0_#051122] hover:bg-[#FDE047] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Back to Builder
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  clearUnlockModalTimer();
                  soundFX.playClick();
                  setSimStatus('idle');
                  setScreen('summary');
                }}
                className="arcade-btn rounded-lg border-2 border-[#38BDF8]/50 bg-[#0F2E54] px-3 py-2 text-xs font-bold text-white shadow-[0_3px_0_#051122] hover:border-[#38BDF8] hover:bg-[#163B6B] sm:px-4 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Blueprint Resume ({unlockedStages.length}/3)
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1">
        {screen === 'title' && (
          <TitleScreen
            profile={RESUME_CONFIG}
            unlockedStages={unlockedStages}
            onStartStage={selectStage}
            onOpenSummary={() => {
              clearUnlockModalTimer();
              soundFX.playClick();
              setScreen('summary');
            }}
          />
        )}

        {screen === 'play' && (
          <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:py-6">
            {/* Mobile stage switcher row */}
            <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1 md:hidden">
              {STAGES.map((st) => {
                const isCurrent = currentStageId === st.id;
                const isDone = unlockedStages.includes(st.id);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => selectStage(st.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      isCurrent
                        ? 'border-[#FACC15] bg-[#FACC15] text-[#0B2545]'
                        : 'border-[#38BDF8]/30 bg-[#0F2E54] text-[#CBD5E1]'
                    }`}
                  >
                    Stage {st.id}: {st.shortTitle}
                    {isDone ? ' ✓' : ''}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Main Drafting Canvas + Controls */}
              <section className="flex flex-col gap-4 lg:col-span-8 xl:col-span-9">
                {/* Stage Title & Budget Strip */}
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#38BDF8]">
                      <span>{currentStage.code}</span>
                      <span aria-hidden="true">·</span>
                      <span>Unlocks {currentStage.unlockSectionTitle}</span>
                    </div>
                    <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      {currentStage.title}
                    </h1>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right font-mono tabular-nums">
                      <span className="block text-[11px] text-[#94A3B8]">Steel Parts</span>
                      <span
                        className={`text-sm font-bold ${
                          budgetFull ? 'text-[#FB923C]' : 'text-[#FACC15]'
                        }`}
                      >
                        {currentMembers.length} / {currentStage.budget}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                      className="arcade-btn flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#38BDF8]/35 bg-[#0F2E54] text-[#BAE6FD] shadow-[0_3px_0_#051122] hover:border-[#38BDF8] hover:text-white cursor-pointer"
                    >
                      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* 2D Interactive Blueprint Grid Canvas */}
                <BlueprintCanvas
                  stage={currentStage}
                  members={currentMembers}
                  activeTool={activeTool}
                  simStatus={simStatus}
                  evaluation={evaluation}
                  showHint={showHint}
                  onPlaceMember={handlePlaceMember}
                  onRemoveMember={handleRemoveMember}
                  onSimComplete={handleSimComplete}
                />

                {/* Bottom Builder Toolbar & Primary Run Load Test Button */}
                <div className="flex flex-col gap-3 rounded-xl border-2 border-[#38BDF8]/30 bg-[#0F2E54] p-3.5 shadow-[0_6px_0_#051122] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  {/* Structural Tool Palette */}
                  <div
                    className="grid w-full grid-cols-4 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2"
                    role="toolbar"
                    aria-label="Structural tools"
                  >
                    {tools.map((tool) => {
                      const active = activeTool === tool.id;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          disabled={simStatus !== 'idle'}
                          onClick={() => {
                            soundFX.playClick();
                            setActiveTool(tool.id);
                          }}
                          className={`arcade-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border-2 px-2 py-2 text-xs font-bold sm:gap-2 sm:px-3.5 sm:text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'border-[#071529] bg-white text-[#0B2545] shadow-[0_3px_0_#051122]'
                              : 'border-[#38BDF8]/30 bg-[#0B2545] text-[#E2E8F0] hover:border-[#38BDF8]'
                          }`}
                        >
                          {tool.id === 'erase' ? (
                            <Eraser className="h-4 w-4 text-[#FB923C] shrink-0" />
                          ) : (
                            <span
                              className={`inline-block h-3 w-3 rounded-xs border border-[#071529] shrink-0 ${tool.swatchClass}`}
                            />
                          )}
                          <span>{tool.label}</span>
                          <span
                            className={`hidden sm:inline font-mono text-[11px] ${
                              active ? 'text-[#64748B]' : 'text-[#64748B]'
                            }`}
                          >
                            {tool.shortcut}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Utility Actions & Run Load Test CTA */}
                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    <button
                      type="button"
                      disabled={
                        simStatus !== 'idle' || (historyByStage[currentStageId]?.length ?? 0) === 0
                      }
                      onClick={handleUndo}
                      title="Undo"
                      className="arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border-2 border-[#38BDF8]/30 bg-[#0B2545] px-3 py-2 text-xs font-bold text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Undo2 className="h-4 w-4" />
                      <span className="hidden sm:inline">Undo</span>
                    </button>

                    <button
                      type="button"
                      disabled={simStatus !== 'idle' || currentMembers.length === 0}
                      onClick={handleClearStage}
                      title="Clear blueprint"
                      className="arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border-2 border-[#38BDF8]/30 bg-[#0B2545] px-3 py-2 text-xs font-bold text-[#CBD5E1] hover:border-[#FB923C] hover:text-[#FB923C] disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="hidden sm:inline">Clear</span>
                    </button>

                    <button
                      type="button"
                      disabled={simStatus !== 'idle'}
                      onClick={() => {
                        soundFX.playClick();
                        setShowHint((h) => !h);
                      }}
                      className={`arcade-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border-2 px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                        showHint
                          ? 'border-[#38BDF8] bg-[#164E63] text-[#E0F2FE]'
                          : 'border-[#38BDF8]/30 bg-[#0B2545] text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white'
                      }`}
                    >
                      <Lightbulb className="h-4 w-4 text-[#FACC15]" />
                      <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
                    </button>

                    {simStatus === 'idle' && (
                      <button
                        type="button"
                        onClick={handleRunLoadTest}
                        className="arcade-btn inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-lg border-2 border-[#071529] bg-[#FACC15] px-4 py-2 text-sm font-extrabold text-[#0B2545] shadow-[0_4px_0_#051122] hover:bg-[#FDE047] sm:flex-initial sm:px-5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        {currentStage.testActionLabel}
                      </button>
                    )}

                    {simStatus === 'testing' && (
                      <button
                        type="button"
                        disabled
                        className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-lg border-2 border-[#071529] bg-[#FB923C] px-4 py-2 text-sm font-extrabold text-[#0B2545] sm:flex-initial sm:px-5 whitespace-nowrap shrink-0"
                      >
                        Testing Load...
                      </button>
                    )}

                    {simStatus === 'failed' && (
                      <button
                        type="button"
                        onClick={handleResetTest}
                        className="arcade-btn inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-lg border-2 border-[#071529] bg-[#FB923C] px-4 py-2 text-sm font-extrabold text-[#0B2545] shadow-[0_4px_0_#051122] hover:bg-[#FDBA74] sm:flex-initial sm:px-5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Reset & Edit
                      </button>
                    )}

                    {simStatus === 'passed' && (
                      <button
                        type="button"
                        onClick={() => setShowUnlockModal(true)}
                        className="arcade-btn inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-lg border-2 border-[#071529] bg-[#34D399] px-4 py-2 text-sm font-extrabold text-[#0B2545] shadow-[0_4px_0_#051122] hover:bg-[#6EE7B7] sm:flex-initial sm:px-5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        View Unlocked Card
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* Right Briefing & Live Structural Feedback Sidebar */}
              <aside className="flex flex-col gap-5 lg:col-span-4 xl:col-span-3">
                {/* Mission Brief & Live Checklist */}
                <div className="rounded-xl border-2 border-[#38BDF8]/30 bg-[#0F2E54] p-5 shadow-[0_6px_0_#051122]">
                  <p className="font-mono text-xs font-bold text-[#38BDF8]">Engineering Brief</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#E2E8F0]">
                    {currentStage.briefing}
                  </p>

                  {/* Live Checkpoints */}
                  <div className="mt-5 border-t border-[#38BDF8]/20 pt-4">
                    <p className="text-xs font-semibold text-[#94A3B8]">Structural Checklist</p>
                    <ul className="mt-3 space-y-2.5">
                      {liveEvaluation.checklist.map((item) => (
                        <li key={item.id} className="flex items-start gap-2.5 text-sm">
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 transition-colors ${
                              item.satisfied ? 'text-[#34D399]' : 'text-[#475569]'
                            }`}
                          />
                          <span
                            className={
                              item.satisfied ? 'text-white font-medium' : 'text-[#94A3B8]'
                            }
                          >
                            {item.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Quick Auto-Fill helper when Hint is toggled on */}
                  {showHint && simStatus === 'idle' && (
                    <div className="mt-4 border-t border-[#38BDF8]/20 pt-4">
                      <p className="text-xs text-[#BAE6FD]">
                        Trace the dashed ghost guide on the grid, or load the reference design:
                      </p>
                      <button
                        type="button"
                        onClick={handleApplyHintBlueprint}
                        className="arcade-btn mt-2.5 w-full rounded-lg border-2 border-[#38BDF8]/50 bg-[#0B2545] px-3 py-2 text-xs font-bold text-[#38BDF8] hover:border-[#38BDF8] hover:text-white cursor-pointer"
                      >
                        Load Reference Blueprint
                      </button>
                    </div>
                  )}
                </div>

                {/* Dynamic Load Test Feedback Card */}
                {simStatus === 'failed' && evaluation && (
                  <div
                    role="alert"
                    className="rounded-xl border-2 border-[#FB923C] bg-[#2D1A12] p-5 shadow-[0_6px_0_#051122]"
                  >
                    <div className="flex items-center gap-2 text-[#FB923C]">
                      <AlertTriangle className="h-5 w-5 shrink-0" />
                      <h2 className="text-base font-extrabold text-white">{evaluation.headline}</h2>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#FED7AA]">
                      {evaluation.feedback}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleResetTest}
                        className="arcade-btn flex-1 rounded-lg border-2 border-[#071529] bg-[#FACC15] px-3.5 py-2 text-xs font-extrabold text-[#0B2545] shadow-[0_3px_0_#051122] hover:bg-[#FDE047] whitespace-nowrap cursor-pointer"
                      >
                        Edit Structure
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleResetTest();
                          setShowHint(true);
                        }}
                        className="arcade-btn rounded-lg border-2 border-[#FB923C]/50 bg-[#0B2545] px-3 py-2 text-xs font-bold text-[#FED7AA] hover:border-[#FB923C] whitespace-nowrap cursor-pointer"
                      >
                        Show Hint
                      </button>
                    </div>
                  </div>
                )}

                {simStatus === 'passed' && evaluation && (
                  <div className="rounded-xl border-2 border-[#34D399] bg-[#0B322C] p-5 shadow-[0_6px_0_#051122]">
                    <div className="flex items-center gap-2 text-[#34D399]">
                      <CheckCircle2 className="h-5 w-5 shrink-0" />
                      <h2 className="text-base font-extrabold text-white">{evaluation.headline}</h2>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#D1FAE5]">
                      {evaluation.feedback}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowUnlockModal(true)}
                      className="arcade-btn mt-4 w-full rounded-lg border-2 border-[#071529] bg-[#FACC15] px-4 py-2 text-xs font-extrabold text-[#0B2545] shadow-[0_3px_0_#051122] hover:bg-[#FDE047] cursor-pointer"
                    >
                      Open Unlocked Resume Card
                    </button>
                  </div>
                )}

                {/* Resume Unlock Reward Preview */}
                <div className="rounded-xl border border-[#38BDF8]/25 bg-[#0B2545]/90 p-5">
                  <p className="font-mono text-xs text-[#94A3B8]">
                    Blueprint Reward · Stage {currentStage.id} of 3
                  </p>
                  <p className="mt-1 text-base font-bold text-white">
                    {currentStage.unlockSectionTitle}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                    {currentStage.unlockSummary}
                  </p>
                </div>
              </aside>
            </div>
          </main>
        )}

        {screen === 'summary' && (
          <MasterResumeSummary
            profile={RESUME_CONFIG}
            unlockedStages={unlockedStages}
            stageStats={stageStats}
            onPlayStage={selectStage}
            onPlayAgain={handlePlayAgain}
            onUnlockAllPreview={handleUnlockAllPreview}
          />
        )}
      </div>

      {/* Playful Blueprint Unlocked Resume Reveal Modal */}
      {showUnlockModal && evaluation && (
        <BlueprintUnlockModal
          stage={currentStage}
          evaluation={evaluation}
          profile={RESUME_CONFIG}
          membersUsed={currentMembers.length}
          isFinalStage={currentStageId === 3}
          onClose={() => setShowUnlockModal(false)}
          onContinue={handleContinueFromModal}
          onReplayStage={handleResetTest}
        />
      )}
    </div>
  );
}
