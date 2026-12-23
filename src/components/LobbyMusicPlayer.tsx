import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Music, Trash2, Upload } from 'lucide-react';
import {
  clearCustomLobbyTrack,
  getStoredTrackId,
  loadCustomLobbyTrack,
  LobbyTrackId,
  OFFICIAL_DION_TIMMER_TRACKS,
  saveCustomLobbyTrack,
  setStoredTrackId,
} from '../audio/lobbyMusic';

interface LobbyMusicPlayerProps {
  muted: boolean;
  panelOpen: boolean;
  onTogglePanel: () => void;
}

export const LobbyMusicPlayer: React.FC<LobbyMusicPlayerProps> = ({
  muted,
  panelOpen,
  onTogglePanel,
}) => {
  const [trackId, setTrackId] = useState<LobbyTrackId>(() => getStoredTrackId());
  const [customName, setCustomName] = useState<string | null>(null);
  const [customUrl, setCustomUrl] = useState<string | null>(null);
  const [ytNonce, setYtNonce] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let activeUrl: string | null = null;
    void loadCustomLobbyTrack().then((saved) => {
      if (!saved) {
        if (getStoredTrackId() === 'custom') {
          setTrackId('shiawase');
          setStoredTrackId('shiawase');
        }
        return;
      }
      activeUrl = URL.createObjectURL(saved.blob);
      setCustomName(saved.name);
      setCustomUrl(activeUrl);
    });
    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, []);

  // Auto-play local audio on mount & first interaction if browser paused autoplay
  useEffect(() => {
    if (trackId !== 'custom' || !customUrl || muted) return;
    const el = audioRef.current;
    if (!el) return;
    el.volume = 0.45;
    const tryPlay = () => {
      void el.play().catch(() => {});
    };
    tryPlay();
    window.addEventListener('pointerdown', tryPlay, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', tryPlay);
  }, [trackId, customUrl, muted]);

  const handleSelectTrack = (id: LobbyTrackId) => {
    setTrackId(id);
    setStoredTrackId(id);
    if (id !== 'custom') {
      setYtNonce((n) => n + 1);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await saveCustomLobbyTrack(file);
    if (customUrl) URL.revokeObjectURL(customUrl);
    const nextUrl = URL.createObjectURL(file);
    setCustomName(file.name);
    setCustomUrl(nextUrl);
    setTrackId('custom');
    setStoredTrackId('custom');
  };

  const handleClearCustom = async () => {
    await clearCustomLobbyTrack();
    if (customUrl) URL.revokeObjectURL(customUrl);
    setCustomUrl(null);
    setCustomName(null);
    if (trackId === 'custom') {
      setTrackId('shiawase');
      setStoredTrackId('shiawase');
    }
  };

  const official =
    OFFICIAL_DION_TIMMER_TRACKS.find((t) => t.id === trackId) ??
    OFFICIAL_DION_TIMMER_TRACKS[0];

  const embedUrl = `https://www.youtube.com/embed/${official.youtubeId}?autoplay=1&loop=1&playlist=${official.youtubeId}&controls=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;

  const activeLabel =
    trackId === 'custom' && customName
      ? customName.replace(/\.[^.]+$/, '')
      : `${official.artist} - ${official.title}`;

  return (
    <div className="pointer-events-auto fixed top-14 right-4 z-30 flex flex-col items-end gap-1.5 select-none">
      {/* Compact Now Playing Pill */}
      <button
        type="button"
        onClick={onTogglePanel}
        className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0b1220]/90 hover:bg-[#1e293b] border-[2.5px] border-[#0f172a] text-white text-[11px] font-black shadow-[0_3px_0_#0f172a] cursor-pointer max-w-[240px]"
      >
        <Music className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
        <span className="truncate">{muted ? 'Muzyka wyciszona' : activeLabel}</span>
        {panelOpen ? (
          <ChevronUp className="w-3.5 h-3.5 text-slate-300 shrink-0" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-slate-300 shrink-0" />
        )}
      </button>

      {/* Kept mounted when unmuted so music keeps playing even while minimized */}
      <div
        className={
          panelOpen
            ? 'w-[268px] rounded-2xl bg-[#0f172a]/96 border-[3px] border-[#0f172a] shadow-[0_12px_30px_rgba(0,0,0,0.55)] p-2.5 space-y-2'
            : 'sr-only'
        }
      >
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] font-black text-white truncate">
            {trackId === 'custom' ? 'Twój plik MP3 (w pętli)' : 'Oficjalny utwór · Monstercat'}
          </div>
        </div>

        {/* Track selector pills */}
        <div className="flex flex-wrap gap-1">
          {OFFICIAL_DION_TIMMER_TRACKS.map((t) => {
            const active = trackId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTrack(t.id)}
                className={`px-2 py-1 rounded-full text-[10px] font-black border-[2px] border-[#0f172a] cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#25b8ff] text-white'
                    : 'bg-[#1e293b] text-slate-200 hover:bg-[#334155]'
                }`}
              >
                {t.title}
              </button>
            );
          })}
          {customUrl && (
            <button
              type="button"
              onClick={() => handleSelectTrack('custom')}
              className={`px-2 py-1 rounded-full text-[10px] font-black border-[2px] border-[#0f172a] cursor-pointer transition-colors ${
                trackId === 'custom'
                  ? 'bg-[#22c55e] text-white'
                  : 'bg-[#1e293b] text-slate-200 hover:bg-[#334155]'
              }`}
            >
              MP3
            </button>
          )}
        </div>

        {/* Official YouTube Player (unmounted only when muted) */}
        {!muted && trackId !== 'custom' && (
          <div className="w-full overflow-hidden rounded-xl border-2 border-slate-700 bg-black aspect-video">
            <iframe
              key={`${official.youtubeId}-${ytNonce}`}
              src={embedUrl}
              title={`${official.artist} - ${official.title}`}
              className="w-full h-full border-0"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        {/* Custom Local MP3 Player */}
        {!muted && trackId === 'custom' && customUrl && (
          <audio
            ref={audioRef}
            src={customUrl}
            loop
            autoPlay
            controls
            className="w-full h-8"
          />
        )}

        {muted && (
          <div className="px-2.5 py-2 rounded-xl bg-slate-800/80 text-[11px] font-bold text-slate-300 text-center">
            Kliknij ikonę głośnika, aby włączyć muzykę
          </div>
        )}

        {/* Optional local MP3 uploader */}
        <div className="flex items-center gap-1.5 pt-0.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/*"
            className="hidden"
            onChange={(e) => {
              void handleFileChange(e);
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#1e293b] hover:bg-[#334155] border-2 border-slate-700 text-[10px] font-black text-slate-100 cursor-pointer"
          >
            <Upload className="w-3 h-3 shrink-0" />
            <span>Wgraj własny MP3</span>
          </button>
          {customUrl && (
            <button
              type="button"
              onClick={() => {
                void handleClearCustom();
              }}
              title="Usuń własny plik"
              className="p-1.5 rounded-full bg-rose-600/80 hover:bg-rose-500 border-2 border-[#0f172a] text-white cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
