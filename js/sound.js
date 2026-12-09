export function createSound(settingsGetter) {
  let audioContext;
  function tone(frequency = 620, duration = 0.045, wave = 'sine') {
    const settings = settingsGetter();
    if (!settings.soundEnabled || Number(settings.volume) <= 0) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioContext ||= new AudioContextClass();
      if (audioContext.state === 'suspended') audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = wave;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(Math.min(.045, Number(settings.volume) / 100 * .055), audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
      console.debug('Áudio da interface indisponível.', error);
    }
  }
  return { click: () => tone(560, .035), open: () => tone(660, .07), close: () => tone(380, .06), notify: () => tone(820, .09, 'triangle') };
}
