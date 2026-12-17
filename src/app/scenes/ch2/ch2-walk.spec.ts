import {
  Ch2Event,
  Ch2State,
  Ch2Step,
  EASE_AFTER_LOST,
  MAX_LIVES,
  STOPS,
  TIMING,
  flame,
  gustTiming,
  hotspot,
  initialState,
  isComplete,
  setHolding,
  showLives,
  stopId,
  tapCandle,
  tapLantern,
  tapWaypoint,
  tick,
  windUp,
} from './ch2-walk';

/** Runs steps and collects their events. */
class Walk {
  state: Ch2State;
  events: Ch2Event[] = [];

  constructor(state = initialState()) {
    this.state = state;
  }

  do(step: (s: Ch2State) => Ch2Step): this {
    const r = step(this.state);
    this.state = r.state;
    this.events.push(...r.events);
    return this;
  }

  wait(ms: number): this {
    return this.do((s) => tick(s, ms));
  }

  hold(on: boolean): this {
    return this.do((s) => setHolding(s, on));
  }

  types(): string[] {
    return this.events.map((e) => e.type);
  }

  /** Waits until the current timed phase ends. */
  finish(): this {
    return this.wait(this.state.phaseMs - this.state.elapsed);
  }
}

/** From the chapel to standing at the street stop, before its gust. */
function toStreet(): Walk {
  return new Walk().do(tapLantern).finish().do(tapWaypoint).finish();
}

/** Runs the street gust's warning, then the gust with `holdDuring` deciding the hold. */
function gust(w: Walk, holdDuring: boolean): Walk {
  // settle / tram, then the warning
  while (w.state.phase !== 'warning') w.finish();
  if (holdDuring) w.hold(true);
  w.finish(); // -> gust
  return w.finish(); // -> ready (or still relighting)
}

describe('ch2 walk', () => {
  it('starts at the chapel: lantern hotspot, no lives HUD, unlit flame', () => {
    const s = initialState();
    expect(stopId(s)).toBe('chapel');
    expect(s.line).toBe('npcStart');
    expect(s.hint).toBe('atChapel');
    expect(hotspot(s)).toBe('lantern');
    expect(showLives(s)).toBe(false);
    expect(flame(s)).toBe('unlit');
  });

  it('only advances by tapping what glows', () => {
    const s = initialState();
    expect(tapWaypoint(s).state).toBe(s);
    expect(tapCandle(s).state).toBe(s);
    expect(tick(s, 60_000).state).toBe(s); // waiting for her forever
  });

  it('lights the lantern, shows 3 lives, then the first waypoint', () => {
    const w = new Walk().do(tapLantern);
    expect(w.types()).toEqual(['lit']);
    expect(w.state.line).toBe('lightTaken');
    expect(showLives(w.state)).toBe(true);
    expect(w.state.lives).toBe(MAX_LIVES);
    expect(hotspot(w.state)).toBeNull();
    w.wait(TIMING.lit - 1);
    expect(hotspot(w.state)).toBeNull();
    w.wait(1);
    expect(hotspot(w.state)).toBe('waypoint');
    expect(w.state.hint).toBe('atWaypoint');
    expect(w.do(tapLantern).types()).toEqual(['lit']); // a second lantern tap does nothing
  });

  it('glides to the next stop in --t-glide (150 ms under reduced motion)', () => {
    const w = new Walk().do(tapLantern).finish().do(tapWaypoint);
    expect(w.events.at(-1)).toEqual({ type: 'walk', to: 'street' });
    expect(w.state.phaseMs).toBe(1200);
    w.wait(1199);
    expect(stopId(w.state)).toBe('chapel');
    w.wait(1);
    expect(stopId(w.state)).toBe('street');
    expect(hotspot(w.state)).toBeNull(); // no waypoint before the gust

    const r = new Walk(initialState({ reducedMotion: true })).do(tapLantern).finish();
    expect(r.do(tapWaypoint).state.phaseMs).toBe(150);
  });

  it('walks the whole route in order, with the tram on the square', () => {
    const w = toStreet();
    gust(w, true);
    w.do(tapWaypoint).finish();
    expect(stopId(w.state)).toBe('square');
    expect(w.state.phase).toBe('tram');
    expect(w.state.line).toBe('tram');
    expect(hotspot(w.state)).toBeNull(); // she does nothing during the tram
    gust(w, true);
    w.do(tapWaypoint).finish();
    expect(stopId(w.state)).toBe('tyn');
    gust(w, true);
    w.do(tapWaypoint).finish();
    expect(stopId(w.state)).toBe('door');
    expect(w.state.line).toBe('frontDoor');
    expect(hotspot(w.state)).toBe('door');
    expect(showLives(w.state)).toBe(true);
    w.do(tapWaypoint);
    expect(showLives(w.state)).toBe(false);
    w.finish();
    expect(stopId(w.state)).toBe('home');
    expect(hotspot(w.state)).toBe('candle');
    expect(isComplete(w.state)).toBe(false);

    w.do(tapCandle);
    expect(isComplete(w.state)).toBe(true);
    expect(w.state.line).toBe('done');
    w.finish();
    expect(w.state.phase).toBe('photo');
    expect(w.state.line).toBe('polaroidPrompt');

    const arrived = w.events.flatMap((e) => (e.type === 'arrived' ? [e.at] : []));
    expect(arrived).toEqual(STOPS.slice(1));
    expect(w.types().filter((t) => t === 'warning')).toHaveLength(3);
    expect(w.types().filter((t) => t === 'tram')).toHaveLength(1);
    expect(w.types().filter((t) => t === 'survived')).toHaveLength(3);
  });

  it('never completes twice', () => {
    const w = toStreet();
    for (let i = 0; i < 3; i++) gust(w, true).do(tapWaypoint).finish();
    w.do(tapWaypoint).finish().do(tapCandle).do(tapCandle).finish().do(tapCandle).wait(60_000);
    expect(w.types().filter((t) => t === 'candle')).toHaveLength(1);
    expect(w.types().filter((t) => t === 'photo')).toHaveLength(1);
    expect(w.state.phase).toBe('photo');
  });

  describe('a gust', () => {
    it('announces itself after she arrives, then blows', () => {
      const w = toStreet();
      expect(w.state.phase).toBe('settle');
      w.finish();
      expect(w.state.phase).toBe('warning');
      expect(w.state.hint).toBe('gustWarning');
      expect(windUp(w.state)).toBe(true);
      expect(w.state.phaseMs).toBe(1500);
      w.finish();
      expect(w.state.phase).toBe('gust');
      expect(w.state.phaseMs).toBe(2000);
    });

    it('held for the whole gust is survived, and the next waypoint appears', () => {
      const w = gust(toStreet(), true);
      expect(w.state.phase).toBe('ready');
      expect(w.state.line).toBe('gustSurvived');
      expect(w.state.lives).toBe(3);
      expect(hotspot(w.state)).toBe('waypoint');
      expect(w.types()).toContain('survived');
    });

    it('holding steadies the flame; letting go mid-gust costs one life, once', () => {
      const w = toStreet().finish().hold(true);
      expect(flame(w.state)).toBe('steady');
      w.finish().wait(500);
      w.hold(false);
      expect(w.state.lives).toBe(2);
      expect(w.state.line).toBe('lostLife');
      expect(flame(w.state)).toBe('flicker');
      w.hold(true).hold(false).hold(true).hold(false); // once per gust
      expect(w.state.lives).toBe(2);
      expect(w.state.phase).toBe('gust');
      expect(hotspot(w.state)).toBeNull(); // the waypoint waits for the end of the gust
      w.finish();
      expect(w.state.phase).toBe('ready');
      expect(w.state.line).toBe('lostLife');
      expect(w.types()).not.toContain('survived');
    });

    it('not holding when it hits costs a life straight away', () => {
      const w = toStreet().finish().finish();
      expect(w.state.phase).toBe('gust');
      expect(w.state.lives).toBe(2);
      expect(w.events.at(-1)).toEqual({ type: 'lostLife', lives: 2 });
    });

    it('holding only during the warning does not count', () => {
      const w = toStreet().finish().hold(true).wait(100).hold(false).finish();
      expect(w.state.phase).toBe('gust');
      expect(w.state.lives).toBe(2);
    });
  });

  describe('losing all lives', () => {
    /** Street and square gusts lost: 1 life left, standing at the Týn corner. */
    function toTynWithOneLife(): Walk {
      const w = gust(toStreet(), false).do(tapWaypoint).finish();
      gust(w, false).do(tapWaypoint).finish();
      expect(stopId(w.state)).toBe('tyn');
      expect(w.state.lives).toBe(1);
      return w;
    }

    it('Kuba relights her lantern, the lives refill, and only this gust repeats', () => {
      const w = toTynWithOneLife();
      w.finish().finish(); // warning, gust hits, not holding
      expect(w.state.phase).toBe('relight');
      expect(w.state.line).toBe('allLivesLost');
      expect(w.state.lives).toBe(MAX_LIVES);
      expect(w.types().slice(-2)).toEqual(['lostLife', 'relight']);
      expect(windUp(w.state)).toBe(true);
      expect(stopId(w.state)).toBe('tyn'); // never sent back further

      w.finish();
      expect(w.state.phase).toBe('warning');
      expect(stopId(w.state)).toBe('tyn');
      w.hold(true).finish().finish();
      expect(w.state.phase).toBe('ready');
      expect(w.state.line).toBe('gustSurvived');
      expect(w.state.lives).toBe(3);
      w.do(tapWaypoint).finish();
      expect(stopId(w.state)).toBe('door');
    });

    it('a never-held walk still reaches home (no softlock)', () => {
      const w = toStreet();
      for (let i = 0; i < 20 && stopId(w.state) !== 'door'; i++) {
        if (w.state.phase === 'ready') w.do(tapWaypoint);
        w.finish();
      }
      expect(stopId(w.state)).toBe('door');
      expect(w.types().filter((t) => t === 'relight')).toHaveLength(1);
      w.do(tapWaypoint).finish().do(tapCandle);
      expect(isComplete(w.state)).toBe(true);
    });
  });

  describe('easing', () => {
    it(`after ${EASE_AFTER_LOST} lost lives the warning is longer and the gust shorter`, () => {
      const w = gust(toStreet(), false).do(tapWaypoint).finish();
      gust(w, false).do(tapWaypoint).finish();
      expect(w.state.lost).toBe(2);
      expect(gustTiming(w.state)).toEqual({ warning: 1500, gust: 2000 });
      w.finish().finish(); // third life lost -> relight
      expect(w.state.lost).toBe(3);
      w.finish();
      expect(w.state.phase).toBe('warning');
      expect(w.state.phaseMs).toBe(TIMING.easedWarning);
      w.hold(true).finish();
      expect(w.state.phaseMs).toBe(TIMING.easedGust);
      expect(TIMING.easedWarning).toBeGreaterThan(TIMING.warning);
      expect(TIMING.easedGust).toBeLessThan(TIMING.gust);
    });
  });

  it('a long tick runs through every boundary it crosses', () => {
    const w = new Walk().do(tapLantern).hold(true);
    w.wait(TIMING.lit);
    w.do(tapWaypoint).wait(TIMING.glide + TIMING.settle + TIMING.warning + TIMING.gust);
    expect(w.state.phase).toBe('ready');
    expect(w.state.line).toBe('gustSurvived');
    expect(w.types()).toEqual(['lit', 'walk', 'arrived', 'warning', 'gust', 'survived', 'gustEnd']);
  });

  it('ignores zero, negative and NaN time steps', () => {
    const s = tapLantern(initialState()).state;
    expect(tick(s, 0).state).toBe(s);
    expect(tick(s, -5).state).toBe(s);
    expect(tick(s, Number.NaN).state).toBe(s);
  });
});
