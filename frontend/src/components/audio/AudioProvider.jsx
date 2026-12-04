import { createContext, useContext, useEffect, useRef, useState } from "react";
import { getTrackUrl } from "@/lib/server-fns";
import { getProgress, saveProgress } from "@/lib/library-store";

const AudioContext = createContext(null);
const SETTINGS_KEY = "player.settings";

function readSettings() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || "{}");
  } catch {
    return {};
  }
}

function persistSettings(patch) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...readSettings(), ...patch }));
  } catch {
    /* storage unavailable */
  }
}

/**
 * One playback engine for the whole app: queue, transport, resume position,
 * shuffle/repeat/speed preferences and the "now playing" dialog. Every player
 * surface reads this context, so listening state never diverges.
 */
export function AudioProvider({ children }) {
  const audioRef = useRef(null);
  const pendingSeek = useRef(0);
  const lastSaved = useRef(0);
  const [track, setTrack] = useState(null);
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRateState] = useState(1);
  const [volume, setVolumeState] = useState(1);
  const [shuffle, setShuffleState] = useState(false);
  const [repeat, setRepeatState] = useState("off");
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const stored = readSettings();
    if (stored.rate) setRateState(stored.rate);
    if (typeof stored.volume === "number") setVolumeState(stored.volume);
    if (typeof stored.shuffle === "boolean") setShuffleState(stored.shuffle);
    if (stored.repeat) setRepeatState(stored.repeat);
  }, []);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.playbackRate = rate;
    audioRef.current.volume = volume;
  }, [rate, volume, track]);

  const rememberPosition = (item, seconds, total) => {
    if (!item || seconds < 1) return;
    saveProgress(`track:${item.id}`, {
      kind: "audio",
      track_id: item.id,
      title: item.title,
      collection_id: item.collection_id || "",
      work_slug: item.work_slug || "",
      position: Math.floor(seconds),
      duration: Math.floor(total || 0),
    });
  };

  const startPlayback = (url) => {
    const element = audioRef.current;
    if (!element) return;
    element.src = url;
    const attempt = element.play();
    if (attempt?.then) {
      attempt.then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const openTrack = async (item) => {
    setTime(0);
    setDuration(Number(item.duration_seconds) || 0);
    const saved = getProgress(`track:${item.id}`);
    pendingSeek.current = saved?.position && saved.position > 5 ? saved.position : 0;
    lastSaved.current = 0;
    setTrack({ ...item });

    // A direct URL can start inside the click gesture, which browsers require
    // for the first playback. Private files need a signed URL first.
    if (item.audio_url) {
      startPlayback(item.audio_url);
      return;
    }

    setLoading(true);
    try {
      const { url } = await getTrackUrl({ data: { trackId: item.id } });
      setTrack({ ...item, url });
      startPlayback(url);
    } finally {
      setLoading(false);
    }
  };

  const play = async (nextTrack, list) => {
    if (track?.id === nextTrack.id) {
      toggle();
      return;
    }
    const items = Array.isArray(list) && list.length ? list : [nextTrack];
    setQueue(items);
    setIndex(Math.max(0, items.findIndex((item) => item.id === nextTrack.id)));
    await openTrack(nextTrack);
  };

  const skip = (delta) => {
    if (queue.length < 2) return;
    const nextIndex = (index + delta + queue.length) % queue.length;
    setIndex(nextIndex);
    openTrack(queue[nextIndex]);
  };

  const next = () => {
    if (queue.length < 2) return;
    if (shuffle) {
      let random = index;
      while (random === index) random = Math.floor(Math.random() * queue.length);
      setIndex(random);
      openTrack(queue[random]);
      return;
    }
    skip(1);
  };

  const prev = () => {
    if (time > 4) {
      seek(0);
      return;
    }
    skip(-1);
  };

  const saveNow = () => {
    const element = audioRef.current;
    if (!element || !track) return;
    rememberPosition(track, element.currentTime, element.duration);
  };

  const toggle = () => {
    const element = audioRef.current;
    if (!element || !track) return;
    if (element.paused) {
      element.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      element.pause();
      setPlaying(false);
      saveNow();
    }
  };

  const seek = (seconds) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = seconds;
    setTime(seconds);
  };

  const stop = () => {
    saveNow();
    if (audioRef.current) audioRef.current.pause();
    setPlaying(false);
    setTrack(null);
    setModalOpen(false);
  };

  const onTimeUpdate = () => {
    const element = audioRef.current;
    if (!element) return;
    setTime(element.currentTime);
    if (element.duration && Number.isFinite(element.duration)) setDuration(element.duration);
    const second = Math.floor(element.currentTime);
    if (track && second - lastSaved.current >= 5) {
      lastSaved.current = second;
      rememberPosition(track, element.currentTime, element.duration);
    }
  };

  const onEnded = () => {
    const element = audioRef.current;
    if (repeat === "one" && element) {
      element.currentTime = 0;
      element.play().catch(() => setPlaying(false));
      return;
    }
    if (queue.length > 1 && (shuffle || repeat === "all" || index < queue.length - 1)) {
      next();
      return;
    }
    setPlaying(false);
    setTime(0);
    if (element) element.currentTime = 0;
  };

  const setRate = (value) => {
    setRateState(value);
    persistSettings({ rate: value });
  };

  const setVolume = (value) => {
    setVolumeState(value);
    persistSettings({ volume: value });
  };

  const toggleShuffle = () => {
    const value = !shuffle;
    setShuffleState(value);
    persistSettings({ shuffle: value });
  };

  const cycleRepeat = () => {
    const value = repeat === "off" ? "all" : repeat === "all" ? "one" : "off";
    setRepeatState(value);
    persistSettings({ repeat: value });
  };

  const value = {
    track,
    queue,
    index,
    playing,
    time,
    duration,
    rate,
    volume,
    shuffle,
    repeat,
    loading,
    modalOpen,
    play,
    next,
    prev,
    toggle,
    seek,
    stop,
    setRate,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    openModal: () => setModalOpen(true),
    closeModal: () => setModalOpen(false),
  };

  return (
    <AudioContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={(event) => {
          const element = event.currentTarget;
          const total = element.duration || 0;
          setDuration(total);
          if (pendingSeek.current && pendingSeek.current < total - 3) {
            element.currentTime = pendingSeek.current;
            setTime(pendingSeek.current);
          }
          pendingSeek.current = 0;
        }}
        onEnded={onEnded}
        preload="metadata"
      />
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const ctx = useContext(AudioContext);
  if (!ctx) throw new Error("useAudio must be used inside AudioProvider");
  return ctx;
}