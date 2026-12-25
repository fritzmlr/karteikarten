// Tests für die Lernlogik. Ausführen mit: node tests/run-tests.mjs
// Lädt den Abschnitt zwischen "LOGIC-START" und "LOGIC-END" aus index.html.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const code = html.split('// LOGIC-START')[1].split('// LOGIC-END')[0];
const L = new Function(code + '\nreturn Logic;')();
const { State, createScheduler, newCard, DAY, MIN } = L;

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + e.message); }
}
const T0 = Date.UTC(2026, 11, 10, 9, 0);
const fresh = () => newCard('d', { front: 'arvo', back: 'Nachmittag' }, 0, 'c1', T0);
const days = ms => Math.round(ms / DAY);

// Karte bis in den Zustand "Wiederholen" bringen: Gut, 10 Min später Gut
function graduate(sch, rating = 3) {
  let c = sch.review(fresh(), rating, T0).card;
  if (c.state !== State.Review) c = sch.review(c, 3, c.due).card;
  return c;
}

console.log('FSRS');
const sch = createScheduler();

test('Startwerte: Stabilität = w0..w3, Schwierigkeit fällt von Nochmal bis Leicht', () => {
  const p = sch.preview(fresh(), T0);
  for (const g of [1, 2, 3, 4]) assert.equal(p[g].card.s, L.DEFAULT_W[g - 1]);
  assert.ok(p[1].card.d > p[2].card.d && p[2].card.d > p[3].card.d && p[3].card.d > p[4].card.d);
  for (const g of [1, 2, 3, 4]) assert.ok(p[g].card.d >= 1 && p[g].card.d <= 10);
});

test('Neue Karte: Lernschritte 1 Min / 6 Min / 10 Min, Leicht direkt in Tage', () => {
  const p = sch.preview(fresh(), T0);
  assert.equal(p[1].ivl, 1 * MIN);
  assert.equal(p[2].ivl, 5.5 * MIN);
  assert.equal(p[3].ivl, 10 * MIN);
  assert.equal(p[3].card.state, State.Learning);
  assert.equal(p[4].card.state, State.Review);
  assert.ok(p[4].ivl >= DAY);
});

test('Abrufwahrscheinlichkeit nach S Tagen ist genau 90 %', () => {
  for (const s of [1, 3.7, 25, 400]) assert.ok(Math.abs(sch.forgettingCurve(s, s) - 0.9) < 1e-9);
  assert.equal(sch.forgettingCurve(0, 5), 1);
});

test('Bei 90 % Zielbehaltensrate ist das Intervall = gerundete Stabilität', () => {
  for (const s of [2.3, 7.6, 41.2]) assert.equal(sch.nextIntervalDays(s), Math.round(s));
});

test('Intervalle wachsen, wenn man immer "Gut" drückt', () => {
  let c = graduate(sch);
  assert.equal(c.state, State.Review);
  const ivls = [days(c.due - c.last)];
  for (let i = 0; i < 6; i++) { c = sch.review(c, 3, c.due).card; ivls.push(days(c.due - c.last)); }
  console.log('       Intervalle in Tagen:', ivls.join(' → '));
  for (let i = 1; i < ivls.length; i++) assert.ok(ivls[i] > ivls[i - 1], `nicht gewachsen: ${ivls}`);
});

test('"Nochmal" bei gelernter Karte: Neu lernen, 10 Min, Stabilität fällt, Fehler +1', () => {
  let c = graduate(sch);
  for (let i = 0; i < 4; i++) c = sch.review(c, 3, c.due).card;
  const before = c;
  const after = sch.review(c, 1, c.due).card;
  assert.equal(after.state, State.Relearning);
  assert.equal(after.due - after.last, 10 * MIN);
  assert.ok(after.s < before.s, `${after.s} < ${before.s}`);
  assert.equal(after.lapses, before.lapses + 1);
  assert.ok(after.d > before.d, 'Schwierigkeit steigt');
  // Nach dem Neulernen ist das Intervall kürzer als vorher
  const back = sch.review(after, 3, after.due).card;
  assert.equal(back.state, State.Review);
  assert.ok(back.due - back.last < before.due - before.last);
});

test('Reihenfolge der Knöpfe bei Wiederholung: Schwer < Gut < Leicht', () => {
  let c = graduate(sch);
  for (let k = 0; k < 5; k++) {
    const p = sch.preview(c, c.due);
    assert.ok(p[1].ivl < p[2].ivl && p[2].ivl < p[3].ivl && p[3].ivl < p[4].ivl,
      [1, 2, 3, 4].map(g => L.formatInterval(p[g].ivl)).join(' / '));
    c = p[3].card;
  }
});

test('Früheres Wiederholen am gleichen Tag ändert die Stabilität kaum (Kurzzeitformel)', () => {
  const c = graduate(sch);
  const same = sch.review(c, 3, c.last + 2 * 3600000).card;
  assert.ok(same.s >= c.s && same.s < c.s * 1.2);
});

test('Höhere Zielbehaltensrate → kürzere Intervalle', () => {
  const strict = createScheduler({ retention: 0.95 });
  const loose = createScheduler({ retention: 0.85 });
  assert.ok(strict.nextIntervalDays(30) < sch.nextIntervalDays(30));
  assert.ok(loose.nextIntervalDays(30) > sch.nextIntervalDays(30));
});

test('Schwierigkeit bleibt zwischen 1 und 10', () => {
  let c = graduate(sch, 4);
  for (let i = 0; i < 15; i++) c = sch.review(c, 4, c.due).card;
  assert.ok(c.d >= 1);
  let h = graduate(sch, 1);
  for (let i = 0; i < 15; i++) h = sch.review(h, 1, h.due + 2 * DAY).card;
  assert.ok(h.d <= 10);
});

test('Originalkarte wird nicht verändert (Rückgängig ist sicher)', () => {
  const c = fresh(); const copy = JSON.stringify(c);
  sch.review(c, 3, T0);
  assert.equal(JSON.stringify(c), copy);
});

test('Intervall-Anzeige', () => {
  assert.equal(L.formatInterval(1 * MIN), '1 Min');
  assert.equal(L.formatInterval(10 * MIN), '10 Min');
  assert.equal(L.formatInterval(1 * DAY), '1 Tag');
  assert.equal(L.formatInterval(3 * DAY), '3 Tage');
  assert.equal(L.formatInterval(63 * DAY), '2,1 Mon.');
  assert.equal(L.formatInterval(500 * DAY), '1,4 J.');
});

// ---- Abgleich mit py-fsrs 6 (scheduler.py, review_card) – unabhängig übertragen ----
function pyFsrsReview(card, rating, now) {
  const w = L.DEFAULT_W, DECAY = -w[20], FACTOR = 0.9 ** (1 / DECAY) - 1;
  const learning = [1, 10], relearning = [10];
  const clampD = d => Math.min(10, Math.max(1, d)), clampS = s => Math.max(0.001, s);
  const initS = r => clampS(w[r - 1]);
  const initD = (r, clamp) => { const d = w[4] - Math.E ** (w[5] * (r - 1)) + 1; return clamp ? clampD(d) : d; };
  const nextD = (d, r) => { const delta = -(w[6] * (r - 3)); const a2 = d + (10 - d) * delta / 9; return clampD(w[7] * initD(4, false) + (1 - w[7]) * a2); };
  const shortS = (s, r) => { let inc = Math.E ** (w[17] * (r - 3 + w[18])) * s ** -w[19]; if (r >= 2) inc = Math.max(inc, 1); return clampS(s * inc); };
  const forget = (d, s, R) => Math.min(w[11] * d ** -w[12] * ((s + 1) ** w[13] - 1) * Math.E ** ((1 - R) * w[14]), s / Math.E ** (w[17] * w[18]));
  const recall = (d, s, R, r) => s * (1 + Math.E ** w[8] * (11 - d) * s ** -w[9] * (Math.E ** ((1 - R) * w[10]) - 1) * (r === 2 ? w[15] : 1) * (r === 4 ? w[16] : 1));
  const nextS = (d, s, R, r) => r === 1 ? forget(d, s, R) : recall(d, s, R, r);
  const ivlDays = s => Math.min(36500, Math.max(1, Math.round(s / FACTOR * (0.9 ** (1 / DECAY) - 1))));
  const c = { ...card };
  if (c.state === 0) { c.state = 1; c.step = 0; }
  const daysSince = c.last != null ? Math.floor((now - c.last) / DAY) : null;
  const R = c.last == null || c.s == null ? 0 : (1 + FACTOR * Math.max(0, daysSince) / c.s) ** DECAY;
  let next;
  const steps = c.state === 1 ? learning : relearning;
  if (c.state === 1 || c.state === 3) {
    if (c.s == null || c.d == null) { c.s = initS(rating); c.d = initD(rating, true); }
    else if (daysSince != null && daysSince < 1) { c.s = shortS(c.s, rating); c.d = nextD(c.d, rating); }
    else { c.s = nextS(c.d, c.s, R, rating); c.d = nextD(c.d, rating); }
    if (steps.length === 0 || (c.step >= steps.length && rating >= 2)) { c.state = 2; c.step = null; next = ivlDays(c.s) * DAY; }
    else if (rating === 1) { c.step = 0; next = steps[0] * MIN; }
    else if (rating === 2) next = c.step === 0 && steps.length === 1 ? steps[0] * 1.5 * MIN : c.step === 0 ? (steps[0] + steps[1]) / 2 * MIN : steps[c.step] * MIN;
    else if (rating === 3) { if (c.step + 1 === steps.length) { c.state = 2; c.step = null; next = ivlDays(c.s) * DAY; } else { c.step += 1; next = steps[c.step] * MIN; } }
    else { c.state = 2; c.step = null; next = ivlDays(c.s) * DAY; }
  } else {
    if (daysSince != null && daysSince < 1) c.s = shortS(c.s, rating);
    else c.s = nextS(c.d, c.s, R, rating);
    c.d = nextD(c.d, rating);
    if (rating === 1) { c.state = 3; c.step = 0; next = relearning[0] * MIN; }
    else next = ivlDays(c.s) * DAY;
  }
  return { card: c, ivl: next };
}

test('Identisch mit py-fsrs 6 bei 2000 zufälligen Lernverläufen', () => {
  let seed = 42; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  let checked = 0;
  for (let run = 0; run < 2000; run++) {
    let a = fresh(), b = fresh(), now = T0;
    for (let k = 0; k < 12; k++) {
      const rating = 1 + Math.floor(rnd() * 4);
      const x = sch._step(a, rating, now), y = pyFsrsReview(b, rating, now);
      const close = (u, v) => Math.abs(u - v) <= 1e-9 * Math.max(1, Math.abs(v));
      assert.ok(close(x.card.s, y.card.s), `S ${x.card.s} != ${y.card.s} (Lauf ${run}, Schritt ${k})`);
      assert.ok(close(x.card.d, y.card.d), `D ${x.card.d} != ${y.card.d}`);
      assert.equal(x.card.state, y.card.state); assert.equal(x.ivl, y.ivl);
      assert.equal(x.card.step ?? null, y.card.step ?? null);
      checked++;
      a = { ...x.card, due: now + x.ivl }; b = { ...y.card, last: now, due: now + y.ivl };
      // nächste Wiederholung: pünktlich, zu früh, zu spät oder am selben Tag
      const p = rnd();
      now += p < 0.6 ? x.ivl : p < 0.75 ? x.ivl * 0.5 : p < 0.9 ? x.ivl * 2.5 : 3 * 3600000;
    }
  }
  console.log(`       ${checked} Bewertungen verglichen`);
});

test('Knopf-Reihenfolge weicht nur ab, wo py-fsrs Schwer ≥ Gut oder Gut ≥ Leicht liefern würde', () => {
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let run = 0; run < 300; run++) {
    let c = fresh(), now = T0;
    for (let k = 0; k < 10; k++) {
      const p = sch.preview(c, now);
      for (const g of [1, 2, 3, 4]) {
        const raw = sch._step(c, g, now);
        if (raw.ivl !== p[g].ivl) {
          const rawDays = [2, 3, 4].map(x => sch._step(c, x, now)).map(r => r.card.state === State.Review ? Math.round(r.ivl / DAY) : null);
          const ordered = rawDays.every((v, i) => i === 0 || v == null || rawDays[i - 1] == null || v > rawDays[i - 1]);
          assert.ok(!ordered, 'geändert, obwohl Reihenfolge schon stimmte');
        }
      }
      const g = 1 + Math.floor(rnd() * 4);
      c = p[g].card; now = c.due;
    }
  }
});

console.log('\nCSV');
test('Spaltennamen mit Zusatz erkennen ("Beispielsatz (AU)")', () => {
  const p = L.prepareImport('Englisch,Deutsch,Beispielsatz (AU),Hinweis/Tipp,Kategorie\nute,Pick-up,Chuck it in the ute,,Farm\n');
  assert.deepEqual(L.guessMapping(p.header, p.ncols), { front: 0, back: 1, example: 2, hint: 3, category: 4 });
});
test('Trennzeichen erkennen: Komma, Semikolon, Tab', () => {
  assert.equal(L.detectDelimiter('a,b,c\nd,e,f'), ',');
  assert.equal(L.detectDelimiter('arvo;Nachmittag;See you, mate\nute;Pick-up;x'), ';');
  assert.equal(L.detectDelimiter('a\tb, c\nd\te, f'), '\t');
});
test('Anführungszeichen, Kommas und Zeilenumbrüche im Feld', () => {
  const rows = L.parseCSV('"no worries","kein Problem, gern","Line 1\nLine 2"\nx,"sag ""hi""",z', ',');
  assert.deepEqual(rows, [['no worries', 'kein Problem, gern', 'Line 1\nLine 2'], ['x', 'sag "hi"', 'z']]);
});
test('Kopfzeile erkennen und Spalten automatisch zuordnen', () => {
  const p = L.prepareImport('﻿Englisch;Deutsch;Beispiel;Kategorie\narvo;Nachmittag;See you this arvo;Slang\n');
  assert.equal(p.delimiter, ';'); assert.equal(p.hasHeader, true);
  const map = L.guessMapping(p.header, p.ncols);
  assert.deepEqual(map, { front: 0, back: 1, example: 2, hint: -1, category: 3 });
  const cards = L.rowsToCards(p.rows.slice(1), map);
  assert.deepEqual(cards[0], { front: 'arvo', back: 'Nachmittag', example: 'See you this arvo', hint: '', category: 'Slang' });
});
test('Ohne Kopfzeile: Spalten der Reihe nach', () => {
  const p = L.prepareImport('arvo,Nachmittag,See you,Tipp,Slang\nute,Pick-up,,,Farm');
  assert.equal(p.hasHeader, false);
  assert.deepEqual(L.guessMapping(p.header, p.ncols), { front: 0, back: 1, example: 2, hint: 3, category: 4 });
});
test('Anki-Export: #separator / #html Kopf und HTML im Feld', () => {
  const p = L.prepareImport('#separator:tab\n#html:true\narvo\tNachmittag<br>afternoon\t[sound:a.mp3]See &amp; go\n');
  assert.equal(p.delimiter, '\t');
  const cards = L.rowsToCards(p.rows, L.guessMapping(p.header, p.ncols));
  assert.equal(cards[0].back, 'Nachmittag\nafternoon');
  assert.equal(cards[0].example, 'See & go');
});
test('Zeilen ohne Vorder- oder Rückseite werden übersprungen', () => {
  const cards = L.rowsToCards([['a', 'b'], ['', 'x'], ['y', '']], { front: 0, back: 1, example: -1, hint: -1, category: -1 });
  assert.equal(cards.length, 1);
});
test('CSV-Export lässt sich wieder einlesen', () => {
  const rows = [['Vorderseite', 'Rückseite'], ['G\'day; mate', 'Hallo "Kumpel"\nzweite Zeile']];
  assert.deepEqual(L.parseCSV(L.toCSV(rows, ';'), ';'), rows);
});

console.log('\nTagesziel');
{
  // Tage als Zahlen: Schlüssel "d0" = heute, "d1" = gestern, ...
  const kb = i => 'd' + String(1000 - i).padStart(4, '0');   // absteigend sortierbar wie Datumsschlüssel
  const set = (...offs) => new Set(offs.map(kb));
  test('Serie: zählt Tage mit erreichtem Ziel, heute erst wenn geschafft', () => {
    assert.equal(L.goalStreak(set(1, 2, 3), set(), kb(0), kb), 3);
    assert.equal(L.goalStreak(set(0, 1, 2, 3), set(), kb(0), kb), 4);
    assert.equal(L.goalStreak(set(2, 3), set(), kb(0), kb), 0, 'gestern verpasst = Serie weg');
  });
  test('Serie: Joker-Tage halten die Serie, zählen aber nicht mit', () => {
    assert.equal(L.goalStreak(set(1, 3, 4), set(2), kb(0), kb), 3);
  });
  test('Joker: ein verpasster Tag wird mit einem Joker gerettet', () => {
    const r = L.applyFreezes(set(2, 3, 4), set(), 1, kb(2), kb);
    assert.deepEqual(r, { freezes: 0, used: [kb(1)], lost: false });
  });
  test('Joker: reichen sie nicht für die ganze Lücke, werden keine verschwendet', () => {
    const r = L.applyFreezes(set(4, 5), set(), 1, kb(4), kb);   // gestern, vorgestern, vor 3 Tagen verpasst
    assert.deepEqual(r, { freezes: 1, used: [], lost: true });
  });
  test('Joker: ohne laufende Serie wird keiner verbraucht', () => {
    const r = L.applyFreezes(set(), set(), 2, kb(3), kb);
    assert.deepEqual(r, { freezes: 2, used: [], lost: false });
  });
  test('Joker: nichts verpasst, nichts zu tun', () => {
    assert.deepEqual(L.applyFreezes(set(1), set(), 2, kb(2), kb), { freezes: 2, used: [], lost: false });
  });
  test('Längste Serie', () => {
    assert.equal(L.longestStreak(set(1, 2, 5, 6, 7, 8, 10), set(9), 20, kb), 5);
  });
}

console.log('\nHochrechnung');
{
  const roll = 4, now = new Date(2026, 11, 20, 15, 0).getTime();
  const log = (daysAgo, n, prev = 0) => Array.from({ length: n }, (_, i) => ({ ts: now - daysAgo * DAY - i * 1000, prevState: prev }));
  test('Tempo: Schnitt der letzten abgeschlossenen Tage', () => {
    const r = L.newCardRate([...log(3, 30), ...log(2, 40), ...log(1, 20), ...log(1, 50, 2)], now, roll);
    assert.equal(r.days, 3); assert.equal(Math.round(r.rate), 30);
  });
  test('Tempo: ein angefangener Tag drückt den Schnitt nicht, ein starker hebt ihn', () => {
    const base = [...log(2, 20), ...log(1, 20)];
    assert.equal(L.newCardRate([...base, ...log(0, 5)], now, roll).rate, 20);
    assert.equal(L.newCardRate([...base, ...log(0, 50)], now, roll).rate, 30);
  });
  test('Tempo: erster Lerntag zählt heute, ohne Verlauf 0', () => {
    assert.equal(L.newCardRate(log(0, 25), now, roll).rate, 25);
    assert.equal(L.newCardRate([], now, roll).rate, 0);
  });
  test('Tage bis alle Karten gesehen', () => {
    assert.equal(L.daysToSeeAll(100, 20), 5);
    assert.equal(L.daysToSeeAll(101, 20), 6);
    assert.equal(L.daysToSeeAll(0, 0), 0);
    assert.equal(L.daysToSeeAll(50, 0), null);
  });
  test('Gefestigt: neue Karte mit immer "Gut" sitzt nach knapp 2 Wochen', () => {
    const t = L.simulateMature([fresh()], sch, T0, 1, { tomorrow: T0 });
    const d = (t[0] - T0) / DAY;
    console.log('       neue Karte gefestigt nach', d.toFixed(1), 'Tagen');
    assert.ok(d > 5 && d < 30, d);
  });
  test('Gefestigt: spätere neue Karten werden später fertig, schon gefestigte sofort', () => {
    const cards = Array.from({ length: 40 }, (_, i) => ({ ...fresh(), id: 'n' + i, order: i }));
    const mature = { ...fresh(), id: 'm', state: State.Review, s: 50, d: 5, last: T0 - DAY, due: T0 + 40 * DAY };
    const t = L.simulateMature([mature, ...cards], sch, T0, 10, { tomorrow: T0 + DAY });
    assert.equal(t[0], T0);
    assert.ok(t[40] - t[1] >= 3 * DAY, 'letzte neue Karte sollte ~3 Tage später fertig sein');
    assert.ok(L.simulateMature(cards, sch, T0, 0).every(x => x === Infinity));
  });
}

test('Gruppierung nach Lerntag: sortiert und unsortiert gleich, Tageswechsel um 4 Uhr', () => {
  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
  const logs = [at(10, 3, 59), at(10, 4, 0), at(10, 23), at(11, 2), at(11, 5)].map((ts, i) => ({ ts, dur: 1000, prevState: i % 2 ? 0 : 2 }));
  const sorted = L.groupByDay(logs, 4), shuffled = L.groupByDay([logs[3], logs[0], logs[4], logs[2], logs[1]], 4);
  const plain = m => Object.fromEntries([...m].sort().map(([k, v]) => [k, [v.n, v.newN]]));
  assert.deepEqual(plain(sorted), { '2026-12-09': [1, 0], '2026-12-10': [3, 2], '2026-12-11': [1, 0] });
  assert.deepEqual(plain(shuffled), plain(sorted));
});

console.log('\nPersönliche Parameter');
{
  // Künstliche Lernverläufe: geplant wird mit den Standardwerten (wie in der App), erinnert wird nach einem "wahren" Modell
  function simulate(trueW, nCards, seed) {
    let x = seed; const rnd = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
    const truth = createScheduler({ w: trueW }), plan = createScheduler(), log = [];
    for (let k = 0; k < nCards; k++) {
      let card = { ...fresh(), id: 'k' + k }, t = T0 + k * 3600000, rv = [];
      for (let i = 0; i < 10; i++) {
        let g;
        if (!rv.length) { const u = rnd(); g = u < 0.1 ? 1 : u < 0.2 ? 2 : u < 0.8 ? 3 : 4; }
        else {
          const last = rv[rv.length - 1].t, m = L.replayMemory(rv, truth);
          const R = t - last < DAY ? 1 : truth.forgettingCurve(Math.floor((t - last) / DAY), m.s);
          if (rnd() < R) { const u = rnd(); g = u < 0.1 ? 2 : u < 0.9 ? 3 : 4; } else g = 1;
        }
        log.push({ cardId: card.id, ts: t, rating: g, prevState: card.state });
        rv.push({ t, g });
        const r = plan._step(card, g, t); card = r.card;
        t += r.ivl * (0.8 + 0.6 * rnd());          // nicht immer pünktlich
        if (t - T0 > 200 * DAY) break;
      }
    }
    return log;
  }
  const trueW = L.DEFAULT_W.map((v, i) => i < 4 ? v * 2.5 : v);     // merkt sich alles 2,5x länger
  const seqs = L.buildSequences(simulate(trueW, 500, 11));
  const { train, test: hold } = L.splitSequences(seqs);

  test('Verlauf: nur Karten ab dem ersten Lernen, sortiert, höchstens 64', () => {
    const s2 = L.buildSequences([{ cardId: 'a', ts: 5, rating: 3, prevState: 2 }, { cardId: 'b', ts: 9, rating: 3, prevState: 2 }, { cardId: 'b', ts: 2, rating: 3, prevState: 0 }]);
    assert.deepEqual(s2.map(q => q.id), ['b']); assert.deepEqual(s2[0].rv.map(r => r.t), [2, 9]);
  });
  test('Gedächtnis nachrechnen = Ergebnis des echten Lernens', () => {
    let card = fresh(), t = T0; const rv = [];
    for (const g of [3, 3, 1, 3, 4, 2]) { const r = sch._step(card, g, t); card = r.card; rv.push({ t, g }); t += Math.max(r.ivl, 3600000); }
    const m = L.replayMemory(rv, sch);
    assert.ok(Math.abs(m.s - card.s) < 1e-9 && Math.abs(m.d - card.d) < 1e-9, `${m.s} vs ${card.s}`);
  });
  test('Bewertung: das wahre Modell sagt die Antworten besser vorher als der Standard', () => {
    const a = L.fsrsLoss(seqs, L.DEFAULT_W), b = L.fsrsLoss(seqs, trueW);
    console.log(`       ${a.n} Vorhersagen · Log-Loss Standard ${a.loss.toFixed(4)} · wahr ${b.loss.toFixed(4)}`);
    assert.ok(a.n >= L.MIN_PREDICTIONS && b.loss < a.loss);
  });
  test('Optimierer findet heraus, dass dieser Lerner sich länger erinnert', () => {
    const opt = L.createOptimizer(train);
    while (!opt.step()) {}
    const w = opt.best, ev = L.evaluateParams(hold, w);
    console.log(`       Prüfkarten: Log-Loss ${ev.before.toFixed(4)} → ${ev.after.toFixed(4)} (${(ev.gain * 100).toFixed(1)} % besser) · Start-Stabilität "Gut": Standard ${L.DEFAULT_W[2]} → ${w[2]} (wahr ${trueW[2].toFixed(2)})`);
    console.log(`       Vorhersage daneben: ${(ev.errBefore * 100).toFixed(1)} → ${(ev.errAfter * 100).toFixed(1)} Prozentpunkte`);
    assert.ok(ev.gain > 0.01, 'keine Verbesserung auf den Prüfkarten');
    assert.ok(ev.errAfter < ev.errBefore, 'Abweichung nicht kleiner');
    assert.ok(Math.abs(w[2] - trueW[2]) < Math.abs(L.DEFAULT_W[2] - trueW[2]), 'nicht in Richtung der Wahrheit');
    for (let i = 0; i < 21; i++) assert.ok(w[i] >= L.W_LOWER[i] && w[i] <= L.W_UPPER[i], 'Grenze verletzt ' + i);
  });
  test('Bei einem Durchschnitts-Lerner bleibt es ungefähr beim Standard', () => {
    const s3 = L.splitSequences(L.buildSequences(simulate(L.DEFAULT_W, 400, 5)));
    const opt = L.createOptimizer(s3.train); while (!opt.step()) {}
    const ev = L.evaluateParams(s3.test, opt.best);
    console.log(`       Prüfkarten: ${(ev.gain * 100).toFixed(1)} % (nahe 0 erwartet; unter 0,5 % übernimmt die App nichts)`);
    assert.ok(ev.gain > -0.02);
  });
}

console.log('\nLastverteilung');
test('Spielraum: unter 3 Tagen keiner, sonst wie py-fsrs', () => {
  assert.deepEqual(L.fuzzRange(1), [1, 1]); assert.deepEqual(L.fuzzRange(2), [2, 2]);
  assert.deepEqual(L.fuzzRange(3), [2, 4]); assert.deepEqual(L.fuzzRange(10), [8, 12]); assert.deepEqual(L.fuzzRange(100), [93, 107]);
});
test('Voller Tag wird gemieden, leerer Kalender ändert nichts', () => {
  assert.equal(L.balanceDays(10, () => 0), 10);
  assert.equal(L.balanceDays(10, d => d === 10 ? 40 : d === 11 ? 3 : 20), 11);
});
test('Schwer < Gut < Leicht bleibt, Anzeige = Ergebnis, Berge werden kleiner', () => {
  const run = balanced => {
    const load = new Map(), s2 = createScheduler(balanced ? { loadOf: d => load.get(d) || 0 } : {});
    for (let i = 0; i < 200; i++) {
      let c = graduate(sch); c = Object.assign({}, c, { s: 8 + (i % 5) * 0.2, last: T0 - 8 * DAY, due: T0 });
      const p = s2.preview(c, T0), d = g => days(p[g].ivl);
      assert.ok(d(2) < d(3) && d(3) < d(4)); assert.equal(s2.review(c, 3, T0).ivl, p[3].ivl);
      load.set(d(3), (load.get(d(3)) || 0) + 1);
    }
    return Math.max(...load.values());
  };
  const a = run(false), b = run(true);
  console.log(`       vollster Tag: ${a} → ${b} Karten`);
  assert.ok(b < a / 2);
});
test('Nachrechnen nutzt den ganzen Verlauf, der Optimierer höchstens 64', () => {
  const log = Array.from({ length: 100 }, (_, i) => ({ cardId: 'x', ts: T0 + i * DAY, rating: 3, prevState: i ? 2 : 0 }));
  assert.equal(L.buildSequences(log)[0].rv.length, 64); assert.equal(L.buildSequences(log, Infinity)[0].rv.length, 100);
});

console.log('\nBeispielsatz');
{
  const hit = (ex, w, lang) => L.exampleParts(ex, w, lang).parts.filter(p => p.hit).map(p => p.t).join(' ');
  test('Zielwort im Beispielsatz finden', () => {
    assert.equal(hit('See you this arvo at the pub.', 'arvo'), 'arvo');
    assert.equal(hit('I reckon it’ll rain later.', 'to reckon'), 'reckon');
    assert.equal(hit('Como avena por la mañana.', 'comer', 'es'), 'Como');
    assert.equal(hit('What time do you knock off today?', 'to knock off'), 'knock off');
    assert.equal(hit('Me gusta el café.', 'el café'), 'café');
    assert.equal(hit('¡Hola! ¿Qué tal?', 'hola'), 'Hola');
    assert.equal(hit('Tengo veinte años.', 'tener', 'es'), 'Tengo');
    assert.equal(hit('Chuck the tools in the back of the ute.', 'ute'), 'ute');
  });
  test('Spanische Verben gebeugt erkennen (unregelmäßig und Vokalwechsel)', () => {
    const es = (ex, w) => L.exampleParts(ex, w, 'es').parts.filter(p => p.hit).map(p => p.t).join(' ');
    for (const [ex, w, want] of [['Soy alemán.', 'ser', 'Soy'], ['Voy al supermercado.', 'ir', 'Voy'], ['¿Puedo pagar con tarjeta?', 'poder', 'Puedo'],
      ['Juego al fútbol americano.', 'jugar', 'Juego'], ['No entiendo. ¿Puedes repetir?', 'entender', 'entiendo'], ['Conozco a Pablo desde hace años.', 'conocer', 'Conozco'],
      ['Duermo ocho horas.', 'dormir', 'Duermo'], ['Cierro la puerta.', 'cerrar', 'Cierro'], ['No sé.', 'saber', 'sé'], ['Pan y agua.', 'y', 'y'],
      ['Como avena por la mañana.', 'comer', 'Como'], ['Estoy cansado. Esta mesa.', 'la mesa', 'mesa'], ['El menú del día cuesta doce euros.', 'el menú del día', 'menú día']])
      assert.equal(es(ex, w), want, w);
  });
  test('Keine Fehltreffer, Bindestrich und Endungen', () => {
    assert.equal(hit('Hot chips with chicken salt, please.', 'hot chips'), 'Hot chips');
    assert.equal(hit('Wear your hi-vis near the road.', 'hi-vis'), 'hi vis');
    assert.equal(hit('Have you ever welded before?', 'to weld'), 'welded');
    assert.equal(hit('Leave the engine idling.', 'to idle'), 'idling');
    assert.equal(hit('The nut’s stripped.', 'nut'), 'nut’s');
  });
  test('Kein Treffer: nichts markiert, Satz bleibt vollständig', () => {
    const r = L.exampleParts('Voy al supermercado.', 'ir');
    assert.equal(r.hits, 0); assert.equal(r.parts.map(p => p.t).join(''), 'Voy al supermercado.');
  });
}

console.log('\nXP, Level, Quests');
test('XP: echtes Lernen zählt, vorgezogene Karten kaum', () => {
  assert.equal(L.xpFor({ rating: 3, prevState: 0 }), 12);
  assert.equal(L.xpFor({ rating: 3, prevState: 2 }), 10);
  assert.equal(L.xpFor({ rating: 1, prevState: 2 }), 4);
  assert.equal(L.xpFor({ rating: 3, prevState: 2, ahead: true }), 3);
  assert.equal(L.xpFor({ rating: 3, prevState: 2, dir: 'rev' }), 12);
  assert.equal(L.xpFor({ rating: 3, prevState: 2, combo: 12 }), 12);
  assert.equal(L.xpFor({ rating: 3, prevState: 2, combo: 100 }), 15);
});
test('Level: 0 / 100 / 250 / 450 XP, Titel', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(L.levelStart), [0, 100, 250, 450, 700]);
  assert.equal(L.levelInfo(0).level, 1); assert.equal(L.levelInfo(99).level, 1); assert.equal(L.levelInfo(100).level, 2);
  const i = L.levelInfo(300); assert.equal(i.level, 3); assert.equal(i.into, 50); assert.equal(i.need, 200);
  assert.equal(L.levelTitle(1), 'Frischling'); assert.equal(L.levelTitle(6), 'Farmhand'); assert.equal(L.levelTitle(99), 'Legende');
});
test('Quests: gleicher Tag gleiche Auswahl, anderer Tag andere', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  assert.deepEqual(L.pickDaily(ids, '2026-12-22', 3), L.pickDaily(ids, '2026-12-22', 3));
  const days = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].map(d => L.pickDaily(ids, d, 3).join());
  assert.ok(new Set(days).size >= 4, days.join(' | '));
  assert.equal(new Set(L.pickDaily(ids, '2026-12-22', 3)).size, 3);
});

console.log('\nDatum');
test('Lerntag wechselt um 4 Uhr', () => {
  const at = (h) => new Date(2026, 11, 10, h, 30).getTime();
  assert.equal(L.studyDayKey(at(3), 4), '2026-12-09');
  assert.equal(L.studyDayKey(at(5), 4), '2026-12-10');
  assert.equal(L.studyDayEnd(at(23), 4), new Date(2026, 11, 11, 4).getTime());
  assert.equal(L.studyDayStart(at(23), 4), new Date(2026, 11, 10, 4).getTime());
  assert.equal(L.studyDayStart(at(2), 4), new Date(2026, 11, 9, 4).getTime());
  assert.equal(L.dayKeyBefore(at(12), 4, 10), '2026-11-30');
});

// Zeitumstellung in NSW (nur wenn die Tests in der Zeitzone Sydney laufen: TZ=Australia/Sydney)
if (Intl.DateTimeFormat().resolvedOptions().timeZone === 'Australia/Sydney') {
  console.log('\nZeitumstellung (Australia/Sydney)');
  const H = 3600000;
  test('Sommerzeit-Ende 4.4.2027: der 25-Stunden-Tag wird richtig abgegrenzt', () => {
    const t = new Date(2027, 3, 4, 10).getTime();          // So 4.4. 10 Uhr (Normalzeit)
    assert.equal(L.studyDayKey(t, 4), '2027-04-04');
    assert.equal(L.studyDayStart(t, 4), new Date(2027, 3, 4, 4).getTime());
    assert.equal(L.studyDayEnd(t, 4) - L.studyDayStart(t, 4), 24 * H, 'von 4 bis 4 Uhr sind es nach der Umstellung 24 h');
    assert.equal(L.studyDayStart(t, 4) - L.studyDayStart(t - 24 * H, 4), 25 * H, 'der Lerntag davor hatte 25 Stunden');
    assert.equal(L.dayKeyBefore(new Date(2027, 3, 5, 12).getTime(), 4, 1), '2027-04-04');
    assert.equal(L.dayKeyBefore(new Date(2027, 3, 5, 12).getTime(), 4, 2), '2027-04-03');
  });
  test('Sommerzeit-Beginn 4.10.2026: der 23-Stunden-Tag wird richtig abgegrenzt', () => {
    const t = new Date(2026, 9, 3, 23).getTime();          // Sa 3.10. 23 Uhr
    assert.equal(L.studyDayKey(t, 4), '2026-10-03');
    assert.equal(L.studyDayEnd(t, 4), new Date(2026, 9, 4, 4).getTime());
    assert.equal(L.studyDayEnd(t, 4) - L.studyDayStart(t, 4), 23 * H);
  });
  test('Serie über die Zeitumstellung hinweg reißt nicht', () => {
    const now = new Date(2027, 3, 6, 12).getTime(), kb = i => L.dayKeyBefore(now, 4, i);
    const met = new Set([kb(1), kb(2), kb(3), kb(4)]);     // 5.4., 4.4. (25-h-Tag), 3.4., 2.4.
    assert.deepEqual([...met].sort(), ['2027-04-02', '2027-04-03', '2027-04-04', '2027-04-05']);
    assert.equal(L.goalStreak(met, new Set(), kb(0), kb), 4);
  });
  test('Gruppierung nach Tag in der Umstellungsnacht', () => {
    const logs = [new Date(2027, 3, 4, 1, 30), new Date(2027, 3, 4, 3, 30), new Date(2027, 3, 4, 4, 30), new Date(2027, 3, 4, 23)].map(d => ({ ts: d.getTime(), dur: 0, prevState: 2 }));
    const g = Object.fromEntries([...L.groupByDay(logs, 4)].map(([k, v]) => [k, v.n]));
    assert.deepEqual(g, { '2027-04-03': 2, '2027-04-04': 2 });
  });
}

console.log(`\n${passed} bestanden, ${failed} fehlgeschlagen`);
process.exit(failed ? 1 : 0);
