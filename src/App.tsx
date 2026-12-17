import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine } from './audio/audioEngine';
import { ResultModal } from './components/ResultModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { TopHud } from './components/TopHud';
import { RaceEngine } from './engine/raceEngine';
import { CanvasRenderer } from './renderer/canvasRenderer';
import { syncCustomImages } from './renderer/customImageCache';
import type {
  CommentaryMessage,
  CustomCritter,
  PresetList,
  RaceConfig,
  RacePhase,
  Racer,
  WinnerRecord,
} from './types/race';
import {
  loadConfig,
  loadCustomCritters,
  loadParticipants,
  loadPresets,
  loadWinners,
  saveConfig,
  saveCustomCritters,
  saveParticipants,
  savePresets,
  saveWinners,
} from './utils/storage';

export default function App() {
  const [config, setConfig] = useState<RaceConfig>(() => loadConfig());
  const [participants, setParticipants] = useState<string[]>(() => loadParticipants());
  const [presets, setPresets] = useState<PresetList[]>(() => loadPresets());
  const [customCritters, setCustomCritters] = useState<CustomCritter[]>(() =>
    loadCustomCritters()
  );
  const [winnersHistory, setWinnersHistory] = useState<WinnerRecord[]>(() =>
    loadWinners()
  );

  const [phase, setPhase] = useState<RacePhase>('idle');
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    config.durationSeconds
  );
  const [topRacers, setTopRacers] = useState<Racer[]>([]);
  const [finalRankings, setFinalRankings] = useState<Racer[]>([]);
  const [commentary, setCommentary] = useState<CommentaryMessage | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const [customTrackName, setCustomTrackName] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RaceEngine>(
    new RaceEngine(
      participants,
      config.enabledCritterIds,
      config.durationSeconds,
      config.chaosLevel
    )
  );
  const rendererRef = useRef<CanvasRenderer>(new CanvasRenderer());
  const audioRef = useRef<AudioEngine>(new AudioEngine());
  const phaseRef = useRef<RacePhase>('idle');
  const configRef = useRef<RaceConfig>(config);
  const countdownTimersRef = useRef<number[]>([]);

  phaseRef.current = phase;
  configRef.current = config;

  // Sync custom critter images to Canvas cache
  useEffect(() => {
    syncCustomImages(customCritters);
    saveCustomCritters(customCritters);
  }, [customCritters]);

  // Persist config & sync audio settings
  useEffect(() => {
    saveConfig(config);
    audioRef.current.configure({
      bgmVibe: config.bgmVibe,
      bgmVolume: config.bgmVolume,
      sfxVolume: config.sfxVolume,
      muted: config.muted,
    });
  }, [config]);

  useEffect(() => {
    saveParticipants(participants);
  }, [participants]);

  useEffect(() => {
    savePresets(presets);
  }, [presets]);

  useEffect(() => {
    saveWinners(winnersHistory);
  }, [winnersHistory]);

  // Reset engine whenever participants or race settings change while not actively racing
  const resetEngine = useCallback(
    (
      nextParticipants = participants,
      nextConfig = config
    ) => {
      engineRef.current.reset(
        nextParticipants,
        nextConfig.enabledCritterIds,
        nextConfig.durationSeconds,
        nextConfig.chaosLevel
      );
      rendererRef.current.resetParticles();
      setRemainingSeconds(nextConfig.durationSeconds);
      setTopRacers(engineRef.current.getRankings().slice(0, 5));
      setCommentary(null);
    },
    [participants, config]
  );

  useEffect(() => {
    if (phase === 'idle') {
      resetEngine(participants, config);
    }
  }, [participants, config.enabledCritterIds, config.durationSeconds, config.chaosLevel, phase, resetEngine]);

  const clearCountdownTimers = () => {
    for (const id of countdownTimersRef.current) {
      clearTimeout(id);
    }
    countdownTimersRef.current = [];
  };

  const handleStop = useCallback(() => {
    clearCountdownTimers();
    audioRef.current.stopBgm();
    audioRef.current.setHypeMode(false);
    setCountdownValue(null);
    setPhase('idle');
  }, []);

  const handleReset = useCallback(() => {
    handleStop();
    setResultOpen(false);
    resetEngine(participants, config);
  }, [handleStop, resetEngine, participants, config]);

  const startRaceWithList = useCallback(
    (list: string[]) => {
      if (list.length < 2) return;
      clearCountdownTimers();
      setSettingsOpen(false);
      setResultOpen(false);
      resetEngine(list, configRef.current);

      setPhase('countdown');
      setCountdownValue(3);
      audioRef.current.setHypeMode(false);
      audioRef.current.playCountdownBeep(false);

      const t1 = window.setTimeout(() => {
        setCountdownValue(2);
        audioRef.current.playCountdownBeep(false);
      }, 750);

      const t2 = window.setTimeout(() => {
        setCountdownValue(1);
        audioRef.current.playCountdownBeep(false);
      }, 1500);

      const t3 = window.setTimeout(() => {
        setCountdownValue(0);
        audioRef.current.playCountdownBeep(true);
        audioRef.current.startBgm();
        setPhase('racing');
      }, 2250);

      const t4 = window.setTimeout(() => {
        setCountdownValue(null);
      }, 2750);

      countdownTimersRef.current = [t1, t2, t3, t4];
    },
    [resetEngine]
  );

  const handleStart = useCallback(() => {
    startRaceWithList(participants);
  }, [startRaceWithList, participants]);

  const handleEliminateAndRace = useCallback(
    (count: 1 | 3) => {
      const toRemove = finalRankings.slice(0, count);
      const removeNames = new Set(toRemove.map((r) => r.name));
      const nextList = participants.filter((name) => !removeNames.has(name));
      if (nextList.length < 2) return;

      const nextRound = winnersHistory.length + 1;
      const newRecords: WinnerRecord[] = toRemove.map((r, idx) => ({
        round: nextRound + idx,
        name: r.name,
        critterId: r.critterId,
        timestamp: Date.now(),
      }));

      setWinnersHistory((prev) => [...prev, ...newRecords]);
      setParticipants(nextList);
      startRaceWithList(nextList);
    },
    [finalRankings, participants, winnersHistory.length, startRaceWithList]
  );

  // Main 60fps Simulation & Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastNow = performance.now();
    let hudSyncAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const engine = engineRef.current;
      const currentPhase = phaseRef.current;

      if (currentPhase === 'racing') {
        engine.step(dt, {
          onDrama: (_racer, type, msg) => {
            setCommentary(msg);
            audioRef.current.playDramaSfx(type);
          },
          onCommentary: (msg) => {
            setCommentary(msg);
          },
          onFinalFiveSeconds: () => {
            audioRef.current.setHypeMode(true);
          },
          onFinish: (rankings) => {
            audioRef.current.stopBgm();
            audioRef.current.setHypeMode(false);
            audioRef.current.playVictoryFanfare();
            setFinalRankings(rankings);
            setTopRacers(rankings.slice(0, 5));
            setRemainingSeconds(0);
            setPhase('finished');
            setResultOpen(true);
          },
        });

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.12) {
          hudSyncAccum = 0;
          setRemainingSeconds(engine.remainingSeconds);
          setTopRacers(engine.getRankings().slice(0, 5));
        }
      }

      rendererRef.current.render(
        ctx,
        window.innerWidth,
        window.innerHeight,
        engine.racers,
        engine.cameraX,
        configRef.current.theme,
        now / 1000,
        currentPhase === 'racing'
      );

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Cleanup audio on unmount
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      clearCountdownTimers();
      audio.dispose();
    };
  }, []);

  // Keyboard shortcuts for MCs (Space = Start/Race Again, M = Mute, S = Settings)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (phaseRef.current === 'idle' || phaseRef.current === 'finished') {
          handleStart();
        }
      } else if (e.key.toLowerCase() === 'm') {
        setConfig((prev) => ({ ...prev, muted: !prev.muted }));
      } else if (e.key.toLowerCase() === 's') {
        setSettingsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStart]);

  const updateConfig = (patch: Partial<RaceConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />

      <TopHud
        phase={phase}
        countdownValue={countdownValue}
        remainingSeconds={remainingSeconds}
        topRacers={topRacers}
        totalRacers={participants.length}
        commentary={commentary}
        theme={config.theme}
        muted={config.muted}
        onStart={handleStart}
        onStop={handleStop}
        onReset={handleReset}
        onToggleTheme={() =>
          updateConfig({ theme: config.theme === 'day' ? 'neon' : 'day' })
        }
        onToggleMute={() => updateConfig({ muted: !config.muted })}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        participants={participants}
        onChangeParticipants={(list) => {
          setParticipants(list);
          if (phase !== 'idle') {
            handleStop();
          }
        }}
        config={config}
        onChangeConfig={updateConfig}
        presets={presets}
        onSavePreset={(name, list) => {
          setPresets((prev) => [
            {
              id: `preset_${Date.now()}`,
              name,
              participants: list,
              updatedAt: Date.now(),
            },
            ...prev,
          ]);
        }}
        onDeletePreset={(id) =>
          setPresets((prev) => prev.filter((p) => p.id !== id))
        }
        customCritters={customCritters}
        onAddCustomCritter={(critter) => {
          setCustomCritters((prev) => [...prev, critter]);
          updateConfig({
            enabledCritterIds: [...config.enabledCritterIds, critter.id],
          });
        }}
        onDeleteCustomCritter={(id) => {
          setCustomCritters((prev) => prev.filter((c) => c.id !== id));
          const remaining = config.enabledCritterIds.filter((cid) => cid !== id);
          if (remaining.length > 0) {
            updateConfig({ enabledCritterIds: remaining });
          }
        }}
        winnersHistory={winnersHistory}
        onRestoreWinners={() => {
          const existing = new Set(participants);
          const toAdd = winnersHistory
            .map((w) => w.name)
            .filter((name) => !existing.has(name));
          if (toAdd.length > 0) {
            setParticipants((prev) => [...prev, ...toAdd]);
          }
        }}
        onClearWinners={() => setWinnersHistory([])}
        customTrackName={customTrackName}
        onUploadCustomAudio={(file) => {
          audioRef.current.setCustomTrack(file);
          setCustomTrackName(file.name);
        }}
        onPreviewAudio={() => {
          if (audioRef.current.isBgmPlaying()) {
            audioRef.current.stopBgm();
          } else {
            audioRef.current.startBgm();
            window.setTimeout(() => {
              if (phaseRef.current !== 'racing') {
                audioRef.current.stopBgm();
              }
            }, 3500);
          }
        }}
      />

      <ResultModal
        open={resultOpen}
        rankings={finalRankings}
        theme={config.theme}
        onClose={() => setResultOpen(false)}
        onRaceAgain={handleStart}
        onEliminateAndRace={handleEliminateAndRace}
      />
    </div>
  );
}
