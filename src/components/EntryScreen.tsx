// Noor Al-Shaab — B71 dynamic entry / loading screen (فريق التصميم).
// A living desert scene whose sky is the kingdom's real sky (palette
// from the game clock), whose words are the kingdom's real numbers
// (deriveEntryScene), and whose progress is the game's real boot
// milestones. After the world is ready the king chooses how to enter:
// «لقد عدت» (a kingdom waits on this device), «ملك جديد» (register),
// or «ضيف» (full local kingdom; the world-between-kingdoms features
// that the engine keys on an account are listed up front, honestly).

import { STRINGS } from '../game/strings';
import { LoadingRefreshButton } from './LoadingRefreshButton';
import {
  GUEST_LOCKS,
  bootComplete,
  bootProgressFraction,
  type BootProgress,
  type EntryMode,
  type EntryScene,
} from '../game/entryScreen';

interface EntryScreenProps {
  scene: EntryScene;
  progress: BootProgress;
  hasSave: boolean;
  onEnter: (mode: EntryMode) => void;
}

function factLines(scene: EntryScene): string[] {
  const e = STRINGS.entry;
  const lines: string[] = [];
  if (scene.variant === 'new') {
    lines.push(e.newInvite);
    lines.push(e.newGrant(scene.gold));
    lines.push(e.newFounders(scene.population));
    lines.push(STRINGS.levelTitles[scene.level]);
    return lines;
  }
  if (scene.away) {
    lines.push(e.awayDays(scene.away.daysElapsed));
    if (scene.away.births > 0) lines.push(e.awayBirths(scene.away.births));
    if (scene.away.marriages > 0) lines.push(e.awayMarriages(scene.away.marriages));
    if (scene.away.goldEarnedByShops > 0) lines.push(e.awayGold(scene.away.goldEarnedByShops));
    if (scene.away.populationDelta > 0) lines.push(e.awayPopGrew(scene.away.populationDelta));
    if (scene.away.populationDelta < 0) lines.push(e.awayPopShrank(-scene.away.populationDelta));
  } else {
    lines.push(e.populationLine(scene.population));
    lines.push(e.provincesLine(scene.provinces));
    lines.push(e.goldLine(scene.gold));
    lines.push(e.satisfactionLine(scene.satisfaction));
  }
  lines.push(e.dayLine(scene.gameDay, scene.month));
  return lines;
}

function StageDot({ done, label, index }: { done: boolean; label: string; index: number }) {
  return (
    <div className="entry-fade-up flex items-center gap-2" style={{ animationDelay: `${index * 140}ms` }}>
      <span
        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-extrabold ${
          done ? 'bg-emerald-700 text-amber-50' : 'bg-stone-400/60 text-stone-100'
        }`}
      >
        {done ? '✓' : '…'}
      </span>
      <span className={done ? 'text-stone-800' : 'text-stone-500'}>{label}</span>
    </div>
  );
}

export default function EntryScreen({ scene, progress, hasSave, onEnter }: EntryScreenProps) {
  const e = STRINGS.entry;
  const ready = bootComplete(progress);
  const lines = factLines(scene);
  const stages: { done: boolean; label: string }[] =
    scene.variant === 'new'
      ? [
          { done: progress.saveDone, label: e.stageGenesis },
          { done: progress.worldReady, label: e.stageWorld },
        ]
      : [
          { done: progress.saveDone, label: e.stageSave },
          { done: progress.absenceDone, label: e.stageAbsence },
          { done: progress.worldReady, label: e.stageWorld },
        ];

  return (
    <div className="fixed inset-0 z-[90] overflow-hidden" role="dialog" aria-label={STRINGS.appName} dir="rtl">
      {/* ——— the living scene: sky of the kingdom's real clock ——— */}
      <div className={`entry-scene entry-palette-${scene.palette}`} aria-hidden="true">
        <div className="entry-stars" />
        <div className="entry-orb" />
        <div className="entry-cloud" style={{ top: '12%', right: '-10%', width: 240, height: 44, animationDuration: '75s' }} />
        <div className="entry-cloud" style={{ top: '24%', right: '-10%', width: 170, height: 32, animationDuration: '105s', animationDelay: '-40s' }} />
        <div className="entry-cloud" style={{ top: '6%', right: '-10%', width: 300, height: 52, animationDuration: '130s', animationDelay: '-80s' }} />
        {/* caravan lanterns crossing the dunes */}
        <div className="entry-caravan" style={{ bottom: '30.5%' }}>
          <div className="entry-caravan-inner flex items-end gap-3">
            <span className="block h-2.5 w-2.5 rounded-full bg-amber-200 shadow-[0_0_14px_6px_rgba(255,205,110,0.55)]" />
            <span className="block h-2 w-2 rounded-full bg-amber-100 shadow-[0_0_12px_5px_rgba(255,205,110,0.45)]" />
            <span className="block h-2.5 w-2.5 rounded-full bg-amber-200 shadow-[0_0_14px_6px_rgba(255,205,110,0.55)]" />
            <span className="block h-1.5 w-1.5 rounded-full bg-amber-100 shadow-[0_0_10px_4px_rgba(255,205,110,0.4)]" />
          </div>
        </div>
        {/* dunes + palace silhouette */}
        <svg className="absolute bottom-0 left-0 h-[42vh] w-full" viewBox="0 0 1440 360" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 150 Q 240 96 520 138 T 1040 128 T 1440 142 V360 H0 Z" fill="#9a7a4c" />
          <path d="M0 226 Q 300 176 640 214 T 1440 208 V360 H0 Z" fill="#77572f" />
          {/* palace on the ridge */}
          <g>
            <rect x="648" y="118" width="144" height="58" fill="#2f2417" />
            <rect x="624" y="92" width="26" height="84" fill="#2f2417" />
            <rect x="790" y="92" width="26" height="84" fill="#2f2417" />
            <path d="M672 118 a48 40 0 0 1 96 0 Z" fill="#2f2417" />
            <rect x="716" y="66" width="8" height="18" fill="#2f2417" />
            <g className="entry-banner">
              <polygon points="637,92 665,98 637,106" fill="#d4af37" />
            </g>
            <g className="entry-banner" style={{ animationDelay: '-1.2s' }}>
              <polygon points="803,92 831,98 803,106" fill="#0e7c6b" />
            </g>
            <g className="entry-banner" style={{ animationDelay: '-2.1s' }}>
              <polygon points="720,64 742,69 720,75" fill="#d4af37" />
            </g>
            {/* lit windows — the city is alive */}
            <rect x="668" y="140" width="7" height="10" fill="#ffca6a" opacity="0.9" />
            <rect x="700" y="146" width="7" height="10" fill="#ffca6a" opacity="0.65" />
            <rect x="742" y="140" width="7" height="10" fill="#ffca6a" opacity="0.85" />
            <rect x="632" y="120" width="6" height="9" fill="#ffca6a" opacity="0.7" />
            <rect x="798" y="120" width="6" height="9" fill="#ffca6a" opacity="0.75" />
          </g>
          {/* palms */}
          <g fill="#241a10">
            <path d="M180 236 q4 -34 -6 -52 q14 16 12 52 Z" />
            <path d="M174 186 q-22 -14 -38 -8 q20 2 34 16 Z" />
            <path d="M174 186 q-6 -24 -22 -32 q10 16 14 34 Z" />
            <path d="M174 186 q12 -22 30 -26 q-12 12 -20 28 Z" />
            <path d="M174 186 q24 -8 38 2 q-18 2 -34 8 Z" />
            <path d="M1230 244 q4 -30 -5 -46 q12 14 10 46 Z" />
            <path d="M1225 200 q-20 -12 -34 -7 q18 2 30 14 Z" />
            <path d="M1225 200 q10 -20 26 -24 q-10 11 -17 25 Z" />
            <path d="M1225 200 q22 -7 34 2 q-16 2 -30 7 Z" />
          </g>
          <path d="M0 300 Q 360 268 760 292 T 1440 288 V360 H0 Z" fill="#5d4225" />
        </svg>
      </div>

      {/* ——— content ——— */}
      <div className="relative z-10 flex h-full flex-col items-center justify-between px-4 py-6 sm:py-10">
        <header className="entry-fade-up text-center" style={{ animationDelay: '60ms' }}>
          <h1 className="text-5xl font-black tracking-wide text-amber-50 drop-shadow-[0_3px_14px_rgba(20,12,4,0.65)] sm:text-6xl">
            {STRINGS.appName}
          </h1>
          <p className="mt-2 text-base font-bold text-amber-100/95 drop-shadow-[0_2px_8px_rgba(20,12,4,0.6)] sm:text-lg">
            {scene.variant === 'returning' ? e.returningTitle(scene.kingdomNameAr) : e.newTitle}
          </p>
          <p className="mt-1 text-sm text-amber-100/80 drop-shadow-[0_2px_8px_rgba(20,12,4,0.6)]">{e.tagline}</p>
        </header>

        <div className="parchment-panel entry-fade-up w-full max-w-md p-5" style={{ animationDelay: '220ms' }}>
          {scene.variant === 'returning' && e.rulerLine(scene.rulerName) && (
            <p className="mb-2 text-center text-sm font-bold text-stone-500">{e.rulerLine(scene.rulerName)}</p>
          )}
          <ul className="space-y-1.5 text-center text-[15px] font-bold leading-relaxed text-stone-800">
            {lines.map((line, i) => (
              <li key={i} className="entry-fade-up" style={{ animationDelay: `${340 + i * 130}ms` }}>
                {line}
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-1.5 text-sm font-bold">
            {stages.map((s, i) => (
              <StageDot key={i} done={s.done} label={s.label} index={i} />
            ))}
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-300/70" aria-hidden="true">
            <div
              className="entry-progress-fill h-full rounded-full bg-gradient-to-l from-amber-500 to-emerald-700"
              style={{ width: `${Math.round(bootProgressFraction(progress) * 100)}%` }}
            />
          </div>
          {ready && (
            <p className="entry-fade-up mt-2 text-center text-sm font-extrabold text-emerald-800">{e.readyLine}</p>
          )}
          {!ready && <LoadingRefreshButton dark={false} />}

          <div className="mt-4 flex flex-col gap-2.5">
            {hasSave && (
              <button
                type="button"
                disabled={!ready}
                onClick={() => onEnter('returning')}
                className="w-full rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 px-4 py-3 text-lg font-black text-stone-900 shadow-md transition enabled:hover:brightness-105 disabled:opacity-45"
              >
                {e.enterReturning}
              </button>
            )}
            <button
              type="button"
              disabled={!ready}
              onClick={() => onEnter('new')}
              className="w-full rounded-xl bg-emerald-800 px-4 py-3 text-lg font-black text-amber-50 shadow-md transition enabled:hover:bg-emerald-700 disabled:opacity-45"
            >
              {e.enterNew}
            </button>
            <button
              type="button"
              disabled={!ready}
              onClick={() => onEnter('guest')}
              className="w-full rounded-xl border-2 border-stone-400/70 bg-stone-100/60 px-4 py-2.5 text-base font-extrabold text-stone-700 transition enabled:hover:bg-stone-100 disabled:opacity-45"
            >
              {e.enterGuest}
            </button>
          </div>
          {!hasSave && <p className="mt-2 text-center text-xs font-bold text-stone-500">{e.newKingNote}</p>}

          <details className="mt-4 rounded-lg border border-stone-300/80 bg-stone-50/70 px-3 py-2">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-extrabold text-stone-700">
              {e.locksTitle} — {e.enterGuest}؟
            </summary>
            <p className="mt-2 text-[13px] font-semibold leading-relaxed text-stone-600">{e.guestBlurb}</p>
            <ul className="mt-2 space-y-1 text-[13px] font-semibold text-stone-700">
              {GUEST_LOCKS.map((lock) => (
                <li key={lock.id}>
                  <span className="font-extrabold">{e.locks[lock.id]?.label}</span>
                  {' — '}
                  {e.locks[lock.id]?.reason}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[13px] font-bold text-emerald-800">{e.guestFreeNote}</p>
          </details>
        </div>

        <footer className="entry-fade-up text-center text-xs font-bold text-amber-100/70" style={{ animationDelay: '500ms' }}>
          {STRINGS.levelTitles[scene.level]}
        </footer>
      </div>
    </div>
  );
}
