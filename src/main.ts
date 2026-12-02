import './style.css';
import { getCharacterName, t } from './data/i18n';
import { VEHICLES } from './data/vehicles';
import { GameEngine } from './game/engine';
import type { ShowroomAction } from './game/meshes';
import { modelLibrary } from './game/modelLoader';
import { loadProgress } from './game/storage';
import type {
  CharacterId,
  DimensionId,
  RaceConfig,
  TrackId,
  TrimPaletteId,
  VehicleId,
  VehicleRig,
  WheelPartId,
  WingPartId,
} from './game/types';
import { HudController } from './ui/HudController';
import { MenuController } from './ui/MenuController';

const params = new URLSearchParams(window.location.search);

async function boot(): Promise<void> {
  if (params.get('thumb') === '1') {
    const { mountThumbStudio } = await import('./game/thumbStudio');
    mountThumbStudio();
    return;
  }

  (window as unknown as Record<string, unknown>).__modelLibrary = modelLibrary;

  const app = document.querySelector<HTMLElement>('#app')!;
  app.innerHTML = `
  <div id="canvas-mount"></div>
  <div id="hud-mount"></div>
  <div id="menu-mount"></div>
`;

  const canvasMount = app.querySelector<HTMLElement>('#canvas-mount')!;
  const hudMount = app.querySelector<HTMLElement>('#hud-mount')!;
  const menuMount = app.querySelector<HTMLElement>('#menu-mount')!;

  const progress = loadProgress();
  const hud = new HudController(hudMount);

  let lastConfig: RaceConfig | null = null;

  const engine = new GameEngine(canvasMount, progress, {
    onHudUpdate: (snapshot) => {
      if (snapshot.phase === 'paused') {
        menu.showPause();
      } else {
        menu.hideAll();
      }
      hud.render(snapshot, progress.settings);
    },
    onRaceFinished: (summary) => {
      hud.clear();
      menu.showResults(summary);
    },
  });

  (window as unknown as Record<string, unknown>).__gameEngine = engine;

  const menu = new MenuController(menuMount, progress, {
    onShowcaseChanged: (opts) => {
      engine.setShowcaseMode(opts);
    },
    onUiClick: (kind) => {
      engine.audio.unlock();
      engine.audio.playUiClick(kind);
    },
    onSettingsChanged: () => {
      engine.applySettings(progress.settings);
    },
    onTestCommentator: () => {
      engine.audio.unlock();
      engine.commentator.applySettings(progress.settings);
      const vehId = progress.vehicleId ?? 'belati_fajar';
      engine.commentator.trigger('test_voice', {
        driver: getCharacterName('en', 'ratri'),
        track: t('en').tracks.lembah_prisma.name,
        machine: t('en').vehicles[vehId]?.name ?? VEHICLES[vehId]?.id ?? 'Kart',
      });
      return engine.commentator.getState().lastStatus;
    },
    getCommentatorStatus: () => engine.commentator.getState().lastStatus,
    onStartRace: (config) => {
      lastConfig = config;
      engine.startRace(config);
    },
    onResumeRace: () => {
      engine.togglePause();
    },
    onRestartRace: () => {
      if (lastConfig) {
        engine.startRace(lastConfig);
      }
    },
    onReturnToMenu: () => {
      hud.clear();
      menu.showMenu();
    },
  });

  const cc0Param = params.get('cc0');
  if (cc0Param) {
    modelLibrary.setSlotOverride('character', 'kenney_character_cc0');
    modelLibrary.setSlotOverride(
      'kart',
      cc0Param === 'moto' ? 'kenney_motorcycle_cc0' : 'kenney_truck_red_cc0',
    );
  }

  // URL Showcase Hook for instant 3D Showroom, Track Flyover, Models Modal, or Race launch
  const showcase = params.get('showcase');
  const urlRig: VehicleRig = {
    wheels: (params.get('wheels') as WheelPartId) || progress.rig.wheels,
    wing: (params.get('wing') as WingPartId) || progress.rig.wing,
    trim: (params.get('trim') as TrimPaletteId) || progress.rig.trim,
  };
  if (showcase === 'kart' || showcase === 'track') {
    menu.enterShowroom({
      view: showcase,
      charId: (params.get('char') as CharacterId) || 'odo',
      vehicleId: (params.get('vehicle') as VehicleId) || progress.vehicleId,
      dimId: (params.get('dim') as DimensionId) || 'base',
      trackId: (params.get('track') as TrackId) || 'lembah_prisma',
      action: (params.get('action') as ShowroomAction) || 'boost',
      rig: urlRig,
    });
  } else if (showcase === 'race') {
    const cfg: RaceConfig = {
      mode: 'quick_race',
      trackId: (params.get('track') as TrackId) || 'lembah_prisma',
      difficulty: 'normal',
      p1Character: (params.get('char') as CharacterId) || 'ratri',
      p1Vehicle: (params.get('vehicle') as VehicleId) || progress.vehicleId,
      p2Character: 'kirana',
      rig: urlRig,
      labDimension: (params.get('dim') as DimensionId) || 'base',
      laps: 3,
    };
    lastConfig = cfg;
    menu.hideAll();
    engine.startRace(cfg);
  } else if (params.get('models') === '1') {
    menu.openModelsModal();
  } else if (params.get('commentator') === '1') {
    menu.openAccessibilityModal();
  }
}

void boot();
