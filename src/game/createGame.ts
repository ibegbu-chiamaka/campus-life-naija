import Phaser from 'phaser';
import { CampusScene, type SceneBridge } from './CampusScene';
import { InteriorScene } from './InteriorScene';
import type { AccommodationType, Character } from './data';
export interface HomeStyle { type: AccommodationType; room: string; furniture: string[] }

export interface GameHandle {
  scene: CampusScene;
  destroy: () => void;
  enterInterior: (buildingId: string, startPos?: { gx: number; gy: number }, home?: HomeStyle) => void;
  exitInterior: (outdoorPos: { gx: number; gy: number }) => void;
  goTo: (gx: number, gy: number) => void;
  teleport: (gx: number, gy: number) => void;
  setPaused: (p: boolean) => void;
  setOutfit: (character: Character, bagColour?: string) => void;
}

/** Boots Phaser inside a React-owned container. Phaser owns the world only. */
export function createGame(
  parent: HTMLElement,
  character: Character,
  startPos: { gx: number; gy: number },
  bridge: SceneBridge,
  startInterior?: { buildingId: string; gx: number; gy: number } | null,
  home?: HomeStyle,
  bagColour?: string,
): GameHandle {
  const campus = new CampusScene();
  const interior = new InteriorScene();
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
    // Never capture keys: WASD/arrows must reach text inputs (chat, name, email).
    input: { keyboard: { capture: [] } },
    scene: [],
  });
  game.scene.add('campus', campus, false);
  game.scene.add('interior', interior, false);
  if (startInterior) {
    game.scene.start('interior', {
      character, buildingId: startInterior.buildingId, bridge, home, bagColour,
      startPos: { gx: startInterior.gx, gy: startInterior.gy },
    });
  } else {
    game.scene.start('campus', { character, startPos, bridge, bagColour });
  }
  let currentCharacter = character;
  let currentBag = bagColour;
  const active = () => (game.scene.isActive('interior') ? interior : campus);
  return {
    scene: campus,
    destroy: () => game.destroy(true),
    enterInterior: (buildingId, pos, homeStyle) => {
      game.scene.stop('campus');
      game.scene.start('interior', { character: currentCharacter, buildingId, bridge, startPos: pos, home: homeStyle ?? home, bagColour: currentBag });
    },
    exitInterior: (outdoorPos) => {
      game.scene.stop('interior');
      game.scene.start('campus', { character: currentCharacter, startPos: outdoorPos, bridge, bagColour: currentBag });
    },
    goTo: (gx, gy) => active().goTo(gx, gy),
    teleport: (gx, gy) => {
      if (game.scene.isActive('interior')) {
        game.scene.stop('interior');
        game.scene.start('campus', { character: currentCharacter, startPos: { gx, gy }, bridge, bagColour: currentBag });
      } else campus.teleport(gx, gy);
    },
    setPaused: (p) => { campus.setPaused(p); interior.setPaused(p); },
    setOutfit: (c, bag) => {
      currentCharacter = c; currentBag = bag;
      campus.setOutfit(c, bag); interior.setOutfit(c, bag);
    },
  };
}
