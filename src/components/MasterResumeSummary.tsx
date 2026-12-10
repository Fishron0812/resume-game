import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  HardHat,
  Lock,
  Mail,
  Phone,
  Printer,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import { STAGES } from '../data/stages';
import type {
  EngineerProfileConfig,
  StageCompletionStats,
} from '../types/game';

interface MasterResumeSummaryProps {
  profile: EngineerProfileConfig;
  unlockedStages: number[];
  stageStats: Record<number, StageCompletionStats>;
  onPlayStage: (stageId: 1 | 2 | 3) => void;
  onPlayAgain: () => void;
  onUnlockAllPreview: () => void;
}

export const MasterResumeSummary: React.FC<MasterResumeSummaryProps> = ({
  profile,
  unlockedStages,
  stageStats,
  onPlayStage,
  onPlayAgain,
  onUnlockAllPreview,
}) => {
  const [imgError, setImgError] = useState(false);
  const allUnlocked = unlockedStages.length === STAGES.length;
  const isUnlocked = (id: number) => unlockedStages.includes(id);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      {/* Top Action Bar */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-[#38BDF8]">
            Master Engineer Dossier · {unlockedStages.length} of 3 Blueprints Unlocked
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {allUnlocked ? 'Complete Blueprint Resume' : 'Interactive Resume Progress'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!allUnlocked && (
            <button
              type="button"
              onClick={onUnlockAllPreview}
              className="arcade-btn rounded-lg border-2 border-[#38BDF8]/60 bg-[#0F2E54] px-4 py-2 text-sm font-bold text-[#BAE6FD] shadow-[0_3px_0_#051122] hover:bg-[#163B6B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reveal All Sections
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="arcade-btn inline-flex items-center gap-2 rounded-lg border-2 border-[#071529] bg-white px-4 py-2 text-sm font-bold text-[#0B2545] shadow-[0_3px_0_#051122] hover:bg-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print Summary
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="arcade-btn inline-flex items-center gap-2 rounded-lg border-2 border-[#071529] bg-[#FACC15] px-5 py-2 text-sm font-extrabold text-[#0B2545] shadow-[0_3px_0_#051122] hover:bg-[#FDE047] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      </div>

      {/* Master Blueprint Vellum Sheet */}
      <article className="vellum-grid overflow-hidden rounded-2xl border-2 border-[#0B2545] text-[#0B2545] shadow-[0_10px_0_#051122]">
        {/* Profile Header Banner */}
        <div className="border-b-2 border-[#0B2545] bg-[#0B2545] px-5 py-6 text-white sm:px-8 sm:py-7">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-[#FACC15] bg-[#133C6D] sm:h-24 sm:w-24">
                {!imgError && profile.identity.avatarUrl ? (
                  <img
                    src={profile.identity.avatarUrl}
                    alt={`${profile.identity.name} civil engineer portrait`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#133C6D] text-[#FACC15]">
                    <HardHat className="h-10 w-10" />
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {profile.identity.name}
                </h2>
                <p className="mt-1 text-sm font-semibold text-[#FACC15] sm:text-base">
                  {profile.identity.role}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#BAE6FD]">
                  <span className="font-semibold text-white">{profile.identity.scholarship}</span>
                  <span aria-hidden="true">·</span>
                  <span>{profile.identity.location}</span>
                </div>
              </div>
            </div>

            {allUnlocked && (
              <div className="animate-stamp self-start border-2 border-[#34D399] px-3.5 py-1.5 font-mono text-xs font-bold text-[#34D399] sm:self-center shrink-0">
                ALL 3 TESTS PASSED
              </div>
            )}
          </div>

          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#E2E8F0]">
            {profile.identity.tagline}
          </p>

          {/* Direct Profile Contact Header Strip */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#38BDF8]/25 pt-4 text-xs font-medium text-[#BAE6FD] sm:text-sm">
            <a
              href={`mailto:${profile.contact.email}`}
              className="inline-flex items-center gap-1.5 text-white hover:text-[#FACC15] transition-colors"
            >
              <Mail className="h-4 w-4 text-[#38BDF8] shrink-0" />
              <span>{profile.contact.email}</span>
            </a>
            <a
              href={profile.contact.phoneHref}
              className="inline-flex items-center gap-1.5 text-white hover:text-[#FACC15] transition-colors"
            >
              <Phone className="h-4 w-4 text-[#38BDF8] shrink-0" />
              <span>{profile.contact.phone}</span>
            </a>
            <a
              href={profile.contact.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-white hover:text-[#FACC15] transition-colors break-all sm:break-normal"
            >
              <span>{profile.contact.linkedinLabel}</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
            </a>
          </div>
        </div>

        {/* Stage Challenge Record Strip (Playable Quick-Jump) */}
        <div className="no-print grid grid-cols-1 divide-y divide-[#0B2545]/12 border-b border-[#0B2545]/15 bg-[#E8F2FC]/85 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {STAGES.map((st) => {
            const passed = isUnlocked(st.id);
            const stat = stageStats[st.id];
            return (
              <div key={st.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#0F4C81]">
                    {passed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#059669] shrink-0" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
                    )}
                    <span>
                      Stage {st.id} · {st.shortTitle}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-xs text-[#475569] tabular-nums">
                    {stat
                      ? `${stat.efficiencyRating} · ${stat.membersUsed}/${stat.budget} parts`
                      : passed
                        ? 'Section unlocked'
                        : 'Not completed yet'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onPlayStage(st.id)}
                  className="text-xs font-bold text-[#0B2545] underline decoration-[#0B2545]/40 underline-offset-4 hover:text-[#0F4C81] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {passed ? 'Replay' : 'Build'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Main Resume Body Grid */}
        <div className="grid grid-cols-1 gap-8 p-5 sm:p-8 lg:grid-cols-12">
          {/* Left Column: Academic Foundation & Infrastructure/Fieldwork (7 cols) */}
          <div className="space-y-8 lg:col-span-7">
            {/* Stage 1 Section: Academic Foundation */}
            <section>
              <div className="flex items-baseline justify-between gap-2 border-b border-[#0B2545]/20 pb-2">
                <h3 className="text-lg font-extrabold text-[#0B2545]">
                  01. {profile.education.sectionTitle}
                </h3>
                <span className="font-mono text-xs text-[#64748B]">Stage 1 Blueprint</span>
              </div>

              {isUnlocked(1) ? (
                <div className="mt-4 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-base font-bold text-[#0B2545]">
                      {profile.education.university}
                    </h4>
                    <span className="font-mono text-xs font-semibold text-[#475569] tabular-nums">
                      {profile.education.period}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#0F4C81]">
                    {profile.education.degree}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#475569] tabular-nums">
                    <span className="font-bold text-[#0B2545]">
                      CGPA: {profile.education.cgpa}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="rounded bg-[#0B2545] px-2 py-0.5 font-semibold text-[#FACC15]">
                      {profile.education.honors}
                    </span>
                  </div>
                  <div className="border-t border-[#0B2545]/10 pt-2.5 text-sm text-[#334155]">
                    <span className="font-semibold text-[#0B2545]">
                      {profile.education.previousEducation.institution},{' '}
                      {profile.education.previousEducation.location}:
                    </span>{' '}
                    {profile.education.previousEducation.qualifications}
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-dashed border-[#0B2545]/30 bg-white/60 px-4 py-4">
                  <p className="text-sm text-[#475569]">
                    Complete Stage 1 (River Crossing) to unlock {profile.education.sectionTitle}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onPlayStage(1)}
                    className="arcade-btn rounded-md border-2 border-[#0B2545] bg-[#FACC15] px-3 py-1.5 text-xs font-extrabold text-[#0B2545] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Play Stage 1
                  </button>
                </div>
              )}
            </section>

            {/* Stage 2 Section: Infrastructure & Fieldwork */}
            <section>
              <div className="flex items-baseline justify-between gap-2 border-b border-[#0B2545]/20 pb-2">
                <h3 className="text-lg font-extrabold text-[#0B2545]">
                  02. {profile.experience.sectionTitle}
                </h3>
                <span className="font-mono text-xs text-[#64748B]">Stage 2 Blueprint</span>
              </div>

              {isUnlocked(2) ? (
                <div className="mt-4 divide-y divide-[#0B2545]/12">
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
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-dashed border-[#0B2545]/30 bg-white/60 px-4 py-4">
                  <p className="text-sm text-[#475569]">
                    Complete Stage 2 (Dual-Deck Pavilion) to unlock {profile.experience.sectionTitle}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onPlayStage(2)}
                    className="arcade-btn rounded-md border-2 border-[#0B2545] bg-[#FACC15] px-3 py-1.5 text-xs font-extrabold text-[#0B2545] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Play Stage 2
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Seismic & HVSR Research + Final Summary Card (Engineering Toolkit) (5 cols) */}
          <div className="space-y-8 lg:col-span-5">
            {/* Stage 3 Section: Seismic & HVSR Research – FYP */}
            <section>
              <div className="flex items-baseline justify-between gap-2 border-b border-[#0B2545]/20 pb-2">
                <h3 className="text-lg font-extrabold text-[#0B2545]">
                  03. {profile.research.sectionTitle}
                </h3>
                <span className="font-mono text-xs text-[#64748B]">Stage 3 Blueprint</span>
              </div>

              {isUnlocked(3) ? (
                <div className="mt-4 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="rounded bg-[#0B2545] px-2 py-0.5 font-mono text-[11px] font-bold text-[#38BDF8]">
                      {profile.research.roleLabel}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#475569] tabular-nums">
                      {profile.research.period}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-[#0B2545]">
                    {profile.research.projectTitle}
                  </h4>
                  <p className="text-sm font-semibold text-[#0F4C81]">
                    {profile.research.institution} · {profile.research.location}
                  </p>
                  <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-[#334155]">
                    {profile.research.highlights.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-dashed border-[#0B2545]/30 bg-white/60 px-4 py-4">
                  <p className="text-sm text-[#475569]">
                    Complete Stage 3 (Seismic Tower) to unlock {profile.research.sectionTitle}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onPlayStage(3)}
                    className="arcade-btn rounded-md border-2 border-[#0B2545] bg-[#FACC15] px-3 py-1.5 text-xs font-extrabold text-[#0B2545] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Play Stage 3
                  </button>
                </div>
              )}
            </section>

            {/* Final Summary Card: Engineering Toolkit */}
            <section className="rounded-xl border-2 border-[#0B2545]/25 bg-white/90 p-5 shadow-[0_4px_0_rgba(11,37,69,0.08)]">
              <div className="flex items-center justify-between gap-2 border-b border-[#0B2545]/15 pb-2.5">
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#0F4C81]" />
                  <h3 className="text-base font-extrabold text-[#0B2545]">
                    {profile.toolkit.sectionTitle}
                  </h3>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#0F4C81]">
                  Final Summary Card
                </span>
              </div>

              <div className="mt-4 space-y-4">
                {profile.toolkit.categories.map((cat) => (
                  <div key={cat.group}>
                    <p className="text-xs font-bold text-[#0F4C81]">{cat.group}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[#1E293B]">
                      {cat.items.join(' · ')}
                      {cat.secondaryItems && cat.secondaryItems.length > 0 && (
                        <>
                          <span className="mx-2 text-[#64748B]">|</span>
                          <span className="font-semibold text-[#0B2545]">
                            {cat.secondaryItems.join(', ')}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Contact & Links */}
            <section className="rounded-xl border border-[#0B2545]/20 bg-white/85 p-5">
              <h3 className="text-base font-extrabold text-[#0B2545]">Direct Contact</h3>
              <div className="mt-3 space-y-2.5 text-sm">
                <a
                  href={`mailto:${profile.contact.email}`}
                  className="flex items-center justify-between gap-2 font-semibold text-[#0B2545] hover:text-[#0F4C81]"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Mail className="h-4 w-4 text-[#0F4C81] shrink-0" />
                    <span className="truncate">{profile.contact.email}</span>
                  </span>
                </a>
                <a
                  href={profile.contact.phoneHref}
                  className="flex items-center justify-between gap-2 font-semibold text-[#0B2545] hover:text-[#0F4C81]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Phone className="h-4 w-4 text-[#0F4C81] shrink-0" />
                    <span>{profile.contact.phone}</span>
                  </span>
                </a>
                <a
                  href={profile.contact.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 font-semibold text-[#0B2545] hover:text-[#0F4C81]"
                >
                  <span className="truncate">{profile.contact.linkedinLabel}</span>
                  <ExternalLink className="h-4 w-4 text-[#64748B] shrink-0" />
                </a>
                {profile.contact.githubUrl && profile.contact.githubLabel && (
                  <a
                    href={profile.contact.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 font-semibold text-[#0B2545] hover:text-[#0F4C81]"
                  >
                    <span className="truncate">{profile.contact.githubLabel}</span>
                    <ExternalLink className="h-4 w-4 text-[#64748B] shrink-0" />
                  </a>
                )}
                {profile.contact.portfolioUrl && profile.contact.portfolioLabel && (
                  <a
                    href={profile.contact.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-2 font-semibold text-[#0B2545] hover:text-[#0F4C81]"
                  >
                    <span className="truncate">{profile.contact.portfolioLabel}</span>
                    <ExternalLink className="h-4 w-4 text-[#64748B] shrink-0" />
                  </a>
                )}
              </div>
            </section>
          </div>
        </div>
      </article>
    </div>
  );
};
