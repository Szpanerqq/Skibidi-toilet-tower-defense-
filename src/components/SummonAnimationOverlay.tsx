import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  FastForward,
  RotateCw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  formatCoins,
  formatDropChance,
  getUnitRarity,
  RARITY_META,
  SUMMON_COST_MULTI,
  SUMMON_COST_SINGLE,
  SummonBanner,
  SummonPullResult,
  ULTRA_RARE_UNIT_ID,
  UnitRarity,
} from '../game/meta';
import { formatDps, getUnitDps, UNIT_DEFINITIONS, UnitTypeId } from '../scene/units';
import { UnitIcon } from './LoadoutBar';

export interface SummonOutcome {
  results: SummonPullResult[];
  totalRefund: number;
  newlyUnlockedCount: number;
}

interface SummonAnimationOverlayProps {
  outcome: SummonOutcome;
  rollKey: number;
  banner: SummonBanner;
  coins: number;
  onRollAgain: (count: 1 | 10) => void;
  onPhaseChange?: (phase: 'start' | 'reveal' | 'stop', colorNum?: number) => void;
  onClose: () => void;
}

const RARITY_RANK: Record<UnitRarity, number> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  mythic: 5,
};

const CARD_W = 128;
const CARD_GAP = 10;
const CARD_STEP = CARD_W + CARD_GAP;
const REEL_LENGTH = 46;
const WIN_INDEX = 36;
const REEL_DURATION_MS = 3350;
const CHARGE_DURATION_MS = 1050;

function createAudioCtx(): AudioContext | null {
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) return null;
    return new AudioCtor();
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext | null,
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  delay = 0,
  endFreq?: number,
): void {
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

function playRevealFanfare(
  ctx: AudioContext | null,
  rarity: UnitRarity,
  isUltra: boolean,
): void {
  if (!ctx) return;
  if (isUltra) {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    playTone(ctx, 110, 0.9, 'sawtooth', 0.07, 0, 55);
    notes.forEach((n, idx) => {
      playTone(ctx, n, 0.55, 'triangle', 0.09, idx * 0.075);
      playTone(ctx, n * 1.5, 0.4, 'sine', 0.04, idx * 0.075 + 0.03);
    });
    return;
  }
  if (rarity === 'mythic') {
    playTone(ctx, 130.81, 0.65, 'sawtooth', 0.06, 0, 65);
    [440, 554.37, 659.25, 880, 1108.73].forEach((n, idx) =>
      playTone(ctx, n, 0.45, 'triangle', 0.085, idx * 0.07),
    );
  } else if (rarity === 'legendary') {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((n, idx) =>
      playTone(ctx, n, 0.38, 'triangle', 0.08, idx * 0.065),
    );
  } else if (rarity === 'epic') {
    [349.23, 440, 523.25, 698.46].forEach((n, idx) =>
      playTone(ctx, n, 0.3, 'triangle', 0.07, idx * 0.06),
    );
  } else if (rarity === 'rare') {
    playTone(ctx, 440, 0.2, 'triangle', 0.065, 0);
    playTone(ctx, 659.25, 0.28, 'sine', 0.07, 0.07);
  } else {
    playTone(ctx, 360, 0.16, 'triangle', 0.055, 0, 480);
  }
}

interface BurstParticle {
  id: number;
  tx: string;
  ty: string;
  size: number;
  color: string;
  dur: string;
}

function buildParticles(count: number, primaryHex: string, isUltra: boolean): BurstParticle[] {
  const palette = isUltra
    ? ['#fde047', '#fb7185', '#c084fc', '#38bdf8', '#ffffff', '#fb923c']
    : [primaryHex, '#ffffff', '#fde68a', primaryHex];
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
    const dist = 120 + Math.random() * 190;
    return {
      id: i,
      tx: `${Math.round(Math.cos(angle) * dist)}px`,
      ty: `${Math.round(Math.sin(angle) * dist)}px`,
      size: 5 + Math.round(Math.random() * 8),
      color: palette[i % palette.length],
      dur: `${680 + Math.round(Math.random() * 480)}ms`,
    };
  });
}

export const SummonAnimationOverlay: React.FC<SummonAnimationOverlayProps> = ({
  outcome,
  rollKey,
  banner,
  coins,
  onRollAgain,
  onPhaseChange,
  onClose,
}) => {
  const isSingle = outcome.results.length === 1;
  const [phase, setPhase] = useState<'reel' | 'charge' | 'reveal'>(
    isSingle ? 'reel' : 'charge',
  );
  const [muted, setMuted] = useState(false);
  const [reelX, setReelX] = useState(0);
  const [centerIndex, setCenterIndex] = useState(0);
  const [revealedCount, setRevealedCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const rafRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);
  const lastTickIdxRef = useRef(-1);
  const onPhaseChangeRef = useRef(onPhaseChange);
  onPhaseChangeRef.current = onPhaseChange;

  // Determine best pull for color theme & excitement effects
  const bestResult = useMemo(() => {
    let best = outcome.results[0];
    for (const r of outcome.results) {
      if (r.unitId === ULTRA_RARE_UNIT_ID) return r;
      if (RARITY_RANK[r.rarity] > RARITY_RANK[best.rarity]) {
        best = r;
      }
    }
    return best;
  }, [outcome]);

  const bestIsUltra = bestResult.unitId === ULTRA_RARE_UNIT_ID;
  const bestRarityMeta = RARITY_META[bestResult.rarity];
  const isHighTier =
    bestIsUltra ||
    bestResult.rarity === 'mythic' ||
    bestResult.rarity === 'legendary' ||
    bestResult.rarity === 'epic';

  // Build deterministic roulette strip per rollKey
  const reelStrip = useMemo<UnitTypeId[]>(() => {
    if (!isSingle) return [];
    const pool = banner.featured.length > 0 ? banner.featured : [outcome.results[0].unitId];
    const winner = outcome.results[0].unitId;
    const strip: UnitTypeId[] = [];
    for (let i = 0; i < REEL_LENGTH; i++) {
      if (i === WIN_INDEX) {
        strip.push(winner);
      } else {
        // Place occasional high-tier teasers near the winner for suspense
        const nearWin = i === WIN_INDEX - 1 || i === WIN_INDEX + 1 || i === WIN_INDEX - 2;
        if (nearWin && Math.random() < 0.42) {
          const shinyPool = pool.filter((u) => RARITY_RANK[getUnitRarity(u)] >= 4);
          strip.push(
            shinyPool.length > 0
              ? shinyPool[Math.floor(Math.random() * shinyPool.length)]
              : pool[Math.floor(Math.random() * pool.length)],
          );
        } else {
          strip.push(pool[Math.floor(Math.random() * pool.length)]);
        }
      }
    }
    return strip;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey, isSingle, banner.featured, outcome.results]);

  const landingJitter = useMemo(
    () => (Math.random() - 0.5) * (CARD_W * 0.52),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rollKey],
  );

  const particles = useMemo(
    () =>
      buildParticles(
        bestIsUltra ? 36 : bestResult.rarity === 'mythic' ? 28 : bestResult.rarity === 'legendary' ? 22 : 14,
        bestRarityMeta.colorHex,
        bestIsUltra,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rollKey, bestIsUltra, bestResult.rarity, bestRarityMeta.colorHex],
  );

  const ensureAudio = useCallback(() => {
    if (mutedRef.current) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = createAudioCtx();
    }
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const clearScheduled = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    for (const t of timersRef.current) {
      window.clearTimeout(t);
    }
    timersRef.current = [];
  }, []);

  const finishToReveal = useCallback(() => {
    clearScheduled();
    setPhase('reveal');
    if (isSingle) {
      setRevealedCount(1);
    } else {
      setRevealedCount(outcome.results.length);
    }
    onPhaseChangeRef.current?.('reveal', bestIsUltra ? 0xfde047 : bestRarityMeta.colorNum);
    playRevealFanfare(ensureAudio(), bestResult.rarity, bestIsUltra);
  }, [
    clearScheduled,
    isSingle,
    outcome.results.length,
    bestIsUltra,
    bestRarityMeta.colorNum,
    bestResult.rarity,
    ensureAudio,
  ]);

  // Main animation lifecycle triggered for each rollKey
  useEffect(() => {
    clearScheduled();
    setErrorMsg(null);
    lastTickIdxRef.current = -1;
    onPhaseChangeRef.current?.('start', bestIsUltra ? 0xfde047 : bestRarityMeta.colorNum);

    if (isSingle) {
      setPhase('reel');
      setRevealedCount(0);
      const startX = CARD_W / 2;
      const targetX = WIN_INDEX * CARD_STEP + CARD_W / 2 + landingJitter;
      setReelX(startX);
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / REEL_DURATION_MS);
        const eased = 1 - Math.pow(1 - t, 4.15);
        const curX = startX + (targetX - startX) * eased;
        setReelX(curX);

        const idx = Math.min(
          REEL_LENGTH - 1,
          Math.max(0, Math.floor((curX - CARD_W / 2 + CARD_STEP * 0.5) / CARD_STEP)),
        );
        if (idx !== lastTickIdxRef.current) {
          lastTickIdxRef.current = idx;
          setCenterIndex(idx);
          const passUnit = reelStrip[idx];
          const passRank = passUnit ? RARITY_RANK[getUnitRarity(passUnit)] : 1;
          const baseFreq = 260 + passRank * 55 + (1 - t) * 120;
          playTone(ensureAudio(), baseFreq, 0.045, 'triangle', 0.045);
        }

        if (t < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          const pauseTimer = window.setTimeout(() => {
            setPhase('reveal');
            setRevealedCount(1);
            onPhaseChangeRef.current?.('reveal', bestIsUltra ? 0xfde047 : bestRarityMeta.colorNum);
            playRevealFanfare(ensureAudio(), bestResult.rarity, bestIsUltra);
          }, 210);
          timersRef.current.push(pauseTimer);
        }
      };

      rafRef.current = requestAnimationFrame(step);
    } else {
      // 10× pull: energy charge orb -> sequential card flips
      setPhase('charge');
      setRevealedCount(0);
      const ctx = ensureAudio();
      playTone(ctx, 180, 0.95, 'sine', 0.06, 0, 560);
      playTone(ctx, 270, 0.95, 'triangle', 0.04, 0.05, 840);

      const revealStart = window.setTimeout(() => {
        setPhase('reveal');
        onPhaseChangeRef.current?.('reveal', bestIsUltra ? 0xfde047 : bestRarityMeta.colorNum);
        outcome.results.forEach((r, idx) => {
          const cardTimer = window.setTimeout(() => {
            setRevealedCount(idx + 1);
            const rRank = RARITY_RANK[r.rarity];
            if (r.unitId === ULTRA_RARE_UNIT_ID || rRank >= 4) {
              playRevealFanfare(ensureAudio(), r.rarity, r.unitId === ULTRA_RARE_UNIT_ID);
            } else {
              playTone(ensureAudio(), 340 + rRank * 75 + idx * 14, 0.14, 'triangle', 0.055);
            }
          }, idx * 125);
          timersRef.current.push(cardTimer);
        });
      }, CHARGE_DURATION_MS);
      timersRef.current.push(revealStart);
    }

    return () => {
      clearScheduled();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey]);

  // Stop 3D machine boost when unmounting
  useEffect(() => {
    return () => {
      clearScheduled();
      onPhaseChangeRef.current?.('stop');
      audioCtxRef.current?.close().catch(() => {});
    };
  }, [clearScheduled]);

  const handleRollAgain = (count: 1 | 10) => {
    const cost = count === 1 ? SUMMON_COST_SINGLE : SUMMON_COST_MULTI;
    if (coins < cost) {
      setErrorMsg(`Potrzebujesz ${formatCoins(cost)} Monet!`);
      return;
    }
    setErrorMsg(null);
    onRollAgain(count);
  };

  const passingUnit = isSingle ? reelStrip[centerIndex] : undefined;
  const passingRarity = passingUnit ? getUnitRarity(passingUnit) : 'common';
  const passingColor =
    passingUnit === ULTRA_RARE_UNIT_ID
      ? '#fde047'
      : RARITY_META[passingRarity].colorHex;

  const singleResult = outcome.results[0];
  const singleDef = UNIT_DEFINITIONS[singleResult.unitId];
  const singleDps = getUnitDps(singleResult.unitId);
  const singleChance = banner.chances[singleResult.unitId] ?? 0;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060912]/90 backdrop-blur-md p-4 select-none overflow-hidden"
      onClick={() => {
        if (phase === 'reel' || phase === 'charge') finishToReveal();
      }}
    >
      {/* Radial background glow matching current passing or winning rarity */}
      <div
        className={`pointer-events-none absolute inset-0 transition-colors duration-300 ${
          phase === 'reveal' && bestIsUltra ? 'animate-summon-rainbow' : ''
        }`}
        style={{
          background:
            phase === 'reveal'
              ? `radial-gradient(circle at 50% 48%, ${bestRarityMeta.colorHex}3d 0%, ${bestRarityMeta.colorHex}12 36%, transparent 72%)`
              : `radial-gradient(circle at 50% 50%, ${(isSingle ? passingColor : bestRarityMeta.colorHex)}2b 0%, transparent 65%)`,
        }}
      />

      {/* Screen flash on reveal */}
      {phase === 'reveal' && (
        <div
          key={`flash-${rollKey}`}
          className="pointer-events-none absolute inset-0 animate-summon-flash"
          style={{
            background: bestIsUltra
              ? 'radial-gradient(circle, #fef08a 0%, #fb7185 55%, transparent 100%)'
              : `radial-gradient(circle, #ffffff 0%, ${bestRarityMeta.colorHex}aa 45%, transparent 100%)`,
          }}
        />
      )}

      {/* Top Controls */}
      <div
        className="pointer-events-auto absolute top-4 right-4 flex items-center gap-2 z-20"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer transition-colors"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {(phase === 'reel' || phase === 'charge') && (
          <button
            type="button"
            onClick={finishToReveal}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 text-xs font-bold text-white cursor-pointer transition-colors"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Pomiń</span>
          </button>
        )}

        {phase === 'reveal' && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* PHASE 1A: 1× ROULETTE REEL */}
      {phase === 'reel' && (
        <div
          className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 text-cyan-200">
            <Sparkles className="w-5 h-5 animate-pulse" />
            <h2 className="text-lg sm:text-xl font-extrabold tracking-wide uppercase text-white">
              Losowanie postaci...
            </h2>
          </div>

          {/* Reel Frame */}
          <div
            className="relative w-full h-[186px] rounded-2xl border-2 bg-[#0a101d]/95 overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
            style={{
              borderColor: `${passingColor}99`,
              boxShadow: `0 0 42px ${passingColor}38, 0 24px 80px rgba(0,0,0,0.85)`,
            }}
          >
            {/* Left/Right dark vignette fade */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-24 sm:w-36 bg-gradient-to-r from-[#0a101d] via-[#0a101d]/80 to-transparent z-10" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-24 sm:w-36 bg-gradient-to-l from-[#0a101d] via-[#0a101d]/80 to-transparent z-10" />

            {/* Center Needle Marker */}
            <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center justify-between">
              <div className="w-0 h-0 border-l-[9px] border-r-[9px] border-t-[13px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_0_8px_rgba(253,224,71,0.9)]" />
              <div className="w-[3px] flex-1 bg-gradient-to-b from-amber-300 via-white to-amber-300 shadow-[0_0_16px_rgba(253,224,71,0.95)]" />
              <div className="w-0 h-0 border-l-[9px] border-r-[9px] border-b-[13px] border-l-transparent border-r-transparent border-b-amber-300 drop-shadow-[0_0_8px_rgba(253,224,71,0.9)]" />
            </div>

            {/* Moving Card Track */}
            <div
              className="absolute top-1/2 left-1/2 flex items-center will-change-transform"
              style={{
                gap: `${CARD_GAP}px`,
                transform: `translate3d(${-reelX}px, -50%, 0)`,
              }}
            >
              {reelStrip.map((uid, idx) => {
                const def = UNIT_DEFINITIONS[uid];
                const rar = getUnitRarity(uid);
                const rMeta = RARITY_META[rar];
                const isUltra = uid === ULTRA_RARE_UNIT_ID;
                const activeCenter = idx === centerIndex;
                return (
                  <div
                    key={`${uid}-${idx}`}
                    style={{
                      width: `${CARD_W}px`,
                      boxShadow: activeCenter ? `0 0 22px ${rMeta.colorHex}66` : undefined,
                    }}
                    className={`shrink-0 h-[142px] rounded-xl border-2 p-2.5 flex flex-col items-center justify-between text-center transition-transform duration-100 ${
                      isUltra
                        ? 'border-yellow-300 bg-gradient-to-b from-amber-900/90 via-rose-950/90 to-purple-950/90'
                        : rMeta.borderClass
                    } ${activeCenter ? 'scale-105' : 'opacity-90'}`}
                  >
                    <span
                      className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded border uppercase tracking-wide ${
                        isUltra
                          ? 'bg-yellow-400/30 text-yellow-200 border-yellow-300/80'
                          : rMeta.badgeClass
                      }`}
                    >
                      {isUltra ? 'SEKRETNA' : rMeta.label}
                    </span>

                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center border border-white/15"
                      style={{
                        background: `radial-gradient(circle, ${rMeta.colorHex}33, rgba(0,0,0,0.45))`,
                      }}
                    >
                      <UnitIcon type={uid} className="w-7 h-7" />
                    </div>

                    <div className="w-full text-[11px] font-extrabold text-white leading-tight line-clamp-2">
                      {def.name}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <span className="text-[11px] font-semibold text-slate-300/85">
            Kliknij gdziekolwiek lub naciśnij „Pomiń”, aby od razu odkryć wynik
          </span>
        </div>
      )}

      {/* PHASE 1B: 10× ENERGY CHARGE */}
      {phase === 'charge' && (
        <div
          className="relative z-10 flex flex-col items-center justify-center gap-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative w-56 h-56 flex items-center justify-center">
            <div
              className="absolute inset-0 rounded-full border-4 border-dashed animate-summon-rays"
              style={{ borderColor: `${bestRarityMeta.colorHex}aa` }}
            />
            <div
              className="absolute inset-5 rounded-full border-2 animate-summon-rays-rev"
              style={{ borderColor: '#ffffff66' }}
            />
            <div
              className="absolute inset-8 rounded-full animate-summon-ring"
              style={{ border: `3px solid ${bestRarityMeta.colorHex}` }}
            />
            <div
              className={`relative w-28 h-28 rounded-full flex items-center justify-center animate-summon-orb shadow-2xl ${
                bestIsUltra ? 'animate-summon-rainbow' : ''
              }`}
              style={{
                background: `radial-gradient(circle at 35% 35%, #ffffff 0%, ${bestRarityMeta.colorHex} 45%, #090d16 100%)`,
                boxShadow: `0 0 65px ${bestRarityMeta.colorHex}cc, 0 0 110px ${bestRarityMeta.colorHex}66`,
              }}
            >
              <Sparkles className="w-12 h-12 text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.9)]" />
            </div>
          </div>

          <div className="text-center">
            <h2 className="text-2xl font-extrabold text-white tracking-wide">
              Przyzywanie 10 postaci...
            </h2>
            <p className="text-xs font-semibold text-amber-200/90 mt-1">
              Maszyna ładuje energię...
            </p>
          </div>
        </div>
      )}

      {/* PHASE 2: REVEAL (1× SPOTLIGHT OR 10× FLIP GRID) */}
      {phase === 'reveal' && (
        <div
          className={`relative z-10 w-full max-w-3xl flex flex-col items-center gap-5 ${
            isHighTier ? 'animate-summon-shake' : ''
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* 1× SHOWCASE */}
          {isSingle ? (
            <div className="relative flex flex-col items-center">
              {/* Rotating sunburst rays */}
              <div
                className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full opacity-40 ${
                  bestIsUltra ? 'animate-summon-rays' : 'animate-summon-rays'
                }`}
                style={{
                  background: bestIsUltra
                    ? 'repeating-conic-gradient(from 0deg, #fde04788 0deg 14deg, transparent 14deg 28deg, #fb718588 28deg 42deg, transparent 42deg 56deg)'
                    : `repeating-conic-gradient(from 0deg, ${bestRarityMeta.colorHex}88 0deg 14deg, transparent 14deg 30deg)`,
                  maskImage: 'radial-gradient(circle, black 10%, transparent 70%)',
                  WebkitMaskImage: 'radial-gradient(circle, black 10%, transparent 70%)',
                }}
              />

              {/* Shockwave rings */}
              <div
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full animate-summon-ring"
                style={{ border: `4px solid ${bestRarityMeta.colorHex}` }}
              />
              {isHighTier && (
                <div
                  className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full animate-summon-ring-delay"
                  style={{ border: '3px solid #ffffff' }}
                />
              )}

              {/* Burst particles */}
              <div className="pointer-events-none absolute top-1/2 left-1/2 w-0 h-0">
                {particles.map((p) => (
                  <span
                    key={p.id}
                    className="absolute rounded-full animate-summon-particle"
                    style={
                      {
                        width: `${p.size}px`,
                        height: `${p.size}px`,
                        backgroundColor: p.color,
                        boxShadow: `0 0 10px ${p.color}`,
                        '--tx': p.tx,
                        '--ty': p.ty,
                        '--dur': p.dur,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>

              {/* Big Showcase Card */}
              <div
                className={`relative w-[270px] sm:w-[310px] rounded-3xl border-2 p-6 flex flex-col items-center text-center gap-3.5 animate-summon-card-pop shadow-2xl ${
                  bestIsUltra
                    ? 'border-yellow-300 bg-gradient-to-b from-amber-950/95 via-rose-950/95 to-purple-950/95'
                    : bestRarityMeta.borderClass
                }`}
                style={{
                  boxShadow: bestIsUltra
                    ? '0 0 70px rgba(253,224,71,0.7), 0 0 120px rgba(244,63,94,0.45)'
                    : `0 0 55px ${bestRarityMeta.colorHex}66`,
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${
                      bestIsUltra
                        ? 'bg-yellow-400/30 text-yellow-200 border-yellow-300'
                        : bestRarityMeta.badgeClass
                    }`}
                  >
                    {bestIsUltra ? 'JACKPOT · SEKRETNA!' : bestRarityMeta.label}
                  </span>
                  {!singleResult.isDuplicate ? (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/30 border border-emerald-300/70 text-emerald-200">
                      NOWA!
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-300/60 text-amber-200 font-mono-tabular">
                      DUPLIKAT +{formatCoins(singleResult.refundCoins)}
                    </span>
                  )}
                </div>

                <div
                  className="w-24 h-24 rounded-2xl flex items-center justify-center border-2 border-white/25 shadow-inner"
                  style={{
                    background: `radial-gradient(circle, ${bestRarityMeta.colorHex}55 0%, rgba(0,0,0,0.5) 100%)`,
                    boxShadow: `0 0 32px ${bestRarityMeta.colorHex}55`,
                  }}
                >
                  <UnitIcon type={singleResult.unitId} className="w-14 h-14" />
                </div>

                <div>
                  <h3 className="text-2xl font-extrabold text-white leading-tight">
                    {singleDef.name}
                  </h3>
                  <div className="mt-1.5 flex items-center justify-center gap-2 text-xs font-mono-tabular">
                    <span className="font-extrabold text-emerald-300">
                      {singleDps > 0 ? `${formatDps(singleDps)} DPS` : 'Dochód'}
                    </span>
                    <span className="text-slate-500">·</span>
                    <span className="text-amber-200">
                      Szansa {formatDropChance(singleChance)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* 10× FLIP GRID */
            <div className="w-full space-y-4">
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-extrabold text-white flex items-center justify-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                  <span>Wyniki losowania (10×)</span>
                </h2>
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
                  <span className="text-emerald-300">
                    Nowe: {outcome.newlyUnlockedCount}
                  </span>
                  {outcome.totalRefund > 0 && (
                    <span className="text-amber-300 font-mono-tabular">
                      Zwrot duplikatów: +{formatCoins(outcome.totalRefund)} Monet
                    </span>
                  )}
                  <span
                    className="px-2 py-0.5 rounded border text-[10px]"
                    style={{
                      color: bestRarityMeta.colorHex,
                      borderColor: `${bestRarityMeta.colorHex}88`,
                      backgroundColor: `${bestRarityMeta.colorHex}1f`,
                    }}
                  >
                    Najlepsza: {UNIT_DEFINITIONS[bestResult.unitId].name}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {outcome.results.map((r, i) => {
                  if (i >= revealedCount) {
                    return (
                      <div
                        key={`pending-${i}`}
                        className="h-[132px] rounded-xl border border-white/15 bg-slate-900/80 flex items-center justify-center"
                      >
                        <Sparkles className="w-5 h-5 text-cyan-300/40 animate-pulse" />
                      </div>
                    );
                  }
                  const rMeta = RARITY_META[r.rarity];
                  const isUltra = r.unitId === ULTRA_RARE_UNIT_ID;
                  const isBest =
                    r.unitId === bestResult.unitId && RARITY_RANK[r.rarity] >= 3;
                  return (
                    <div
                      key={`${r.unitId}-${i}-${rollKey}`}
                      className={`relative h-[132px] rounded-xl border-2 p-2.5 flex flex-col items-center justify-between text-center animate-summon-card-flip ${
                        isUltra
                          ? 'border-yellow-300 bg-gradient-to-b from-amber-950/95 via-rose-950/90 to-purple-950/95 ring-2 ring-yellow-300/70'
                          : rMeta.borderClass
                      } ${isBest ? 'ring-2 ring-amber-300/70' : ''}`}
                      style={{
                        boxShadow:
                          RARITY_RANK[r.rarity] >= 4 || isUltra
                            ? `0 0 26px ${rMeta.colorHex}66`
                            : undefined,
                      }}
                    >
                      <span
                        className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded border uppercase ${
                          isUltra
                            ? 'bg-yellow-400/30 text-yellow-200 border-yellow-300/80'
                            : rMeta.badgeClass
                        }`}
                      >
                        {isUltra ? 'SEKRETNA' : rMeta.label}
                      </span>

                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center border border-white/15"
                        style={{
                          background: `radial-gradient(circle, ${rMeta.colorHex}44, rgba(0,0,0,0.45))`,
                        }}
                      >
                        <UnitIcon type={r.unitId} className="w-5 h-5" />
                      </div>

                      <div className="w-full space-y-1">
                        <div className="text-[10px] font-extrabold text-white leading-tight line-clamp-2">
                          {UNIT_DEFINITIONS[r.unitId].name}
                        </div>
                        {r.isDuplicate ? (
                          <span className="inline-block text-[9px] font-bold font-mono-tabular text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded">
                            +{formatCoins(r.refundCoins)}
                          </span>
                        ) : (
                          <span className="inline-block text-[9px] font-extrabold text-emerald-300 bg-emerald-500/25 px-1.5 py-0.5 rounded">
                            NOWA!
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="px-3.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-xs font-bold text-rose-200">
              {errorMsg}
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/50 border border-amber-300/35 text-xs font-extrabold font-mono-tabular text-amber-200">
              <Coins className="w-3.5 h-3.5 text-amber-300" />
              <span>{formatCoins(coins)}</span>
            </div>

            <button
              type="button"
              onClick={() => handleRollAgain(1)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:brightness-110 text-slate-950 text-xs font-extrabold cursor-pointer transition-all shadow-lg"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>1× ({SUMMON_COST_SINGLE})</span>
            </button>

            <button
              type="button"
              onClick={() => handleRollAgain(10)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 hover:brightness-110 text-slate-950 text-xs font-extrabold cursor-pointer transition-all shadow-lg"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>10× ({SUMMON_COST_MULTI})</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-white/12 hover:bg-white/22 border border-white/20 text-xs font-extrabold text-white cursor-pointer transition-all"
            >
              Zamknij
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
