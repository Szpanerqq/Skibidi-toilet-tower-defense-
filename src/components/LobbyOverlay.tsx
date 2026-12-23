import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Lock,
  Play,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
  Swords,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  formatCoins,
  formatDropChance,
  GAME_MODE_LIST,
  GAME_MODES,
  GameModeId,
  getDuplicateRefund,
  getUnitRarity,
  getUnitValue,
  isStarterUnit,
  MetaSaveState,
  RARITY_META,
  SUMMON_COST_MULTI,
  SUMMON_COST_SINGLE,
  SummonBanner,
  SummonPullResult,
  ULTRA_RARE_UNIT_ID,
} from '../game/meta';
import { formatDps, getUnitDps, UNIT_DEFINITIONS, UnitTypeId } from '../scene/units';
import { LobbyNearbyZone } from '../scene/LobbyScene';
import { UnitIcon, UnitPortrait } from './LoadoutBar';
import { HoverUnitState, UnitHoverTooltip } from './UnitHoverTooltip';
import { getStoredMusicMuted, setStoredMusicMuted } from '../audio/lobbyMusic';
import { LobbyMusicPlayer } from './LobbyMusicPlayer';
import {
  SummonAnimationOverlay,
  SummonOutcome,
} from './SummonAnimationOverlay';

const INVENTORY_CAPACITY = 1000;

interface LobbyOverlayProps {
  meta: MetaSaveState;
  banner: SummonBanner;
  activePanel: 'none' | 'summon' | 'inventory' | 'modes';
  onSetPanel: (panel: 'none' | 'summon' | 'inventory' | 'modes') => void;
  onSelectMode: (mode: GameModeId) => void;
  onSummon: (count: 1 | 10) => {
    results: SummonPullResult[];
    totalRefund: number;
    newlyUnlockedCount: number;
  } | null;
  onToggleEquip: (unitId: UnitTypeId) => void;
  onEquipBest: () => void;
  onUnequipAll: () => void;
  onClearSlot: (slotIndex: number) => void;
  onSellUnit: (unitId: UnitTypeId) => void;
  onOpenAdmin: () => void;
  onPlay: () => void;
  nearbyZone: LobbyNearbyZone;
  onInteractZone: () => void;
  onSummonEffect?: (phase: 'start' | 'reveal' | 'stop', colorNum?: number) => void;
  onAddTestCoins?: (amount: number) => void;
}

export const LobbyOverlay: React.FC<LobbyOverlayProps> = ({
  meta,
  banner,
  activePanel,
  onSetPanel,
  onSelectMode,
  onSummon,
  onToggleEquip,
  onEquipBest,
  onUnequipAll,
  onSellUnit,
  onOpenAdmin,
  onPlay,
  nearbyZone,
  onInteractZone,
  onSummonEffect,
}) => {
  const [pullResults, setPullResults] = useState<SummonOutcome | null>(null);
  const [animOpen, setAnimOpen] = useState(false);
  const [rollKey, setRollKey] = useState(0);
  const [summonError, setSummonError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sellMode, setSellMode] = useState(false);
  const [hoverUnit, setHoverUnit] = useState<HoverUnitState | null>(null);
  const [musicMuted, setMusicMuted] = useState(() => getStoredMusicMuted());
  const [musicPanelOpen, setMusicPanelOpen] = useState(true);

  const selectedModeDef = GAME_MODES[meta.selectedMode];
  const equippedCount = meta.loadout.filter(Boolean).length;

  const toggleMusic = () => {
    const next = !musicMuted;
    setMusicMuted(next);
    setStoredMusicMuted(next);
    if (!next) setMusicPanelOpen(true);
  };

  const filteredOwned = useMemo(() => {
    const rarityOrder = { mythic: 5, legendary: 4, epic: 3, rare: 2, common: 1 };
    const q = searchQuery.trim().toLowerCase();
    return [...meta.owned]
      .filter((uid) => {
        if (!q) return true;
        const def = UNIT_DEFINITIONS[uid];
        const rLabel = RARITY_META[getUnitRarity(uid)].label.toLowerCase();
        return (
          def.name.toLowerCase().includes(q) ||
          uid.toLowerCase().includes(q) ||
          rLabel.includes(q)
        );
      })
      .sort((a, b) => {
        const ra = rarityOrder[getUnitRarity(a)];
        const rb = rarityOrder[getUnitRarity(b)];
        if (ra !== rb) return rb - ra;
        return getUnitValue(b) - getUnitValue(a);
      });
  }, [meta.owned, searchQuery]);

  const handleRoll = (count: 1 | 10) => {
    const cost = count === 1 ? SUMMON_COST_SINGLE : SUMMON_COST_MULTI;
    if (meta.coins < cost) {
      setSummonError(`Potrzebujesz ${formatCoins(cost)} Monet!`);
      return;
    }
    setSummonError(null);
    const res = onSummon(count);
    if (res) {
      setPullResults(res);
      setRollKey((k) => k + 1);
      setAnimOpen(true);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between select-none">
      {/* Top-Right Compact Utility Controls (NO map selector buttons in HUD) */}
      <div className="pointer-events-auto flex items-center justify-end gap-2 px-4 pt-3.5">
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0b1220]/82 border-2 border-[#0f172a] text-cyan-200 text-xs font-extrabold shadow-lg">
          <Clock className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
          <span className="font-mono-tabular">{banner.remainingText}</span>
        </div>

        <button
          type="button"
          onClick={toggleMusic}
          aria-label={musicMuted ? 'Włącz muzykę' : 'Wycisz muzykę'}
          title={musicMuted ? 'Włącz muzykę w lobby' : 'Wycisz muzykę w lobby'}
          className={`flex items-center justify-center w-9 h-9 rounded-full border-[3px] border-[#0f172a] cursor-pointer transition-transform hover:scale-105 shadow-[0_3px_0_#0f172a] ${
            musicMuted
              ? 'bg-[#334155]/90 hover:bg-[#475569] text-slate-300'
              : 'bg-[#25b8ff] hover:bg-[#38bdf8] text-white'
          }`}
        >
          {musicMuted ? (
            <VolumeX className="w-4 h-4 shrink-0" />
          ) : (
            <Volume2 className="w-4 h-4 shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenAdmin}
          aria-label="Panel administratora"
          title="Panel administratora"
          className="flex items-center justify-center w-9 h-9 rounded-full border-[3px] border-[#0f172a] bg-[#1e293b]/90 hover:bg-[#334155] text-slate-100 cursor-pointer transition-transform hover:scale-105 shadow-[0_3px_0_#0f172a]"
        >
          <Lock className="w-4 h-4 shrink-0" />
        </button>
      </div>

      {/* Real official Dion Timmer player + optional custom MP3 */}
      <LobbyMusicPlayer
        muted={musicMuted}
        panelOpen={musicPanelOpen}
        onTogglePanel={() => setMusicPanelOpen((v) => !v)}
      />

      {/* Left Vertical Circular Action Stack (Units & Shop only — NO Trading, NO Quests) */}
      <div className="pointer-events-auto fixed left-3 sm:left-4 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-4">
        {/* Units button */}
        <button
          type="button"
          onClick={() => {
            setSellMode(false);
            onSetPanel(activePanel === 'inventory' ? 'none' : 'inventory');
          }}
          className="group flex flex-col items-center cursor-pointer focus:outline-none"
        >
          <div
            className={`relative w-[62px] h-[62px] sm:w-[70px] sm:h-[70px] rounded-full border-[4px] border-[#0f172a] flex items-center justify-center overflow-hidden transition-transform group-hover:scale-108 shadow-[0_5px_0_#0f172a] ${
              activePanel === 'inventory' ? 'ring-4 ring-white scale-105' : ''
            }`}
            style={{
              background:
                'radial-gradient(circle at 35% 28%, #93e5ff 0%, #24b0ff 55%, #0277bd 100%)',
            }}
          >
            <div className="w-[46px] h-[46px] sm:w-[52px] sm:h-[52px]">
              <UnitPortrait type="cameraman" />
            </div>
          </div>
          <span className="mt-0.5 text-sm sm:text-[15px] font-black text-white hud-stroke tracking-tight leading-none">
            Units
          </span>
        </button>

        {/* Shop button (opens Summon Shop / Maszyna Losowania) */}
        <button
          type="button"
          onClick={() => {
            setSellMode(false);
            onSetPanel(activePanel === 'summon' ? 'none' : 'summon');
          }}
          className="group flex flex-col items-center cursor-pointer focus:outline-none"
        >
          <div
            className={`relative w-[62px] h-[62px] sm:w-[70px] sm:h-[70px] rounded-full border-[4px] border-[#0f172a] flex items-center justify-center overflow-hidden transition-transform group-hover:scale-108 shadow-[0_5px_0_#0f172a] ${
              activePanel === 'summon' ? 'ring-4 ring-white scale-105' : ''
            }`}
            style={{
              background:
                'radial-gradient(circle at 35% 28%, #fde047 0%, #fb923c 55%, #dc2626 100%)',
            }}
          >
            <ShoppingBasket className="w-8 h-8 sm:w-9 sm:h-9 text-white drop-shadow-[0_3px_0_#7f1d1d]" strokeWidth={2.5} />
          </div>
          <span className="mt-0.5 text-sm sm:text-[15px] font-black text-white hud-stroke tracking-tight leading-none">
            Shop
          </span>
        </button>
      </div>

      {/* Context interaction prompt strictly for Summon / Squad stations (maps auto-enter via 3D pads!) */}
      {activePanel === 'none' && nearbyZone && nearbyZone.kind !== 'portal' && (
        <div className="pointer-events-auto self-center mb-[146px] flex flex-col items-center px-4">
          <button
            type="button"
            onClick={onInteractZone}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full border-[3px] border-[#0f172a] bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] text-xs font-black shadow-[0_4px_0_#0f172a] cursor-pointer transition-transform hover:scale-105"
          >
            <span className="px-1.5 py-0.5 rounded bg-slate-950/15 font-mono-tabular">
              E
            </span>
            <span>Otwórz: {nearbyZone.label}</span>
          </button>
        </div>
      )}

      {/* UNITS MODAL — Sky-Blue Roblox-style circular grid panel */}
      {activePanel === 'inventory' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/35 p-4 pb-[152px]">
          <div className="relative w-full max-w-[780px] h-[min(56vh,460px)] flex flex-col">
            {/* Floating Header Strip */}
            <div className="relative z-20 flex items-center justify-between gap-2 px-2 -mb-5">
              <h2 className="text-3xl sm:text-4xl font-black text-white hud-stroke-lg tracking-tight leading-none shrink-0 pl-1">
                Units
              </h2>

              {/* White pill Search bar */}
              <div className="flex-1 max-w-[260px] flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border-[3px] border-[#0f172a] shadow-[0_3px_0_#0f172a]">
                <Search className="w-4 h-4 text-[#dc2626] shrink-0" strokeWidth={3} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search"
                  className="w-full bg-transparent text-sm font-black text-[#0f172a] placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              {/* Right Counter Pill + Lime + Button + Close */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="px-3 py-1 rounded-full bg-white border-[3px] border-[#0f172a] text-sm sm:text-base font-black text-[#0f172a] font-mono-tabular shadow-[0_3px_0_#0f172a] leading-tight">
                  {meta.owned.length}/{INVENTORY_CAPACITY}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSellMode(false);
                    onSetPanel('summon');
                  }}
                  title="Otwórz Shop (losowanie postaci)"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#22c55e] hover:bg-[#4ade80] border-[3px] border-[#0f172a] flex items-center justify-center text-white shadow-[0_3px_0_#0f172a] cursor-pointer transition-transform hover:scale-105"
                >
                  <Plus className="w-5 h-5 stroke-[3.5]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSellMode(false);
                    onSetPanel('none');
                  }}
                  aria-label="Zamknij"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#ef4444] hover:bg-[#f87171] border-[3px] border-[#0f172a] flex items-center justify-center text-white shadow-[0_3px_0_#0f172a] cursor-pointer transition-transform hover:scale-105"
                >
                  <X className="w-4 h-4 stroke-[3.5]" />
                </button>
              </div>
            </div>

            {/* Bright Sky-Blue Solid Body */}
            <div
              className="relative flex-1 rounded-2xl border-[4px] border-[#0f172a] shadow-[0_12px_30px_rgba(0,0,0,0.5)] pt-9 pb-10 px-4 overflow-y-auto"
              style={{
                background: 'linear-gradient(180deg, #27baff 0%, #1eaef8 100%)',
              }}
            >
              {sellMode && (
                <div className="mb-3 px-3 py-1.5 rounded-full bg-[#fef08a] border-[2.5px] border-[#0f172a] text-[#0f172a] text-xs font-black text-center shadow-sm">
                  Tryb sprzedaży: kliknij postać, aby sprzedać za 50% ceny (Cameraman jest stały)
                </div>
              )}

              {filteredOwned.length === 0 ? (
                <div className="h-full flex items-center justify-center text-white hud-stroke text-lg font-black">
                  Brak pasujących postaci
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-x-3 gap-y-5 justify-items-center">
                  {filteredOwned.map((uid) => {
                    const def = UNIT_DEFINITIONS[uid];
                    const slotIdx = meta.loadout.indexOf(uid);
                    const isEquipped = slotIdx !== -1;
                    const starter = isStarterUnit(uid);
                    const refund = getDuplicateRefund(uid);
                    const canSell = !starter && meta.owned.length > 1;
                    const dps = getUnitDps(uid);

                    return (
                      <button
                        key={uid}
                        type="button"
                        onClick={() => {
                          if (sellMode) {
                            if (canSell) onSellUnit(uid);
                          } else {
                            onToggleEquip(uid);
                          }
                        }}
                        disabled={sellMode && !canSell}
                        onMouseEnter={(e) =>
                          setHoverUnit({ unitId: uid, x: e.clientX, y: e.clientY })
                        }
                        onMouseMove={(e) =>
                          setHoverUnit({ unitId: uid, x: e.clientX, y: e.clientY })
                        }
                        onMouseLeave={() => setHoverUnit(null)}
                        aria-label={`${def.name} · $${def.cost} · ${dps > 0 ? `${formatDps(dps)} DPS` : 'Dochód'}`}
                        className={`group relative flex flex-col items-center cursor-pointer transition-transform hover:scale-108 focus:outline-none ${
                          sellMode && !canSell ? 'opacity-65 cursor-not-allowed' : ''
                        }`}
                      >
                        {/* Circular white-rimmed unit portrait */}
                        <div
                          className={`relative w-[70px] h-[70px] sm:w-[76px] sm:h-[76px] rounded-full border-[3.5px] overflow-hidden flex items-center justify-center shadow-[0_4px_0_rgba(15,23,42,0.55)] ${
                            sellMode && canSell
                              ? 'border-[#fecaca] ring-3 ring-[#ef4444]'
                              : isEquipped
                                ? 'border-white ring-2 ring-[#22c55e]'
                                : 'border-white'
                          }`}
                          style={{
                            background:
                              'radial-gradient(circle at 50% 35%, #dbeafe 0%, #60a5fa 65%, #1d4ed8 100%)',
                          }}
                        >
                          <div className="w-[58px] h-[58px] sm:w-[62px] sm:h-[62px]">
                            <UnitPortrait type={uid} />
                          </div>
                        </div>

                        {/* Top-right badge: green check when equipped, lock/trash in sell mode */}
                        {sellMode ? (
                          starter ? (
                            <span className="absolute -top-0.5 right-0 w-6 h-6 rounded-full bg-[#f59e0b] border-[2.5px] border-[#0f172a] flex items-center justify-center text-white shadow">
                              <Lock className="w-3 h-3" strokeWidth={3} />
                            </span>
                          ) : (
                            <span className="absolute -top-0.5 right-0 w-6 h-6 rounded-full bg-[#ef4444] border-[2.5px] border-[#0f172a] flex items-center justify-center text-white shadow">
                              <Trash2 className="w-3 h-3" strokeWidth={3} />
                            </span>
                          )
                        ) : (
                          isEquipped && (
                            <span className="absolute -top-0.5 right-0 w-6 h-6 rounded-full bg-[#22c55e] border-[2.5px] border-[#0f172a] flex items-center justify-center text-white shadow">
                              <Check className="w-3.5 h-3.5" strokeWidth={4} />
                            </span>
                          )
                        )}

                        {/* Bold outlined price label right underneath the circle */}
                        <span
                          className={`-mt-2 relative z-10 text-xs sm:text-[13px] font-black font-mono-tabular leading-none hud-stroke-sm ${
                            sellMode && canSell ? 'text-[#fef08a]' : 'text-white'
                          }`}
                        >
                          {sellMode && canSell ? `+${formatCoins(refund)}` : `$${def.cost}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Floating Action Buttons overlapping the border */}
            <div className="relative z-20 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 -mt-5">
              <button
                type="button"
                onClick={() => {
                  setSellMode(false);
                  onEquipBest();
                }}
                className="px-5 py-2 rounded-full border-[3.5px] border-[#0f172a] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] hover:brightness-110 text-white hud-stroke-sm text-sm sm:text-base font-black shadow-[0_4px_0_#0f172a] cursor-pointer transition-transform hover:scale-105"
              >
                Equip Best
              </button>

              <button
                type="button"
                onClick={() => {
                  setSellMode(false);
                  onUnequipAll();
                }}
                className="px-5 py-2 rounded-full border-[3.5px] border-[#0f172a] bg-gradient-to-b from-[#f87171] to-[#dc2626] hover:brightness-110 text-white hud-stroke-sm text-sm sm:text-base font-black shadow-[0_4px_0_#0f172a] cursor-pointer transition-transform hover:scale-105"
              >
                Unequip All
              </button>

              <button
                type="button"
                onClick={() => setSellMode((v) => !v)}
                className={`px-5 py-2 rounded-full border-[3.5px] border-[#0f172a] text-white hud-stroke-sm text-sm sm:text-base font-black shadow-[0_4px_0_#0f172a] cursor-pointer transition-transform hover:scale-105 ${
                  sellMode
                    ? 'bg-gradient-to-b from-[#f97316] to-[#ea580c] ring-3 ring-white'
                    : 'bg-gradient-to-b from-[#fde047] to-[#eab308] hover:brightness-110'
                }`}
              >
                {sellMode ? 'Done Selling' : 'Sell Units'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHOP / MASZYNA LOSOWANIA MODAL */}
      {activePanel === 'summon' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 p-4 pb-[152px]">
          <div className="w-full max-w-2xl max-h-[72vh] flex flex-col rounded-2xl bg-[#101826]/96 border-[4px] border-[#0f172a] shadow-[0_18px_50px_rgba(0,0,0,0.65)] text-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-[#1e9cf0] border-b-[3px] border-[#0f172a]">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-yellow-200" />
                <div>
                  <h2 className="text-lg font-black text-white hud-stroke-sm leading-tight">
                    Shop · Maszyna Losowania
                  </h2>
                  <p className="text-[11px] font-bold text-white/90">
                    Rotacja co 30 min · Duplikat = zwrot 50% ceny
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="px-2.5 py-0.5 rounded-full bg-white border-[2.5px] border-[#0f172a] text-xs font-black font-mono-tabular text-[#0f172a]">
                  {banner.remainingText}
                </div>
                <button
                  type="button"
                  onClick={() => onSetPanel('none')}
                  className="w-8 h-8 rounded-full bg-[#ef4444] border-[2.5px] border-[#0f172a] flex items-center justify-center text-white cursor-pointer hover:brightness-110"
                  aria-label="Zamknij"
                >
                  <X className="w-4 h-4 stroke-[3]" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {banner.featured.map((uid) => {
                  const def = UNIT_DEFINITIONS[uid];
                  const rarity = getUnitRarity(uid);
                  const rMeta = RARITY_META[rarity];
                  const owned = meta.owned.includes(uid);
                  const refund = getDuplicateRefund(uid);
                  const dps = getUnitDps(uid);
                  const chance = banner.chances[uid] ?? 0;
                  const isUltra = uid === ULTRA_RARE_UNIT_ID;
                  return (
                    <div
                      key={uid}
                      onMouseEnter={(e) =>
                        setHoverUnit({ unitId: uid, x: e.clientX, y: e.clientY })
                      }
                      onMouseMove={(e) =>
                        setHoverUnit({ unitId: uid, x: e.clientX, y: e.clientY })
                      }
                      onMouseLeave={() => setHoverUnit(null)}
                      className={`relative rounded-xl border p-3 flex flex-col gap-1.5 cursor-pointer transition-transform hover:scale-[1.02] ${
                        isUltra
                          ? 'border-yellow-300/90 bg-gradient-to-br from-amber-950/80 via-rose-950/70 to-purple-950/75 ring-1 ring-yellow-300/60 col-span-2 sm:col-span-3'
                          : rMeta.borderClass
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                              isUltra
                                ? 'bg-yellow-400/25 text-yellow-200 border-yellow-300/70'
                                : rMeta.badgeClass
                            }`}
                          >
                            {isUltra ? 'JACKPOT · SEKRETNA' : rMeta.label}
                          </span>
                          <span className="text-[10px] font-extrabold font-mono-tabular px-1.5 py-0.5 rounded bg-black/45 border border-white/15 text-amber-200">
                            Szansa: {formatDropChance(chance)}
                          </span>
                        </div>
                        {owned && (
                          <span className="text-[9px] font-bold text-emerald-300 flex items-center gap-0.5">
                            <Check className="w-3 h-3" /> Masz
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <div className="w-9 h-9 rounded-full bg-black/40 border border-white/20 flex items-center justify-center shrink-0 overflow-hidden">
                          <UnitPortrait type={uid} />
                        </div>
                        <div className="min-w-0 leading-tight">
                          <div className="text-xs font-extrabold text-white truncate">
                            {def.name}
                          </div>
                          <div className="text-[10px] text-emerald-300 font-mono-tabular font-bold">
                            {dps > 0 ? `${formatDps(dps)} DPS` : 'Dochód'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[10px] pt-1 border-t border-white/10 font-mono-tabular">
                        <span className="text-slate-300">
                          Cena: <b className="text-amber-200">{formatCoins(getUnitValue(uid))}</b>
                        </span>
                        <span className="text-rose-200">
                          Dupl.: +{formatCoins(refund)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {summonError && (
                <div className="px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-400/50 text-xs font-bold text-rose-200 text-center">
                  {summonError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleRoll(1)}
                  className="flex items-center justify-between px-5 py-3 rounded-full border-[3px] border-[#0f172a] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] hover:brightness-110 text-white hud-stroke-sm font-black text-sm cursor-pointer transition-transform hover:scale-[1.02] shadow-[0_3px_0_#0f172a]"
                >
                  <span>Losuj 1×</span>
                  <span className="flex items-center gap-1 font-mono-tabular bg-black/25 px-2.5 py-0.5 rounded-full">
                    <Coins className="w-4 h-4 text-yellow-300" />
                    {SUMMON_COST_SINGLE}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRoll(10)}
                  className="flex items-center justify-between px-5 py-3 rounded-full border-[3px] border-[#0f172a] bg-gradient-to-b from-[#fde047] to-[#eab308] hover:brightness-110 text-white hud-stroke-sm font-black text-sm cursor-pointer transition-transform hover:scale-[1.02] shadow-[0_3px_0_#0f172a]"
                >
                  <span>Losuj 10× (taniej!)</span>
                  <span className="flex items-center gap-1 font-mono-tabular bg-black/25 px-2.5 py-0.5 rounded-full">
                    <Coins className="w-4 h-4 text-yellow-100" />
                    {SUMMON_COST_MULTI}
                  </span>
                </button>
              </div>

              {pullResults && (
                <div className="rounded-xl bg-black/35 border border-white/12 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-white">
                      Wyniki losowania ({pullResults.results.length}×) ·{' '}
                      <span className="text-emerald-300">
                        Nowe: {pullResults.newlyUnlockedCount}
                      </span>
                    </span>
                    {pullResults.totalRefund > 0 && (
                      <span className="text-amber-300 font-mono-tabular">
                        Zwrot duplikatów: +{formatCoins(pullResults.totalRefund)} Monet
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {pullResults.results.map((r, i) => {
                      const rMeta = RARITY_META[r.rarity];
                      return (
                        <div
                          key={`${r.unitId}-${i}`}
                          className={`rounded-lg border p-2 flex flex-col items-center text-center gap-1 ${rMeta.borderClass}`}
                        >
                          <UnitIcon type={r.unitId} className="w-4 h-4" />
                          <span className="text-[10px] font-bold text-white leading-tight line-clamp-2">
                            {UNIT_DEFINITIONS[r.unitId].name}
                          </span>
                          {r.isDuplicate ? (
                            <span className="text-[9px] font-bold font-mono-tabular text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded">
                              +{formatCoins(r.refundCoins)}
                            </span>
                          ) : (
                            <span className="text-[9px] font-extrabold text-emerald-300 bg-emerald-500/25 px-1.5 py-0.5 rounded">
                              NOWA!
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TRYBY GRY MODAL */}
      {activePanel === 'modes' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 p-4 pb-[152px]">
          <div className="w-full max-w-2xl rounded-2xl bg-[#101826]/96 border-[4px] border-[#0f172a] shadow-[0_18px_50px_rgba(0,0,0,0.65)] text-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-[#10b981] border-b-[3px] border-[#0f172a]">
              <div className="flex items-center gap-2.5">
                <Swords className="w-5 h-5 text-white" />
                <div>
                  <h2 className="text-lg font-black text-white hud-stroke-sm leading-tight">
                    Wybierz tryb gry
                  </h2>
                  <p className="text-[11px] font-bold text-white/90">
                    Przejdź fale, aby zdobyć Monety do Shop
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSetPanel('none')}
                className="w-8 h-8 rounded-full bg-[#ef4444] border-[2.5px] border-[#0f172a] flex items-center justify-center text-white cursor-pointer hover:brightness-110"
                aria-label="Zamknij"
              >
                <X className="w-4 h-4 stroke-[3]" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {GAME_MODE_LIST.map((m) => {
                  const active = m.id === meta.selectedMode;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMode(m.id)}
                      className={`text-left rounded-xl border p-3.5 flex flex-col gap-1.5 cursor-pointer transition-all ${
                        active
                          ? `${m.cardClass} ring-2 ring-white/80`
                          : 'bg-slate-900/70 border-white/14 hover:bg-slate-800/75'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base font-extrabold text-white">
                          {m.name}
                        </span>
                        <span
                          className={`text-[10px] font-bold font-mono-tabular px-2 py-0.5 rounded border ${m.badgeClass}`}
                        >
                          {Number.isFinite(m.waves) ? `${m.waves} fal` : '∞ fal'}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-amber-200 font-mono-tabular flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5 text-amber-300" />
                        {Number.isFinite(m.waves)
                          ? `+${formatCoins(m.rewardCoins)} Monet`
                          : `+${Math.floor((m.endlessCoinsPer5Waves ?? 50) / 5)} za falę`}
                      </div>
                      <div className="text-[10px] text-slate-300 font-mono-tabular">
                        HP wrogów: {m.hpMult}× · Prędkość: {m.speedMult}×
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={equippedCount === 0}
                onClick={onPlay}
                className="w-full flex items-center justify-center gap-2.5 px-6 py-3 rounded-full border-[3px] border-[#0f172a] bg-gradient-to-b from-[#4ade80] to-[#16a34a] hover:brightness-110 text-white hud-stroke-sm font-black text-sm cursor-pointer transition-all shadow-[0_3px_0_#0f172a] disabled:opacity-40"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>
                  ROZPOCZNIJ · {selectedModeDef.name}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ANIMACJA LOSOWANIA */}
      {animOpen && pullResults && (
        <SummonAnimationOverlay
          outcome={pullResults}
          rollKey={rollKey}
          banner={banner}
          coins={meta.coins}
          onRollAgain={handleRoll}
          onPhaseChange={onSummonEffect}
          onClose={() => {
            setAnimOpen(false);
            onSummonEffect?.('stop');
          }}
        />
      )}

      {/* Karta statystyk po najechaniu myszką na postać */}
      <UnitHoverTooltip hover={hoverUnit} />
    </div>
  );
};
