import React, { useState } from 'react';
import {
  Bomb,
  Camera,
  Clock,
  Flame,
  FlaskConical,
  Gift,
  Rocket,
  Target,
  Tv,
  Volume2,
  Zap,
} from 'lucide-react';
import { formatDps, getUnitDps, UNIT_DEFINITIONS, UnitTypeId } from '../scene/units';
import { getUnitAccentHex } from '../game/meta';
import { HoverUnitState, UnitHoverTooltip } from './UnitHoverTooltip';

/** Crisp compact icon used in inventory/summon cards. */
export function UnitIcon({ type, className = 'w-4 h-4' }: { type: UnitTypeId; className?: string }) {
  const color = getUnitAccentHex(type);
  const style = { color };
  switch (type) {
    case 'grenadier':
      return <Bomb className={className} style={style} />;
    case 'archer':
      return <Target className={className} style={style} />;
    case 'uzi':
    case 'drillman':
    case 'titan_drillman':
      return <Zap className={className} style={style} />;
    case 'sniper':
    case 'tv_man':
    case 'titan_tv_man':
    case 'upgraded_titan_tv_man':
      return <Tv className={className} style={style} />;
    case 'scientist':
      return <FlaskConical className={className} style={style} />;
    case 'rpg':
      return <Rocket className={className} style={style} />;
    case 'miniguner':
    case 'clockman':
    case 'titan_clockman':
    case 'upgraded_titan_clockman':
      return <Clock className={className} style={style} />;
    case 'flamethrower':
    case 'upgraded_titan_drillman':
      return <Flame className={className} style={style} />;
    case 'santa_tv_man':
      return <Gift className={className} style={style} />;
    case 'speakerman':
    case 'large_speakerman':
    case 'titan_speakerman':
    case 'upgraded_titan_speakerman':
      return <Volume2 className={className} style={style} />;
    default:
      return <Camera className={className} style={style} />;
  }
}

/** High-detail glossy SVG unit portrait for the loadout bar and Units inventory modal. */
export function UnitPortrait({ type }: { type: UnitTypeId }) {
  const isTitan = type.includes('titan');
  const accent = getUnitAccentHex(type);

  // Classic Cameraman (dark suit, white shirt, black tie, rectangular CCTV security camera head)
  if (type === 'cameraman') {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
        {/* Shoulders & dark navy suit */}
        <rect x="14" y="34" width="36" height="26" rx="4" fill="#1e293b" stroke="#020617" strokeWidth="2" />
        {/* White V-shirt */}
        <polygon points="24,34 40,34 32,52" fill="#f8fafc" />
        {/* Black tie */}
        <path d="M30 35 L34 35 L35 52 L32 56 L29 52 Z" fill="#0f172a" />
        {/* Boxy grey CCTV camera housing */}
        <rect x="13" y="10" width="38" height="23" rx="4" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2.5" />
        <rect x="16" y="14" width="25" height="15" rx="2" fill="#0f172a" />
        {/* Glowing camera lens */}
        <circle cx="28.5" cy="21.5" r="5.5" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
        <circle cx="26.5" cy="19.5" r="1.8" fill="#bae6fd" />
        {/* Recording LED */}
        <circle cx="45" cy="18" r="2.2" fill="#ef4444" />
      </svg>
    );
  }

  // Iconic TELA Speakerman (white/icy shirt, bright red tie, rounded black speaker head)
  if (type === 'speakerman') {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
        {/* Shoulders & icy white shirt */}
        <rect x="14" y="34" width="36" height="26" rx="4" fill="#dcebff" stroke="#1e293b" strokeWidth="2" />
        {/* Shirt collar */}
        <path d="M24 34 L32 42 L40 34" fill="none" stroke="#64748b" strokeWidth="2" />
        {/* Bright red tie */}
        <path d="M30 37 L34 37 L35 55 L32 59 L29 55 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
        {/* Rounded black TELA speaker head */}
        <rect x="12" y="8" width="40" height="27" rx="8" fill="#1e2430" stroke="#0b0f17" strokeWidth="2.5" />
        {/* Silver woofer bezel */}
        <circle cx="30" cy="21.5" r="9.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.4" />
        <circle cx="30" cy="21.5" r="5.2" fill="#020617" />
        <circle cx="28" cy="19.5" r="1.9" fill="#93c5fd" />
        {/* TELA print */}
        <text x="41" y="23.5" fill="#f8fafc" fontSize="5.5" fontWeight="900" fontFamily="sans-serif">
          TELA
        </text>
      </svg>
    );
  }

  // Speakerman family (crimson red accent & speaker woofers)
  if (
    type === 'large_speakerman' ||
    type === 'titan_speakerman' ||
    type === 'upgraded_titan_speakerman' ||
    type === 'grenadier' ||
    type === 'uzi' ||
    type === 'rpg' ||
    type === 'flamethrower'
  ) {
    const red = type.includes('titan') || type === 'rpg' || type === 'flamethrower' ? '#ef4444' : '#dc2626';
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]">
        {isTitan && (
          <>
            <rect x="5" y="10" width="11" height="32" rx="2" fill="#111827" stroke="#030712" strokeWidth="2" />
            <circle cx="10.5" cy="19" r="3.5" fill={red} />
            <circle cx="10.5" cy="31" r="3.5" fill={red} />
            <rect x="48" y="10" width="11" height="32" rx="2" fill="#111827" stroke="#030712" strokeWidth="2" />
            <circle cx="53.5" cy="19" r="3.5" fill={red} />
            <circle cx="53.5" cy="31" r="3.5" fill={red} />
          </>
        )}
        <rect x="16" y="34" width="32" height="26" rx="4" fill={isTitan ? '#7f1d1d' : '#27272a'} stroke="#09090b" strokeWidth="2" />
        <circle cx="32" cy="46" r="6" fill={red} stroke="#fca5a5" strokeWidth="1.5" />
        <rect x="18" y="10" width="28" height="24" rx="4" fill="#18181b" stroke="#09090b" strokeWidth="2.5" />
        <circle cx="32" cy="22" r="8" fill="#27272a" stroke={red} strokeWidth="2.4" />
        <circle cx="32" cy="22" r="3.6" fill={type.includes('upgraded') ? '#ff4d6d' : '#e5e7eb'} />
      </svg>
    );
  }

  // TV Man family (glowing CRT static screen + purple core)
  if (
    type === 'tv_man' ||
    type === 'titan_tv_man' ||
    type === 'upgraded_titan_tv_man' ||
    type === 'sniper' ||
    type === 'santa_tv_man'
  ) {
    const glow = type === 'santa_tv_man' ? '#fbbf24' : '#c084fc';
    const suit = type === 'santa_tv_man' ? '#b91c1c' : '#11101d';
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]">
        {type === 'upgraded_titan_tv_man' && (
          <>
            <polygon points="8,6 19,26 12,28" fill="#a855f7" stroke="#581c87" strokeWidth="1" />
            <polygon points="56,6 45,26 52,28" fill="#a855f7" stroke="#581c87" strokeWidth="1" />
          </>
        )}
        <rect x="15" y="34" width="34" height="26" rx="4" fill={suit} stroke="#09090b" strokeWidth="2" />
        <circle cx="32" cy="46" r="5.5" fill={glow} />
        <circle cx="32" cy="46" r="2.6" fill="#fdf4ff" />
        <rect x="10" y="10" width="44" height="25" rx="4" fill="#1e1b2e" stroke="#0b0714" strokeWidth="2.5" />
        <rect x="14" y="14" width="36" height="17" rx="2" fill={type === 'santa_tv_man' ? '#fef3c7' : '#f3e8ff'} stroke={glow} strokeWidth="1.5" />
        {type === 'santa_tv_man' && (
          <path d="M18 10 L32 2 L46 10 Z" fill="#dc2626" stroke="#f8fafc" strokeWidth="2" />
        )}
      </svg>
    );
  }

  // Clockman family (golden ornate Roman clock face)
  if (
    type === 'clockman' ||
    type === 'titan_clockman' ||
    type === 'upgraded_titan_clockman' ||
    type === 'miniguner'
  ) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]">
        {type === 'upgraded_titan_clockman' && (
          <>
            <polygon points="6,14 20,24 14,38 4,30" fill="#fef08a" stroke="#b45309" strokeWidth="1.5" />
            <polygon points="58,14 44,24 50,38 60,30" fill="#fef08a" stroke="#b45309" strokeWidth="1.5" />
          </>
        )}
        <rect x="16" y="36" width="32" height="24" rx="4" fill={isTitan ? '#d97706' : '#292524'} stroke="#78350f" strokeWidth="2" />
        <circle cx="32" cy="48" r="5" fill="#fef08a" stroke="#92400e" strokeWidth="1.5" />
        {/* Alarm bells on top */}
        <circle cx="21" cy="11" r="5" fill="#facc15" stroke="#78350f" strokeWidth="1.5" />
        <circle cx="43" cy="11" r="5" fill="#facc15" stroke="#78350f" strokeWidth="1.5" />
        <circle cx="32" cy="23" r="13.5" fill="#fef9c3" stroke="#eab308" strokeWidth="3.5" />
        <line x1="32" y1="23" x2="32" y2="14" stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="32" y1="23" x2="39" y2="25" stroke="#b45309" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  // Drillman family (crimson dragon drill or bright gold mecha drill)
  if (
    type === 'drillman' ||
    type === 'titan_drillman' ||
    type === 'upgraded_titan_drillman' ||
    type === 'archer'
  ) {
    const isCrimson = type === 'upgraded_titan_drillman';
    const body = isCrimson ? '#b91c1c' : '#d97706';
    const tip = isCrimson ? '#e2e8f0' : '#facc15';
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]">
        <rect x="15" y="34" width="34" height="26" rx="4" fill={isCrimson ? '#7f1d1d' : '#78350f'} stroke="#09090b" strokeWidth="2" />
        <circle cx="32" cy="46" r="6" fill={isCrimson ? '#ff3b5c' : '#fbbf24'} stroke="#fef08a" strokeWidth="1.5" />
        {/* Side drill spikes */}
        {isTitan && (
          <>
            <polygon points="4,40 16,32 16,48" fill={tip} stroke="#0f172a" strokeWidth="1.5" />
            <polygon points="60,40 48,32 48,48" fill={tip} stroke="#0f172a" strokeWidth="1.5" />
          </>
        )}
        {/* Massive conical drill head */}
        <ellipse cx="26" cy="21" rx="11" ry="10" fill={body} stroke="#0f172a" strokeWidth="2" />
        <polygon points="28,11 56,21 28,31" fill={tip} stroke="#334155" strokeWidth="2" />
        <line x1="35" y1="13" x2="35" y2="29" stroke="#475569" strokeWidth="2" />
        <line x1="42" y1="16" x2="42" y2="26" stroke="#475569" strokeWidth="2" />
      </svg>
    );
  }

  // Cameraman / Titan Cameraman / Scientist / Police / Base / Homeless
  const torso =
    type === 'policeman'
      ? '#1d4ed8'
      : type === 'scientist'
        ? '#f1f5f9'
        : type === 'homeless'
          ? '#78350f'
          : '#0f172a';
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]">
      {isTitan && (
        <>
          <rect x="6" y="14" width="10" height="22" rx="2" fill="#1e293b" stroke="#020617" strokeWidth="2" />
          <rect x="48" y="14" width="10" height="22" rx="2" fill="#1e293b" stroke="#020617" strokeWidth="2" />
        </>
      )}
      <rect x="15" y="34" width="34" height="26" rx="4" fill={torso} stroke="#020617" strokeWidth="2" />
      <circle cx="32" cy="46" r="6" fill={accent} stroke="#e0f2fe" strokeWidth="1.5" />
      <rect x="17" y="10" width="30" height="23" rx="5" fill="#1e293b" stroke="#020617" strokeWidth="2.4" />
      <circle cx="32" cy="21.5" r="7.5" fill={accent} stroke="#bae6fd" strokeWidth="2" />
      <circle cx="30" cy="19.5" r="2.2" fill="#ffffff" />
    </svg>
  );
}

interface LoadoutBarProps {
  loadout: Array<UnitTypeId | null>;
  mode: 'lobby' | 'game';
  cash?: number;
  gems?: number;
  wins?: number;
  unlimitedCash?: boolean;
  placingUnit?: UnitTypeId | null;
  unitCounts?: Record<UnitTypeId, number>;
  onSelectSlot?: (unitId: UnitTypeId, slotIndex: number) => void;
  onEmptySlotClick?: (slotIndex: number) => void;
  stopCanvasEvent?: (e: React.SyntheticEvent) => void;
}

export const LoadoutBar: React.FC<LoadoutBarProps> = ({
  loadout,
  mode,
  cash = 0,
  gems = 0,
  wins = 0,
  unlimitedCash = false,
  placingUnit = null,
  unitCounts,
  onSelectSlot,
  onEmptySlotClick,
  stopCanvasEvent,
}) => {
  const [hoverUnit, setHoverUnit] = useState<HoverUnitState | null>(null);
  const formattedCash =
    mode === 'game' && unlimitedCash
      ? '∞'
      : Math.max(0, Math.floor(cash)).toLocaleString('en-US');

  return (
    <div
      onPointerDown={stopCanvasEvent}
      onWheel={stopCanvasEvent}
      className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 max-w-[calc(100vw-16px)] select-none"
      aria-label="Wybrane 5 postaci"
    >
      {/* Currency row matching close-up coin pill */}
      <div className="flex items-center gap-3">
        {/* Chunky 3D Gold Coin Pill */}
        <div
          title={mode === 'lobby' ? 'Monety' : 'Kasa w meczu'}
          className="relative flex items-center pl-8 pr-4 h-8 rounded-full bg-white border-[2.5px] border-[#facc15] shadow-[0_3px_10px_rgba(0,0,0,0.3)]"
        >
          <svg
            viewBox="0 0 40 40"
            className="absolute -left-2.5 w-10 h-10 shrink-0 drop-shadow-[0_0_2px_#facc15]"
          >
            {/* Black outer coin silhouette */}
            <ellipse cx="19" cy="20" rx="15" ry="17" fill="#0f172a" />
            {/* 3D orange side edge */}
            <ellipse cx="16.5" cy="20" rx="11.5" ry="13.5" fill="#d97706" />
            <ellipse cx="16.5" cy="24" rx="10.5" ry="9" fill="#b45309" />
            {/* Front bright yellow face */}
            <ellipse cx="21" cy="20" rx="11" ry="13.5" fill="#facc15" />
            {/* Inner recessed oval */}
            <ellipse cx="21" cy="20" rx="7.2" ry="9.5" fill="#ea580c" />
            <ellipse cx="22" cy="20" rx="5.5" ry="7.6" fill="#f59e0b" />
          </svg>
          <span
            className="text-lg font-black font-mono-tabular leading-none tracking-tight text-white"
            style={{
              WebkitTextStroke: '3px #6b6305',
              paintOrder: 'stroke fill',
            }}
          >
            {formattedCash}
          </span>
        </div>

        {/* Gems & Wins shown only in Lobby alongside the Coin Pill */}
        {mode === 'lobby' && (
          <>
            <div
              title="Gemy"
              className="relative flex items-center pl-7 pr-3.5 h-7 rounded-full bg-white border-[2.5px] border-[#38bdf8] shadow-[0_3px_10px_rgba(0,0,0,0.28)]"
            >
              <svg
                viewBox="0 0 32 32"
                className="absolute -left-2.5 w-8 h-8 shrink-0 drop-shadow-[0_0_2px_#38bdf8]"
              >
                <polygon
                  points="16,2 29,11 22,29 10,29 3,11"
                  fill="#0f172a"
                />
                <polygon
                  points="16,5 26,12 20,26 12,26 6,12"
                  fill="#38bdf8"
                />
                <polygon points="16,5 25,12 16,15 7,12" fill="#bae6fd" />
              </svg>
              <span
                className="text-base font-black font-mono-tabular leading-none text-white"
                style={{
                  WebkitTextStroke: '2.5px #0369a1',
                  paintOrder: 'stroke fill',
                }}
              >
                {Math.max(0, Math.floor(gems))}
              </span>
            </div>

            <div
              title="Wygrane"
              className="relative flex items-center pl-7 pr-3.5 h-7 rounded-full bg-white border-[2.5px] border-[#facc15] shadow-[0_3px_10px_rgba(0,0,0,0.28)]"
            >
              <svg
                viewBox="0 0 32 32"
                className="absolute -left-2.5 w-8 h-8 shrink-0 drop-shadow-[0_0_2px_#facc15]"
              >
                <circle cx="16" cy="17" r="12" fill="#0f172a" />
                <circle cx="16" cy="17" r="9.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" />
                <circle cx="8" cy="7" r="3.4" fill="#facc15" stroke="#0f172a" strokeWidth="1.6" />
                <circle cx="24" cy="7" r="3.4" fill="#facc15" stroke="#0f172a" strokeWidth="1.6" />
                <line x1="16" y1="17" x2="16" y2="11" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="16" y1="17" x2="21" y2="18.5" stroke="#b45309" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              <span
                className="text-base font-black font-mono-tabular leading-none text-white"
                style={{
                  WebkitTextStroke: '2.5px #6b6305',
                  paintOrder: 'stroke fill',
                }}
              >
                {Math.max(0, Math.floor(wins))}
              </span>
            </div>
          </>
        )}
      </div>

      {/* 5 translucent frosted grey circular slots with bold black-outlined 1-5 & green-outlined white $PRICE */}
      <div className="flex items-center gap-2 sm:gap-3.5">
        {Array.from({ length: 5 }).map((_, idx) => {
          const unitId = loadout[idx] ?? null;
          if (!unitId) {
            return (
              <button
                key={`empty-${idx}`}
                type="button"
                onClick={() => onEmptySlotClick?.(idx)}
                className={`relative w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] rounded-full bg-[#64748b]/55 transition-transform ${
                  mode === 'lobby'
                    ? 'hover:bg-[#64748b]/72 hover:scale-105 cursor-pointer'
                    : 'cursor-default'
                }`}
                title={mode === 'lobby' ? 'Otwórz Units, aby dodać postać' : 'Pusty slot'}
              >
                <span
                  className="absolute -top-0.5 -left-1 z-10 text-xl sm:text-2xl font-black text-white leading-none font-sans"
                  style={{
                    WebkitTextStroke: '4px #0f172a',
                    paintOrder: 'stroke fill',
                  }}
                >
                  {idx + 1}
                </span>
              </button>
            );
          }

          const def = UNIT_DEFINITIONS[unitId];
          const dps = getUnitDps(unitId);
          const placedCount = unitCounts?.[unitId] ?? 0;
          const limitReached = def.limit !== undefined && placedCount >= def.limit;
          const affordable = mode === 'lobby' || unlimitedCash || cash >= def.cost;
          const isPlacing = mode === 'game' && placingUnit === unitId;
          const disabled = mode === 'game' && (!affordable || limitReached);

          return (
            <button
              key={`${unitId}-${idx}`}
              type="button"
              disabled={disabled}
              onClick={() => onSelectSlot?.(unitId, idx)}
              onMouseEnter={(e) =>
                setHoverUnit({ unitId, x: e.clientX, y: e.clientY })
              }
              onMouseMove={(e) =>
                setHoverUnit({ unitId, x: e.clientX, y: e.clientY })
              }
              onMouseLeave={() => setHoverUnit(null)}
              className={`relative flex items-center justify-center w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] rounded-full transition-all ${
                isPlacing
                  ? 'bg-[#22c55e]/55 ring-4 ring-[#4ade80] -translate-y-1.5 scale-105 cursor-pointer'
                  : disabled
                    ? 'bg-[#334155]/65 opacity-60 cursor-not-allowed'
                    : 'bg-[#64748b]/60 hover:bg-[#64748b]/78 hover:-translate-y-1 cursor-pointer'
              }`}
              aria-label={`${def.name} · $${def.cost} · ${dps > 0 ? `${formatDps(dps)} DPS` : 'Dochód'}`}
            >
              {/* Full-size unit bust/figure inside circle */}
              <div className="w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] scale-[1.08] pointer-events-none flex items-center justify-center">
                <UnitPortrait type={unitId} />
              </div>

              {/* Bold black-outlined top-left hotkey number */}
              <span
                className="absolute -top-0.5 -left-1 z-10 text-xl sm:text-2xl font-black text-white leading-none font-sans"
                style={{
                  WebkitTextStroke: '4px #0f172a',
                  paintOrder: 'stroke fill',
                }}
              >
                {idx + 1}
              </span>

              {/* Placed limit counter in game */}
              {def.limit !== undefined && mode === 'game' && (
                <span
                  className={`absolute top-0 right-0 z-10 text-[9px] font-black font-mono-tabular px-1.5 py-0.5 rounded-full border border-[#0f172a] leading-none ${
                    limitReached ? 'bg-rose-600 text-white' : 'bg-white text-[#0f172a]'
                  }`}
                >
                  {placedCount}/{def.limit}
                </span>
              )}

              {/* Crisp white $PRICE with thick bright green outline (or red if unaffordable) */}
              <span
                className="absolute -bottom-1.5 z-10 text-sm sm:text-base font-black leading-none tracking-tight text-white whitespace-nowrap"
                style={{
                  WebkitTextStroke: affordable ? '4px #16a34a' : '4px #dc2626',
                  paintOrder: 'stroke fill',
                }}
              >
                ${def.cost}
              </span>
            </button>
          );
        })}
      </div>
      <UnitHoverTooltip hover={hoverUnit} />
    </div>
  );
};
