import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crosshair, Sword, Timer, Zap } from 'lucide-react';
import { UNIT_DEFINITIONS, UnitTypeId } from '../scene/units';
import {
  getLevelDmgMult,
  getLevelFireRateMult,
  getLevelRangeMult,
  getMaxUnitLevel,
  getUnitRarity,
  UnitRarity,
} from '../game/meta';

export interface HoverUnitState {
  unitId: UnitTypeId;
  x: number;
  y: number;
}

const RARITY_CARD_META: Record<
  UnitRarity,
  { label: string; pillStyle: React.CSSProperties; existBase: string }
> = {
  common: {
    label: 'Common',
    pillStyle: {
      background: 'linear-gradient(180deg, #cbd5e1 0%, #64748b 100%)',
    },
    existBase: '3.8M',
  },
  rare: {
    label: 'Rare',
    pillStyle: {
      background: 'linear-gradient(180deg, #67e8f9 0%, #0284c7 100%)',
    },
    existBase: '1.4M',
  },
  epic: {
    label: 'Epic',
    pillStyle: {
      background: 'linear-gradient(180deg, #e879f9 0%, #9333ea 100%)',
    },
    existBase: '620k',
  },
  legendary: {
    label: 'Legendary',
    pillStyle: {
      background: 'linear-gradient(180deg, #fef08a 0%, #facc15 45%, #a16207 100%)',
    },
    existBase: '220k',
  },
  mythic: {
    label: 'Mythic',
    pillStyle: {
      background: 'linear-gradient(180deg, #fb7185 0%, #e11d48 55%, #881337 100%)',
    },
    existBase: '18k',
  },
};

function getRoleBadge(unitId: UnitTypeId): { label: string; bg: string } {
  const def = UNIT_DEFINITIONS[unitId];
  if (unitId === 'santa_tv_man') {
    return { label: 'FARM', bg: '#16a34a' };
  }
  if (unitId === 'small_camera_base') {
    return { label: 'SUMMON', bg: '#0284c7' };
  }
  if (
    def.aoeRadius ||
    unitId === 'tv_man' ||
    unitId === 'titan_tv_man' ||
    unitId === 'upgraded_titan_tv_man' ||
    unitId === 'titan_speakerman' ||
    unitId === 'upgraded_titan_speakerman' ||
    unitId === 'titan_cameraman' ||
    unitId === 'upgraded_titan_cameraman' ||
    unitId === 'titan_clockman' ||
    unitId === 'upgraded_titan_clockman' ||
    unitId === 'titan_drillman' ||
    unitId === 'upgraded_titan_drillman'
  ) {
    return { label: 'AOE', bg: '#dc2626' };
  }
  if (def.burnDamage) {
    return { label: 'BURN', bg: '#ea580c' };
  }
  return { label: 'ST', bg: '#334155' };
}

function getExistDisplay(unitId: UnitTypeId, rarity: UnitRarity): string {
  // Deterministic friendly count per unit so every tooltip looks consistent
  let hash = 0;
  for (let i = 0; i < unitId.length; i++) {
    hash = (hash * 31 + unitId.charCodeAt(i)) | 0;
  }
  const offset = Math.abs(hash) % 10;
  switch (rarity) {
    case 'mythic':
      return `${6 + offset * 2}k`;
    case 'legendary':
      return `${140 + offset * 22}k`;
    case 'epic':
      return `${410 + offset * 48}k`;
    case 'rare':
      return `${(1.1 + offset * 0.14).toFixed(1)}M`;
    default:
      return `${(2.8 + offset * 0.35).toFixed(1)}M`;
  }
}

function formatStatNum(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '0';
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  if (val >= 1000) return Math.round(val).toLocaleString('en-US');
  if (val >= 10) return String(Math.round(val));
  return val.toFixed(2).replace(/\.?0+$/, '');
}

function formatCooldown(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '0';
  if (val < 0.01) return val.toFixed(3).replace(/0+$/, '');
  return val.toFixed(2).replace(/\.?0+$/, '');
}

export const UnitHoverTooltip: React.FC<{ hover: HoverUnitState | null }> = ({
  hover,
}) => {
  const [viewport, setViewport] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  });

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (!hover || typeof document === 'undefined') return null;

  const def = UNIT_DEFINITIONS[hover.unitId];
  if (!def) return null;

  const rarity = getUnitRarity(hover.unitId);
  const rMeta = RARITY_CARD_META[rarity];
  const role = getRoleBadge(hover.unitId);
  const maxLvl = getMaxUnitLevel(hover.unitId);

  const lv1Dmg = Math.max(0, Math.round(def.damage * getLevelDmgMult(hover.unitId, 1)));
  const maxDmg = Math.max(0, Math.round(def.damage * getLevelDmgMult(hover.unitId, maxLvl)));

  const lv1Cd =
    def.fireInterval > 0
      ? def.fireInterval / Math.max(0.05, getLevelFireRateMult(hover.unitId, 1))
      : 0;
  const maxCd =
    def.fireInterval > 0
      ? def.fireInterval / Math.max(0.05, getLevelFireRateMult(hover.unitId, maxLvl))
      : 0;

  const lv1Range = Math.round(def.range * getLevelRangeMult(hover.unitId, 1));
  const maxRange = Math.round(def.range * getLevelRangeMult(hover.unitId, maxLvl));

  const lv1Dps = lv1Cd > 0 ? lv1Dmg / lv1Cd : 0;
  const maxDps = maxCd > 0 ? maxDmg / maxCd : 0;

  const existStr = getExistDisplay(hover.unitId, rarity);

  // Clamp tooltip cleanly inside viewport around cursor
  const cardW = 248;
  const cardH = 312;
  let left = hover.x + 18;
  if (left + cardW > viewport.w - 12) {
    left = hover.x - cardW - 18;
  }
  left = Math.max(10, Math.min(viewport.w - cardW - 10, left));

  let top = hover.y - cardH / 2;
  if (top < 12) top = 12;
  if (top + cardH > viewport.h - 12) {
    top = viewport.h - cardH - 12;
  }

  return createPortal(
    <div
      className="pointer-events-none fixed z-[90] select-none"
      style={{ left, top, width: cardW }}
    >
      <div
        className="relative rounded-[20px] border-[3.5px] border-[#0f172a] bg-white px-3.5 py-3 shadow-[0_14px_34px_rgba(0,0,0,0.48)] overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148,163,184,0.16) 1.5px, transparent 1.5px), radial-gradient(rgba(148,163,184,0.12) 1.5px, transparent 1.5px)',
          backgroundSize: '20px 20px',
          backgroundPosition: '0 0, 10px 10px',
        }}
      >
        {/* Title */}
        <div className="text-center text-[17px] font-black text-[#0f172a] leading-tight tracking-tight">
          {def.name}
        </div>

        {/* Rarity Pill */}
        <div className="mt-1.5 flex justify-center">
          <span
            className="inline-flex items-center justify-center px-5 py-0.5 rounded-full border-[2px] border-[#0f172a]/55 text-sm font-black text-white shadow-inner"
            style={{
              ...rMeta.pillStyle,
              WebkitTextStroke: '2.5px rgba(15,23,42,0.75)',
              paintOrder: 'stroke fill',
            }}
          >
            {rMeta.label}
          </span>
        </div>

        <div className="my-2 h-[1.5px] w-full bg-slate-200/90" />

        {/* Role Pill (AOE / ST / FARM / SUMMON / BURN) */}
        <div className="mb-2 flex justify-center">
          <span
            className="inline-flex items-center justify-center px-4 py-0.5 rounded-full text-[11px] font-black text-white tracking-wide shadow-sm"
            style={{
              backgroundColor: role.bg,
              WebkitTextStroke: '1px rgba(15,23,42,0.55)',
              paintOrder: 'stroke fill',
            }}
          >
            {role.label}
          </span>
        </div>

        {/* 4 Pastel Stat Rows */}
        <div className="space-y-1.5">
          {/* Damage */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#fee2e2]/90 border-[1.5px] border-[#fca5a5]">
            <div className="flex items-center gap-1.5">
              <Sword className="w-4 h-4 text-[#dc2626] shrink-0" strokeWidth={2.5} />
              <span
                className="text-[13px] font-black text-[#f87171]"
                style={{
                  WebkitTextStroke: '2px #7f1d1d',
                  paintOrder: 'stroke fill',
                }}
              >
                Damage
              </span>
            </div>
            <span className="text-[13px] font-black font-mono-tabular text-[#0f172a] whitespace-nowrap">
              {formatStatNum(lv1Dmg)} → {formatStatNum(maxDmg)}
            </span>
          </div>

          {/* Cooldown */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#dbeafe]/90 border-[1.5px] border-[#93c5fd]">
            <div className="flex items-center gap-1.5">
              <Timer className="w-4 h-4 text-[#2563eb] shrink-0" strokeWidth={2.5} />
              <span
                className="text-[13px] font-black text-[#60a5fa]"
                style={{
                  WebkitTextStroke: '2px #1e3a8a',
                  paintOrder: 'stroke fill',
                }}
              >
                Cooldown
              </span>
            </div>
            <span className="text-[13px] font-black font-mono-tabular text-[#0f172a] whitespace-nowrap">
              {def.fireInterval > 0
                ? `${formatCooldown(lv1Cd)} → ${formatCooldown(maxCd)}`
                : 'Wave'}
            </span>
          </div>

          {/* Range */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#dcfce7]/90 border-[1.5px] border-[#86efac]">
            <div className="flex items-center gap-1.5">
              <Crosshair className="w-4 h-4 text-[#16a34a] shrink-0" strokeWidth={2.5} />
              <span
                className="text-[13px] font-black text-[#4ade80]"
                style={{
                  WebkitTextStroke: '2px #14532d',
                  paintOrder: 'stroke fill',
                }}
              >
                Range
              </span>
            </div>
            <span className="text-[13px] font-black font-mono-tabular text-[#0f172a] whitespace-nowrap">
              {lv1Range} → {maxRange}
            </span>
          </div>

          {/* DPS */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#ffedd5]/90 border-[1.5px] border-[#fdba74]">
            <div className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#ea580c] fill-[#fb923c] shrink-0" strokeWidth={2.2} />
              <span
                className="text-[13px] font-black text-[#fb923c]"
                style={{
                  WebkitTextStroke: '2px #7c2d12',
                  paintOrder: 'stroke fill',
                }}
              >
                {def.waveIncome && def.damage <= 0 ? 'Income' : 'DPS'}
              </span>
            </div>
            <span className="text-[13px] font-black font-mono-tabular text-[#0f172a] whitespace-nowrap">
              {def.waveIncome && def.damage <= 0
                ? `+${def.waveIncome}/fala`
                : `${formatStatNum(lv1Dps)} → ${formatStatNum(maxDps)}`}
            </span>
          </div>
        </div>

        {/* Bottom Gem + Exist count */}
        <div className="mt-2.5 flex items-center justify-center gap-1.5">
          <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0">
            <polygon points="12,2 22,9 17,22 7,22 2,9" fill="#0284c7" />
            <polygon points="12,4 20,9.5 16,20 8,20 4,9.5" fill="#38bdf8" />
            <polygon points="12,4 19,9.5 12,12 5,9.5" fill="#bae6fd" />
          </svg>
          <span className="text-[15px] font-black text-[#0284c7] tracking-tight">
            {existStr} Exist
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
};
