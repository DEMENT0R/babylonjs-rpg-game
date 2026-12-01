import './render/babylon';
import './ui/styles.css';
import { Renderer } from './render/engine';
import { Atmosphere } from './render/atmosphere';
import { AssetLibrary } from './render/assets';
import { TextureLibrary } from './render/textures';
import { Game } from './game/game';
import { UI } from './ui/ui';
import { Scenario } from './content/scenario';
import { Sound } from './audio/sound';
import { clearSave, describeSave, readSave } from './core/save';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Нет canvas');

const renderer = new Renderer(canvas);
const boot = document.querySelector<HTMLElement>('#boot');
const bootLabel = document.querySelector<HTMLElement>('#boot-label');
const bootFill = document.querySelector<HTMLElement>('#boot-fill');

async function start(): Promise<void> {
  try {
    const assets = await AssetLibrary.load(renderer.scene, ({ fraction, label }) => {
      if (bootFill) bootFill.style.width = `${Math.round(fraction * 100)}%`;
      if (bootLabel && fraction < 1) bootLabel.textContent = `загрузка · ${label}`;
    });

    const textures = new TextureLibrary(renderer.scene, assets.surfaces);
    const atmosphere = new Atmosphere(renderer.scene, textures);
    const game = new Game(renderer, atmosphere, textures, assets);
    const ui = new UI(game);
    const scenario = new Scenario(game, ui);
    const sound = new Sound();
    game.sfx = sound;

    document.addEventListener('click', (e) => {
      if ((e.target as HTMLElement | null)?.closest('button')) sound.ui();
    });

    game.events = {
      onLog: () => ui.renderLog(),
      onVitals: () => ui.renderVitals(),
      onSpot: (spot) => ui.setSpot(spot),
      onPhase: (phase) => ui.onPhase(phase),
      onTime: () => ui.renderTime(),
      onDeath: (cause) => ui.showDeath(cause, () => window.location.reload()),
    };

    game.controller.onInteract = () => {
      if (game.phase !== 'playing') return;
      if (ui.isInventoryOpen()) return;
      const spot = game.findSpot();
      if (spot) scenario.handle(spot);
    };

    const saved = readSave();

    ui.showTitle({
      onStart: () => {
        clearSave();
        sound.init();
        ui.showClassSelect((character) => {
          ui.closeOverlay();
          game.startNew(character.id);
          scenario.intro();
          ui.renderVitals();
          ui.renderLog();
          ui.renderTime();
          game.enterPlay();
          game.controller.lock();
        });
      },
      onContinue: saved
        ? () => {
            sound.init();
            if (game.load()) {
              ui.renderVitals();
              ui.renderLog();
              ui.renderTime();
              game.controller.lock();
            }
          }
        : undefined,
      continueHint: saved ? describeSave(saved) : undefined,
    });

    renderer.onFrame((dt) => {
      game.update(dt);
    });

    // отладочная ручка: состояние видно из консоли
    Object.assign(window, { __game: { game, renderer, ui, scenario } });
    boot?.classList.add('hidden');
    window.setTimeout(() => boot?.remove(), 400);
  } catch (error) {
    console.error('[assets]', error);
    if (bootLabel) {
      bootLabel.textContent = 'не удалось загрузить ресурсы';
      bootLabel.classList.add('boot__sub--error');
    }
  }
}

void start();
