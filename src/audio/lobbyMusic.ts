/**
 * Official Dion Timmer track definitions (Monstercat YouTube embeds)
 * plus optional local MP3 persistence in IndexedDB (no fake synth audio).
 */

export type LobbyTrackId = 'shiawase' | 'shiawase_vip' | 'custom';

export interface OfficialTrackDef {
  id: 'shiawase' | 'shiawase_vip';
  title: string;
  artist: string;
  youtubeId: string;
}

export const OFFICIAL_DION_TIMMER_TRACKS: OfficialTrackDef[] = [
  {
    id: 'shiawase',
    title: 'Shiawase',
    artist: 'Dion Timmer',
    youtubeId: 'N-V3zqvtbCM',
  },
  {
    id: 'shiawase_vip',
    title: 'Shiawase (VIP)',
    artist: 'Dion Timmer',
    youtubeId: 'G-9EEDWvg9E',
  },
];

const MUTE_KEY = 'td_lobby_music_muted';
const TRACK_KEY = 'td_lobby_music_track';
const DB_NAME = 'td_lobby_audio_db';
const STORE_NAME = 'tracks';
const CUSTOM_KEY = 'custom_lobby_mp3';

export function getStoredMusicMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setStoredMusicMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export function getStoredTrackId(): LobbyTrackId {
  try {
    const val = localStorage.getItem(TRACK_KEY);
    if (val === 'shiawase' || val === 'shiawase_vip' || val === 'custom') {
      return val;
    }
  } catch {
    // Ignore storage errors
  }
  return 'shiawase';
}

export function setStoredTrackId(trackId: LobbyTrackId): void {
  try {
    localStorage.setItem(TRACK_KEY, trackId);
  } catch {
    // Ignore storage errors
  }
}

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCustomLobbyTrack(file: File): Promise<void> {
  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ name: file.name, blob: file }, CUSTOM_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadCustomLobbyTrack(): Promise<{ name: string; blob: Blob } | null> {
  try {
    const db = await openAudioDb();
    const res = await new Promise<{ name: string; blob: Blob } | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(CUSTOM_KEY);
      req.onsuccess = () => resolve((req.result as { name: string; blob: Blob }) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

export async function clearCustomLobbyTrack(): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(CUSTOM_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore errors
  }
}
