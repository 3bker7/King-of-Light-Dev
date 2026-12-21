import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  LORE_AUTO_FLIP_MS, LORE_CH1P1, NEXT_CHAPTER_TEXT, PREV_CHAPTER_TEXT,
  REPLAY_STORY_TEXT, SKIP_STORY_TEXT, type LoreSlide,
} from '../game/loreChapter1';
import { pagesObjectCountAr } from '../game/countNounAr';

/** Chapter 1 Part 1 slides (Ahmed 2026-12-14): majestic static
 * animation, flip like slides, text UNDER the image, big clear font. */
function Scene({ kind }: { kind: string }) {
  const common = (
    <>
      <defs>
        <linearGradient id={`lg-${kind}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0B1E3A" /><stop offset="55%" stopColor="#274B73" />
          <stop offset="82%" stopColor="#C9962E" /><stop offset="100%" stopColor="#7A4E1D" />
        </linearGradient>
        <radialGradient id={`rg-${kind}`} cx="50%" cy="62%" r="45%">
          <stop offset="0%" stopColor="#FFE9A8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#F5C04E" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="450" fill={`url(#lg-${kind})`} />
      <circle cx="400" cy="285" r="230" fill={`url(#rg-${kind})`} className="lore-shimmer" />
      <circle cx="400" cy="285" r="62" fill="#FFDF8A" />
      <path d="M0 330 Q200 285 400 320 T800 315 V450 H0Z" fill="#3A2A12" opacity="0.85" />
      <path d="M0 375 Q260 340 520 368 T800 360 V450 H0Z" fill="#140F08" />
    </>
  );
  const palace = (x: number, s = 1, o = 1) => (
    <g transform={`translate(${x} 318) scale(${s})`} fill="#0A1428" opacity={o}>
      <rect x="-70" y="-52" width="140" height="52" rx="4" />
      <rect x="-84" y="-72" width="20" height="72" rx="3" /><rect x="64" y="-72" width="20" height="72" rx="3" />
      <path d="M-22 -52 a22 22 0 0 1 44 0Z" /><rect x="-2" y="-92" width="4" height="22" />
      <circle cx="0" cy="-96" r="5" fill="#F5C04E" />
      {[-44, -16, 14, 42].map((wx) => <rect key={wx} x={wx} y="-34" width="9" height="14" fill="#FFDF8A" opacity="0.9" />)}
    </g>
  );
  /* Ahmed 2026-12-14 (Gemini 6.8 conditional redo): people appear
   * INSIDE an event, a tale being told — never posing for a photo,
   * never the focus alone. Faces never show (ذوات الأرواح): every
   * head is fully wrapped in an Arab scarf matching the clothing,
   * seen from behind/side mid-action, no eyes/nose/mouth at all. */
  const folk = (x: number, y: number, s: number, robe: string, scarf: string,
    act: 'carry' | 'give' | 'build' | 'raise' | 'walk' = 'walk') => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-13 0 L-8 -46 Q0 -52 8 -46 L13 0Z" fill={robe} />
      <circle cx="0" cy="-58" r="11" fill={scarf} />
      <path d="M-11 -58 Q0 -70 11 -58 L11 -50 Q0 -58 -11 -50Z" fill={scarf} opacity="0.85" />
      <path d="M-11 -52 L-16 -30 L-8 -28 L-6 -48Z" fill={scarf} opacity="0.9" />
      <path d="M11 -52 L16 -30 L8 -28 L6 -48Z" fill={scarf} opacity="0.9" />
      {act === 'carry' && <><path d="M8 -42 L24 -34 L22 -26 L7 -32Z" fill={robe} />
        <rect x="18" y="-44" width="20" height="24" rx="6" fill="#C9962E" /></>}
      {act === 'give' && <path d="M8 -42 L30 -38 L30 -30 L7 -32Z" fill={robe} />}
      {act === 'build' && <><path d="M8 -44 L26 -58 L30 -52 L12 -34Z" fill={robe} />
        <rect x="24" y="-66" width="16" height="6" rx="2" fill="#8A6A2A" transform="rotate(-24 32 -63)" /></>}
      {act === 'raise' && <><path d="M-8 -44 L-22 -62 L-16 -66 L-4 -50Z" fill={robe} />
        <path d="M8 -44 L22 -62 L16 -66 L4 -50Z" fill={robe} /></>}
      {act === 'walk' && <path d="M8 -42 L20 -30 L15 -25 L6 -34Z" fill={robe} />}
    </g>
  );
  const fouad = (x: number, y: number, s: number,
    act: 'carry' | 'give' | 'build' | 'raise' | 'walk' = 'give') =>
    folk(x, y, s, '#4A1420', '#7A1F2B', act);
  return (
    <svg viewBox="0 0 800 450" className="lore-scene-svg" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {common}
      {kind === 'kingdoms' && <>{palace(150, 0.8, 0.75)}{palace(400, 1)}{palace(650, 0.8, 0.75)}
        {folk(255, 392, 0.9, '#274B73', '#D8C9A3', 'walk')}{folk(545, 398, 0.9, '#3A2A12', '#B8A888', 'carry')}</>}
      {kind === 'night' && <>{palace(220, 0.85, 0.7)}{palace(580, 0.85, 0.7)}
        <circle cx="400" cy="105" r="34" fill="#FBF3DF" opacity="0.9" />
        <circle cx="418" cy="96" r="30" fill="#274B73" opacity="0.55" />
        {folk(330, 396, 0.95, '#1E2A3A', '#8A7A5A', 'carry')}{folk(385, 404, 0.8, '#2A1E0E', '#A89878', 'walk')}
        {folk(470, 398, 0.9, '#1E2A3A', '#8A7A5A', 'walk')}</>}
      {kind === 'hand' && <>{palace(400, 0.9)}
        <path d="M250 360 Q400 300 550 360 L550 385 Q400 335 250 385Z" fill="#F5C04E" opacity="0.5" />
        {fouad(345, 398, 1.25, 'give')}
        <rect x="388" y="338" width="26" height="30" rx="8" fill="#C9962E" />
        {folk(452, 400, 1.05, '#5E4515', '#D8C9A3', 'carry')}{folk(512, 406, 0.9, '#274B73', '#B8A888', 'walk')}</>}
      {kind === 'houses' && <>{[180, 320, 460, 600].map((x) => (
        <g key={x} transform={`translate(${x} 350)`} fill="#0A1428">
          <rect x="-42" y="-38" width="84" height="38" rx="3" /><path d="M-50 -38 L0 -68 L50 -38Z" fill="#5E4515" />
          <rect x="-8" y="-24" width="16" height="24" fill="#FFDF8A" />
        </g>))}
        {folk(255, 402, 1, '#5E4515', '#D8C9A3', 'build')}{folk(395, 408, 0.95, '#274B73', '#B8A888', 'carry')}
        {fouad(545, 404, 1.1, 'give')}</>}
      {kind === 'work' && <>{palace(250, 0.85)}<g fill="#0A1428"><rect x="470" y="255" width="150" height="70" rx="4" />
        <rect x="500" y="195" width="18" height="70" /><rect x="555" y="210" width="18" height="55" />
        {[495, 530, 565].map((x) => <rect key={x} x={x} y="282" width="14" height="18" fill="#FFDF8A" />)}</g>
        <circle cx="509" cy="180" r="13" fill="#FBF3DF" opacity="0.5" className="lore-fog" />
        <circle cx="564" cy="196" r="10" fill="#FBF3DF" opacity="0.4" className="lore-fog" />
        {folk(360, 402, 1, '#3A2A12', '#D8C9A3', 'carry')}{folk(445, 408, 0.95, '#274B73', '#B8A888', 'build')}
        {folk(655, 404, 0.95, '#5E4515', '#A89878', 'carry')}</>}
      {kind === 'wage' && <>{palace(240, 0.8, 0.8)}
        <rect x="420" y="330" width="150" height="14" rx="3" fill="#5E4515" />
        <rect x="440" y="344" width="12" height="42" fill="#3A2A12" /><rect x="538" y="344" width="12" height="42" fill="#3A2A12" />
        {[455, 490, 525].map((x) => <circle key={x} cx={x} cy="322" r="11" fill="#F5C04E" />)}
        {folk(385, 404, 1.05, '#274B73', '#D8C9A3', 'give')}{folk(620, 402, 1, '#5E4515', '#B8A888', 'carry')}</>}
      {kind === 'crown' && <>{palace(400, 1.05)}<g transform="translate(400 150)" fill="#F5C04E">
        <path d="M-58 26 L-68 -26 L-28 4 L0 -38 L28 4 L68 -26 L58 26Z" /><rect x="-58" y="26" width="116" height="12" rx="4" /></g>
        {folk(250, 404, 1, '#274B73', '#D8C9A3', 'raise')}{folk(330, 412, 0.9, '#5E4515', '#B8A888', 'raise')}
        {fouad(470, 406, 1.15, 'raise')}{folk(560, 404, 1, '#3A2A12', '#A89878', 'raise')}</>}
      {kind === 'peoples' && <>{palace(400, 0.95)}{[140, 240, 560, 660].map((x, i) => (
        <g key={x} className="lore-banner" style={{ animationDelay: `${i * 0.5}s` }}>
          <rect x={x} y="235" width="5" height="105" fill="#0A1428" />
          <path d={`M${x + 5} 238 h52 l-12 14 12 14 h-52Z`} fill={i % 2 ? '#274B73' : '#C9962E'} /></g>))}
        {folk(300, 406, 1, '#274B73', '#D8C9A3', 'walk')}{folk(375, 412, 0.9, '#5E4515', '#B8A888', 'carry')}
        {folk(455, 406, 1, '#3A2A12', '#A89878', 'walk')}{folk(530, 412, 0.9, '#4A1420', '#D8C9A3', 'walk')}</>}
      {kind === 'banner-one' && <>{palace(400, 1)}
        <rect x="397" y="120" width="6" height="190" fill="#0A1428" />
        <path d="M403 126 h110 l-26 30 26 30 h-110Z" fill="#C9962E" className="lore-banner" />
        {folk(270, 406, 1, '#274B73', '#D8C9A3', 'walk')}{folk(345, 412, 0.9, '#5E4515', '#B8A888', 'carry')}
        {folk(480, 406, 1, '#3A2A12', '#A89878', 'walk')}{folk(555, 412, 0.9, '#274B73', '#D8C9A3', 'raise')}</>}
      {kind === 'emperor' && <>{palace(400, 1.25)}<g transform="translate(400 118)" fill="#F5C04E">
        <path d="M-46 20 L-54 -20 L-22 3 L0 -30 L22 3 L54 -20 L46 20Z" /><rect x="-46" y="20" width="92" height="10" rx="4" /></g>
        {[180, 620].map((x) => <circle key={x} cx={x} cy="150" r="4" fill="#FFE9A8" className="lore-shimmer" />)}
        {fouad(400, 398, 1.3, 'raise')}
        {folk(275, 408, 0.95, '#274B73', '#D8C9A3', 'raise')}{folk(525, 408, 0.95, '#5E4515', '#B8A888', 'raise')}</>}
      {/* Chapter 3 monopoly scenes (Ahmed 2026-12-14): each slide its
          own majestic-but-dark motif, same static animation. */}
      {kind === 'rumours' && <>{palace(400, 0.85, 0.8)}{[170, 300, 500, 630].map((x, i) => (
        <g key={x} className="lore-fog" style={{ animationDelay: `${i * 0.6}s` }}>
          <ellipse cx={x} cy={215 + (i % 2) * 34} rx="52" ry="17" fill="#FBF3DF" opacity="0.28" />
          <circle cx={x - 34} cy={240 + (i % 2) * 34} r="6" fill="#FBF3DF" opacity="0.35" /></g>))}</>}
      {kind === 'panic' && <>{[190, 400, 610].map((x) => (
        <g key={x} transform={`translate(${x} 352)`}>
          <path d="M-72 -58 L0 -92 L72 -58Z" fill="#5E4515" /><rect x="-62" y="-58" width="124" height="10" fill="#0A1428" />
          <rect x="-62" y="-18" width="124" height="8" fill="#0A1428" opacity="0.85" />
          <rect x="-56" y="-48" width="6" height="48" fill="#0A1428" /><rect x="50" y="-48" width="6" height="48" fill="#0A1428" /></g>))}
        <ellipse cx="400" cy="368" rx="300" ry="16" fill="#0A1428" opacity="0.55" className="lore-fog" /></>}
      {kind === 'hoard' && <>{palace(210, 0.8, 0.75)}<g transform="translate(520 352)">
        <rect x="-105" y="-118" width="210" height="118" rx="5" fill="#0A1428" />
        <path d="M-118 -118 L0 -162 L118 -118Z" fill="#3A2A12" />
        <rect x="-26" y="-72" width="52" height="72" fill="#140F08" stroke="#C9962E" strokeWidth="3" />
        <circle cx="0" cy="-42" r="11" fill="none" stroke="#F5C04E" strokeWidth="5" />
        <rect x="-5" y="-42" width="10" height="16" fill="#F5C04E" /></g></>}
      {kind === 'monopoly' && <>{palace(400, 0.8, 0.65)}<g transform="translate(400 205)">
        <path d="M-120 46 Q0 -72 120 46 L88 46 Q0 -34 -88 46Z" fill="#0A1428" opacity="0.92" />
        <circle cx="0" cy="52" r="17" fill="none" stroke="#F5C04E" strokeWidth="7" />
        <rect x="-6" y="52" width="12" height="24" fill="#F5C04E" /></g></>}
      {kind === 'weak-king' && <>{palace(400, 1, 0.8)}<g transform="translate(400 158) rotate(-14)" fill="#8A6A2A" opacity="0.9">
        <path d="M-52 22 L-60 -22 L-24 3 L0 -32 L24 3 L60 -22 L52 22Z" /><rect x="-52" y="22" width="104" height="10" rx="4" /></g>
        <ellipse cx="400" cy="300" rx="270" ry="20" fill="#0B1E3A" opacity="0.5" className="lore-fog" /></>}
      {kind === 'suffer' && <>{[200, 320, 480, 600].map((x) => (
        <g key={x} transform={`translate(${x} 356)`} fill="#0A1428">
          <rect x="-38" y="-34" width="76" height="34" rx="3" /><path d="M-46 -34 L0 -60 L46 -34Z" fill="#2A1E0E" />
          <rect x="-7" y="-20" width="14" height="20" fill="#3A2A12" /></g>))}
        <path d="M250 372 Q400 330 550 372 L550 390 Q400 354 250 390Z" fill="#8A6A2A" opacity="0.55" /></>}
      {kind === 'your-turn' && <>{palace(400, 1.2)}<g transform="translate(400 112)" fill="#F5C04E">
        <path d="M-46 20 L-54 -20 L-22 3 L0 -30 L22 3 L54 -20 L46 20Z" /><rect x="-46" y="20" width="92" height="10" rx="4" /></g>
        {[150, 250, 550, 650].map((x, i) => (
          <circle key={x} cx={x} cy={140 + (i % 2) * 42} r="5" fill="#FFE9A8" className="lore-shimmer" />))}</>}
    </svg>
  );
}

/** Realistic Flow/Gemini photo for the slide, when the file has
 *  been downloaded into public/lore/<slide-id>.webp. Until then
 *  (or if a file is missing) the drawn scene is the fallback, so
 *  the story never shows a broken image. Ahmed 2026-12-14 asked
 *  why Gemini images are realistic but the game shows 2D cartoon:
 *  the photos were never downloaded into the game — this is the
 *  slot they land in, replacing the 2D scene slide by slide. */
function SlidePhoto({ slide }: { slide: LoreSlide }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (failed) return <Scene kind={slide.scene} />;
  // V3.992 (Instinct V3.988): the photo frame was EMPTY for the
  // first seconds of a slide on cold load — the <img> stood alone
  // until its WebP arrived. The drawn scene now stays visible
  // under it with an honest loading label, and the real photo
  // covers it only once it has actually loaded. The placeholder
  // is never passed off as the photo.
  return (
    <div className="lore-photo-slot">
      <Scene kind={slide.scene} />
        {!loaded &&
          <span className="lore-photo-loading">جاري تحميل الصورة…</span>}
      <img className={loaded ? 'lore-photo lore-photo-on' : 'lore-photo'}
        src={`/lore/${slide.id}.webp`} alt="" draggable={false}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)} />
    </div>
  );
}

export function LoreSlides({ onDone, onSkip, onPrevChapter, onNextChapter,
  hasPrevChapter = false, hasNextChapter = false, replay = false,
  slides = LORE_CH1P1, heading = 'الفصل الأول — الجزء الأول', lastLabel = 'إنهاء القصة' }: {
  onDone: () => void;
  /** Every due part already seen: declare the replay on the face. */
  replay?: boolean;
  /** Skip the WHOLE story film (Ahmed: «لو حابب يتخطي يتخطي»). */
  onSkip?: () => void;
  /** Chapter boxes, tied to the level limit by the caller: no
   *  chapter before Ch1P1, never above the player's level. */
  onPrevChapter?: () => void;
  onNextChapter?: () => void;
  hasPrevChapter?: boolean;
  hasNextChapter?: boolean;
  slides?: LoreSlide[];
  heading?: string;
  lastLabel?: string;
}) {
  const [i, setI] = useState(0);
  const touchX = useRef<number | null>(null);
  const swipedAt = useRef(0);
  const slide = slides[i];
  const last = i === slides.length - 1;
  // Ahmed 2026-12-14: «الزر الي بيقلب يمين وشمال بيتوه مره يعمل صح
  // مره يعمل غلط». Cause: a finger starting on a side button and
  // drifting fired BOTH the container swipe AND the button click —
  // opposite flips cancelling/jumping. Fix: functional updates
  // (no stale index on fast taps) + swipes never start on buttons.
  const next = () => {
    if (last) onDone();
    else setI((v) => Math.min(slides.length - 1, v + 1));
  };
  const prev = () => setI((v) => Math.max(0, v - 1));
  // Ahmed 2026-12-14: auto-flip every 7 seconds (stops on last slide,
  // never auto-enters the game); any manual flip restarts the clock.
  useEffect(() => {
    if (last) return;
    const t = window.setTimeout(
      () => setI((v) => Math.min(slides.length - 1, v + 1)), LORE_AUTO_FLIP_MS);
    return () => window.clearTimeout(t);
  }, [i, last]);
  // V3.992: preload the next slide's photo while this one shows,
  // so a flip never lands on a cold empty frame either.
  useEffect(() => {
    const nxt = slides[i + 1];
    if (!nxt) return;
    const im = new Image();
    im.src = `/lore/${nxt.id}.webp`;
  }, [i, slides]);
  return (
    <div className="lore-slides" dir="rtl"
      onTouchStart={(e) => {
        // A touch that starts on any button is a tap, never a swipe:
        // only the button's own click flips, exactly once, one way.
        touchX.current = (e.target as HTMLElement).closest('button')
          ? null : e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        // RTL: swipe left = next, swipe right = previous.
        if (dx < -40 || dx > 40) swipedAt.current = Date.now();
        if (dx < -40) next(); else if (dx > 40) prev();
      }}>
      <div className="lore-head">
        {/* Two small chapter boxes on the side OPPOSITE «تخطي»
            (Ahmed 2026-12-14): previous / next chapter, disabled
            at the story start and at the level limit. */}
        <div className="lore-chapter-boxes">
          <button type="button" className="lore-chapter-box"
            disabled={!hasPrevChapter} onClick={onPrevChapter}>
            {PREV_CHAPTER_TEXT}</button>
          <button type="button" className="lore-chapter-box"
            disabled={!hasNextChapter} onClick={onNextChapter}>
            {NEXT_CHAPTER_TEXT}</button>
        </div>
        <span className="lore-heading">{heading}
          {replay && <small className="lore-replay"> {REPLAY_STORY_TEXT}</small>}
        </span>
        <button type="button" className="lore-skip"
          onClick={onSkip ?? onDone}>{SKIP_STORY_TEXT}</button>
      </div>
      <div className="lore-progress" aria-hidden="true">
        <i style={{ width: `${((i + 1) / slides.length) * 100}%` }} />
      </div>
      <div className="lore-image-wrap">
        <button type="button" className="lore-side lore-side-right" aria-label="السابق"
          disabled={i === 0} onClick={prev}>
          <ChevronRight className="h-5 w-5" /></button>
        <div className="lore-image" key={slide.id}
          onClick={() => { if (Date.now() - swipedAt.current > 400) next(); }}>
          <SlidePhoto slide={slide} />
        </div>
        <button type="button" className="lore-side lore-side-left" aria-label="التالي" onClick={next}>
          <ChevronLeft className="h-5 w-5" /></button>
      </div>
      <div className="lore-text" key={`t-${slide.id}`}>
        <h2>{slide.title}</h2>
        <p>{slide.text}</p>
      </div>
      <div className="lore-nav">
        <button type="button" aria-label="السابق" disabled={i === 0}
          onClick={prev}><ChevronRight className="h-6 w-6" /></button>
        <div className="lore-dots" aria-label={`صفحة ${i + 1} من ${pagesObjectCountAr(slides.length)}`}>
          {slides.map((s, d) => <span key={s.id} className={d === i ? 'on' : ''} />)}
          <b>صفحة {i + 1} من {pagesObjectCountAr(slides.length)}</b>
        </div>
        <button type="button" className="lore-next" onClick={next}>
          {last ? lastLabel : 'التالي'}<ChevronLeft className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
