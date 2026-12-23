import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Home,
  Infinity as InfinityIcon,
  Lock,
  Menu,
  Minus,
  Play,
  Plus,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import {
  ALL_UNIT_IDS,
  formatCoins,
  getUnitRarity,
  getUnitValue,
  RARITY_META,
} from '../game/meta';
import { UNIT_DEFINITIONS, UnitTypeId } from '../scene/units';
import { UnitIcon } from './LoadoutBar';

interface AdminModalProps {
  inGame: boolean;
  menuView: 'main' | 'password' | 'admin';
  adminPassword: string;
  adminError: string | null;
  unlimitedCash: boolean;
  wave: number;
  maxWaves: number;
  customCash: string;
  customWave: string;
  lobbyCoins: number;
  ownedUnits: UnitTypeId[];
  onClose: () => void;
  onSetView: (view: 'main' | 'password' | 'admin') => void;
  onPasswordChange: (val: string) => void;
  onPasswordSubmit: (e: React.FormEvent) => void;
  onReturnToLobby: () => void;
  onToggleUnlimitedCash: () => void;
  onAddCash: (amount: number) => void;
  onCustomCashChange: (val: string) => void;
  onCustomWaveChange: (val: string) => void;
  onSetWave: (w: number) => void;
  onSkipWave: () => void;
  onAddLobbyCoins: (amount: number) => void;
  onSetLobbyCoins: (amount: number) => void;
  onGrantUnit: (id: UnitTypeId) => void;
  onUnlockAllUnits: () => void;
  stopCanvasEvent?: (e: React.SyntheticEvent) => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  inGame,
  menuView,
  adminPassword,
  adminError,
  unlimitedCash,
  wave,
  maxWaves,
  customCash,
  customWave,
  lobbyCoins,
  ownedUnits,
  onClose,
  onSetView,
  onPasswordChange,
  onPasswordSubmit,
  onReturnToLobby,
  onToggleUnlimitedCash,
  onAddCash,
  onCustomCashChange,
  onCustomWaveChange,
  onSetWave,
  onSkipWave,
  onAddLobbyCoins,
  onSetLobbyCoins,
  onGrantUnit,
  onUnlockAllUnits,
  stopCanvasEvent,
}) => {
  const [customCoins, setCustomCoins] = useState('1000');
  const sortedUnits = useMemo(() => {
    const order = { mythic: 5, legendary: 4, epic: 3, rare: 2, common: 1 };
    return [...ALL_UNIT_IDS].sort((a, b) => {
      const diff = order[getUnitRarity(b)] - order[getUnitRarity(a)];
      if (diff !== 0) return diff;
      return getUnitValue(b) - getUnitValue(a);
    });
  }, []);

  const ownedSet = useMemo(() => new Set(ownedUnits), [ownedUnits]);
  const allUnlocked = ownedUnits.length >= ALL_UNIT_IDS.length;

  return (
    <div
      onPointerDown={stopCanvasEvent}
      onWheel={stopCanvasEvent}
      role="dialog"
      aria-modal="true"
      aria-label="Menu gry"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
    >
      <div
        className={`w-full rounded-2xl bg-[#161e29] border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.55)] text-slate-100 overflow-hidden max-h-[88vh] flex flex-col ${
          menuView === 'admin' ? 'max-w-lg' : 'max-w-sm'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            {menuView === 'admin' ? (
              <InfinityIcon className="w-4 h-4 text-emerald-300" />
            ) : menuView === 'password' ? (
              <Lock className="w-4 h-4 text-amber-300" />
            ) : (
              <Menu className="w-4 h-4 text-amber-300" />
            )}
            <h2 className="text-base font-bold text-white">
              {menuView === 'admin'
                ? 'Panel administratora'
                : menuView === 'password'
                  ? 'Hasło administratora'
                  : 'Menu'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij menu"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {menuView === 'main' && (
          <div className="p-5 flex flex-col gap-3">
            <p className="text-xs text-slate-300 text-center mb-1">
              Gra została zatrzymana.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>Wznów grę</span>
            </button>
            <button
              type="button"
              onClick={onReturnToLobby}
              className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-cyan-500/18 hover:bg-cyan-500/28 border border-cyan-400/45 text-cyan-200 text-sm font-bold cursor-pointer transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Wróć do Lobby</span>
            </button>
            <button
              type="button"
              onClick={() => onSetView('password')}
              className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-white/8 hover:bg-white/14 border border-white/14 text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              <Lock className="w-4 h-4 text-emerald-300" />
              <span>Panel administratora</span>
            </button>
          </div>
        )}

        {menuView === 'password' && (
          <form onSubmit={onPasswordSubmit} className="p-5 flex flex-col gap-3">
            <label
              htmlFor="admin-password-input"
              className="text-xs text-slate-300"
            >
              Wpisz hasło, aby odblokować panel administratora:
            </label>
            <input
              id="admin-password-input"
              type="password"
              value={adminPassword}
              onChange={(e) => onPasswordChange(e.target.value)}
              autoFocus
              placeholder="Hasło"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 focus:border-amber-400/70 focus:outline-none text-white text-sm font-mono-tabular"
            />
            {adminError && (
              <p className="text-xs font-medium text-rose-300">{adminError}</p>
            )}
            <div className="flex items-center gap-2.5 mt-1">
              <button
                type="button"
                onClick={() => (inGame ? onSetView('main') : onClose())}
                className="flex-1 px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-slate-200 text-sm font-semibold cursor-pointer transition-colors"
              >
                Wróć
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-bold cursor-pointer transition-colors"
              >
                Odblokuj
              </button>
            </div>
          </form>
        )}

        {menuView === 'admin' && (
          <div className="p-4 flex flex-col gap-3 overflow-y-auto">
            {inGame && (
              <>
                <button
                  type="button"
                  onClick={onToggleUnlimitedCash}
                  className={`flex items-center justify-between w-full px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer transition-colors ${
                    unlimitedCash
                      ? 'bg-emerald-500/22 border-emerald-400/60 text-emerald-200'
                      : 'bg-white/8 hover:bg-white/14 border-white/14 text-white'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <InfinityIcon className="w-4 h-4" />
                    <span>Nielimitowana kasa</span>
                  </span>
                  <span className="text-xs font-mono-tabular">
                    {unlimitedCash ? 'WŁ.' : 'WYŁ.'}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onAddCash(10000)}
                    className="px-3 py-2 rounded-xl bg-amber-400/18 hover:bg-amber-400/28 border border-amber-300/35 text-amber-200 text-xs font-bold font-mono-tabular cursor-pointer transition-colors"
                  >
                    +10 000 Kasy
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddCash(100000)}
                    className="px-3 py-2 rounded-xl bg-amber-400/18 hover:bg-amber-400/28 border border-amber-300/35 text-amber-200 text-xs font-bold font-mono-tabular cursor-pointer transition-colors"
                  >
                    +100 000 Kasy
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={customCash}
                    onChange={(e) => onCustomCashChange(e.target.value)}
                    aria-label="Kwota kasy do dodania"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 focus:border-amber-400/70 focus:outline-none text-white text-sm font-mono-tabular"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const amount = Number(customCash);
                      if (Number.isFinite(amount) && amount > 0) {
                        onAddCash(amount);
                      }
                    }}
                    className="px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                  >
                    Dodaj kasę
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={Number.isFinite(maxWaves) ? maxWaves : 9999999}
                    value={customWave}
                    onChange={(e) => onCustomWaveChange(e.target.value)}
                    aria-label="Numer fali do ustawienia"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-900 border border-white/15 focus:border-sky-400/70 focus:outline-none text-white text-sm font-mono-tabular"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const w = Number(customWave);
                      if (Number.isFinite(w) && w >= 1) {
                        onSetWave(w);
                      }
                    }}
                    className="px-4 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
                  >
                    Ustaw falę
                  </button>
                </div>

                <button
                  type="button"
                  disabled={Number.isFinite(maxWaves) && wave > maxWaves}
                  onClick={onSkipWave}
                  className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-bold cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <SkipForward className="w-4 h-4 shrink-0" />
                  <span className="font-mono-tabular">
                    Pomiń falę ({wave} → {wave + 1})
                  </span>
                </button>
              </>
            )}

            {/* Lobby Coins Manager: add, subtract, set exact amount, or reset to 0 */}
            <div className="rounded-xl bg-black/30 border border-cyan-400/25 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-cyan-200 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-300" />
                  Monety Lobby
                </span>
                <span className="font-extrabold text-white font-mono-tabular">
                  {formatCoins(lobbyCoins)}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => onAddLobbyCoins(1000)}
                  className="px-2 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-200 text-[11px] font-bold font-mono-tabular cursor-pointer transition-colors"
                >
                  +1k
                </button>
                <button
                  type="button"
                  onClick={() => onAddLobbyCoins(10000)}
                  className="px-2 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/45 text-cyan-200 text-[11px] font-bold font-mono-tabular cursor-pointer transition-colors"
                >
                  +10k
                </button>
                <button
                  type="button"
                  onClick={() => onAddLobbyCoins(-1000)}
                  className="px-2 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 text-rose-200 text-[11px] font-bold font-mono-tabular cursor-pointer transition-colors"
                >
                  -1k
                </button>
                <button
                  type="button"
                  onClick={() => onSetLobbyCoins(0)}
                  className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-rose-600/25 hover:bg-rose-600/45 border border-rose-400/55 text-rose-100 text-[11px] font-bold cursor-pointer transition-colors"
                  title="Usuń wszystkie Monety Lobby (ustaw 0)"
                >
                  <Trash2 className="w-3 h-3 shrink-0" />
                  <span>0</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  value={customCoins}
                  onChange={(e) => setCustomCoins(e.target.value)}
                  aria-label="Liczba Monet Lobby"
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 focus:border-cyan-400/70 focus:outline-none text-white text-xs font-mono-tabular"
                />
                <button
                  type="button"
                  onClick={() => {
                    const n = Math.floor(Number(customCoins));
                    if (Number.isFinite(n) && n > 0) onAddLobbyCoins(n);
                  }}
                  className="flex items-center gap-0.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold cursor-pointer transition-colors"
                  title="Dodaj wpisaną liczbę Monet"
                >
                  <Plus className="w-3 h-3" />
                  Dodaj
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const n = Math.floor(Number(customCoins));
                    if (Number.isFinite(n) && n > 0) onAddLobbyCoins(-n);
                  }}
                  className="flex items-center gap-0.5 px-2.5 py-1.5 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/50 text-rose-200 text-[11px] font-bold cursor-pointer transition-colors"
                  title="Odejmij wpisaną liczbę Monet"
                >
                  <Minus className="w-3 h-3" />
                  Usuń
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const n = Math.floor(Number(customCoins));
                    if (Number.isFinite(n) && n >= 0) onSetLobbyCoins(n);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold cursor-pointer transition-colors"
                  title="Ustaw dokładną liczbę Monet"
                >
                  Ustaw
                </button>
              </div>
            </div>

            {/* Grant Units to Inventory */}
            <div className="rounded-xl bg-black/30 border border-white/12 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-white">
                  Dodaj postacie ({ownedUnits.length}/{ALL_UNIT_IDS.length})
                </span>
                <button
                  type="button"
                  disabled={allUnlocked}
                  onClick={onUnlockAllUnits}
                  className="px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-extrabold cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-default"
                >
                  {allUnlocked ? 'Wszystkie odblok.' : 'Odblokuj wszystkie'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-1">
                {sortedUnits.map((uid) => {
                  const def = UNIT_DEFINITIONS[uid];
                  const owned = ownedSet.has(uid);
                  const rMeta = RARITY_META[getUnitRarity(uid)];
                  return (
                    <div
                      key={uid}
                      className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border ${rMeta.borderClass}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <UnitIcon type={uid} className="w-3.5 h-3.5 shrink-0" />
                        <div className="min-w-0 leading-tight">
                          <div className="text-[11px] font-bold text-white truncate">
                            {def.name}
                          </div>
                          <div className="text-[9px] text-amber-200 font-mono-tabular">
                            {formatCoins(getUnitValue(uid))}
                          </div>
                        </div>
                      </div>
                      {owned ? (
                        <span className="flex items-center gap-0.5 text-[10px] font-bold text-emerald-300 shrink-0 px-1.5">
                          <Check className="w-3 h-3" /> Masz
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onGrantUnit(uid)}
                          className="flex items-center gap-0.5 px-2 py-1 rounded-md bg-emerald-500/25 hover:bg-emerald-500/45 border border-emerald-400/50 text-emerald-200 text-[10px] font-bold cursor-pointer shrink-0 transition-colors"
                        >
                          <Plus className="w-3 h-3" /> Dodaj
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              {inGame && (
                <button
                  type="button"
                  onClick={() => onSetView('main')}
                  className="flex-1 px-4 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-slate-200 text-sm font-semibold cursor-pointer transition-colors"
                >
                  Wróć
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-bold cursor-pointer transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{inGame ? 'Wznów' : 'Zamknij'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
