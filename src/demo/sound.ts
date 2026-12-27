// A short, quiet two-note chime, generated in the browser: no audio file.
const MUTE_KEY = "nepsconnect-muted";

let context: AudioContext | null = null;

export const isMuted = () => localStorage.getItem(MUTE_KEY) === "1";

export function setMuted(muted: boolean) {
  if (muted) localStorage.setItem(MUTE_KEY, "1");
  else localStorage.removeItem(MUTE_KEY);
}

/** Browsers only allow sound after a click or key press, so call this from one. */
export function unlockSound() {
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
}

export function chime() {
  const audio = context;
  if (!audio || audio.state !== "running" || isMuted()) return;
  // A soft rising pair of notes (A5, then E6).
  [880, 1318.5].forEach((frequency, i) => {
    const start = audio.currentTime + i * 0.09;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = "sine";
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.07, start + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
    tone.connect(volume).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.24);
  });
}
