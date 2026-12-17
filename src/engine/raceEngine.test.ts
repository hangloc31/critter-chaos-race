import { describe, expect, it } from 'vitest';
import { RaceEngine, TRACK_LENGTH } from './raceEngine';
import { BUILT_IN_CRITTERS } from '../types/race';
import { generateQuickParticipants } from '../utils/participants';

describe('RaceEngine', () => {
  const allCritters = BUILT_IN_CRITTERS.map((c) => c.id);

  it('completes a 15-second race for 15 racers and produces valid unique rankings', () => {
    const names = generateQuickParticipants(15);
    const engine = new RaceEngine(names, allCritters, 15, 'normal');

    let finishedRankings = null;
    let dramaCount = 0;
    let hypeTriggered = false;

    for (let i = 0; i < 1000 && !engine.finished; i++) {
      engine.step(0.03, {
        onDrama: () => {
          dramaCount += 1;
        },
        onFinalFiveSeconds: () => {
          hypeTriggered = true;
        },
        onFinish: (rankings) => {
          finishedRankings = rankings;
        },
      });
    }

    expect(engine.finished).toBe(true);
    expect(finishedRankings).not.toBeNull();
    expect(dramaCount).toBeGreaterThan(0);
    expect(hypeTriggered).toBe(true);

    const rankings = engine.getRankings();
    expect(rankings).toHaveLength(15);
    expect(rankings[0].rank).toBe(1);
    expect(rankings[14].rank).toBe(15);

    // Every participant is present with valid progress
    for (const r of rankings) {
      expect(r.progress).toBeGreaterThan(0);
      expect(r.progress).toBeLessThanOrEqual(TRACK_LENGTH + 45);
    }
  });

  it('handles 200 racers smoothly and respects chaosLevel = off', () => {
    const names = generateQuickParticipants(200);
    const engine = new RaceEngine(names, ['capybara', 'panda'], 10, 'off');

    let dramaCount = 0;
    for (let i = 0; i < 600 && !engine.finished; i++) {
      engine.step(0.03, {
        onDrama: () => {
          dramaCount += 1;
        },
      });
    }

    expect(engine.finished).toBe(true);
    expect(dramaCount).toBe(0);
    const rankings = engine.getRankings();
    expect(rankings).toHaveLength(200);
    expect(
      rankings.every((r) => r.critterId === 'capybara' || r.critterId === 'panda')
    ).toBe(true);
  });
});
