'use strict';

// Each bar starts with its chord. Lower-case notes start at middle C.
// A dash holds the previous note for one more eighth. A dot leaves space.
// Each theme has a refrain, a contrasting middle eight and a final passage.
const railMusic = (() => {
  const songs = {
    map: {
      bpm: 129,
      swing: 0.15,
      key: 0,
      leads: ['reed', 'wood'],
      bass: '1...5...',
      strings: '..x...x.',
      drums: 'ksr.kss.',
      phrases: [
        'C:g.C.C-ED C:C.g.e..g F:a.c.f-ag G:g-d....e C:g.C.C-ED a:E.C.a..g d:f.ad.f.a G:g---.ed.',
        'F:a--c.f.a C:g--e.c.. d:f.a.d-f. G:g--.d... e:g.b.E--D a:C--.a.ga d:f.a.C.a. G:g---.ed.',
        'a:e.a.a-C. e:b-g.e... F:f.a.a-C. C:E--.C... d:D.C.a.f. G:g.b.D.F. C:E--D.C-. C:..e.g.ab'
      ]
    },
    clover: {
      bpm: 102,
      lilt: true,
      key: -5,
      leads: ['pluck', 'flute'],
      bass: '1..5..',
      strings: '..x.2x',
      drums: 'k.sr.s',
      phrases: [
        'C:E.GE.C G:D-bg.. C:cdegeg F:a--.gf C:e.gCDE G:D.b.gd F:facagf C:e--.eg',
        'a:a.CE-C e:b.ge.. F:a.CF.E C:E-D.C. d:a.fdef a:e.aC.b d:a-gf.d G:g--.CD',
        'F:F.EC.a C:g.CE.. F:F.ED.C G:b--.ab C:CDEG.E a:C.ba.g G:f.dg.b C:C--..g'
      ]
    },
    bay: {
      bpm: 110,
      swing: 0.06,
      key: -2,
      leads: ['wood', 'flute'],
      bass: '1..5..1.',
      strings: '.x..x..x',
      drums: 'k.s.r.ss',
      phrases: [
        'F:.a.C--a. F:g.f..c.. C:.g.E--D. C:C--.g... d:.f.a--C. G:b.g..d.e C:g..e.d.c C:..e..g..',
        'd:D--.f.a. G:.g..b--. C:C.g..e.g a:a--..g.. d:f..a..D. G:.b.a..g. C:e..g..E. C:.D.C--..',
        'F:a..g..f. G:.b..a.g. e:g..b..E. a:.C--..a. d:f..d..f. G:g.b..D.. C:E.D..C-- C:..g.e...'
      ]
    },
    autumn: {
      bpm: 138,
      key: 0,
      leads: ['flute', 'reed'],
      bass: '1.....',
      strings: '..x.x.',
      drums: 'k..s.s',
      phrases: [
        'a:e-a-C- e:b--ag. F:a-C-a- C:g---e. d:f-a-d- a:e--c.e F:f.ed.c E:b--.ed',
        'C:C--g.e G:d-g-b- a:C--E.D e:b---g. F:a.c-fa C:g.e-c. d:d-f-a- G:g---.d',
        'F:f-a-C- G:b--ag. C:E-D-C- a:a---e. d:f.d-fa E:b--.ed a:c-e-a- a:a---..'
      ]
    },
    snow: {
      bpm: 94,
      lilt: true,
      key: -2,
      leads: ['bell', 'flute'],
      bass: '1..5..',
      strings: '1.23.2',
      drums: 'k.ss.j',
      phrases: [
        'C:g.ce.g F:a--.gf C:e.gC.E G:D--.bg a:C.ae.a F:C.af.. d:d.fagf G:g--.ab',
        'F:C..a.C C:E--DC. G:b..g.b a:C--ab. F:C.aF-E C:E-Cg.. d:a.gfed G:g--.eg',
        'C:E.DC.g F:a.CF.. G:D.babD C:E--.g. a:a.CE-C d:a.f.a. G:g.bd.g C:C---..'
      ]
    },
    island: {
      bpm: 120,
      swing: 0.12,
      key: -3,
      leads: ['wood', 'pluck'],
      bass: '1..5.1..',
      strings: '.x.x..x.',
      drums: 'k.tr.ksr',
      phrases: [
        'C:e.g..C.g a:a..e.c.. d:f.a..D.a G:b..g.d.. e:e.g..b.D a:C..a.g.e F:f..a.c.f G:g---..dc',
        'F:c.fa..C. G:b..a.g.d C:e..g.C.. C:.g..e... F:f..a.C.F G:D..b.g.. e:g..E.D.b a:C---.a..',
        'd:a..f.d.f G:g..b.D.. C:E..D.C.g a:a--..e.. F:f.a.C..a G:b.g.D..b C:C--.g.e. C:c---..dg'
      ]
    }
  };

  // The key is a transposition in semitones. Bass uses root and fifth,
  // strings use chord tones (1–3) or a strum (x). Drums use the kit below.
  const notes = 'cdefgabCDEFGAB';
  const scale = [0, 2, 4, 5, 7, 9, 11];
  // Bass followed by three close chord tones for the strummed strings.
  const chords = {
    C: [48, 55, 60, 64],
    d: [50, 57, 62, 65],
    e: [40, 55, 59, 64],
    E: [40, 56, 59, 64],
    F: [41, 57, 60, 65],
    G: [43, 55, 59, 62],
    a: [45, 57, 60, 64]
  };
  const kit = { k: 'kick', r: 'rim', s: 'brush', j: 'jingle', t: 'tap' };
  for (const song of Object.values(songs)) {
    song.phrases = song.phrases.map((line) =>
      line.split(' ').map((bar) => {
        const [chord, melody] = bar.split(':');
        return { chord: chords[chord], melody };
      })
    );
    song.beat = 60 / song.bpm / (song.lilt ? 3 : 2);
    song.steps = song.bass.length * 64;
  }

  // A B A C, then a second pass with the instruments trading parts. Pull the
  // accompaniment back for B and let the other instrument answer on the rests.
  function play(song, step, sound) {
    const { beat, key, leads, bass, strings, drums } = song;
    const width = bass.length;
    const bar = Math.floor(step / width);
    const pos = step % width;
    const section = Math.floor(bar / 8) % 4;
    const phrase = song.phrases[[0, 1, 0, 2][section]];
    const { chord, melody } = phrase[bar % 8];
    const variation = bar >= 32;
    const answer = section === 1 || (section === 3 && bar % 8 < 4);
    const [lead, reply] = answer !== variation ? [leads[1], leads[0]] : leads;
    const quiet = section === 1 && bar % 8 < 4;
    const lively = section === 2 || section === 3;
    const accent = pos % (song.lilt ? 3 : 2) === 0;
    const end = bar % 8 === 7;
    const eighth = beat * (1 + (pos % 2 ? -1 : 1) * (song.swing || 0));
    const pitch = notes.indexOf(melody[pos]);
    if (pitch !== -1) {
      let length = 1;
      while (melody[pos + length] === '-') length++;
      const note = 60 + scale[pitch % 7] + 12 * Math.floor(pitch / 7) + key;
      const strength = pos === 0 ? 1 : accent ? 0.91 : 0.79;
      const short = melody[pos + length] === '.' || melody[pos + length] === undefined;
      const duration = length === 1 ? eighth * (short ? 0.67 : 0.93) : beat * (length - 0.18);
      sound(lead, note, strength, duration, 0.006);
      if (lead === 'reed' && accent) sound('wood', note + 12, 0.24, beat * 0.75, 0.008);
      if (lead === 'bell' && accent) sound('bell', note + 12, 0.43, beat * 1.5, 0.018);
      if (lively && length >= 2) sound(reply, note - 12, 0.34, beat * length, 0.027);
    } else if (
      melody[pos] === '.' &&
      pos > 0 &&
      melody[pos - 1] !== '.' &&
      pos >= width - 3 &&
      bar % 2 &&
      (lively || variation)
    ) {
      sound(reply, chord[3] + key + 12, 0.44, beat * 0.68, 0.012);
    }

    // The bass takes a little walk into the next phrase.
    const root = chord[0] + key;
    const fifth = root + (chord[0] >= 45 ? -5 : 7);
    if (!quiet && bar % 4 === 2 && pos === 2 && width === 8) {
      sound('bass', chord[2] + key - 12, 0.68, beat);
    } else if (bass[pos] === '1' || (bass[pos] === '5' && !quiet && !end)) {
      sound('bass', bass[pos] === '1' ? root : fifth, pos === 0 ? 1 : 0.74, beat * (pos === 0 ? 1.55 : 1.04));
    } else if (pos === width - 1 && !quiet && bar % 4 === 3) {
      sound('bass', fifth, 0.65, 0.14);
    }
    const strum = strings[pos];
    if (strum !== '.' && !(end && pos >= width - 2)) {
      if (strum === 'x' && !quiet) {
        const up = pos >= width / 2;
        for (let i = 1; i <= 3; i++)
          sound('pluck', chord[i] + key, up ? 0.19 : 0.25, beat * 0.65, 0.013 * (up ? 4 - i : i));
        if (up && bar % 2 === 0) sound('pluck', chord[1] + key + 12, 0.25, beat, 0.006);
      } else {
        const i = strum === 'x' ? 1 + (bar % 3) : Number(strum);
        sound('pluck', chord[i] + key, quiet ? 0.34 : 0.41, beat * 1.6, 0.01);
      }
    }
    if (quiet && pos === width - 1) sound('brush', 0, 0.44);
    if (!quiet && !end && kit[drums[pos]]) sound(kit[drums[pos]], 0, accent ? 1 : 0.74);
    if (!quiet && !end && (lively || bar % 4 > 1) && accent) sound('brush', 0, 0.56, 0.05, eighth * 0.5);
    if ((lively || variation) && pos === width - 1 && bar % 4 === 1) sound('tap', 0, 0.6, 0.1, eighth * 0.5);
    if (end && pos >= width - 3) sound(pos === width - 2 ? 'rim' : 'brush', 0, 0.65);
    return eighth;
  }

  return { songs, play };
})();
