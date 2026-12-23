import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Beer,
  Bomb,
  Camera,
  Clock,
  Coins,
  Crosshair,
  Flame,
  FlaskConical,
  Gift,
  Home,
  Infinity as InfinityIcon,
  Lock,
  Menu,
  Play,
  Rocket,
  Shield,
  SkipForward,
  Skull,
  Target,
  Trash2,
  Tv,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  DefeatSummary,
  GameHudState,
  WalkableBlockEngine,
} from './scene/WalkableBlockEngine';
import { LobbyNearbyZone, LobbySceneEngine } from './scene/LobbyScene';
import {
  formatDps,
  getUnitDps,
  UNIT_DEFINITIONS,
  UnitTypeId,
} from './scene/units';
import {
  ALL_UNIT_IDS,
  formatCoins,
  GAME_MODES,
  GameModeId,
  getCurrentBanner,
  getDuplicateRefund,
  isStarterUnit,
  loadMetaState,
  MetaSaveState,
  performSummonRoll,
  saveMetaState,
  SUMMON_COST_MULTI,
  SUMMON_COST_SINGLE,
  SummonBanner,
  SummonPullResult,
} from './game/meta';
import { LoadoutBar } from './components/LoadoutBar';
import { LobbyOverlay } from './components/LobbyOverlay';
import { AdminModal } from './components/AdminModal';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const lobbyMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WalkableBlockEngine | null>(null);
  const lobbyEngineRef = useRef<LobbySceneEngine | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const [screen, setScreen] = useState<'lobby' | 'game'>('lobby');
  const [meta, setMeta] = useState<MetaSaveState>(() => loadMetaState());
  const [banner, setBanner] = useState<SummonBanner>(() => getCurrentBanner());
  const [lobbyPanel, setLobbyPanel] = useState<
    'none' | 'summon' | 'inventory' | 'modes'
  >('none');
  const [nearbyZone, setNearbyZone] = useState<LobbyNearbyZone>(null);
  const [padCountdown, setPadCountdown] = useState<{
    modeId: GameModeId;
    label: string;
    sec: number;
  } | null>(null);
  const [victoryReward, setVictoryReward] = useState(0);
  const [defeatSummary, setDefeatSummary] = useState<DefeatSummary | null>(null);
  const [autoSkip, setAutoSkip] = useState(false);

  const [gameState, setGameState] = useState<GameHudState>({
    mode: 'easy',
    cash: 250,
    unlimitedCash: false,
    paused: false,
    gameSpeed: 1,
    wave: 1,
    maxWaves: 30,
    isBossWave: false,
    canSkipWave: false,
    castleHp: 200,
    castleMaxHp: 200,
    placingUnit: null,
    selectedUnit: null,
    timeStopActiveSec: 0,
    timeStopCooldownSec: 0,
    upgTimeStopActiveSec: 0,
    upgTimeStopCooldownSec: 0,
    runEarnedCoins: 0,
    unitCounts: {
      homeless: 0,
      policeman: 0,
      grenadier: 0,
      archer: 0,
      uzi: 0,
      sniper: 0,
      scientist: 0,
      rpg: 0,
      miniguner: 0,
      titan_speakerman: 0,
      flamethrower: 0,
      titan_cameraman: 0,
      tv_man: 0,
      upgraded_titan_cameraman: 0,
      santa_tv_man: 0,
      titan_tv_man: 0,
      cameraman: 0,
      upgraded_titan_speakerman: 0,
      upgraded_titan_tv_man: 0,
      small_camera_base: 0,
      titan_clockman: 0,
      titan_drillman: 0,
      drillman: 0,
      speakerman: 0,
      clockman: 0,
      upgraded_titan_clockman: 0,
      upgraded_titan_drillman: 0,
      large_speakerman: 0,
    },
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [victory, setVictory] = useState(false);
  const [unitsOpen, setUnitsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuView, setMenuView] = useState<'main' | 'password' | 'admin'>(
    'main',
  );
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [customCash, setCustomCash] = useState('5000');
  const [customWave, setCustomWave] = useState('10');
  const [contextLost, setContextLost] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  // Virtual joystick state strictly for touch devices
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyPointerId = useRef<number | null>(null);

  const showTransientNotice = useCallback((text: string) => {
    setNotice(text);
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      bannerTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    setIsTouchDevice(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsTouchDevice(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Persist lobby meta (coins, owned units, 5-slot loadout, selected mode)
  useEffect(() => {
    saveMetaState(meta);
  }, [meta]);

  // Live 1-second rotation countdown for the 30-min Summon Machine banner
  useEffect(() => {
    const id = window.setInterval(() => {
      setBanner((prev) => {
        const next = getCurrentBanner();
        if (next.slot !== prev.slot || next.remainingText !== prev.remainingText) {
          return next;
        }
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Keep Auto Skip synced with battle engine
  useEffect(() => {
    engineRef.current?.setAutoSkip(autoSkip);
  }, [autoSkip, screen]);

  // Mount 3D Lobby scene when on lobby screen
  useEffect(() => {
    if (screen !== 'lobby') return;
    const mount = lobbyMountRef.current;
    if (!mount) return;
    const lobby = new LobbySceneEngine(mount, (zone) => {
      setNearbyZone(zone);
    });
    lobbyEngineRef.current = lobby;
    lobby.setBannerFeatured(banner.featured);
    lobby.setLoadoutPreview(meta.loadout);
    lobby.setSelectedMode(meta.selectedMode);
    lobby.setFocus(
      lobbyPanel === 'summon'
        ? 'summon'
        : lobbyPanel === 'modes'
          ? 'portals'
          : 'overview',
    );
    return () => {
      lobby.dispose();
      lobbyEngineRef.current = null;
      setNearbyZone(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  // Sync Lobby scene state reactively
  useEffect(() => {
    const lobby = lobbyEngineRef.current;
    if (!lobby) return;
    lobby.setBannerFeatured(banner.featured);
  }, [banner.slot, banner.featured]);

  useEffect(() => {
    lobbyEngineRef.current?.setLoadoutPreview(meta.loadout);
  }, [meta.loadout]);

  useEffect(() => {
    lobbyEngineRef.current?.setSelectedMode(meta.selectedMode);
  }, [meta.selectedMode]);

  useEffect(() => {
    lobbyEngineRef.current?.setFocus(
      lobbyPanel === 'summon'
        ? 'summon'
        : lobbyPanel === 'modes'
          ? 'portals'
          : 'overview',
    );
  }, [lobbyPanel]);

  const handleInteractZone = useCallback(() => {
    if (!nearbyZone) return;
    if (nearbyZone.kind === 'summon') {
      setLobbyPanel('summon');
    } else if (nearbyZone.kind === 'inventory') {
      setLobbyPanel('inventory');
    } else if (nearbyZone.kind === 'portal') {
      setMeta((prev) => ({ ...prev, selectedMode: nearbyZone.modeId }));
      setVictory(false);
      setVictoryReward(0);
      setMenuOpen(false);
      setLobbyPanel('none');
      setScreen('game');
    }
  }, [nearbyZone]);

  // Keyboard 'E' interaction when walking around the 3D Lobby
  useEffect(() => {
    if (screen !== 'lobby' || menuOpen || lobbyPanel !== 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'KeyE' && nearbyZone) {
        e.preventDefault();
        handleInteractZone();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, menuOpen, lobbyPanel, nearbyZone, handleInteractZone]);

  // Auto 5-second countdown when stepping onto any map pad ("kratka") in the 3D Lobby
  useEffect(() => {
    if (
      screen !== 'lobby' ||
      menuOpen ||
      lobbyPanel !== 'none' ||
      !nearbyZone ||
      nearbyZone.kind !== 'portal'
    ) {
      setPadCountdown(null);
      return;
    }
    const targetMode = nearbyZone.modeId;
    const targetLabel = nearbyZone.label;
    setPadCountdown({ modeId: targetMode, label: targetLabel, sec: 5 });

    let remaining = 5;
    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(timer);
        setPadCountdown(null);
        setMeta((prev) => ({ ...prev, selectedMode: targetMode }));
        setVictory(false);
        setVictoryReward(0);
        setMenuOpen(false);
        setLobbyPanel('none');
        setScreen('game');
      } else {
        setPadCountdown({ modeId: targetMode, label: targetLabel, sec: remaining });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [screen, menuOpen, lobbyPanel, nearbyZone]);

  const loadoutRef = useRef(meta.loadout);
  loadoutRef.current = meta.loadout;
  const startModeRef = useRef<GameModeId>(meta.selectedMode);
  startModeRef.current = meta.selectedMode;

  // Mount Three.js battle engine only when screen === 'game'
  useEffect(() => {
    if (screen !== 'game') return;
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new WalkableBlockEngine(mount, 'oak', 'day', {
      onHudUpdate: () => {},
      onGameStateChange: (next) => setGameState(next),
      onCastleDestroyed: (summary) => {
        setVictory(false);
        setDefeatSummary(summary);
      },
      onWaveBonus: (wave, bonus, lobbyCoinsDelta) => {
        const coinNote =
          lobbyCoinsDelta && lobbyCoinsDelta > 0
            ? ` · +${formatCoins(lobbyCoinsDelta)} Monet`
            : '';
        showTransientNotice(`Fala ${wave} · +${bonus} Kasy${coinNote}`);
      },
      onProgressCoins: (delta) => {
        setMeta((prev) => ({ ...prev, coins: prev.coins + delta }));
      },
      onVictory: (_mode, remainingCoins, totalRunCoins) => {
        setDefeatSummary(null);
        setVictoryReward(totalRunCoins);
        setVictory(true);
        if (remainingCoins > 0) {
          setMeta((prev) => ({
            ...prev,
            coins: prev.coins + remainingCoins,
            wins: prev.wins + 1,
          }));
        } else {
          setMeta((prev) => ({ ...prev, wins: prev.wins + 1 }));
        }
      },
      onContextLost: (lost) => setContextLost(lost),
    });
    engineRef.current = engine;
    engine.setAutoSkip(autoSkip);
    engine.startMatch(startModeRef.current);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setUnitsOpen(false);
      } else if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        const unitId = loadoutRef.current[idx];
        if (unitId) {
          engine.startPlacement(unitId);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [screen, showTransientNotice]);

  const handleSummon = useCallback(
    (
      count: 1 | 10,
    ): {
      results: SummonPullResult[];
      totalRefund: number;
      newlyUnlockedCount: number;
    } | null => {
      const cost = count === 1 ? SUMMON_COST_SINGLE : SUMMON_COST_MULTI;
      if (meta.coins < cost) return null;
      const ownedSet = new Set(meta.owned);
      const roll = performSummonRoll(count, banner, ownedSet);
      const unlockedList = Array.from(ownedSet);
      setMeta((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - cost + roll.totalRefund),
        owned: Array.from(new Set([...prev.owned, ...unlockedList])),
        totalRolls: prev.totalRolls + count,
      }));
      return {
        results: roll.results,
        totalRefund: roll.totalRefund,
        newlyUnlockedCount: roll.newlyUnlocked.length,
      };
    },
    [banner, meta.coins, meta.owned],
  );

  const handleSummonEffect = useCallback(
    (phase: 'start' | 'reveal' | 'stop', colorNum?: number) => {
      const engine = lobbyEngineRef.current;
      if (!engine) return;
      if (phase === 'start') {
        engine.setSummonSpinBoost(true);
      } else if (phase === 'reveal') {
        engine.setSummonSpinBoost(false);
        engine.triggerSummonFlash(colorNum);
      } else {
        engine.setSummonSpinBoost(false);
      }
    },
    [],
  );

  const handleToggleEquip = useCallback((unitId: UnitTypeId) => {
    setMeta((prev) => {
      const nextLoadout = [...prev.loadout];
      const existingIdx = nextLoadout.indexOf(unitId);
      if (existingIdx !== -1) {
        // Keep at least 1 unit equipped so the player can always play
        const equippedCount = nextLoadout.filter(Boolean).length;
        if (equippedCount <= 1) return prev;
        nextLoadout[existingIdx] = null;
        return { ...prev, loadout: nextLoadout };
      }
      const emptyIdx = nextLoadout.indexOf(null);
      if (emptyIdx === -1) return prev;
      nextLoadout[emptyIdx] = unitId;
      return { ...prev, loadout: nextLoadout };
    });
  }, []);

  const handleClearSlot = useCallback((slotIndex: number) => {
    setMeta((prev) => {
      const equippedCount = prev.loadout.filter(Boolean).length;
      if (equippedCount <= 1) return prev;
      const nextLoadout = [...prev.loadout];
      nextLoadout[slotIndex] = null;
      return { ...prev, loadout: nextLoadout };
    });
  }, []);

  const handleEquipBest = useCallback(() => {
    setMeta((prev) => {
      const sorted = [...prev.owned].sort((a, b) => {
        const scoreA = getUnitDps(a) * 1.5 + (UNIT_DEFINITIONS[a]?.cost ?? 0);
        const scoreB = getUnitDps(b) * 1.5 + (UNIT_DEFINITIONS[b]?.cost ?? 0);
        return scoreB - scoreA;
      });
      const nextLoadout: Array<UnitTypeId | null> = [null, null, null, null, null];
      for (let i = 0; i < Math.min(5, sorted.length); i++) {
        nextLoadout[i] = sorted[i];
      }
      return { ...prev, loadout: nextLoadout };
    });
  }, []);

  const handleUnequipAll = useCallback(() => {
    setMeta((prev) => {
      const fallback = prev.owned.includes('cameraman')
        ? 'cameraman'
        : (prev.owned[0] ?? null);
      const nextLoadout: Array<UnitTypeId | null> = [fallback, null, null, null, null];
      return { ...prev, loadout: nextLoadout };
    });
  }, []);

  const handleSellOwnedUnit = useCallback((unitId: UnitTypeId) => {
    setMeta((prev) => {
      if (
        isStarterUnit(unitId) ||
        prev.owned.length <= 1 ||
        !prev.owned.includes(unitId)
      ) {
        return prev;
      }
      const refund = getDuplicateRefund(unitId);
      const nextOwned = prev.owned.filter((id) => id !== unitId);
      const nextLoadout = prev.loadout.map((id) => (id === unitId ? null : id));
      if (!nextLoadout.some(Boolean) && nextOwned.length > 0) {
        nextLoadout[0] = nextOwned[0];
      }
      return {
        ...prev,
        coins: prev.coins + refund,
        owned: nextOwned,
        loadout: nextLoadout,
      };
    });
  }, []);

  const handleAdminGrantUnit = useCallback((unitId: UnitTypeId) => {
    setMeta((prev) => {
      if (prev.owned.includes(unitId)) return prev;
      return { ...prev, owned: [...prev.owned, unitId] };
    });
  }, []);

  const handleAdminUnlockAll = useCallback(() => {
    setMeta((prev) => ({
      ...prev,
      owned: Array.from(new Set([...prev.owned, ...ALL_UNIT_IDS])),
    }));
  }, []);

  const openLobbyAdmin = useCallback(() => {
    setAdminError(null);
    setAdminPassword('');
    setMenuView(adminUnlocked ? 'admin' : 'password');
    setMenuOpen(true);
  }, [adminUnlocked]);

  const returnToLobby = useCallback(() => {
    setMenuOpen(false);
    setVictory(false);
    setDefeatSummary(null);
    setUnitsOpen(false);
    setNotice(null);
    setLobbyPanel('none');
    setScreen('lobby');
  }, []);

  // Prevent browser right-click menu while placing a unit
  const handleContextMenu = (e: React.MouseEvent) => {
    if (gameState.placingUnit) {
      e.preventDefault();
    }
  };

  // Touch virtual joystick handlers
  const updateJoystick = useCallback((clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    engineRef.current?.setTouchMovement(dx / maxR, dy / maxR);
  }, []);

  const onJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joyPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  };

  const onJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const onJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setJoyKnob({ x: 0, y: 0 });
    engineRef.current?.setTouchMovement(0, 0);
  };

  const stopCanvasEvent = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const openMenu = useCallback(() => {
    setUnitsOpen(false);
    setMenuView('main');
    setAdminError(null);
    setAdminPassword('');
    setMenuOpen(true);
    engineRef.current?.setPaused(true);
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    setMenuView('main');
    setAdminError(null);
    setAdminPassword('');
    engineRef.current?.setPaused(false);
  }, []);

  const handleAdminPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword.trim() === '2008') {
      setAdminUnlocked(true);
      setAdminError(null);
      setAdminPassword('');
      setMenuView('admin');
    } else {
      setAdminError('Nieprawidłowe hasło');
    }
  };

  const homeless = UNIT_DEFINITIONS.homeless;
  const police = UNIT_DEFINITIONS.policeman;
  const grenadier = UNIT_DEFINITIONS.grenadier;
  const archer = UNIT_DEFINITIONS.archer;
  const uzi = UNIT_DEFINITIONS.uzi;
  const sniper = UNIT_DEFINITIONS.sniper;
  const scientist = UNIT_DEFINITIONS.scientist;
  const rpg = UNIT_DEFINITIONS.rpg;
  const miniguner = UNIT_DEFINITIONS.miniguner;
  const titan = UNIT_DEFINITIONS.titan_speakerman;
  const flamethrower = UNIT_DEFINITIONS.flamethrower;
  const titanCam = UNIT_DEFINITIONS.titan_cameraman;
  const tvMan = UNIT_DEFINITIONS.tv_man;
  const upgradedCam = UNIT_DEFINITIONS.upgraded_titan_cameraman;
  const santaTv = UNIT_DEFINITIONS.santa_tv_man;
  const titanTv = UNIT_DEFINITIONS.titan_tv_man;
  const cameraman = UNIT_DEFINITIONS.cameraman;
  const upgradedSpeaker = UNIT_DEFINITIONS.upgraded_titan_speakerman;
  const upgradedTv = UNIT_DEFINITIONS.upgraded_titan_tv_man;
  const smallCamBase = UNIT_DEFINITIONS.small_camera_base;
  const titanClock = UNIT_DEFINITIONS.titan_clockman;
  const titanDrill = UNIT_DEFINITIONS.titan_drillman;
  const drillmanUnit = UNIT_DEFINITIONS.drillman;
  const speakermanUnit = UNIT_DEFINITIONS.speakerman;
  const clockmanUnit = UNIT_DEFINITIONS.clockman;
  const upgradedClock = UNIT_DEFINITIONS.upgraded_titan_clockman;
  const upgradedDrill = UNIT_DEFINITIONS.upgraded_titan_drillman;
  const homelessCount = gameState.unitCounts.homeless;
  const homelessLimitReached =
    homeless.limit !== undefined && homelessCount >= homeless.limit;
  const scientistCount = gameState.unitCounts.scientist;
  const scientistLimitReached =
    scientist.limit !== undefined && scientistCount >= scientist.limit;
  const titanCount = gameState.unitCounts.titan_speakerman;
  const titanLimitReached =
    titan.limit !== undefined && titanCount >= titan.limit;
  const flameCount = gameState.unitCounts.flamethrower;
  const flameLimitReached =
    flamethrower.limit !== undefined && flameCount >= flamethrower.limit;
  const titanCamCount = gameState.unitCounts.titan_cameraman;
  const titanCamLimitReached =
    titanCam.limit !== undefined && titanCamCount >= titanCam.limit;
  const tvManCount = gameState.unitCounts.tv_man;
  const tvManLimitReached =
    tvMan.limit !== undefined && tvManCount >= tvMan.limit;
  const upgradedCamCount = gameState.unitCounts.upgraded_titan_cameraman;
  const upgradedCamLimitReached =
    upgradedCam.limit !== undefined && upgradedCamCount >= upgradedCam.limit;
  const santaTvCount = gameState.unitCounts.santa_tv_man;
  const santaTvLimitReached =
    santaTv.limit !== undefined && santaTvCount >= santaTv.limit;
  const titanTvCount = gameState.unitCounts.titan_tv_man;
  const titanTvLimitReached =
    titanTv.limit !== undefined && titanTvCount >= titanTv.limit;
  const upgradedSpeakerCount = gameState.unitCounts.upgraded_titan_speakerman;
  const upgradedSpeakerLimitReached =
    upgradedSpeaker.limit !== undefined &&
    upgradedSpeakerCount >= upgradedSpeaker.limit;
  const upgradedTvCount = gameState.unitCounts.upgraded_titan_tv_man;
  const upgradedTvLimitReached =
    upgradedTv.limit !== undefined && upgradedTvCount >= upgradedTv.limit;
  const smallCamBaseCount = gameState.unitCounts.small_camera_base;
  const smallCamBaseLimitReached =
    smallCamBase.limit !== undefined && smallCamBaseCount >= smallCamBase.limit;
  const titanClockCount = gameState.unitCounts.titan_clockman;
  const titanClockLimitReached =
    titanClock.limit !== undefined && titanClockCount >= titanClock.limit;
  const titanDrillCount = gameState.unitCounts.titan_drillman;
  const titanDrillLimitReached =
    titanDrill.limit !== undefined && titanDrillCount >= titanDrill.limit;
  const drillmanCount = gameState.unitCounts.drillman;
  const drillmanLimitReached =
    drillmanUnit.limit !== undefined && drillmanCount >= drillmanUnit.limit;
  const speakermanCount = gameState.unitCounts.speakerman;
  const speakermanLimitReached =
    speakermanUnit.limit !== undefined && speakermanCount >= speakermanUnit.limit;
  const clockmanCount = gameState.unitCounts.clockman;
  const clockmanLimitReached =
    clockmanUnit.limit !== undefined && clockmanCount >= clockmanUnit.limit;
  const upgradedClockCount = gameState.unitCounts.upgraded_titan_clockman;
  const upgradedClockLimitReached =
    upgradedClock.limit !== undefined && upgradedClockCount >= upgradedClock.limit;
  const upgradedDrillCount = gameState.unitCounts.upgraded_titan_drillman;
  const upgradedDrillLimitReached =
    upgradedDrill.limit !== undefined && upgradedDrillCount >= upgradedDrill.limit;
  const canAfford = (cost: number) =>
    gameState.unlimitedCash || gameState.cash >= cost;
  const canAffordHomeless = !homelessLimitReached && canAfford(homeless.cost);
  const canAffordPolice = canAfford(police.cost);
  const canAffordGrenadier = canAfford(grenadier.cost);
  const canAffordArcher = canAfford(archer.cost);
  const canAffordUzi = canAfford(uzi.cost);
  const canAffordSniper = canAfford(sniper.cost);
  const canAffordScientist =
    !scientistLimitReached && canAfford(scientist.cost);
  const canAffordRpg = canAfford(rpg.cost);
  const canAffordMiniguner = canAfford(miniguner.cost);
  const canAffordTitan = !titanLimitReached && canAfford(titan.cost);
  const canAffordFlame = !flameLimitReached && canAfford(flamethrower.cost);
  const canAffordTitanCam = !titanCamLimitReached && canAfford(titanCam.cost);
  const canAffordTvMan = !tvManLimitReached && canAfford(tvMan.cost);
  const canAffordUpgradedCam =
    !upgradedCamLimitReached && canAfford(upgradedCam.cost);
  const canAffordSantaTv = !santaTvLimitReached && canAfford(santaTv.cost);
  const canAffordTitanTv = !titanTvLimitReached && canAfford(titanTv.cost);
  const canAffordCameraman = canAfford(cameraman.cost);
  const canAffordUpgradedSpeaker =
    !upgradedSpeakerLimitReached && canAfford(upgradedSpeaker.cost);
  const canAffordUpgradedTv =
    !upgradedTvLimitReached && canAfford(upgradedTv.cost);
  const canAffordSmallCamBase =
    !smallCamBaseLimitReached && canAfford(smallCamBase.cost);
  const canAffordTitanClock =
    !titanClockLimitReached && canAfford(titanClock.cost);
  const canAffordTitanDrill =
    !titanDrillLimitReached && canAfford(titanDrill.cost);
  const canAffordDrillman =
    !drillmanLimitReached && canAfford(drillmanUnit.cost);
  const canAffordSpeakerman =
    !speakermanLimitReached && canAfford(speakermanUnit.cost);
  const canAffordClockman =
    !clockmanLimitReached && canAfford(clockmanUnit.cost);
  const canAffordUpgradedClock =
    !upgradedClockLimitReached && canAfford(upgradedClock.cost);
  const canAffordUpgradedDrill =
    !upgradedDrillLimitReached && canAfford(upgradedDrill.cost);
  const selected = gameState.selectedUnit;
  const cashDisplay = gameState.unlimitedCash ? '∞' : String(gameState.cash);

  if (screen === 'lobby') {
    return (
      <div className="relative w-full h-full overflow-hidden bg-[#0b1020]">
        <div ref={lobbyMountRef} className="w-full h-full" />
        <LobbyOverlay
          meta={meta}
          banner={banner}
          activePanel={lobbyPanel}
          onSetPanel={setLobbyPanel}
          onSelectMode={(mode) =>
            setMeta((prev) => ({ ...prev, selectedMode: mode }))
          }
          onSummon={handleSummon}
          onSummonEffect={handleSummonEffect}
          onToggleEquip={handleToggleEquip}
          onEquipBest={handleEquipBest}
          onUnequipAll={handleUnequipAll}
          onClearSlot={handleClearSlot}
          onSellUnit={handleSellOwnedUnit}
          onOpenAdmin={openLobbyAdmin}
          nearbyZone={nearbyZone}
          onInteractZone={handleInteractZone}
          onPlay={() => {
            if (!meta.loadout.some(Boolean)) return;
            setVictory(false);
            setVictoryReward(0);
            setMenuOpen(false);
            setLobbyPanel('none');
            setScreen('game');
          }}
        />
        {padCountdown && (
          <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-1 select-none">
            <div className="px-5 py-2 rounded-2xl border-[4px] border-[#0f172a] bg-gradient-to-b from-[#4ade80] to-[#16a34a] shadow-[0_6px_0_#0f172a] flex items-center gap-3">
              <span className="text-sm sm:text-base font-black text-white hud-stroke-sm">
                {padCountdown.label}
              </span>
              <span className="w-10 h-10 rounded-full bg-white border-[3px] border-[#0f172a] flex items-center justify-center text-2xl font-black font-mono-tabular text-[#0f172a]">
                {padCountdown.sec}
              </span>
            </div>
            <span className="text-[11px] font-black text-white hud-stroke-sm">
              Start gry za {padCountdown.sec}s...
            </span>
          </div>
        )}
        <LoadoutBar
          loadout={meta.loadout}
          mode="lobby"
          cash={meta.coins}
          gems={0}
          wins={meta.wins}
          onSelectSlot={() => setLobbyPanel('inventory')}
          onEmptySlotClick={() => setLobbyPanel('inventory')}
        />
        {menuOpen && (
          <AdminModal
            inGame={false}
            menuView={menuView}
            adminPassword={adminPassword}
            adminError={adminError}
            unlimitedCash={gameState.unlimitedCash}
            wave={gameState.wave}
            maxWaves={gameState.maxWaves}
            customCash={customCash}
            customWave={customWave}
            lobbyCoins={meta.coins}
            ownedUnits={meta.owned}
            onClose={closeMenu}
            onSetView={(view) => {
              setAdminError(null);
              setMenuView(view === 'password' && adminUnlocked ? 'admin' : view);
            }}
            onPasswordChange={(val) => {
              setAdminPassword(val);
              if (adminError) setAdminError(null);
            }}
            onPasswordSubmit={handleAdminPasswordSubmit}
            onReturnToLobby={returnToLobby}
            onToggleUnlimitedCash={() =>
              engineRef.current?.setUnlimitedCash(!gameState.unlimitedCash)
            }
            onAddCash={(amount) => engineRef.current?.addCash(amount)}
            onCustomCashChange={setCustomCash}
            onCustomWaveChange={setCustomWave}
            onSetWave={(w) => engineRef.current?.setWave(w)}
            onSkipWave={() => engineRef.current?.skipWave()}
            onAddLobbyCoins={(amount) =>
              setMeta((prev) => ({
                ...prev,
                coins: Math.max(0, prev.coins + Math.floor(amount)),
              }))
            }
            onSetLobbyCoins={(amount) =>
              setMeta((prev) => ({
                ...prev,
                coins: Math.max(0, Math.floor(amount)),
              }))
            }
            onGrantUnit={handleAdminGrantUnit}
            onUnlockAllUnits={handleAdminUnlockAll}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      onContextMenu={handleContextMenu}
    >
      {/* Full-bleed WebGL canvas */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Top-Left Return to Lobby & 2× Speed Toggle */}
      <div
        onPointerDown={stopCanvasEvent}
        className="fixed top-5 left-5 z-20 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={returnToLobby}
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#161e29]/92 hover:bg-[#1f2937] border border-white/16 text-white text-sm font-semibold shadow-[0_10px_28px_rgba(10,16,24,0.32)] cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          <Home className="w-4 h-4 text-cyan-300 shrink-0" />
          <span className="hidden sm:inline">Lobby</span>
        </button>

        <button
          type="button"
          onClick={() => engineRef.current?.toggleGameSpeed()}
          title={
            gameState.gameSpeed === 2
              ? 'Prędkość 2× (kliknij, aby wrócić do 1×)'
              : 'Przyspiesz rozgrywkę 2×'
          }
          aria-label="Prędkość gry"
          className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border text-sm font-extrabold font-mono-tabular shadow-[0_10px_28px_rgba(10,16,24,0.32)] cursor-pointer transition-all whitespace-nowrap shrink-0 ${
            gameState.gameSpeed === 2
              ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 border-amber-200 shadow-[0_0_22px_rgba(251,191,36,0.45)]'
              : 'bg-[#161e29]/92 hover:bg-[#1f2937] text-slate-200 border-white/16'
          }`}
        >
          <SkipForward className="w-4 h-4 shrink-0" />
          <span>{gameState.gameSpeed}×</span>
        </button>
      </div>

      {/* Top-Center HUD: Wave X + Skip Wave + Auto Skip [■] */}
      <div
        onPointerDown={stopCanvasEvent}
        className="fixed top-3.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1 select-none"
      >
        <div className="flex items-center gap-2">
          <span className="text-3xl sm:text-[34px] font-black text-white hud-stroke-lg leading-none tracking-tight whitespace-nowrap">
            Wave {gameState.wave}
          </span>
          {gameState.isBossWave && (
            <span className="px-2 py-0.5 rounded-full bg-rose-600 border-2 border-[#0f172a] text-[10px] font-black text-white uppercase tracking-wide shadow">
              BOSS
            </span>
          )}
        </div>

        {gameState.canSkipWave && (
          <button
            type="button"
            onClick={() => engineRef.current?.skipWave()}
            className="px-4 py-1 rounded-full bg-[#38bdf8] hover:bg-[#0ea5e9] active:scale-95 border-[2.5px] border-[#0f172a] text-white hud-stroke-sm text-xs sm:text-sm font-black shadow-[0_3px_0_#0f172a] cursor-pointer transition-all whitespace-nowrap"
          >
            Skip Wave
          </button>
        )}

        <button
          type="button"
          onClick={() => setAutoSkip((prev) => !prev)}
          aria-pressed={autoSkip}
          className="flex items-center gap-1.5 mt-0.5 cursor-pointer group focus:outline-none"
        >
          <span className="text-sm sm:text-[15px] font-black text-white hud-stroke-sm leading-none group-hover:brightness-110">
            Auto Skip
          </span>
          <span
            className={`w-5 h-5 sm:w-[22px] sm:h-[22px] rounded-[5px] border-[2.5px] border-[#0f172a] shadow-[0_2px_0_#0f172a] transition-colors ${
              autoSkip
                ? 'bg-[#22c55e] shadow-[0_0_10px_rgba(34,197,94,0.65)]'
                : 'bg-[#ef4444]'
            }`}
          />
        </button>
      </div>

      {/* Top-Right Menu Button (pauses the game) */}
      <button
        type="button"
        onPointerDown={stopCanvasEvent}
        onClick={() => (menuOpen ? closeMenu() : openMenu())}
        className="fixed top-5 right-5 z-20 flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#161e29]/92 hover:bg-[#1f2937] border border-white/16 text-white text-sm font-semibold shadow-[0_10px_28px_rgba(10,16,24,0.32)] cursor-pointer transition-colors whitespace-nowrap shrink-0"
      >
        <Menu className="w-4 h-4 shrink-0" />
        <span>Menu</span>
      </button>

      {/* Placement Hint Banner (only shown while placing a unit) */}
      {gameState.placingUnit && (
        <div
          onPointerDown={stopCanvasEvent}
          className="fixed bottom-[102px] left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2 rounded-xl bg-[#161e29]/95 border border-emerald-400/45 text-slate-100 text-xs font-medium shadow-xl whitespace-nowrap"
        >
          <Crosshair className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>
            Kliknij obok ścieżki, aby postawić{' '}
            {gameState.placingUnit === 'homeless'
              ? 'Poor Cameramana'
              : gameState.placingUnit === 'grenadier'
                ? 'Speakerman Granadera'
                : gameState.placingUnit === 'archer'
                  ? 'Arrow Drillmana'
                  : gameState.placingUnit === 'uzi'
                    ? 'Uzi Speakermana'
                    : gameState.placingUnit === 'sniper'
                      ? 'TV Snipera'
                      : gameState.placingUnit === 'scientist'
                        ? 'Scientist Cameramana'
                        : gameState.placingUnit === 'rpg'
                          ? 'RPG Speakermana'
                          : gameState.placingUnit === 'miniguner'
                            ? 'Minigun Clockmana'
                            : gameState.placingUnit === 'titan_speakerman'
                              ? 'Titan Speakermana'
                              : gameState.placingUnit === 'flamethrower'
                                ? 'Flametrover Speakermana'
                                : gameState.placingUnit === 'titan_cameraman'
                                  ? 'Titan Cameramana'
                                  : gameState.placingUnit === 'tv_man'
                                    ? 'TV Mana'
                                    : gameState.placingUnit === 'upgraded_titan_cameraman'
                                      ? 'Upgraded Titan Cameramana'
                                      : gameState.placingUnit === 'santa_tv_man'
                                        ? 'Santa TV Mana'
                                        : gameState.placingUnit === 'titan_tv_man'
                                          ? 'Titan TV Mana'
                                          : gameState.placingUnit === 'cameraman'
                                            ? 'Cameramana'
                                            : gameState.placingUnit ===
                                                'upgraded_titan_speakerman'
                                              ? 'Upgraded Titan Speakermana'
                                              : gameState.placingUnit ===
                                                  'upgraded_titan_tv_man'
                                                ? 'Upgraded Titan TV Mana'
                                                : gameState.placingUnit ===
                                                    'small_camera_base'
                                                  ? 'Small Camera Base'
                                                  : gameState.placingUnit ===
                                                      'titan_clockman'
                                                    ? 'Titan Clockmana'
                                                    : gameState.placingUnit ===
                                                        'titan_drillman'
                                                      ? 'Titan DrillMana'
                                                      : gameState.placingUnit ===
                                                          'drillman'
                                                        ? 'Drillmana'
                                                        : gameState.placingUnit ===
                                                            'speakerman'
                                                          ? 'Speakermana'
                                                          : gameState.placingUnit ===
                                                              'clockman'
                                                            ? 'Clockmana'
                                                            : gameState.placingUnit ===
                                                                'upgraded_titan_clockman'
                                                              ? 'Upgraded Titan Clockmana'
                                                              : gameState.placingUnit ===
                                                                  'upgraded_titan_drillman'
                                                                ? 'Upgraded Titan Drillmana'
                                                                : gameState.placingUnit ===
                                                                    'large_speakerman'
                                                                  ? 'Large Speakermana'
                                                                  : 'Police Cameramana'}
          </span>
          <button
            type="button"
            onClick={() => engineRef.current?.cancelPlacement()}
            className="ml-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
          >
            Anuluj
          </button>
        </div>
      )}

      {/* Selected Unit Stats Card (shows damage, range, and matches the visible ground circle) */}
      {selected && !gameState.placingUnit && (
        <aside
          onPointerDown={stopCanvasEvent}
          className={`fixed right-5 z-20 w-[236px] rounded-2xl bg-[#161e29]/94 border shadow-[0_14px_34px_rgba(10,16,24,0.38)] p-3.5 text-slate-100 ${
            selected.type === 'homeless'
              ? 'border-purple-400/45'
              : selected.type === 'grenadier'
                ? 'border-orange-400/45'
                : selected.type === 'archer'
                  ? 'border-amber-400/45'
                  : selected.type === 'uzi'
                    ? 'border-emerald-400/45'
                    : selected.type === 'sniper'
                      ? 'border-rose-400/45'
                      : selected.type === 'scientist'
                        ? 'border-cyan-400/45'
                        : selected.type === 'rpg'
                          ? 'border-red-400/45'
                          : selected.type === 'miniguner'
                            ? 'border-yellow-400/45'
                            : selected.type === 'titan_speakerman'
                              ? 'border-rose-500/60'
                              : selected.type === 'flamethrower'
                                ? 'border-orange-500/60'
                                : selected.type === 'titan_cameraman'
                                  ? 'border-sky-400/65'
                                  : selected.type === 'tv_man'
                                    ? 'border-fuchsia-400/65'
                                    : selected.type === 'upgraded_titan_cameraman'
                                      ? 'border-cyan-300/70'
                                      : selected.type === 'santa_tv_man'
                                        ? 'border-amber-300/65'
                                        : selected.type === 'titan_tv_man'
                                          ? 'border-fuchsia-400/75'
                                          : selected.type === 'cameraman'
                                            ? 'border-sky-400/55'
                                            : selected.type ===
                                                'upgraded_titan_speakerman'
                                              ? 'border-rose-400/80'
                                              : selected.type ===
                                                  'upgraded_titan_tv_man'
                                                ? 'border-fuchsia-300/85'
                                                : selected.type ===
                                                    'small_camera_base'
                                                  ? 'border-cyan-400/65'
                                                  : selected.type ===
                                                      'titan_clockman'
                                                    ? 'border-amber-400/85'
                                                    : selected.type ===
                                                        'titan_drillman'
                                                      ? 'border-orange-500/85'
                                                      : 'border-sky-400/45'
          } ${isTouchDevice ? 'bottom-36' : 'bottom-5'}`}
        >
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                  selected.type === 'homeless'
                    ? 'bg-purple-500/20 border-purple-400/40'
                    : selected.type === 'grenadier'
                      ? 'bg-orange-500/20 border-orange-400/40'
                      : selected.type === 'archer'
                        ? 'bg-amber-500/20 border-amber-400/40'
                        : selected.type === 'uzi'
                          ? 'bg-emerald-500/20 border-emerald-400/40'
                          : selected.type === 'sniper'
                            ? 'bg-rose-500/20 border-rose-400/40'
                            : selected.type === 'scientist'
                              ? 'bg-cyan-500/20 border-cyan-400/40'
                              : selected.type === 'rpg'
                                ? 'bg-red-500/20 border-red-400/40'
                                : selected.type === 'miniguner'
                                  ? 'bg-yellow-500/20 border-yellow-400/40'
                                  : selected.type === 'titan_speakerman'
                                    ? 'bg-rose-600/25 border-rose-500/55'
                                    : selected.type === 'flamethrower'
                                      ? 'bg-orange-600/25 border-orange-400/55'
                                      : selected.type === 'titan_cameraman'
                                        ? 'bg-sky-500/25 border-sky-400/60'
                                        : selected.type === 'tv_man'
                                          ? 'bg-fuchsia-500/25 border-fuchsia-400/60'
                                          : selected.type === 'upgraded_titan_cameraman'
                                            ? 'bg-cyan-500/30 border-cyan-300/70'
                                            : selected.type === 'santa_tv_man'
                                              ? 'bg-red-600/25 border-amber-300/65'
                                              : selected.type === 'titan_tv_man'
                                                ? 'bg-fuchsia-600/30 border-fuchsia-300/75'
                                                : selected.type === 'cameraman'
                                                  ? 'bg-sky-500/20 border-sky-400/50'
                                                  : selected.type ===
                                                      'upgraded_titan_speakerman'
                                                    ? 'bg-rose-600/35 border-rose-400/75'
                                                    : selected.type ===
                                                        'upgraded_titan_tv_man'
                                                      ? 'bg-fuchsia-600/35 border-pink-300/80'
                                                      : selected.type ===
                                                          'small_camera_base'
                                                        ? 'bg-cyan-500/25 border-cyan-400/65'
                                                        : selected.type ===
                                                            'titan_clockman'
                                                          ? 'bg-amber-500/30 border-amber-400/80'
                                                          : selected.type ===
                                                              'titan_drillman'
                                                            ? 'bg-orange-600/35 border-orange-400/80'
                                                            : 'bg-[#1d2d4a] border-sky-400/40'
                }`}
              >
                {selected.type === 'homeless' ? (
                  <Camera className="w-4 h-4 text-purple-300" />
                ) : selected.type === 'grenadier' ? (
                  <Bomb className="w-4 h-4 text-orange-300" />
                ) : selected.type === 'archer' ? (
                  <Target className="w-4 h-4 text-amber-300" />
                ) : selected.type === 'uzi' ? (
                  <Zap className="w-4 h-4 text-emerald-300" />
                ) : selected.type === 'sniper' ? (
                  <Tv className="w-4 h-4 text-rose-300" />
                ) : selected.type === 'scientist' ? (
                  <FlaskConical className="w-4 h-4 text-cyan-300" />
                ) : selected.type === 'rpg' ? (
                  <Rocket className="w-4 h-4 text-red-300" />
                ) : selected.type === 'miniguner' ? (
                  <Clock className="w-4 h-4 text-yellow-300" />
                ) : selected.type === 'titan_speakerman' ? (
                  <Volume2 className="w-4 h-4 text-rose-300" />
                ) : selected.type === 'flamethrower' ? (
                  <Flame className="w-4 h-4 text-orange-300" />
                ) : selected.type === 'titan_cameraman' ? (
                  <Camera className="w-4 h-4 text-sky-300" />
                ) : selected.type === 'tv_man' ? (
                  <Tv className="w-4 h-4 text-fuchsia-300" />
                ) : selected.type === 'upgraded_titan_cameraman' ? (
                  <Camera className="w-4 h-4 text-cyan-200" />
                ) : selected.type === 'santa_tv_man' ? (
                  <Gift className="w-4 h-4 text-amber-300" />
                ) : selected.type === 'titan_tv_man' ? (
                  <Tv className="w-4 h-4 text-fuchsia-200" />
                ) : selected.type === 'cameraman' ? (
                  <Camera className="w-4 h-4 text-sky-300" />
                ) : selected.type === 'upgraded_titan_speakerman' ? (
                  <Volume2 className="w-4 h-4 text-rose-200" />
                ) : selected.type === 'upgraded_titan_tv_man' ? (
                  <Tv className="w-4 h-4 text-pink-200" />
                ) : selected.type === 'small_camera_base' ? (
                  <Camera className="w-4 h-4 text-cyan-300" />
                ) : selected.type === 'titan_clockman' ? (
                  <Clock className="w-4 h-4 text-amber-300" />
                ) : selected.type === 'titan_drillman' ? (
                  <Zap className="w-4 h-4 text-orange-300" />
                ) : (
                  <Camera className="w-4 h-4 text-sky-300" />
                )}
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-sm font-bold text-white truncate">
                  {selected.name}
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {selected.weapon}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => engineRef.current?.clearSelection()}
              aria-label="Zamknij podgląd jednostki"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/[0.06]">
              <span className="text-slate-300">Obrażenia</span>
              <span className="font-bold text-white font-mono-tabular">
                {selected.damage} HP
                {selected.aoeRadius ? ' (AOE)' : ''}
              </span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/[0.06]">
              <span className="text-slate-300">Zasięg (kółko)</span>
              <span
                className={`font-bold font-mono-tabular ${
                  selected.type === 'homeless'
                    ? 'text-purple-300'
                    : selected.type === 'grenadier'
                      ? 'text-orange-300'
                      : selected.type === 'archer'
                        ? 'text-amber-300'
                        : selected.type === 'uzi'
                          ? 'text-emerald-300'
                          : selected.type === 'sniper'
                            ? 'text-rose-300'
                            : selected.type === 'scientist'
                              ? 'text-cyan-300'
                              : selected.type === 'rpg'
                                ? 'text-red-300'
                                : selected.type === 'miniguner'
                                  ? 'text-yellow-300'
                                  : selected.type === 'titan_speakerman'
                                    ? 'text-rose-300'
                                    : selected.type === 'flamethrower'
                                      ? 'text-orange-300'
                                      : selected.type === 'titan_cameraman'
                                        ? 'text-sky-300'
                                        : selected.type === 'tv_man'
                                          ? 'text-fuchsia-300'
                                          : selected.type === 'upgraded_titan_cameraman'
                                            ? 'text-cyan-200'
                                            : selected.type ===
                                                'upgraded_titan_speakerman'
                                              ? 'text-rose-200'
                                              : selected.type ===
                                                  'upgraded_titan_tv_man'
                                                ? 'text-pink-200'
                                                : selected.type ===
                                                    'small_camera_base'
                                                  ? 'text-cyan-300'
                                                  : selected.type ===
                                                      'titan_clockman'
                                                    ? 'text-amber-300'
                                                    : selected.type ===
                                                        'titan_drillman'
                                                      ? 'text-orange-300'
                                                      : 'text-sky-300'
                }`}
              >
                {selected.range} m
              </span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/[0.06]">
              <span className="text-slate-300">Atak co</span>
              <span className="font-bold text-white font-mono-tabular">
                {selected.fireInterval.toFixed(1).replace('.0', '')} s
              </span>
            </div>
            {selected.aoeRadius && (
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/[0.06]">
                <span className="text-slate-300">Wybuch AOE</span>
                <span className="font-bold text-orange-300 font-mono-tabular">
                  {selected.aoeRadius} m
                </span>
              </div>
            )}
            {selected.turretMaxHp && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/[0.06]">
                  <span className="text-slate-300">HP wieży</span>
                  <span className="font-bold text-cyan-300 font-mono-tabular">
                    {selected.turretMaxHp} HP
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/[0.06]">
                  <span className="text-slate-300">Odbudowa</span>
                  <span className="font-bold text-cyan-300 font-mono-tabular">
                    {selected.turretRespawnSec ?? 30} s
                  </span>
                </div>
              </>
            )}
            {selected.type === 'titan_speakerman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-500/12">
                  <span className="text-slate-300">Głośniki (spowolnienie)</span>
                  <span className="font-bold text-rose-300 font-mono-tabular">
                    250 / 0.3 s · 12 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-500/12">
                  <span className="text-slate-300">Szpon</span>
                  <span className="font-bold text-rose-300 font-mono-tabular">
                    2500 / 2 s · 10 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-500/12">
                  <span className="text-slate-300">Jedzenie (15 s)</span>
                  <span className="font-bold text-rose-300 font-mono-tabular">
                    3000 / 1.5 s · 30 m
                  </span>
                </div>
              </>
            )}
            {selected.burnDamage && selected.burnDuration && (
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-orange-500/14">
                <span className="text-slate-300">Podpalenie</span>
                <span className="font-bold text-orange-300 font-mono-tabular">
                  {selected.burnDamage} / {selected.burnInterval ?? 2} s ({selected.burnDuration} s)
                </span>
              </div>
            )}
            {selected.type === 'titan_cameraman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-sky-500/14">
                  <span className="text-slate-300">Młot</span>
                  <span className="font-bold text-sky-300 font-mono-tabular">
                    10000 / 1 s · 12 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-sky-500/14">
                  <span className="text-slate-300">Helikopter</span>
                  <span className="font-bold text-sky-300 font-mono-tabular">
                    150 / 0.4 s · 20 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-sky-500/14">
                  <span className="text-slate-300">5 Cameraman (60 s)</span>
                  <span className="font-bold text-sky-300 font-mono-tabular">
                    500 HP · 250 / 1.2 s
                  </span>
                </div>
              </>
            )}
            {selected.type === 'tv_man' && (
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-fuchsia-500/14">
                <span className="text-slate-300">Oślepienie AOE</span>
                <span className="font-bold text-fuchsia-300 font-mono-tabular">
                  1 / 0.001 s · -15%
                </span>
              </div>
            )}
            {selected.type === 'upgraded_titan_cameraman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-cyan-500/14">
                  <span className="text-slate-300">Młot</span>
                  <span className="font-bold text-cyan-200 font-mono-tabular">
                    50000 / 3 s · 20 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-cyan-500/14">
                  <span className="text-slate-300">2 Lasery w dłoniach</span>
                  <span className="font-bold text-cyan-200 font-mono-tabular">
                    2× 500 / 0.1 s · 45 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-fuchsia-500/14">
                  <span className="text-slate-300">2 Telewizory AOE</span>
                  <span className="font-bold text-fuchsia-300 font-mono-tabular">
                    Slow 25% · 45 m
                  </span>
                </div>
              </>
            )}
            {selected.waveIncome && (
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-400/18">
                <span className="text-amber-100">Kasa co falę</span>
                <span className="font-bold text-amber-300 font-mono-tabular">
                  +{selected.waveIncome}
                </span>
              </div>
            )}
            {selected.type === 'titan_tv_man' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-fuchsia-500/14">
                  <span className="text-slate-300">Ogromny TV AOE</span>
                  <span className="font-bold text-fuchsia-300 font-mono-tabular">
                    200 / 0.07 s · -25%
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-fuchsia-500/14">
                  <span className="text-slate-300">Szpon</span>
                  <span className="font-bold text-fuchsia-300 font-mono-tabular">
                    5000 / 2 s · 20 m
                  </span>
                </div>
              </>
            )}
            {selected.type === 'upgraded_titan_speakerman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-500/16">
                  <span className="text-slate-300">Głośniki AOE</span>
                  <span className="font-bold text-rose-200 font-mono-tabular">
                    5000 / 0.1 s · -35% · 25 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-500/16">
                  <span className="text-slate-300">Czerwony rdzeń</span>
                  <span className="font-bold text-rose-200 font-mono-tabular">
                    10000 / 0.1 s · 15 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-500/16">
                  <span className="text-slate-300">2 Działa Splash</span>
                  <span className="font-bold text-rose-200 font-mono-tabular">
                    2× 4500 / 0.2 s · 45 m
                  </span>
                </div>
              </>
            )}
            {selected.type === 'upgraded_titan_tv_man' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-fuchsia-500/16">
                  <span className="text-slate-300">Ekrany AOE</span>
                  <span className="font-bold text-fuchsia-200 font-mono-tabular">
                    7500 / 0.1 s · -50% · 35 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-fuchsia-500/16">
                  <span className="text-slate-300">Laser rdzenia</span>
                  <span className="font-bold text-purple-200 font-mono-tabular">
                    5000 / 0.1 s · 55 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-pink-500/16">
                  <span className="text-slate-300">Różowe szpony</span>
                  <span className="font-bold text-pink-200 font-mono-tabular">
                    250k / 3 s · stun 5 s
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-fuchsia-500/20">
                  <span className="text-slate-300">Kula Splash (10 s)</span>
                  <span className="font-bold text-fuchsia-100 font-mono-tabular">
                    500 000 HP
                  </span>
                </div>
              </>
            )}
            {selected.type === 'small_camera_base' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-cyan-500/14">
                  <span className="text-slate-300">3× Cameraman (5 s)</span>
                  <span className="font-bold text-cyan-200 font-mono-tabular">
                    150 HP · 100 / 1 s
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-500/14">
                  <span className="text-slate-300">2× Large Speakerman (30 s)</span>
                  <span className="font-bold text-rose-200 font-mono-tabular">
                    1000 HP · 200 / 0.5 s
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-fuchsia-500/14">
                  <span className="text-slate-300">3× TV Man (60 s)</span>
                  <span className="font-bold text-fuchsia-200 font-mono-tabular">
                    -15% · 12/0.1s · 250/0.5s
                  </span>
                </div>
              </>
            )}
            {selected.type === 'titan_clockman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/18">
                  <span className="text-slate-300">Aureola czasu AOE</span>
                  <span className="font-bold text-amber-200 font-mono-tabular">
                    50k / 0.1 s · 15 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/18">
                  <span className="text-slate-300">Miecz czasu</span>
                  <span className="font-bold text-amber-200 font-mono-tabular">
                    125k / 1 s · 45 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-cyan-500/16">
                  <span className="text-slate-300">Pistolet czasu</span>
                  <span className="font-bold text-cyan-200 font-mono-tabular">
                    75k / 1 s · 55 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-orange-500/16">
                  <span className="text-slate-300">Rdzeń ognia</span>
                  <span className="font-bold text-orange-200 font-mono-tabular">
                    225 / 0.5 s · 12 m
                  </span>
                </div>
              </>
            )}
            {selected.type === 'titan_drillman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/16">
                  <span className="text-slate-300">Wiertła</span>
                  <span className="font-bold text-amber-200 font-mono-tabular">
                    125k / 0.1 s · 45 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-orange-500/20">
                  <span className="text-slate-300">Wiercenie AOE</span>
                  <span className="font-bold text-orange-200 font-mono-tabular">
                    2.5M / 0.4 s · 15 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/16">
                  <span className="text-slate-300">Rdzeń laser</span>
                  <span className="font-bold text-yellow-200 font-mono-tabular">
                    125k / 0.1 s
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-orange-600/20">
                  <span className="text-slate-300">Ściana (60 s, max 4)</span>
                  <span className="font-bold text-orange-100 font-mono-tabular">
                    15M HP · 50k/0.0001s
                  </span>
                </div>
              </>
            )}
            {selected.type === 'drillman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/16">
                  <span className="text-slate-300">Wiertła</span>
                  <span className="font-bold text-amber-200 font-mono-tabular">
                    120 / 0.25 s · 16 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-orange-500/18">
                  <span className="text-slate-300">Wstrząs AOE + Slow</span>
                  <span className="font-bold text-orange-200 font-mono-tabular">
                    180 / 1.5 s · -20%
                  </span>
                </div>
              </>
            )}
            {selected.type === 'speakerman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-500/16">
                  <span className="text-slate-300">Fala AOE + Slow</span>
                  <span className="font-bold text-rose-200 font-mono-tabular">
                    90 / 0.2 s · -25%
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-600/18">
                  <span className="text-slate-300">Działo Splash</span>
                  <span className="font-bold text-rose-100 font-mono-tabular">
                    280 / 1 s · 28 m
                  </span>
                </div>
              </>
            )}
            {selected.type === 'large_speakerman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-600/20">
                  <span className="text-slate-300">Ciężkie ciosy AOE</span>
                  <span className="font-bold text-rose-100 font-mono-tabular">
                    450 / 0.9 s · 16 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-500/16">
                  <span className="text-slate-300">Fala AOE + Slow</span>
                  <span className="font-bold text-rose-200 font-mono-tabular">
                    160 / 0.25 s · -30%
                  </span>
                </div>
              </>
            )}
            {selected.type === 'clockman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-sky-500/16">
                  <span className="text-slate-300">Pistolet Splash</span>
                  <span className="font-bold text-sky-200 font-mono-tabular">
                    320 / 0.4 s · 30 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/18">
                  <span className="text-slate-300">Puls AOE + Slow</span>
                  <span className="font-bold text-amber-200 font-mono-tabular">
                    150 / 0.8 s · -30%
                  </span>
                </div>
              </>
            )}
            {selected.type === 'upgraded_titan_clockman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-sky-500/16">
                  <span className="text-slate-300">Pistolet czasu</span>
                  <span className="font-bold text-sky-200 font-mono-tabular">
                    2.25M / 1 s · 55 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/18">
                  <span className="text-slate-300">Aureola AOE</span>
                  <span className="font-bold text-amber-200 font-mono-tabular">
                    4.5M / 0.5 s · 45 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-yellow-500/20">
                  <span className="text-slate-300">Rdzeń (żółty ogień)</span>
                  <span className="font-bold text-yellow-200 font-mono-tabular">
                    25M / 0.2 s · 15 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-600/20">
                  <span className="text-slate-300">Szpon (Stun 10 s)</span>
                  <span className="font-bold text-amber-100 font-mono-tabular">
                    50M / 5 s · 12 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-cyan-500/16">
                  <span className="text-slate-300">Laser na ręce</span>
                  <span className="font-bold text-cyan-200 font-mono-tabular">
                    12M / 0.5 s · 30 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-yellow-600/20">
                  <span className="text-slate-300">Ściana (max 2)</span>
                  <span className="font-bold text-yellow-100 font-mono-tabular">
                    150M HP · 10M/1s
                  </span>
                </div>
              </>
            )}
            {selected.type === 'upgraded_titan_drillman' && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-500/20">
                  <span className="text-slate-300">Paszcza (Pożeranie!)</span>
                  <span className="font-bold text-rose-200 font-mono-tabular">
                    42M / 2.4 s · 18 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-500/20">
                  <span className="text-slate-300">Gigant. wiertło</span>
                  <span className="font-bold text-slate-100 font-mono-tabular">
                    3M / 0.12 s · 48 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-red-600/20">
                  <span className="text-slate-300">Szpon (Stun 3.5 s)</span>
                  <span className="font-bold text-red-200 font-mono-tabular">
                    18M / 2.2 s · 16 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-rose-600/20">
                  <span className="text-slate-300">Rdzeń (laser + ogień)</span>
                  <span className="font-bold text-rose-100 font-mono-tabular">
                    12M / 0.2 s · 54 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-orange-500/18">
                  <span className="text-slate-300">Kolce naramienne</span>
                  <span className="font-bold text-orange-200 font-mono-tabular">
                    12M AOE / 0.8 s · 52 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-400/16">
                  <span className="text-slate-300">Skrzydła Kosy (Slow 35%)</span>
                  <span className="font-bold text-slate-200 font-mono-tabular">
                    5.5M / 0.6 s · 34 m
                  </span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-600/18">
                  <span className="text-slate-300">Ogon z wiertłem</span>
                  <span className="font-bold text-amber-200 font-mono-tabular">
                    3.5M / 0.5 s · 26 m
                  </span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/25">
              <span className="text-sky-200 font-semibold">Poziom</span>
              <span className="font-bold text-sky-300 font-mono-tabular">
                Lv. {selected.level} / {selected.maxLevel}
              </span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/25">
              <span className="text-emerald-200 font-semibold">DPS (łączny)</span>
              <span className="font-bold text-emerald-300 font-mono-tabular">
                {formatDps(
                  getUnitDps(selected.type) *
                    selected.dmgMult *
                    selected.fireRateMult,
                )}{' '}
                DPS
              </span>
            </div>
            {selected.trioBuffActive && (
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-400/20 border border-amber-300/45">
                <span className="text-amber-200 font-semibold">
                  Synergia 3 Tytanów
                </span>
                <span className="font-bold text-amber-300 font-mono-tabular">
                  +12% · -15% CD
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={
              selected.upgradeCost === null ||
              (!gameState.unlimitedCash && gameState.cash < selected.upgradeCost)
            }
            onClick={() => engineRef.current?.upgradeUnit(selected.id)}
            className={`mt-2.5 flex items-center justify-center gap-1.5 w-full px-3 py-2.5 rounded-xl border text-xs font-extrabold transition-colors ${
              selected.upgradeCost === null
                ? 'bg-amber-400/20 border-amber-300/50 text-amber-200 cursor-default'
                : !gameState.unlimitedCash && gameState.cash < selected.upgradeCost
                  ? 'bg-slate-800/80 border-white/10 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 border-yellow-200 text-slate-950 cursor-pointer'
            }`}
          >
            <ArrowUpCircle className="w-4 h-4 shrink-0" />
            <span className="font-mono-tabular">
              {selected.upgradeCost === null
                ? `MAX POZIOM (Lv. ${selected.maxLevel})`
                : `Ulepsz → Lv. ${selected.level + 1} (${formatCoins(selected.upgradeCost)})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => engineRef.current?.sellUnit(selected.id)}
            className="mt-2 flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-xl bg-rose-500/18 hover:bg-rose-500/28 border border-rose-400/45 text-rose-200 text-xs font-bold cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span className="font-mono-tabular">
              {selected.sellRefund > 0
                ? `Usuń (+${selected.sellRefund} Kasy)`
                : 'Usuń jednostkę'}
            </span>
          </button>
        </aside>
      )}

      {/* Subtle golden vignette while Time Stop is active */}
      {(gameState.timeStopActiveSec > 0 || gameState.upgTimeStopActiveSec > 0) && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 border-[6px] border-amber-400/55 shadow-[inset_0_0_95px_rgba(251,191,36,0.38)]"
        />
      )}

      {/* Bottom-right Time Stop button(s) */}
      {(titanClockCount > 0 || upgradedClockCount > 0) && !gameState.placingUnit && (
        <div
          className={`fixed right-5 z-20 flex flex-col items-end gap-2 ${
            selected ? 'bottom-[390px]' : isTouchDevice ? 'bottom-36' : 'bottom-5'
          }`}
        >
          {upgradedClockCount > 0 && (
            <button
              type="button"
              onPointerDown={stopCanvasEvent}
              disabled={
                gameState.upgTimeStopActiveSec > 0 ||
                gameState.upgTimeStopCooldownSec > 0
              }
              onClick={() => engineRef.current?.activateUpgradedTimeStop()}
              className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-[0_12px_28px_rgba(10,16,24,0.45)] text-sm font-bold transition-all ${
                gameState.upgTimeStopActiveSec > 0
                  ? 'bg-yellow-300/95 border-white text-slate-950 cursor-default animate-pulse'
                  : gameState.upgTimeStopCooldownSec > 0
                    ? 'bg-[#161e29]/92 border-slate-500/50 text-slate-300 cursor-not-allowed'
                    : 'bg-gradient-to-r from-yellow-400 via-amber-400 to-cyan-300 border-yellow-100/90 text-slate-950 hover:brightness-110 cursor-pointer'
              }`}
            >
              <Clock className="w-5 h-5 shrink-0" />
              <span className="font-mono-tabular whitespace-nowrap">
                {gameState.upgTimeStopActiveSec > 0
                  ? `UPG Stop: ${gameState.upgTimeStopActiveSec} s`
                  : gameState.upgTimeStopCooldownSec > 0
                    ? `UPG Odnowienie: ${gameState.upgTimeStopCooldownSec} s`
                    : 'UPG Zatrzymaj czas (60 s / 150 s)'}
              </span>
            </button>
          )}
          {titanClockCount > 0 && (
            <button
              type="button"
              onPointerDown={stopCanvasEvent}
              disabled={
                gameState.timeStopActiveSec > 0 || gameState.timeStopCooldownSec > 0
              }
              onClick={() => engineRef.current?.activateTimeStop()}
              className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-[0_12px_28px_rgba(10,16,24,0.45)] text-sm font-bold transition-all ${
                gameState.timeStopActiveSec > 0
                  ? 'bg-amber-400/95 border-yellow-200 text-slate-950 cursor-default animate-pulse'
                  : gameState.timeStopCooldownSec > 0
                    ? 'bg-[#161e29]/92 border-slate-500/50 text-slate-300 cursor-not-allowed'
                    : 'bg-gradient-to-r from-amber-500 to-yellow-400 border-yellow-200/90 text-slate-950 hover:from-amber-400 hover:to-yellow-300 cursor-pointer'
              }`}
            >
              <Clock className="w-5 h-5 shrink-0" />
              <span className="font-mono-tabular whitespace-nowrap">
                {gameState.timeStopActiveSec > 0
                  ? `Czas zatrzymany: ${gameState.timeStopActiveSec} s`
                  : gameState.timeStopCooldownSec > 0
                    ? `Odnowienie: ${gameState.timeStopCooldownSec} s`
                    : 'Zatrzymaj czas (60 s)'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Transient Restart Notice when Castle Falls */}
      {notice && (
        <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-30 px-5 py-2.5 rounded-xl bg-[#2a121c]/95 border border-rose-400/50 text-rose-100 text-sm font-semibold shadow-xl whitespace-nowrap">
          {notice}
        </div>
      )}

      {/* Victory Notice after clearing mode waves */}
      {victory && (
        <div
          onPointerDown={stopCanvasEvent}
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-6"
        >
          <div className="bg-[#161e29] border border-amber-300/40 rounded-2xl p-6 text-center max-w-sm shadow-2xl space-y-4">
            <h2 className="text-2xl font-extrabold text-white">Wygrana!</h2>
            <p className="text-sm text-slate-300">
              Pokonałeś tryb{' '}
              <b className="text-white">{GAME_MODES[gameState.mode].name}</b> (
              {gameState.maxWaves} fal) i obroniłeś zamek!
            </p>
            {victoryReward > 0 && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400/20 border border-amber-300/50 text-amber-200 font-extrabold font-mono-tabular text-sm">
                <Coins className="w-4 h-4 text-amber-300" />
                +{formatCoins(victoryReward)} Monet Lobby
              </div>
            )}
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={returnToLobby}
                className="flex-1 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                Wróć do Lobby
              </button>
              <button
                type="button"
                onClick={() => {
                  setVictory(false);
                  engineRef.current?.startMatch(gameState.mode);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold cursor-pointer hover:bg-amber-300 transition-colors"
              >
                Jeszcze raz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Defeat Summary Modal — shows exact waves cleared & Lobby Coins earned */}
      {defeatSummary && !victory && (
        <div
          onPointerDown={stopCanvasEvent}
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-6"
        >
          <div className="bg-[#161e29] border border-rose-400/45 rounded-2xl p-6 text-center max-w-sm w-full shadow-2xl space-y-4">
            <h2 className="text-2xl font-extrabold text-white">
              Zamek zniszczony
            </h2>
            <p className="text-sm text-slate-300">
              Tryb <b className="text-white">{GAME_MODES[defeatSummary.mode].name}</b>
              <br />
              Przeszedłeś{' '}
              <b className="text-white font-mono-tabular">
                {defeatSummary.clearedWaves}
                {Number.isFinite(defeatSummary.maxWaves)
                  ? ` / ${defeatSummary.maxWaves}`
                  : ''}
              </b>{' '}
              fal
            </p>
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-extrabold font-mono-tabular text-sm ${
                defeatSummary.earnedCoins > 0
                  ? 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                  : 'bg-slate-800/70 border-white/15 text-slate-300'
              }`}
            >
              <Coins className="w-4 h-4 text-amber-300" />
              {defeatSummary.earnedCoins > 0
                ? `+${formatCoins(defeatSummary.earnedCoins)} Monet Lobby`
                : '0 Monet Lobby (ukończ falę 1)'}
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={returnToLobby}
                className="flex-1 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                Wróć do Lobby
              </button>
              <button
                type="button"
                onClick={() => {
                  setDefeatSummary(null);
                  engineRef.current?.startMatch(defeatSummary.mode);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold cursor-pointer hover:bg-amber-300 transition-colors"
              >
                Jeszcze raz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Units Shop Panel (opens from bottom-left Jednostki button) */}
      {unitsOpen && (
        <aside
          onPointerDown={stopCanvasEvent}
          onWheel={stopCanvasEvent}
          role="dialog"
          aria-label="Panel jednostek"
          className={`fixed left-5 z-30 w-[330px] max-w-[calc(100vw-40px)] rounded-2xl bg-[#161e29]/95 border border-white/14 shadow-[0_18px_46px_rgba(10,16,24,0.42)] text-slate-100 overflow-hidden ${
            isTouchDevice ? 'bottom-52' : 'bottom-20'
          }`}
        >
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <Shield className="w-4 h-4 text-amber-300" />
              <h2 className="text-sm font-semibold tracking-tight text-white">
                Jednostki
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 font-mono-tabular">
                {gameState.unlimitedCash ? (
                  <InfinityIcon className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Coins className="w-3.5 h-3.5" />
                )}
                <span className={gameState.unlimitedCash ? 'text-emerald-300' : ''}>
                  {cashDisplay}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setUnitsOpen(false)}
                aria-label="Zamknij panel jednostek"
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Unit Listing (sorted by price ascending) */}
          <div className="p-3.5 flex flex-col gap-2.5 max-h-[60vh] overflow-y-auto">
            {[
              {
                key: 'homeless',
                cost: homeless.cost,
                node: (
                  <div
                    key="homeless"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#3d2b44] border border-purple-400/40 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5 text-purple-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">
                          {homeless.name}
                        </span>
                        <span className="text-[10px] font-semibold text-purple-200/90 font-mono-tabular">
                          {homelessCount}/{homeless.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">
                          {homeless.damage} HP / {homeless.fireInterval} s
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {homeless.range} m
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordHomeless}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('homeless');
                      }}
                      className={`flex items-center justify-center px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordHomeless
                          ? 'bg-purple-400 text-slate-950 hover:bg-purple-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {homelessLimitReached ? '1 / 1' : 'Za darmo'}
                    </button>
                  </div>
                ),
              },
              {
                key: 'policeman',
                cost: police.cost,
                node: (
                  <div
                    key="policeman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#1d2d4a] border border-sky-400/35 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5 text-sky-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {police.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 whitespace-nowrap">
                        <span>{police.weapon}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {police.damage} HP/s
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {police.range} m
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordPolice}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('policeman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordPolice
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span className="font-mono-tabular">{police.cost}</span>
                    </button>
                  </div>
                ),
              },
              {
                key: 'tv_man',
                cost: tvMan.cost,
                node: (
                  <div
                    key="tv_man"
                    className="flex items-center gap-3 p-3 rounded-xl bg-fuchsia-950/35 border border-fuchsia-400/40"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#3b0764] border border-fuchsia-400/55 flex items-center justify-center shrink-0">
                      <Tv className="w-5 h-5 text-fuchsia-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {tvMan.name}
                        </span>
                        <span className="text-[10px] font-semibold text-fuchsia-200 font-mono-tabular shrink-0">
                          {tvManCount}/{tvMan.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-fuchsia-200/85 mt-0.5 whitespace-nowrap">
                        <span>AOE</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">1 / 0.001 s</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">15 m</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordTvMan}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('tv_man');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordTvMan
                          ? 'bg-fuchsia-400 text-slate-950 hover:bg-fuchsia-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {tvManLimitReached ? (
                        <span className="font-mono-tabular">3 / 3</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">{tvMan.cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'grenadier',
                cost: grenadier.cost,
                node: (
                  <div
                    key="grenadier"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#3c4a2a] border border-orange-400/40 flex items-center justify-center shrink-0">
                      <Bomb className="w-5 h-5 text-orange-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {grenadier.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 whitespace-nowrap">
                        <span>AOE</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {grenadier.damage} HP
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {grenadier.range} m
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordGrenadier}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('grenadier');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordGrenadier
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span className="font-mono-tabular">{grenadier.cost}</span>
                    </button>
                  </div>
                ),
              },
              {
                key: 'archer',
                cost: archer.cost,
                node: (
                  <div
                    key="archer"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#27462c] border border-amber-400/40 flex items-center justify-center shrink-0">
                      <Target className="w-5 h-5 text-amber-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {archer.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">
                          {archer.damage} HP / {archer.fireInterval} s
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {archer.range} m
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordArcher}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('archer');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordArcher
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span className="font-mono-tabular">{archer.cost}</span>
                    </button>
                  </div>
                ),
              },
              {
                key: 'uzi',
                cost: uzi.cost,
                node: (
                  <div
                    key="uzi"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#18382e] border border-emerald-400/40 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5 text-emerald-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {uzi.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">
                          {uzi.damage} HP / {uzi.fireInterval} s
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{uzi.range} m</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordUzi}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('uzi');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordUzi
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span className="font-mono-tabular">{uzi.cost}</span>
                    </button>
                  </div>
                ),
              },
              {
                key: 'sniper',
                cost: sniper.cost,
                node: (
                  <div
                    key="sniper"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#3d1c27] border border-rose-400/40 flex items-center justify-center shrink-0">
                      <Tv className="w-5 h-5 text-rose-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {sniper.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">
                          {sniper.damage} HP / {sniper.fireInterval} s
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {sniper.range} m
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordSniper}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('sniper');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordSniper
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span className="font-mono-tabular">{sniper.cost}</span>
                    </button>
                  </div>
                ),
              },
              {
                key: 'scientist',
                cost: scientist.cost,
                node: (
                  <div
                    key="scientist"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#103844] border border-cyan-400/45 flex items-center justify-center shrink-0">
                      <FlaskConical className="w-5 h-5 text-cyan-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">
                          {scientist.name}
                        </span>
                        <span className="text-[10px] font-semibold text-cyan-200/90 font-mono-tabular">
                          {scientistCount}/{scientist.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">
                          {scientist.damage} HP / {scientist.fireInterval} s
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-amber-300">
                          +{scientist.waveIncome} / fala
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordScientist}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('scientist');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordScientist
                          ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {scientistLimitReached ? (
                        <span className="font-mono-tabular">2 / 2</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {scientist.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'titan_cameraman',
                cost: titanCam.cost,
                node: (
                  <div
                    key="titan_cameraman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-sky-950/40 border border-sky-400/45"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#0c2744] border border-sky-400/55 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5 text-sky-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {titanCam.name}
                        </span>
                        <span className="text-[10px] font-semibold text-sky-200 font-mono-tabular shrink-0">
                          {titanCamCount}/{titanCam.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-sky-200/85 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">100 / 0.1 s</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Młot 10k</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordTitanCam}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('titan_cameraman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordTitanCam
                          ? 'bg-sky-400 text-slate-950 hover:bg-sky-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {titanCamLimitReached ? (
                        <span className="font-mono-tabular">1 / 1</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {titanCam.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'rpg',
                cost: rpg.cost,
                node: (
                  <div
                    key="rpg"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#421c1c] border border-red-400/45 flex items-center justify-center shrink-0">
                      <Rocket className="w-5 h-5 text-red-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {rpg.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 whitespace-nowrap">
                        <span>AOE</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {rpg.damage} HP / {rpg.fireInterval} s
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordRpg}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('rpg');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordRpg
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span className="font-mono-tabular">{rpg.cost}</span>
                    </button>
                  </div>
                ),
              },
              {
                key: 'miniguner',
                cost: miniguner.cost,
                node: (
                  <div
                    key="miniguner"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-white/10"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#3d3414] border border-yellow-400/45 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-yellow-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {miniguner.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">
                          {miniguner.damage} HP / {miniguner.fireInterval} s
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {miniguner.range} m
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordMiniguner}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('miniguner');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordMiniguner
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span className="font-mono-tabular">
                        {miniguner.cost}
                      </span>
                    </button>
                  </div>
                ),
              },
              {
                key: 'titan_speakerman',
                cost: titan.cost,
                node: (
                  <div
                    key="titan_speakerman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-rose-950/35 border border-rose-500/40"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#4c0519] border border-rose-400/55 flex items-center justify-center shrink-0">
                      <Volume2 className="w-5 h-5 text-rose-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {titan.name}
                        </span>
                        <span className="text-[10px] font-semibold text-rose-200 font-mono-tabular shrink-0">
                          {titanCount}/{titan.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-rose-200/85 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">
                          Laser 100 / 0.4 s
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">50 m</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordTitan}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('titan_speakerman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordTitan
                          ? 'bg-rose-500 text-white hover:bg-rose-400 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {titanLimitReached ? (
                        <span className="font-mono-tabular">1 / 1</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {titan.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'flamethrower',
                cost: flamethrower.cost,
                node: (
                  <div
                    key="flamethrower"
                    className="flex items-center gap-3 p-3 rounded-xl bg-orange-950/35 border border-orange-500/40"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#431407] border border-orange-400/55 flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5 text-orange-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {flamethrower.name}
                        </span>
                        <span className="text-[10px] font-semibold text-orange-200 font-mono-tabular shrink-0">
                          {flameCount}/{flamethrower.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-orange-200/85 mt-0.5 whitespace-nowrap">
                        <span>AOE</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">1000 / 0.1 s</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">500/2 s</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordFlame}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('flamethrower');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordFlame
                          ? 'bg-orange-500 text-slate-950 hover:bg-orange-400 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {flameLimitReached ? (
                        <span className="font-mono-tabular">2 / 2</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {flamethrower.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'upgraded_titan_cameraman',
                cost: upgradedCam.cost,
                node: (
                  <div
                    key="upgraded_titan_cameraman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-cyan-950/45 border border-cyan-400/55"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#083344] border border-cyan-300/65 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5 text-cyan-200" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {upgradedCam.name}
                        </span>
                        <span className="text-[10px] font-semibold text-cyan-200 font-mono-tabular shrink-0">
                          {upgradedCamCount}/{upgradedCam.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-cyan-200/90 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">2500 / 0.2 s</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Młot 50k</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordUpgradedCam}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement(
                          'upgraded_titan_cameraman',
                        );
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordUpgradedCam
                          ? 'bg-cyan-300 text-slate-950 hover:bg-cyan-200 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {upgradedCamLimitReached ? (
                        <span className="font-mono-tabular">1 / 1</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {upgradedCam.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'santa_tv_man',
                cost: santaTv.cost,
                node: (
                  <div
                    key="santa_tv_man"
                    className="flex items-center gap-3 p-3 rounded-xl bg-red-950/35 border border-amber-300/40"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#450a0a] border border-amber-300/55 flex items-center justify-center shrink-0">
                      <Gift className="w-5 h-5 text-amber-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {santaTv.name}
                        </span>
                        <span className="text-[10px] font-semibold text-amber-200 font-mono-tabular shrink-0">
                          {santaTvCount}/{santaTv.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-200/90 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">+350 Kasy / fala</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordSantaTv}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('santa_tv_man');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordSantaTv
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {santaTvLimitReached ? (
                        <span className="font-mono-tabular">5 / 5</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {santaTv.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'titan_tv_man',
                cost: titanTv.cost,
                node: (
                  <div
                    key="titan_tv_man"
                    className="flex items-center gap-3 p-3 rounded-xl bg-fuchsia-950/45 border border-fuchsia-400/55"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#4a044e] border border-fuchsia-300/65 flex items-center justify-center shrink-0">
                      <Tv className="w-5 h-5 text-fuchsia-200" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {titanTv.name}
                        </span>
                        <span className="text-[10px] font-semibold text-fuchsia-200 font-mono-tabular shrink-0">
                          {titanTvCount}/{titanTv.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-fuchsia-200/90 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">200 / 0.07 s</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Szpon 5k</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordTitanTv}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('titan_tv_man');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordTitanTv
                          ? 'bg-fuchsia-400 text-slate-950 hover:bg-fuchsia-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {titanTvLimitReached ? (
                        <span className="font-mono-tabular">1 / 1</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {titanTv.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'cameraman',
                cost: cameraman.cost,
                node: (
                  <div
                    key="cameraman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] border border-sky-400/25"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#1e293b] border border-sky-400/45 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5 text-sky-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {cameraman.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">20 HP</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">0.5 s</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">16 m</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordCameraman}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('cameraman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordCameraman
                          ? 'bg-sky-400 text-slate-950 hover:bg-sky-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span className="font-mono-tabular">
                        {cameraman.cost}
                      </span>
                    </button>
                  </div>
                ),
              },
              {
                key: 'upgraded_titan_speakerman',
                cost: upgradedSpeaker.cost,
                node: (
                  <div
                    key="upgraded_titan_speakerman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-rose-950/50 border border-rose-400/60"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#4c0519] border border-rose-400/75 flex items-center justify-center shrink-0">
                      <Volume2 className="w-5 h-5 text-rose-200" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {upgradedSpeaker.name}
                        </span>
                        <span className="text-[10px] font-semibold text-rose-200 font-mono-tabular shrink-0">
                          {upgradedSpeakerCount}/{upgradedSpeaker.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-rose-200/90 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">Gł. 5k</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Rdzeń 10k</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">2×4.5k</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordUpgradedSpeaker}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement(
                          'upgraded_titan_speakerman',
                        );
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordUpgradedSpeaker
                          ? 'bg-rose-400 text-slate-950 hover:bg-rose-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {upgradedSpeakerLimitReached ? (
                        <span className="font-mono-tabular">1 / 1</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {upgradedSpeaker.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'upgraded_titan_tv_man',
                cost: upgradedTv.cost,
                node: (
                  <div
                    key="upgraded_titan_tv_man"
                    className="flex items-center gap-3 p-3 rounded-xl bg-fuchsia-950/55 border border-pink-300/65"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#3b0764] border border-pink-300/75 flex items-center justify-center shrink-0">
                      <Tv className="w-5 h-5 text-pink-200" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {upgradedTv.name}
                        </span>
                        <span className="text-[10px] font-semibold text-pink-200 font-mono-tabular shrink-0">
                          {upgradedTvCount}/{upgradedTv.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-pink-200/90 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">TV 7.5k</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Szpon 250k</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Kula 500k</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordUpgradedTv}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement(
                          'upgraded_titan_tv_man',
                        );
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordUpgradedTv
                          ? 'bg-pink-400 text-slate-950 hover:bg-pink-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {upgradedTvLimitReached ? (
                        <span className="font-mono-tabular">1 / 1</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {upgradedTv.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'small_camera_base',
                cost: smallCamBase.cost,
                node: (
                  <div
                    key="small_camera_base"
                    className="flex items-center gap-3 p-3 rounded-xl bg-cyan-950/45 border border-cyan-400/50"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#083344] border border-cyan-400/60 flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5 text-cyan-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {smallCamBase.name}
                        </span>
                        <span className="text-[10px] font-semibold text-cyan-300 font-mono-tabular shrink-0">
                          {smallCamBaseCount}/{smallCamBase.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-cyan-200/90 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">Cam 5s</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Spk 30s</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">TV 60s</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordSmallCamBase}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('small_camera_base');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordSmallCamBase
                          ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {smallCamBaseLimitReached ? (
                        <span className="font-mono-tabular">2 / 2</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {smallCamBase.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'titan_clockman',
                cost: titanClock.cost,
                node: (
                  <div
                    key="titan_clockman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-amber-950/55 border border-amber-400/70"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#451a03] border border-amber-300/80 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-amber-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {titanClock.name}
                        </span>
                        <span className="text-[10px] font-semibold text-amber-300 font-mono-tabular shrink-0">
                          {titanClockCount}/{titanClock.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-200/90 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">Aureola 50k</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Miecz 125k</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Stop 60s</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordTitanClock}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('titan_clockman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordTitanClock
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {titanClockLimitReached ? (
                        <span className="font-mono-tabular">1 / 1</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {titanClock.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'titan_drillman',
                cost: titanDrill.cost,
                node: (
                  <div
                    key="titan_drillman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-orange-950/60 border border-orange-500/75"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#431407] border border-orange-400/80 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5 text-orange-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {titanDrill.name}
                        </span>
                        <span className="text-[10px] font-semibold text-orange-300 font-mono-tabular shrink-0">
                          {titanDrillCount}/{titanDrill.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-orange-200/90 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">Wiertła 125k</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">AOE 2.5M</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Ściana 15M</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordTitanDrill}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('titan_drillman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordTitanDrill
                          ? 'bg-orange-400 text-slate-950 hover:bg-orange-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {titanDrillLimitReached ? (
                        <span className="font-mono-tabular">1 / 1</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">
                            {titanDrill.cost}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'drillman',
                cost: drillmanUnit.cost,
                node: (
                  <div
                    key="drillman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-orange-950/45 border border-orange-400/55"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#431407] border border-orange-400/70 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5 text-amber-300" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {drillmanUnit.name}
                        </span>
                        <span className="text-[10px] font-semibold text-orange-300 font-mono-tabular shrink-0">
                          {drillmanCount}/{drillmanUnit.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-orange-200/85 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">Wiertła 120</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">AOE -20%</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAffordDrillman}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('drillman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordDrillman
                          ? 'bg-orange-400 text-slate-950 hover:bg-orange-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {drillmanLimitReached ? (
                        <span className="font-mono-tabular">{drillmanUnit.limit} / {drillmanUnit.limit}</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">{drillmanUnit.cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'speakerman',
                cost: speakermanUnit.cost,
                node: (
                  <div
                    key="speakerman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-rose-950/45 border border-rose-400/55"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#4c0519] border border-rose-400/70 flex items-center justify-center shrink-0">
                      <Volume2 className="w-5 h-5 text-rose-300" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {speakermanUnit.name}
                        </span>
                        <span className="text-[10px] font-semibold text-rose-300 font-mono-tabular shrink-0">
                          {speakermanCount}/{speakermanUnit.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-rose-200/85 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">AOE -25%</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Splash 280</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAffordSpeakerman}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('speakerman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordSpeakerman
                          ? 'bg-rose-400 text-slate-950 hover:bg-rose-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {speakermanLimitReached ? (
                        <span className="font-mono-tabular">{speakermanUnit.limit} / {speakermanUnit.limit}</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">{speakermanUnit.cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'clockman',
                cost: clockmanUnit.cost,
                node: (
                  <div
                    key="clockman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-amber-950/45 border border-yellow-400/55"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#422006] border border-yellow-300/70 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-yellow-300" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {clockmanUnit.name}
                        </span>
                        <span className="text-[10px] font-semibold text-yellow-300 font-mono-tabular shrink-0">
                          {clockmanCount}/{clockmanUnit.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-yellow-200/85 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">Splash 320</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">AOE -30%</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAffordClockman}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('clockman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordClockman
                          ? 'bg-yellow-400 text-slate-950 hover:bg-yellow-300 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {clockmanLimitReached ? (
                        <span className="font-mono-tabular">{clockmanUnit.limit} / {clockmanUnit.limit}</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">{clockmanUnit.cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'upgraded_titan_clockman',
                cost: upgradedClock.cost,
                node: (
                  <div
                    key="upgraded_titan_clockman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-amber-950/75 to-cyan-950/65 border border-yellow-300/85"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#422006] border border-yellow-200 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-yellow-200" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {upgradedClock.name}
                        </span>
                        <span className="text-[10px] font-semibold text-yellow-200 font-mono-tabular shrink-0">
                          {upgradedClockCount}/{upgradedClock.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-yellow-100/90 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">Rdzeń 25M</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Szpon 50M</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Ściana 150M</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAffordUpgradedClock}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('upgraded_titan_clockman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordUpgradedClock
                          ? 'bg-gradient-to-r from-yellow-300 to-cyan-300 text-slate-950 hover:brightness-110 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {upgradedClockLimitReached ? (
                        <span className="font-mono-tabular">1 / 1</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">1.5M</span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
              {
                key: 'upgraded_titan_drillman',
                cost: upgradedDrill.cost,
                node: (
                  <div
                    key="upgraded_titan_drillman"
                    className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-rose-950/80 to-slate-900/80 border border-rose-400/85"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#3b0a12] border border-rose-300 flex items-center justify-center shrink-0">
                      <Flame className="w-5 h-5 text-rose-300" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {upgradedDrill.name}
                        </span>
                        <span className="text-[10px] font-semibold text-rose-200 font-mono-tabular shrink-0">
                          {upgradedDrillCount}/{upgradedDrill.limit}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-rose-100/90 mt-0.5 whitespace-nowrap">
                        <span className="font-mono-tabular">Pożeranie 42M</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">7 Broni</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">54 m</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAffordUpgradedDrill}
                      onClick={() => {
                        setUnitsOpen(false);
                        engineRef.current?.startPlacement('upgraded_titan_drillman');
                      }}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        canAffordUpgradedDrill
                          ? 'bg-gradient-to-r from-rose-400 to-orange-400 text-slate-950 hover:brightness-110 cursor-pointer'
                          : 'bg-white/10 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {upgradedDrillLimitReached ? (
                        <span className="font-mono-tabular">1 / 1</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5" />
                          <span className="font-mono-tabular">{upgradedDrill.cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                ),
              },
            ]
              .sort((a, b) => a.cost - b.cost)
              .map((item) => {
                const dps = getUnitDps(item.key as UnitTypeId);
                return (
                  <div key={item.key} className="relative">
                    {item.node}
                    <span className="pointer-events-none absolute -top-1.5 right-2 px-1.5 py-0.5 rounded-md bg-emerald-950/95 border border-emerald-400/55 text-[10px] font-bold text-emerald-300 font-mono-tabular leading-none shadow-sm">
                      {dps > 0 ? `${formatDps(dps)} DPS` : 'Dochód'}
                    </span>
                  </div>
                );
              })}
          </div>
        </aside>
      )}

      {/* Pause Menu & Admin Panel Modal */}
      {menuOpen && (
        <AdminModal
          inGame={true}
          menuView={menuView}
          adminPassword={adminPassword}
          adminError={adminError}
          unlimitedCash={gameState.unlimitedCash}
          wave={gameState.wave}
          maxWaves={gameState.maxWaves}
          customCash={customCash}
          customWave={customWave}
          lobbyCoins={meta.coins}
          ownedUnits={meta.owned}
          onClose={closeMenu}
          onSetView={(view) => {
            setAdminError(null);
            setMenuView(view === 'password' && adminUnlocked ? 'admin' : view);
          }}
          onPasswordChange={(val) => {
            setAdminPassword(val);
            if (adminError) setAdminError(null);
          }}
          onPasswordSubmit={handleAdminPasswordSubmit}
          onReturnToLobby={returnToLobby}
          onToggleUnlimitedCash={() =>
            engineRef.current?.setUnlimitedCash(!gameState.unlimitedCash)
          }
          onAddCash={(amount) => engineRef.current?.addCash(amount)}
          onCustomCashChange={setCustomCash}
          onCustomWaveChange={setCustomWave}
          onSetWave={(w) => engineRef.current?.setWave(w)}
          onSkipWave={() => engineRef.current?.skipWave()}
          onAddLobbyCoins={(amount) =>
            setMeta((prev) => ({
              ...prev,
              coins: Math.max(0, prev.coins + Math.floor(amount)),
            }))
          }
          onSetLobbyCoins={(amount) =>
            setMeta((prev) => ({
              ...prev,
              coins: Math.max(0, Math.floor(amount)),
            }))
          }
          onGrantUnit={handleAdminGrantUnit}
          onUnlockAllUnits={handleAdminUnlockAll}
          stopCanvasEvent={stopCanvasEvent}
        />
      )}

      {/* Bottom-Center 5-Slot Loadout Bar (same 5 units chosen in Lobby) */}
      <LoadoutBar
        loadout={meta.loadout}
        mode="game"
        cash={gameState.cash}
        unlimitedCash={gameState.unlimitedCash}
        placingUnit={gameState.placingUnit}
        unitCounts={gameState.unitCounts}
        onSelectSlot={(unitId) => engineRef.current?.startPlacement(unitId)}
        stopCanvasEvent={stopCanvasEvent}
      />

      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#1e293b]/95 text-slate-100 p-6">
          <div className="max-w-sm text-center">
            <h2 className="text-lg font-semibold mb-2">
              Utracono połączenie z grafiką 3D
            </h2>
            <p className="text-sm text-slate-300">
              Odśwież stronę lub poczekaj chwilę na przywrócenie widoku.
            </p>
          </div>
        </div>
      )}

      {/* Minimal touch-only movement joystick */}
      {isTouchDevice && (
        <div
          ref={joyBaseRef}
          onPointerDown={onJoyDown}
          onPointerMove={onJoyMove}
          onPointerUp={onJoyUp}
          onPointerCancel={onJoyUp}
          className="fixed bottom-6 left-5 z-20 w-24 h-24 rounded-full bg-slate-900/25 border border-white/30 flex items-center justify-center touch-none"
          aria-label="Sterowanie ruchem"
        >
          <div
            className="w-10 h-10 rounded-full bg-white/85 shadow-sm pointer-events-none"
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
          />
        </div>
      )}
    </div>
  );
}
