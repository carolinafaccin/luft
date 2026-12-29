// Sound and keeping the screen on. Both are optional: a browser that lacks one, or refuses
// it, still has a working board.
let audio = null, lock = null, wanted = false;

// Browsers only allow sound after a touch or a key.
export function allowSound() {
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (!Context) return;
  audio ??= new Context();
  if (audio.state !== 'running') audio.resume().catch(() => {});
}
function tone(frequency, seconds, delay = 0) {
  if (audio?.state !== 'running') return;
  const start = audio.currentTime + delay, wave = audio.createOscillator(), volume = audio.createGain();
  wave.type = 'triangle';
  wave.frequency.value = frequency;
  volume.gain.setValueAtTime(0.4, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  wave.connect(volume).connect(audio.destination);
  wave.start(start);
  wave.stop(start + seconds);
}
const SOUND = {
  move: () => tone(300, 0.06),
  capture: () => { tone(300, 0.06); tone(200, 0.09, 0.05); },
  check: () => { tone(520, 0.09); tone(660, 0.12, 0.09); },
  end: () => { tone(440, 0.2); tone(330, 0.5, 0.2); },
};
export const signal = (name) => SOUND[name]();

// The system drops the lock whenever the page is hidden, so this is called again on return.
export async function keepAwake(on) {
  wanted = on;
  if (!on) { lock?.release().catch(() => {}); lock = null; return; }
  if (lock && !lock.released) return;
  try {
    const got = await navigator.wakeLock.request('screen');
    if (wanted) lock = got; else got.release().catch(() => {});
  } catch { /* not supported, or refused to save battery */ }
}
