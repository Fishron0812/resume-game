import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, FileText, HardHat, Mail, Phone } from 'lucide-react';
import { STAGES } from '../data/stages';
import type { EngineerProfileConfig } from '../types/game';

interface TitleScreenProps {
  profile: EngineerProfileConfig;
  unlockedStages: number[];
  onStartStage: (stageId: 1 | 2 | 3) => void;
  onOpenSummary: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  profile,
  unlockedStages,
  onStartStage,
  onOpenSummary,
}) => {
  const [imgError, setImgError] = useState(false);

  const nextUnfinishedStage = (STAGES.find((s) => !unlockedStages.includes(s.id))?.id ?? 1) as
    | 1
    | 2
    | 3;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        {/* Left Hero Column */}
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="font-mono text-xs font-bold text-[#38BDF8]">
              Interactive Civil Engineering Mini-Game · 3 Blueprint Challenges
            </p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
              Structurize: Engineer&apos;s Blueprint
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#CBD5E1]">
              Step onto the drafting board to place steel beams, columns, and diagonal braces.
              Pass each playful structural load test to unlock a section of{' '}
              <span className="font-semibold text-white">{profile.identity.name}&apos;s</span>{' '}
              civil engineering resume.
            </p>

            {/* Primary CTA Row */}
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onStartStage(nextUnfinishedStage)}
                className="arcade-btn inline-flex items-center gap-2.5 rounded-xl border-2 border-[#071529] bg-[#FACC15] px-7 py-3.5 text-base font-extrabold text-[#0B2545] shadow-[0_5px_0_#051122] hover:bg-[#FDE047] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {unlockedStages.length > 0 && unlockedStages.length < 3
                  ? `Continue Stage ${nextUnfinishedStage}`
                  : 'Start Building'}
                <ArrowRight className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={onOpenSummary}
                className="arcade-btn inline-flex items-center gap-2 rounded-xl border-2 border-[#38BDF8]/40 bg-[#0F2E54] px-5 py-3.5 text-sm font-bold text-[#E2E8F0] shadow-[0_4px_0_#051122] hover:border-[#38BDF8] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="h-4 w-4 text-[#38BDF8]" />
                View Resume Dossier ({unlockedStages.length}/3)
              </button>
            </div>
          </div>

          {/* 3-Stage Blueprint Roadmap */}
          <div className="mt-10 border-t border-[#38BDF8]/20 pt-6">
            <p className="text-xs font-semibold text-[#94A3B8]">Three Playable Load Tests</p>
            <div className="mt-4 divide-y divide-[#38BDF8]/15">
              {STAGES.map((stage) => {
                const done = unlockedStages.includes(stage.id);
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => onStartStage(stage.id)}
                    className="group flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors hover:text-[#FACC15] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#38BDF8] tabular-nums">
                          0{stage.id}.
                        </span>
                        <span className="text-base font-bold text-white group-hover:text-[#FACC15]">
                          {stage.title}
                        </span>
                        {done && <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0" />}
                      </div>
                      <p className="mt-0.5 pl-7 text-sm text-[#94A3B8]">
                        {stage.subtitle} · Unlocks {stage.unlockSectionTitle}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#38BDF8] group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
                      {done ? 'Replay' : 'Play'} →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Engineer Blueprint Profile Card */}
        <div className="lg:col-span-5">
          <div className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#38BDF8]/40 bg-[#0F2E54] shadow-[0_8px_0_#051122]">
            <div className="relative aspect-square w-full overflow-hidden border-b-2 border-[#38BDF8]/30 bg-[#081C36]">
              {!imgError && profile.identity.avatarUrl ? (
                <img
                  src={profile.identity.avatarUrl}
                  alt={`${profile.identity.name} civil engineering blueprint portrait`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-[#FACC15]">
                  <HardHat className="h-16 w-16" />
                  <span className="font-display text-lg font-bold text-white">
                    {profile.identity.name}
                  </span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#081C36] via-[#081C36]/85 to-transparent px-5 pb-4 pt-12">
                <p className="font-mono text-xs text-[#FACC15]">{profile.identity.scholarship}</p>
                <h2 className="mt-0.5 text-2xl font-extrabold text-white">
                  {profile.identity.name}
                </h2>
                <p className="text-sm text-[#BAE6FD]">
                  {profile.identity.role} · {profile.identity.location}
                </p>
              </div>
            </div>

            {/* Compact Profile Contact Strip */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#38BDF8]/20 bg-[#0D284B] px-4 py-2.5 text-xs text-[#BAE6FD]">
              <a
                href={`mailto:${profile.contact.email}`}
                className="inline-flex items-center gap-1.5 hover:text-[#FACC15] transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                <span className="truncate">{profile.contact.email}</span>
              </a>
              <a
                href={profile.contact.phoneHref}
                className="inline-flex items-center gap-1.5 hover:text-[#FACC15] transition-colors whitespace-nowrap"
              >
                <Phone className="h-3.5 w-3.5 text-[#38BDF8] shrink-0" />
                <span>{profile.contact.phone}</span>
              </a>
              <a
                href={profile.contact.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#FACC15] transition-colors whitespace-nowrap"
              >
                <span>LinkedIn</span>
                <ExternalLink className="h-3 w-3 text-[#38BDF8] shrink-0" />
              </a>
            </div>

            {/* Quick Structural Member Legend */}
            <div className="grid grid-cols-3 divide-x divide-[#38BDF8]/20 bg-[#0B2545] px-2 py-4 text-center">
              <div className="px-2">
                <div className="mx-auto mb-2 h-2.5 w-10 rounded-xs border border-[#071529] bg-[#FACC15]" />
                <p className="text-xs font-bold text-white">Beams</p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">Span gaps</p>
              </div>
              <div className="px-2">
                <div className="mx-auto mb-2 h-2.5 w-10 rounded-xs border border-[#071529] bg-[#38BDF8]" />
                <p className="text-xs font-bold text-white">Columns</p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">Carry loads</p>
              </div>
              <div className="px-2">
                <div className="mx-auto mb-2 h-2.5 w-10 rounded-xs border border-[#071529] bg-[#FB923C]" />
                <p className="text-xs font-bold text-white">Braces</p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">Stop sway</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
