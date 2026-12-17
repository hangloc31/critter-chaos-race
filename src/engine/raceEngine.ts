import {
  BUILT_IN_CRITTERS,
  type ChaosLevel,
  type CommentaryMessage,
  type DramaEventType,
  type Racer,
} from '../types/race';
import {
  pickDramaCommentary,
  pickFinalSprintCommentary,
  pickLeadChangeCommentary,
} from './commentary';

export const TRACK_LENGTH = 1000;

interface DramaSpec {
  type: DramaEventType;
  duration: number;
  speedMultiplier: number;
  tone: 'boost' | 'hazard';
}

const DRAMA_SPECS: DramaSpec[] = [
  { type: 'chili_fire', duration: 2.3, speedMultiplier: 1.75, tone: 'boost' },
  { type: 'rocket', duration: 2.1, speedMultiplier: 1.95, tone: 'boost' },
  { type: 'boba_boost', duration: 2.6, speedMultiplier: 1.48, tone: 'boost' },
  { type: 'sleep', duration: 2.0, speedMultiplier: 0.14, tone: 'hazard' },
  { type: 'banana_slip', duration: 1.7, speedMultiplier: 0.35, tone: 'hazard' },
  { type: 'ufo_beam', duration: 2.1, speedMultiplier: 0.25, tone: 'hazard' },
];

export interface RaceStepCallbacks {
  onDrama?: (racer: Racer, type: DramaEventType, message: CommentaryMessage) => void;
  onCommentary?: (message: CommentaryMessage) => void;
  onFinalFiveSeconds?: () => void;
  onFinish?: (rankings: Racer[]) => void;
}

export class RaceEngine {
  public racers: Racer[] = [];
  public elapsed = 0;
  public durationSeconds = 25;
  public chaosLevel: ChaosLevel = 'normal';
  public cameraX = 0;
  public finished = false;
  public finalSprintTriggered = false;

  private lastLeaderId: string | null = null;
  private leadCommentCooldown = 0;
  private globalDramaCooldown = 0.8;
  private msgSeq = 0;

  constructor(
    participantNames: string[],
    enabledCritterIds: string[],
    durationSeconds: number,
    chaosLevel: ChaosLevel
  ) {
    this.reset(participantNames, enabledCritterIds, durationSeconds, chaosLevel);
  }

  public reset(
    participantNames: string[],
    enabledCritterIds: string[],
    durationSeconds: number,
    chaosLevel: ChaosLevel
  ): void {
    const safeCritters =
      enabledCritterIds.length > 0
        ? enabledCritterIds
        : BUILT_IN_CRITTERS.map((c) => c.id);

    this.durationSeconds = Math.max(5, Math.min(300, durationSeconds));
    this.chaosLevel = chaosLevel;
    this.elapsed = 0;
    this.cameraX = 0;
    this.finished = false;
    this.finalSprintTriggered = false;
    this.lastLeaderId = null;
    this.leadCommentCooldown = 1.5;
    this.globalDramaCooldown = 1.0;

    const count = participantNames.length;
    const avgBaseSpeed = TRACK_LENGTH / this.durationSeconds;

    // Distribute vertical laneY smoothly across [0.08, 0.92] with slight organic jitter
    const laneIndices = Array.from({ length: count }, (_, i) => i);
    for (let i = laneIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [laneIndices[i], laneIndices[j]] = [laneIndices[j], laneIndices[i]];
    }

    this.racers = participantNames.map((name, idx) => {
      const critterId = safeCritters[idx % safeCritters.length];
      const normY =
        count <= 1
          ? 0.5
          : 0.08 + (laneIndices[idx] / (count - 1)) * 0.84;

      return {
        id: `racer_${idx}_${name}`,
        name,
        critterId,
        laneY: Math.max(0.06, Math.min(0.94, normY)),
        progress: 0,
        baseSpeed: avgBaseSpeed * (0.94 + Math.random() * 0.12),
        currentSpeed: avgBaseSpeed,
        wobbleSeed: Math.random() * Math.PI * 2,
        wobblePhase: Math.random() * Math.PI * 2,
        surgeTimer: 0.8 + Math.random() * 2.2,
        surgeMultiplier: 0.88 + Math.random() * 0.28,
        activeDrama: null,
        dramaCooldown: 1.5 + Math.random() * 3.0,
        finishTime: null,
        rank: idx + 1,
      };
    });
  }

  public get remainingSeconds(): number {
    return Math.max(0, this.durationSeconds - this.elapsed);
  }

  public getRankings(): Racer[] {
    return [...this.racers].sort((a, b) => {
      if (a.finishTime !== null && b.finishTime !== null) {
        return a.finishTime - b.finishTime;
      }
      if (a.finishTime !== null) return -1;
      if (b.finishTime !== null) return 1;
      return b.progress - a.progress;
    });
  }

  public step(dt: number, callbacks?: RaceStepCallbacks): void {
    if (this.finished || this.racers.length === 0) return;

    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += safeDt;
    this.leadCommentCooldown = Math.max(0, this.leadCommentCooldown - safeDt);
    this.globalDramaCooldown = Math.max(0, this.globalDramaCooldown - safeDt);

    const timeRatio = Math.min(1, this.elapsed / this.durationSeconds);

    // Trigger 5-second final sprint hype
    if (!this.finalSprintTriggered && this.remainingSeconds <= 5 && this.durationSeconds > 6) {
      this.finalSprintTriggered = true;
      callbacks?.onFinalFiveSeconds?.();
      const top = this.getRankings()[0];
      if (top) {
        callbacks?.onCommentary?.(
          this.makeMessage(pickFinalSprintCommentary(top.name), 'hype')
        );
      }
    }

    // Current pack leader progress (for gentle pacing & rubber-banding)
    let maxProgress = 0;
    for (const r of this.racers) {
      if (r.progress > maxProgress) maxProgress = r.progress;
    }

    // Ideal leader pace so the winner crosses TRACK_LENGTH right near durationSeconds
    const expectedLeaderProgress = timeRatio * TRACK_LENGTH;
    const pacingRatio =
      expectedLeaderProgress > 40 && maxProgress > 40
        ? Math.max(0.76, Math.min(1.28, (expectedLeaderProgress + 20) / (maxProgress + 20)))
        : 1;

    // Update every racer
    for (const racer of this.racers) {
      if (racer.finishTime !== null) {
        // Already crossed finish line: gently coast slightly past
        racer.progress = Math.min(TRACK_LENGTH + 45, racer.progress + racer.currentSpeed * safeDt * 0.25);
        continue;
      }

      // Periodic organic speed surges so lead changes feel exciting & fair
      racer.surgeTimer -= safeDt;
      if (racer.surgeTimer <= 0) {
        racer.surgeTimer = 1.0 + Math.random() * 2.2;
        // Final 30% has wider variance for thrilling photo-finish overtakes
        const spread = timeRatio > 0.7 ? 0.42 : 0.30;
        racer.surgeMultiplier = 1 - spread / 2 + Math.random() * spread;
      }

      // Tick active drama
      let dramaMult = 1;
      if (racer.activeDrama) {
        racer.activeDrama.remaining -= safeDt;
        dramaMult = racer.activeDrama.speedMultiplier;
        if (racer.activeDrama.remaining <= 0) {
          racer.activeDrama = null;
          racer.dramaCooldown = 2.8 + Math.random() * 3.5;
        }
      } else {
        racer.dramaCooldown = Math.max(0, racer.dramaCooldown - safeDt);
      }

      // Gentle rubber-banding in first 72% of race so the pack stays thrillingly close
      let rubberBand = 1;
      if (timeRatio < 0.72) {
        const behind = maxProgress - racer.progress;
        if (behind > 85) {
          rubberBand = Math.min(1.22, 1 + (behind - 85) * 0.0014);
        }
      }

      const organicWave = 1 + Math.sin(this.elapsed * 2.4 + racer.wobbleSeed) * 0.07;
      const speed =
        racer.baseSpeed *
        racer.surgeMultiplier *
        dramaMult *
        rubberBand *
        pacingRatio *
        organicWave;

      racer.currentSpeed = Math.max(6, speed);
      racer.progress += racer.currentSpeed * safeDt;
      racer.wobblePhase += safeDt * (racer.activeDrama?.type === 'sleep' ? 0 : 7 + (racer.currentSpeed / racer.baseSpeed) * 5);

      if (racer.progress >= TRACK_LENGTH) {
        racer.progress = TRACK_LENGTH;
        racer.finishTime = this.elapsed;
      }
    }

    // Trigger random drama events on visible / leading racers
    if (
      this.chaosLevel !== 'off' &&
      this.globalDramaCooldown <= 0 &&
      this.remainingSeconds > 1.8
    ) {
      this.tryTriggerDrama(callbacks);
    }

    // Recompute rankings
    const ranked = this.getRankings();
    for (let i = 0; i < ranked.length; i++) {
      ranked[i].rank = i + 1;
    }

    // Lead change commentary
    const currentLeader = ranked[0];
    if (
      currentLeader &&
      this.lastLeaderId &&
      currentLeader.id !== this.lastLeaderId &&
      this.leadCommentCooldown <= 0 &&
      this.elapsed > 2.5 &&
      this.remainingSeconds > 2
    ) {
      this.leadCommentCooldown = 4.2;
      callbacks?.onCommentary?.(
        this.makeMessage(pickLeadChangeCommentary(currentLeader.name), 'boost')
      );
    }
    if (currentLeader) {
      this.lastLeaderId = currentLeader.id;
    }

    // Smooth camera tracking the leading pack
    const targetCamX = Math.max(0, Math.min(TRACK_LENGTH - 120, (currentLeader?.progress ?? 0) - 210));
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, safeDt * 4.5);

    // Finish condition: time expired OR top 3 (or all if <= 3) crossed finish line
    const finishedCount = this.racers.filter((r) => r.finishTime !== null).length;
    const minFinishers = Math.min(3, this.racers.length);
    if (this.elapsed >= this.durationSeconds || finishedCount >= minFinishers) {
      this.finished = true;
      const finalRankings = this.getRankings();
      for (let i = 0; i < finalRankings.length; i++) {
        finalRankings[i].rank = i + 1;
      }
      callbacks?.onFinish?.(finalRankings);
    }
  }

  private tryTriggerDrama(callbacks?: RaceStepCallbacks): void {
    const isChaos = this.chaosLevel === 'chaos';
    // Prefer racers in the top 18 or visible near camera so the audience sees the comedy!
    const candidates = this.racers.filter(
      (r) =>
        r.finishTime === null &&
        r.activeDrama === null &&
        r.dramaCooldown <= 0 &&
        (r.rank <= 18 || r.progress >= this.cameraX - 40)
    );

    if (candidates.length === 0) return;

    const target = candidates[Math.floor(Math.random() * candidates.length)];
    const spec = DRAMA_SPECS[Math.floor(Math.random() * DRAMA_SPECS.length)];

    target.activeDrama = {
      type: spec.type,
      remaining: spec.duration,
      duration: spec.duration,
      speedMultiplier: spec.speedMultiplier,
    };

    const msg = this.makeMessage(pickDramaCommentary(spec.type, target.name), spec.tone);
    callbacks?.onDrama?.(target, spec.type, msg);

    // In chaos mode, trigger events much more frequently!
    this.globalDramaCooldown = isChaos
      ? 0.9 + Math.random() * 0.9
      : 2.0 + Math.random() * 1.6;
  }

  private makeMessage(
    text: string,
    tone: CommentaryMessage['tone']
  ): CommentaryMessage {
    this.msgSeq += 1;
    return {
      id: `msg_${this.msgSeq}_${Date.now()}`,
      text,
      tone,
      createdAt: Date.now(),
    };
  }
}
