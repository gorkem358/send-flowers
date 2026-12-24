/*
 * Web Audio API ile yankılı, katmanlı arka plan müzikleri.
 */
(function (global) {
  'use strict';

  const TRACKS = [
    { id: 'none', name: 'Sessiz' },
    { id: 'piano', name: '🎹 Romantik Piyano' },
    { id: 'musicbox', name: '✨ Müzik Kutusu' },
    { id: 'harp', name: '🪽 Rüya Arpi' },
    { id: 'sunset', name: '🌅 Gün Batımı' },
    { id: 'spring', name: '🌸 Bahar Valsi' },
  ];

  const N = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77, C6: 1046.5,
  };

  const SONGS = {
    piano: {
      tempo: 0.44,
      wave: 'triangle',
      overtone: 'sine',
      overtoneRatio: 2,
      overtoneGain: 0.22,
      cutoff: 1300,
      attack: 0.025,
      decay: 2.1,
      gain: 0.13,
      notes: [
        ['C3', 'E4'], ['G3', 'G4'], ['C4', 'E5'], ['G4', 'D5'],
        ['G3', 'B4'], ['D4', 'G4'], ['B3', 'D5'], ['G4', 'C5'],
        ['A3', 'C5'], ['E4', 'A4'], ['A3', 'E5'], ['E4', 'D5'],
        ['F3', 'A4'], ['C4', 'F4'], ['F4', 'C5'], ['G4', 'B4'],
      ],
    },
    musicbox: {
      tempo: 0.36,
      wave: 'sine',
      overtone: 'sine',
      overtoneRatio: 3,
      overtoneGain: 0.14,
      cutoff: 3600,
      attack: 0.008,
      decay: 2.0,
      gain: 0.1,
      notes: [
        ['C4', 'E5'], ['G4', 'G5'], ['C5'],
        ['B3', 'D5'], ['G4', 'F5'], ['B4'],
        ['A3', 'C5'], ['E4', 'E5'], ['A4'],
        ['G3', 'B4'], ['D4', 'D5'], ['G4'],
        ['F3', 'A4'], ['C4', 'C5'], ['F4'],
        ['E3', 'G4'], ['C4', 'E5'], ['G4'],
        ['D3', 'F4'], ['A3', 'D5'], ['F4'],
        ['G3', 'G4'], ['B3', 'D5'], ['G4'],
      ],
    },
    harp: {
      tempo: 0.24,
      wave: 'triangle',
      overtone: 'sine',
      overtoneRatio: 2,
      overtoneGain: 0.3,
      cutoff: 2200,
      attack: 0.012,
      decay: 1.9,
      gain: 0.11,
      notes: [
        ['C3'], ['G3'], ['C4'], ['E4'], ['G4'], ['B4'], ['E5'], ['B4'],
        ['A3'], ['E4'], ['A4'], ['C5'], ['E5'], ['G5'], ['E5'], ['C5'],
        ['F3'], ['C4'], ['F4'], ['A4'], ['C5'], ['E5'], ['C5'], ['A4'],
        ['G3'], ['D4'], ['G4'], ['B4'], ['D5'], ['G5'], ['D5'], ['B4'],
      ],
    },
    sunset: {
      tempo: 0.62,
      wave: 'sine',
      overtone: 'triangle',
      overtoneRatio: 1.003,
      overtoneGain: 0.35,
      cutoff: 950,
      attack: 0.09,
      decay: 2.6,
      gain: 0.11,
      notes: [
        ['C3', 'E4', 'G4', 'B4'], ['G4', 'D5'],
        ['A3', 'C4', 'E4', 'G4'], ['E4', 'C5'],
        ['D3', 'F4', 'A4', 'C5'], ['A4', 'E5'],
        ['G3', 'F4', 'A4', 'B4'], ['G4', 'D5'],
      ],
    },
    spring: {
      tempo: 0.33,
      wave: 'triangle',
      overtone: 'sine',
      overtoneRatio: 2,
      overtoneGain: 0.18,
      cutoff: 1900,
      attack: 0.02,
      decay: 1.5,
      gain: 0.12,
      notes: [
        ['F3', 'A4'], ['C4', 'C5'], ['F4', 'A4'],
        ['C3', 'G4'], ['G3', 'Bb4'], ['E4', 'G4'],
        ['D3', 'F4'], ['A3', 'A4'], ['F4', 'D5'],
        ['C3', 'E4'], ['G3', 'C5'], ['E4', 'G4'],
        ['F3', 'A4'], ['C4', 'F5'], ['A4', 'E5'],
        ['G3', 'D5'], ['D4', 'C5'], ['G4', 'Bb4'],
        ['C3', 'A4'], ['G3', 'G4'], ['E4', 'E4'],
        ['F3', 'F4'], ['C4', 'A4'], ['F4', 'C5'],
      ],
    },
  };

  let ctx = null;
  let master = null;
  let timer = null;
  let activeId = 'none';
  let step = 0;

  function ensureCtx() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      // Yumuşak oda yankısı (delay + lowpass feedback)
      master = ctx.createGain();
      master.gain.value = 0.85;

      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.28;

      const fb = ctx.createGain();
      fb.gain.value = 0.28;

      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.value = 1400;

      const wet = ctx.createGain();
      wet.gain.value = 0.35;

      master.connect(ctx.destination);
      master.connect(delay);
      delay.connect(wetFilter);
      wetFilter.connect(fb);
      fb.connect(delay);
      wetFilter.connect(wet);
      wet.connect(ctx.destination);
    }
    return ctx;
  }

  function playNote(ac, freq, song, now) {
    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const overGain = ac.createGain();
    const filter = ac.createBiquadFilter();
    const env = ac.createGain();

    osc1.type = song.wave;
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = song.overtone;
    osc2.frequency.setValueAtTime(freq * song.overtoneRatio, now);
    overGain.gain.value = song.overtoneGain;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(song.cutoff, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(song.gain, now + song.attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + song.decay);

    osc1.connect(filter);
    osc2.connect(overGain);
    overGain.connect(filter);
    filter.connect(env);
    env.connect(master);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + song.decay + 0.08);
    osc2.stop(now + song.decay + 0.08);
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    activeId = 'none';
  }

  function start(id) {
    stop();
    const song = SONGS[id];
    if (!song) return Promise.resolve(false);
    const ac = ensureCtx();
    if (!ac) return Promise.resolve(false);

    const ready = ac.state === 'running'
      ? Promise.resolve(true)
      : ac.resume().then(() => ac.state === 'running').catch(() => false);

    activeId = id;
    step = 0;

    const tick = () => {
      if (ac.state !== 'running') return;
      const chord = song.notes[step % song.notes.length];
      const now = ac.currentTime;
      chord.forEach((n, idx) => {
        if (N[n]) playNote(ac, N[n], song, now + idx * 0.018);
      });
      step++;
    };

    tick();
    timer = setInterval(tick, song.tempo * 1000);
    return ready;
  }

  function isPlaying() {
    return activeId !== 'none' && ctx && ctx.state === 'running';
  }

  global.FlowerMusic = { TRACKS, start, stop, isPlaying };
})(window);
