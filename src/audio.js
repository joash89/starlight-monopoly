// One master bus so mute also silences ringing notes and queued coin sounds.
export function makeAudio(prefs) {
  let ctx, master;

  function unlock() {
    if (!window.AudioContext || !prefs.sound) return;
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function toggle() {
    prefs.sound = !prefs.sound;
    unlock();
    if (master) master.gain.setTargetAtTime(prefs.sound ? 1 : 0, ctx.currentTime, .006);
  }

  function note(time, hz, level, duration, endHz = hz, attack = .005) {
    const tone = ctx.createOscillator();
    const volume = ctx.createGain();
    tone.frequency.setValueAtTime(hz, time);
    if (endHz !== hz) tone.frequency.exponentialRampToValueAtTime(endHz, time + duration);
    volume.gain.setValueAtTime(0, time);
    volume.gain.linearRampToValueAtTime(level, time + attack);
    volume.gain.exponentialRampToValueAtTime(.0001, time + duration);
    tone.connect(volume).connect(master);
    tone.start(time);
    tone.stop(time + duration + .01);
  }

  function chime(notes, volume = .045, length = .11) {
    if (!prefs.sound || !ctx) return;
    const now = ctx.currentTime;
    notes.forEach((hz, i) => note(now + i * .073, hz, volume, length + .08, hz, .012));
  }

  function payment({from, to}) {
    if (!prefs.sound || !ctx) return;
    const now = ctx.currentTime;
    if (from !== null) {
      // A short descending double knock, with a low, soft tail.
      note(now, 587, .084, .125, 438);
      note(now, 1190, .02, .066, 850);
      note(now + .085, 392, .102, .201, 262);
      note(now + .086, 196, .046, .21, 131);
    }
    if (to !== null) {
      // A rising pair of coin strikes. The small inharmonic partials give
      // each impact a metallic attack; on rent it answers the debit sound.
      const start = now + (from === null ? 0 : .178);
      for (const [offset, pitch] of [[0, 988], [.092, 1318.5]]) {
        note(start + offset, pitch, .065, .29);
        note(start + offset, pitch * 2.07, .018, .115);
        note(start + offset, pitch * 3.12, .007, .058);
      }
    }
  }
  return {unlock, toggle, chime, payment};
}
