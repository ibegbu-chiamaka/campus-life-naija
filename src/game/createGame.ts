import Phaser from 'phaser';
import { CampusScene, type SceneBridge } from './CampusScene';
import type { Character } from './data';

export interface GameHandle {
  scene: CampusScene;
  destroy: () => void;
}

/** Boots Phaser inside a React-owned container. Phaser owns the world only. */
export function createGame(
  parent: HTMLElement,
  character: Character,
  startPos: { gx: number; gy: number },
  bridge: SceneBridge,
): GameHandle {
  const scene = new CampusScene();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#79b657',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: parent.clientWidth || window.innerWidth,
      height: parent.clientHeight || window.innerHeight,
    },
    render: { antialias: true },
    scene: [],
  });
  game.scene.add('campus', scene, true, { character, startPos, bridge });
  return { scene, destroy: () => game.destroy(true) };
}
