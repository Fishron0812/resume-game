import React, { useEffect } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, X } from 'lucide-react';
import type {
  EngineerProfileConfig,
  StageDefinition,
  StageEvaluation,
} from '../types/game';

interface BlueprintUnlockModalProps {
  stage: StageDefinition;
  evaluation: StageEvaluation;
  profile: EngineerProfileConfig;
  membersUsed: number;
  isFinalStage: boolean;
  onClose: () => void;
  onContinue: () => void;
  onReplayStage: () => void;
}

export const BlueprintUnlockModal: React.FC<BlueprintUnlockModalProps> = ({
  stage,
  evaluation,
  profile,
  membersUsed,
  isFinalStage,
  onClose,
  onContinue,
  onReplayStage,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040F1F]/80 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-modal-title"
    >
      <div className="vellum-grid relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-[#0B2545] text-[#0B2545] shadow-[0_12px_0_#051122]">
        {/* Blueprint Top Header Band */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b-2 border-[#0B2545] bg-[#0B2545] px-4 py-3.5 text-[#F8FAFC] sm:px-6 sm:py-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-[#FACC15] shrink-0" />
            <div className="min-w-0">
              <p className="font-mono text-xs text-[#38BDF8]">
                {stage.code} Complete · Resume Section {stage.id} of 3
              </p>
              <h2
                id="unlock-modal-title"
                className="text-lg font-extrabold tracking-tight text-white sm:text-2xl"
              >
                Blueprint Unlocked: {stage.unlockSectionTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="animate-stamp border-2 border-[#FACC15] px-2.5 py-1 font-mono text-[11px] font-bold text-[#FACC15] sm:px-3 sm:text-xs">
              APPROVED
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close unlocked blueprint card"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#38BDF8]/40 bg-[#0F2E54] text-[#BAE6FD] hover:border-[#FACC15] hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Structural Performance Summary Strip */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-1.5 border-b border-[#0B2545]/15 bg-[#E8F2FC]/80 px-4 py-2.5 text-xs text-[#1E3A5F] sm:px-6 sm:py-3">
          <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
            <span className="font-bold text-[#0B2545]">{evaluation.efficiencyRating}</span>
            <span aria-hidden="true">·</span>
            <span>
              Parts Used: {membersUsed}/{stage.budget}
            </span>
            <span aria-hidden="true">·</span>
            <span>Peak Stress: {evaluation.maxStressPercent}%</span>
          </div>
          <span className="font-medium text-[#0F4C81]">{stage.title}</span>
        </div>

        {/* Revealed Resume Content Section */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          {stage.id === 1 && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#0F4C81]">
                  {profile.education.sectionTitle}
                </p>
                <h3 className="mt-1 text-xl font-extrabold text-[#0B2545] sm:text-2xl">
                  {profile.education.university}
                </h3>
                <p className="mt-1 text-base font-semibold text-[#1E3A5F]">
                  {profile.education.degree}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-xs text-[#475569] tabular-nums">
                  <span>{profile.education.period}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-bold text-[#0B2545]">CGPA: {profile.education.cgpa}</span>
                  <span aria-hidden="true">·</span>
                  <span className="rounded bg-[#0B2545] px-2 py-0.5 font-semibold text-[#FACC15]">
                    {profile.education.honors}
                  </span>
                </div>
              </div>

              <div className="border-t border-[#0B2545]/12 pt-4">
                <p className="text-xs font-semibold text-[#0F4C81]">Previous Education</p>
                <p className="mt-1 text-sm font-bold text-[#0B2545]">
                  {profile.education.previousEducation.institution},{' '}
                  {profile.education.previousEducation.location}
                </p>
                <p className="mt-0.5 text-sm text-[#334155]">
                  {profile.education.previousEducation.qualifications}
                </p>
              </div>
            </div>
          )}

          {stage.id === 2 && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#0F4C81]">
                  {profile.experience.sectionTitle}
                </p>
                <h3 className="mt-1 text-xl font-extrabold text-[#0B2545]">
                  Industry Internships & Field Experience
                </h3>
              </div>

              <div className="divide-y divide-[#0B2545]/12">
                {profile.experience.items.map((item) => (
                  <div
                    key={`${item.organization}-${item.role}-${item.period}`}
                    className="py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="text-base font-bold text-[#0B2545]">{item.role}</h4>
                      <span className="font-mono text-xs font-semibold text-[#475569] tabular-nums">
                        {item.period}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#0F4C81]">
                      {item.organization}
                      {item.location ? ` · ${item.location}` : ''}
                    </p>
                    {item.highlights.length > 0 && (
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm leading-relaxed text-[#334155]">
                        {item.highlights.map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {stage.id === 3 && (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold text-[#0F4C81]">
                    {profile.research.sectionTitle}
                  </p>
                  <span className="rounded bg-[#0B2545] px-2 py-0.5 font-mono text-[11px] font-bold text-[#38BDF8]">
                    {profile.research.roleLabel}
                  </span>
                </div>
                <h3 className="mt-1.5 text-xl font-extrabold text-[#0B2545]">
                  {profile.research.projectTitle}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-xs text-[#475569] tabular-nums">
                  <span className="font-semibold text-[#0F4C81]">
                    {profile.research.institution}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{profile.research.period}</span>
                  <span aria-hidden="true">·</span>
                  <span>{profile.research.location}</span>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#334155]">{profile.research.summary}</p>

              <div className="rounded-lg border border-[#0B2545]/15 bg-white/80 p-4">
                <p className="text-xs font-bold text-[#0F4C81]">Research Scope & Methodology</p>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-[#1E293B]">
                  {profile.research.highlights.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </div>

              <p className="text-xs font-medium text-[#475569]">
                Continue to the Full Resume Blueprint to view Aaron&apos;s{' '}
                <span className="font-bold text-[#0B2545]">{profile.toolkit.sectionTitle}</span>{' '}
                summary card and direct contact header.
              </p>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t-2 border-[#0B2545]/15 bg-[#EFF6FF] px-4 py-3.5 sm:px-6 sm:py-4">
          <button
            type="button"
            onClick={onReplayStage}
            className="arcade-btn inline-flex min-h-[42px] items-center gap-2 rounded-lg border-2 border-[#0B2545] bg-white px-4 py-2 text-sm font-bold text-[#0B2545] shadow-[0_3px_0_#0B2545] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Keep Tinkering
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="arcade-btn inline-flex min-h-[42px] items-center gap-2 rounded-lg border-2 border-[#0B2545] bg-[#FACC15] px-5 py-2 text-sm font-extrabold text-[#0B2545] shadow-[0_4px_0_#0B2545] hover:bg-[#FDE047] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFinalStage ? 'View Full Resume Blueprint' : 'Next Stage'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
