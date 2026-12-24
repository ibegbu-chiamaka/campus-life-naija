import Phaser from 'phaser';
import { isTypingTarget } from '../lib/keyboard';
import {
  BUILDINGS, LAMPS, NPCS, TREES, WORLD_H, WORLD_W,
  isBlocked, isPath, type Character, type NpcDef,
} from './data';

export const TILE_W = 64;
export const TILE_H = 32;
const OX = WORLD_H * (TILE_W / 2);
const OY = 90;

export const iso = (gx: number, gy: number) => ({
  x: (gx - gy) * (TILE_W / 2) + OX,
  y: (gx + gy) * (TILE_H / 2) + OY,
});

const fromIso = (sx: number, sy: number) => {
  const a = (sx - OX) / (TILE_W / 2);
  const b = (sy - OY) / (TILE_H / 2);
  return { gx: (a + b) / 2, gy: (b - a) / 2 };
};

export interface NearbyTarget { kind: 'building' | 'npc' | 'object' | 'exit'; id: string; name: string }
export interface SceneBridge {
  onNearby: (t: NearbyTarget | null) => void;
  onNpcClick: (id: string) => void;
  onMove: (gx: number, gy: number) => void;
  onInteractKey: () => void;
  onObjectClick?: (buildingId: string) => void;
  onExitInterior?: () => void;
  onInteriorMove?: (buildingId: string, gx: number, gy: number) => void;
}

export interface Appearance {
  skin: string; hairStyle: string; hairColour: string;
  top: string; bottom: string; shoes: string; female?: boolean; bag?: string;
}

export const hex = (c: string) => parseInt(c.replace('#', ''), 16);
export const shade = (color: number, f: number) => {
  const r = Math.min(255, Math.max(0, Math.round(((color >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((color >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((color & 255) * f)));
  return (r << 16) | (g << 8) | b;
};

// ── A* over the tile grid ────────────────────────────────────────────────────
export function findPath(
  sx: number, sy: number, tx: number, ty: number,
  blocked: (gx: number, gy: number) => boolean = isBlocked,
): { gx: number; gy: number }[] {
  const start = { gx: Math.round(sx), gy: Math.round(sy) };
  let goal = { gx: Math.round(tx), gy: Math.round(ty) };
  if (blocked(goal.gx, goal.gy)) {
    outer: for (let r = 1; r <= 4; r++) {
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        if (!blocked(goal.gx + dx, goal.gy + dy)) {
          goal = { gx: goal.gx + dx, gy: goal.gy + dy };
          break outer;
        }
      }
    }
  }
  const key = (x: number, y: number) => `${x},${y}`;
  const open = new Map<string, { gx: number; gy: number; g: number; f: number; parent?: string }>();
  const came = new Map<string, { gx: number; gy: number; g: number; f: number; parent?: string }>();
  const h = (x: number, y: number) => Math.abs(x - goal.gx) + Math.abs(y - goal.gy);
  open.set(key(start.gx, start.gy), { ...start, g: 0, f: h(start.gx, start.gy) });
  let guard = 0;
  while (open.size && guard++ < 6000) {
    let bestKey = ''; let bestF = Infinity;
    for (const [k, n] of open) if (n.f < bestF) { bestF = n.f; bestKey = k; }
    const cur = open.get(bestKey)!;
    open.delete(bestKey);
    came.set(bestKey, cur);
    if (cur.gx === goal.gx && cur.gy === goal.gy) {
      const path: { gx: number; gy: number }[] = [];
      let node: typeof cur | undefined = cur;
      while (node && node.parent) { path.unshift({ gx: node.gx, gy: node.gy }); node = came.get(node.parent); }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cur.gx + dx, ny = cur.gy + dy;
      if (blocked(nx, ny) || came.has(key(nx, ny))) continue;
      const g = cur.g + 1;
      const ex = open.get(key(nx, ny));
      if (!ex || g < ex.g) open.set(key(nx, ny), { gx: nx, gy: ny, g, f: g + h(nx, ny), parent: bestKey });
    }
  }
  return [];
}

// ── Person drawing (shared by player + NPCs) ─────────────────────────────────
export function drawPerson(scene: Phaser.Scene, a: Appearance, name: string, isPlayer = false) {
  const body = scene.add.container(0, 0);
  const g = scene.add.graphics();
  const skin = hex(a.skin), hair = hex(a.hairColour), top = hex(a.top),
    bottom = hex(a.bottom), shoes = hex(a.shoes);

  // legs / skirt + shoes
  if (a.female) {
    g.fillStyle(bottom, 1);
    g.fillTriangle(-11, -26, 11, -26, 15, -6);
    g.fillTriangle(-11, -26, -15, -6, 15, -6);
    g.fillStyle(skin, 1); g.fillRect(-8, -8, 5, 7); g.fillRect(3, -8, 5, 7);
  } else {
    g.fillStyle(bottom, 1);
    g.fillRoundedRect(-10, -27, 8, 25, 3); g.fillRoundedRect(2, -27, 8, 25, 3);
  }
  g.fillStyle(shoes, 1);
  g.fillRoundedRect(-11, -4, 10, 4, 2); g.fillRoundedRect(1, -4, 10, 4, 2);
  // torso + arms
  g.fillStyle(top, 1); g.fillRoundedRect(-12, -48, 24, 24, 7);
  g.fillStyle(shade(top, 0.85), 1);
  g.fillRoundedRect(-16, -46, 6, 18, 3); g.fillRoundedRect(10, -46, 6, 18, 3);
  g.fillStyle(skin, 1); g.fillCircle(-13, -27, 3.4); g.fillCircle(13, -27, 3.4);
  // bag strap for the player
  if (isPlayer) {
    const bag = hex(a.bag ?? '#273469');
    g.lineStyle(3, bag, 1); g.lineBetween(-10, -47, 10, -28);
    g.fillStyle(bag, 1); g.fillRoundedRect(6, -30, 11, 9, 3);
  }

  // hair behind head (long styles)
  const hg = scene.add.graphics();
  hg.fillStyle(hair, 1);
  if (a.hairStyle === 'Afro') hg.fillCircle(0, -62, 15);
  if (a.hairStyle === 'Braids' || a.hairStyle === 'Dreadlocks') {
    for (let i = -2; i <= 2; i++) hg.fillRoundedRect(i * 6 - 2, -66, 4.5, 26, 2);
  }
  if (a.hairStyle === 'Twists') for (let i = -2; i <= 2; i++) hg.fillCircle(i * 6, -68, 5);

  // head + face
  const head = scene.add.graphics();
  head.fillStyle(skin, 1); head.fillCircle(0, -58, 11);
  head.fillStyle(hair, 1);
  if (a.hairStyle === 'Low cut' || a.hairStyle === 'Waves') head.fillEllipse(0, -65, 23, 13);
  if (a.hairStyle === 'Bun') { head.fillEllipse(0, -65, 23, 13); head.fillCircle(0, -73, 6); }
  if (a.hairStyle === 'Braids' || a.hairStyle === 'Dreadlocks' || a.hairStyle === 'Twists')
    head.fillEllipse(0, -66, 23, 12);
  head.fillStyle(0x1a120b, 1);
  head.fillCircle(-4, -57, 1.6); head.fillCircle(4, -57, 1.6);
  head.fillStyle(0xffffff, 0.9); head.fillEllipse(0, -51.5, 7, 3);

  body.add([hg, g, head]);

  const shadow = scene.add.ellipse(0, 1, 30, 10, 0x000000, 0.25);
  const label = scene.add.text(0, -86, name, {
    fontFamily: 'system-ui, sans-serif', fontSize: '13px', fontStyle: 'bold',
    color: isPlayer ? '#ffffff' : '#123524',
    backgroundColor: isPlayer ? 'rgba(11,93,59,0.85)' : 'rgba(255,247,224,0.85)',
    padding: { x: 6, y: 2 },
  }).setOrigin(0.5, 1);
  const ring = isPlayer
    ? scene.add.ellipse(0, 1, 38, 14).setStrokeStyle(2.5, 0xf5b301, 0.95)
    : null;
  const container = scene.add.container(0, 0, ring ? [shadow, ring, body, label] : [shadow, body, label]);
  return { container, body };
}

interface NpcEntity {
  def: NpcDef;
  gx: number; gy: number;
  path: { gx: number; gy: number }[];
  wait: number;
  view: ReturnType<typeof drawPerson>;
  moving: boolean;
}

export class CampusScene extends Phaser.Scene {
  private bridge!: SceneBridge;
  private character!: Character;
  private bagColour?: string;
  private startPos = { gx: 34, gy: 36 };
  private player!: ReturnType<typeof drawPerson>;
  private pgx = 34; private pgy = 36;
  private path: { gx: number; gy: number }[] = [];
  private npcs: NpcEntity[] = [];
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private pausedGame = false;
  private marker!: Phaser.GameObjects.Graphics;
  private lastNearby = '';
  private nearbyTimer = 0;
  private moveTimer = 0;
  private walkPhase = 0;

  constructor() { super('campus'); }

  init(data: { character: Character; startPos: { gx: number; gy: number }; bridge: SceneBridge; bagColour?: string }) {
    this.character = data.character;
    this.bagColour = data.bagColour;
    this.startPos = data.startPos;
    this.bridge = data.bridge;
    this.pgx = data.startPos.gx;
    this.pgy = data.startPos.gy;
    this.path = [];
    this.npcs = [];
    this.lastNearby = '';
  }

  create() {
    this.cameras.main.setBackgroundColor('#79b657');
    this.cameras.main.setBounds(0, 0, (WORLD_W + WORLD_H) * 32, (WORLD_W + WORLD_H) * 16 + 220);
    this.drawGround();
    for (const b of BUILDINGS) this.drawBuilding(b.id);
    for (const t of TREES) this.drawTree(t.gx, t.gy);
    for (const l of LAMPS) this.drawLamp(l.gx, l.gy);

    this.marker = this.add.graphics().setDepth(5);

    for (const def of NPCS) {
      const view = drawPerson(this, {
        skin: def.skin, hairStyle: def.hairStyle, hairColour: def.hairColour,
        top: def.top, bottom: def.bottom, shoes: def.shoes,
        female: ['Blessing', 'Amara', 'Fatima', 'Ngozi', 'Temi'].includes(def.name),
      }, def.name);
      const e: NpcEntity = {
        def, gx: def.home.gx, gy: def.home.gy, path: [],
        wait: Math.random() * 3, view, moving: false,
      };
      this.place(view.container, e.gx, e.gy);
      this.npcs.push(e);
    }

    const c = this.character;
    this.player = drawPerson(this, {
      skin: c.skin, hairStyle: c.hairStyle, hairColour: c.hairColour,
      top: c.topColour, bottom: c.bottomColour, shoes: c.shoeColour,
      female: c.gender === 'Female', bag: this.bagColour,
    }, c.nickname || c.firstName, true);
    this.place(this.player.container, this.pgx, this.pgy);

    const cam = this.cameras.main;
    cam.startFollow(this.player.container, true, 0.08, 0.08);
    this.fitZoom();
    this.scale.on('resize', () => this.fitZoom());

    const kb = this.input.keyboard!;
    // enableCapture=false: Phaser must not preventDefault WASD/arrows, or typing in chat/name/email inputs loses those letters.
    this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT', false) as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown-E', () => { if (!isTypingTarget()) this.bridge.onInteractKey(); });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.pausedGame) return;
      const world = cam.getWorldPoint(p.x, p.y);
      const { gx, gy } = fromIso(world.x, world.y);
      // NPC tap?
      for (const n of this.npcs) {
        if (Math.hypot(n.gx - gx, n.gy - gy) < 1.1) { this.bridge.onNpcClick(n.def.id); return; }
      }
      // Building tap → walk to its door
      const b = BUILDINGS.find((bd) => gx >= bd.x && gx < bd.x + bd.w && gy >= bd.y && gy < bd.y + bd.h);
      const target = b && b.id !== 'sports' ? b.door : { gx, gy };
      this.goTo(target.gx, target.gy);
    });
  }

  private fitZoom() {
    const w = this.scale.width, h = this.scale.height;
    const zoom = Phaser.Math.Clamp(Math.min(w / 980, h / 720), 0.5, 1.05);
    this.cameras.main.setZoom(zoom);
  }

  private place(obj: Phaser.GameObjects.Container, gx: number, gy: number) {
    const p = iso(gx, gy);
    obj.setPosition(p.x, p.y);
    obj.setDepth((gx + gy) * 10 + 20);
  }

  // ── Public API used by React ───────────────────────────────────────────────
  goTo(gx: number, gy: number) {
    this.path = findPath(this.pgx, this.pgy, gx, gy);
    const end = this.path[this.path.length - 1];
    this.marker.clear();
    if (end) {
      const p = iso(end.gx, end.gy);
      this.marker.lineStyle(3, 0xf5b301, 1);
      this.marker.strokePoints([
        { x: p.x, y: p.y - 16 }, { x: p.x + 32, y: p.y },
        { x: p.x, y: p.y + 16 }, { x: p.x - 32, y: p.y },
      ], true);
      this.tweens.add({ targets: this.marker, alpha: 0.25, duration: 450, yoyo: true, repeat: 3,
        onComplete: () => this.marker.setAlpha(1) });
    }
  }

  teleport(gx: number, gy: number) {
    this.pgx = gx; this.pgy = gy; this.path = [];
    this.place(this.player.container, gx, gy);
    this.bridge.onMove(gx, gy);
  }

  setPaused(p: boolean) { this.pausedGame = p; }
  getPos() { return { gx: this.pgx, gy: this.pgy }; }

  /** Redraw the player with a new outfit (wardrobe equip). */
  setOutfit(character: Character, bagColour?: string) {
    this.character = character;
    this.bagColour = bagColour;
    if (!this.player) return;
    const old = this.player.container;
    const c = character;
    this.player = drawPerson(this, {
      skin: c.skin, hairStyle: c.hairStyle, hairColour: c.hairColour,
      top: c.topColour, bottom: c.bottomColour, shoes: c.shoeColour,
      female: c.gender === 'Female', bag: bagColour,
    }, c.nickname || c.firstName, true);
    this.place(this.player.container, this.pgx, this.pgy);
    this.cameras.main.startFollow(this.player.container, true, 0.08, 0.08);
    old.destroy();
  }

  // ── World drawing ──────────────────────────────────────────────────────────
  private drawGround() {
    const g = this.add.graphics().setDepth(0);
    for (let gy = 0; gy < WORLD_H; gy++) {
      for (let gx = 0; gx < WORLD_W; gx++) {
        const p = iso(gx, gy);
        const pts = [
          { x: p.x, y: p.y - 16 }, { x: p.x + 32, y: p.y },
          { x: p.x, y: p.y + 16 }, { x: p.x - 32, y: p.y },
        ];
        const edge = gx === 0 || gy === 0 || gx === WORLD_W - 1 || gy === WORLD_H - 1;
        let colour: number;
        if (edge) colour = 0x2f7a3d;
        else if (isPath(gx, gy)) colour = (gx + gy) % 2 ? 0xe6cf9f : 0xdec491;
        else colour = (gx * 7 + gy * 13) % 5 === 0 ? 0x86c163 : (gx + gy) % 2 ? 0x7ab757 : 0x74b050;
        g.fillStyle(colour, 1);
        g.fillPoints(pts, true);
      }
    }
    // flower beds sprinkled on grass
    const flowers = this.add.graphics().setDepth(2);
    const cols = [0xe91e63, 0xf5b301, 0xffffff, 0xe4572e];
    let seed = 42;
    const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let i = 0; i < 130; i++) {
      const gx = 1 + rand() * (WORLD_W - 2), gy = 1 + rand() * (WORLD_H - 2);
      if (isPath(Math.round(gx), Math.round(gy)) || isBlocked(gx, gy)) continue;
      const p = iso(gx, gy);
      flowers.fillStyle(cols[i % cols.length], 0.9);
      flowers.fillCircle(p.x, p.y, 2.4);
    }
  }

  private drawBuilding(id: string) {
    const b = BUILDINGS.find((x) => x.id === id)!;
    const g = this.add.graphics();
    const A = iso(b.x, b.y), B = iso(b.x + b.w, b.y),
      C = iso(b.x + b.w, b.y + b.h), D = iso(b.x, b.y + b.h);
    const up = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - b.height });

    if (b.id === 'sports') {
      // pitch
      g.fillStyle(0x2e9e5b, 1); g.fillPoints([A, B, C, D], true);
      g.lineStyle(3, 0xffffff, 0.9); g.strokePoints([A, B, C, D], true);
      const mid1 = iso(b.x + b.w / 2, b.y), mid2 = iso(b.x + b.w / 2, b.y + b.h);
      g.lineBetween(mid1.x, mid1.y, mid2.x, mid2.y);
      const centre = iso(b.x + b.w / 2, b.y + b.h / 2);
      g.strokeEllipse(centre.x, centre.y, 90, 45);
      // goal posts + small stand
      g.lineStyle(4, 0xffffff, 1);
      const gl = iso(b.x + 0.4, b.y + b.h / 2), gr = iso(b.x + b.w - 0.4, b.y + b.h / 2);
      g.lineBetween(gl.x - 18, gl.y, gl.x - 18, gl.y - 26);
      g.lineBetween(gl.x + 18, gl.y, gl.x + 18, gl.y - 26);
      g.lineBetween(gl.x - 18, gl.y - 26, gl.x + 18, gl.y - 26);
      g.lineBetween(gr.x - 18, gr.y, gr.x - 18, gr.y - 26);
      g.lineBetween(gr.x + 18, gr.y, gr.x + 18, gr.y - 26);
      g.lineBetween(gr.x - 18, gr.y - 26, gr.x + 18, gr.y - 26);
      g.setDepth(3);
    } else {
      // shadow, walls, roof
      g.fillStyle(0x000000, 0.18);
      g.fillPoints([{ x: D.x + 14, y: D.y + 8 }, { x: C.x + 14, y: C.y + 8 }, { x: B.x + 14, y: B.y + 8 }, C], true);
      g.fillStyle(shade(b.wall, 0.82), 1); g.fillPoints([D, C, up(C), up(D)], true); // SW face
      g.fillStyle(b.wall, 1); g.fillPoints([B, C, up(C), up(B)], true);            // SE face
      g.fillStyle(b.roof, 1); g.fillPoints([up(A), up(B), up(C), up(D)], true);
      // roof inset + accent trim
      const inset = 0.16;
      const ia = iso(b.x + inset * b.w, b.y + inset * b.h), ib = iso(b.x + b.w * (1 - inset), b.y + inset * b.h);
      const ic = iso(b.x + b.w * (1 - inset), b.y + b.h * (1 - inset)), idd = iso(b.x + inset * b.w, b.y + b.h * (1 - inset));
      g.fillStyle(shade(b.roof, 1.18), 1);
      g.fillPoints([up(ia), up(ib), up(ic), up(idd)], true);
      g.lineStyle(3, b.accent, 1);
      g.lineBetween(up(D).x, up(D).y, up(C).x, up(C).y);
      g.lineBetween(up(B).x, up(B).y, up(C).x, up(C).y);
      // windows on both visible faces
      const rows = Math.max(1, Math.floor(b.height / 34));
      for (let r = 0; r < rows; r++) {
        const wy = 18 + r * 32;
        for (let i = 0; i < b.w - 1; i++) {
          const p1 = iso(b.x + i + 0.65, b.y + b.h), p2 = iso(b.x + i + 1.35, b.y + b.h);
          g.fillStyle(0x9fd4e8, 0.95);
          g.fillPoints([
            { x: p1.x, y: p1.y - wy - 14 }, { x: p2.x, y: p2.y - wy - 14 },
            { x: p2.x, y: p2.y - wy }, { x: p1.x, y: p1.y - wy },
          ], true);
        }
        for (let i = 0; i < b.h - 1; i++) {
          const p1 = iso(b.x + b.w, b.y + i + 0.65), p2 = iso(b.x + b.w, b.y + i + 1.35);
          g.fillStyle(0xbfe6f5, 0.95);
          g.fillPoints([
            { x: p1.x, y: p1.y - wy - 14 }, { x: p2.x, y: p2.y - wy - 14 },
            { x: p2.x, y: p2.y - wy }, { x: p1.x, y: p1.y - wy },
          ], true);
        }
      }
      // door near the front corner on the SW face
      const d1 = iso(b.x + b.w - 1.6, b.y + b.h), d2 = iso(b.x + b.w - 0.5, b.y + b.h);
      g.fillStyle(0x4a2c14, 1);
      g.fillPoints([
        { x: d1.x, y: d1.y - 34 }, { x: d2.x, y: d2.y - 34 },
        { x: d2.x, y: d2.y }, { x: d1.x, y: d1.y },
      ], true);
      g.fillStyle(b.accent, 1);
      g.fillPoints([
        { x: d1.x - 4, y: d1.y - 40 }, { x: d2.x + 4, y: d2.y - 40 },
        { x: d2.x + 4, y: d2.y - 34 }, { x: d1.x - 4, y: d1.y - 34 },
      ], true);
      if (b.id === 'gate') {
        // arch opening + flag
        const fp = up(iso(b.x + b.w / 2, b.y + b.h / 2));
        g.lineStyle(3, 0x666666, 1); g.lineBetween(fp.x, fp.y, fp.x, fp.y - 44);
        g.fillStyle(0x0b7a4b, 1); g.fillRect(fp.x, fp.y - 44, 11, 16);
        g.fillStyle(0xffffff, 1); g.fillRect(fp.x + 11, fp.y - 44, 11, 16);
        g.fillStyle(0x0b7a4b, 1); g.fillRect(fp.x + 22, fp.y - 44, 11, 16);
      }
      g.setDepth((b.x + b.w + b.y + b.h) * 10);
    }

    const labelPos = iso(b.x + b.w / 2, b.y + b.h / 2);
    this.add.text(labelPos.x, labelPos.y - b.height - 16, b.short, {
      fontFamily: 'system-ui, sans-serif', fontSize: '15px', fontStyle: 'bold',
      color: '#ffffff', backgroundColor: 'rgba(11,60,38,0.82)',
      padding: { x: 8, y: 3 },
    }).setOrigin(0.5, 1).setDepth(9000);
  }

  private drawTree(gx: number, gy: number) {
    const p = iso(gx, gy);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.18); g.fillEllipse(p.x + 6, p.y + 3, 40, 14);
    g.fillStyle(0x6b4423, 1); g.fillRect(p.x - 3, p.y - 26, 6, 26);
    g.fillStyle(0x1e7a3c, 1); g.fillCircle(p.x, p.y - 44, 24);
    g.fillStyle(0x2e9e5b, 1); g.fillCircle(p.x - 15, p.y - 32, 16); g.fillCircle(p.x + 15, p.y - 32, 16);
    g.fillStyle(0x3cb371, 1); g.fillCircle(p.x - 6, p.y - 52, 13);
    g.fillStyle(0xf5b301, 0.9); g.fillCircle(p.x + 9, p.y - 40, 3); g.fillCircle(p.x - 12, p.y - 46, 3);
    g.setDepth((gx + gy) * 10 + 15);
  }

  private drawLamp(gx: number, gy: number) {
    const p = iso(gx, gy);
    const g = this.add.graphics();
    g.lineStyle(3.5, 0x3a3a3a, 1); g.lineBetween(p.x, p.y, p.x, p.y - 44);
    g.fillStyle(0xffe9a3, 1); g.fillCircle(p.x, p.y - 48, 6);
    g.fillStyle(0xffe9a3, 0.25); g.fillCircle(p.x, p.y - 48, 13);
    g.setDepth((gx + gy) * 10 + 15);
  }

  // ── Simulation ─────────────────────────────────────────────────────────────
  update(time: number, deltaMs: number) {
    const dt = Math.min(deltaMs, 50) / 1000;
    if (!this.pausedGame) {
      this.updatePlayer(dt, time);
      for (const n of this.npcs) this.updateNpc(n, dt, time);
      this.nearbyTimer -= dt;
      if (this.nearbyTimer <= 0) { this.nearbyTimer = 0.15; this.checkNearby(); }
      this.moveTimer -= dt;
      if (this.moveTimer <= 0) { this.moveTimer = 0.6; this.bridge.onMove(this.pgx, this.pgy); }
    }
  }

  private collides(gx: number, gy: number) {
    const r = 0.3;
    return isBlocked(gx - r, gy - r) || isBlocked(gx + r, gy - r) ||
           isBlocked(gx - r, gy + r) || isBlocked(gx + r, gy + r);
  }

  private updatePlayer(dt: number, time: number) {
    let vx = 0, vy = 0;
    const k = this.keys;
    if (!isTypingTarget()) { // never move while typing in chat/name/email inputs
      if (k.W.isDown || k.UP.isDown) { vx -= 1; vy -= 1; }
      if (k.S.isDown || k.DOWN.isDown) { vx += 1; vy += 1; }
      if (k.A.isDown || k.LEFT.isDown) { vx -= 1; vy += 1; }
      if (k.D.isDown || k.RIGHT.isDown) { vx += 1; vy -= 1; }
    }
    let moving = false;
    if (vx || vy) {
      this.path = [];
      const len = Math.hypot(vx, vy);
      const speed = 3.4;
      const nx = this.pgx + (vx / len) * speed * dt;
      const ny = this.pgy + (vy / len) * speed * dt;
      if (!this.collides(nx, this.pgy)) this.pgx = nx;
      if (!this.collides(this.pgx, ny)) this.pgy = ny;
      moving = true;
      this.player.body.setScale(vx - vy < 0 ? -1 : 1, 1);
    } else if (this.path.length) {
      const t = this.path[0];
      const dx = t.gx - this.pgx, dy = t.gy - this.pgy;
      const dist = Math.hypot(dx, dy);
      const step = 3.4 * dt;
      if (dist <= step) { this.pgx = t.gx; this.pgy = t.gy; this.path.shift(); }
      else { this.pgx += (dx / dist) * step; this.pgy += (dy / dist) * step; }
      moving = true;
      this.player.body.setScale(dx - dy < 0 ? -1 : 1, 1);
      if (!this.path.length) this.bridge.onMove(this.pgx, this.pgy);
    }
    this.walkPhase += dt * (moving ? 11 : 0);
    this.player.body.y = moving ? -Math.abs(Math.sin(this.walkPhase)) * 4 : Math.sin(time / 600) * 0.8;
    this.place(this.player.container, this.pgx, this.pgy);
  }

  private updateNpc(n: NpcEntity, dt: number, time: number) {
    if (!n.path.length) {
      n.wait -= dt;
      n.moving = false;
      if (n.wait <= 0) {
        const tx = n.def.home.gx + Math.round((Math.random() * 2 - 1) * n.def.wander);
        const ty = n.def.home.gy + Math.round((Math.random() * 2 - 1) * n.def.wander);
        n.path = findPath(n.gx, n.gy, tx, ty);
        n.wait = 2 + Math.random() * 5;
      }
    } else {
      const t = n.path[0];
      const dx = t.gx - n.gx, dy = t.gy - n.gy;
      const dist = Math.hypot(dx, dy);
      const step = 1.5 * dt;
      if (dist <= step) { n.gx = t.gx; n.gy = t.gy; n.path.shift(); }
      else { n.gx += (dx / dist) * step; n.gy += (dy / dist) * step; }
      n.moving = true;
      n.view.body.setScale(dx - dy < 0 ? -1 : 1, 1);
    }
    n.view.body.y = n.moving
      ? -Math.abs(Math.sin(time / 110 + n.gx)) * 3.5
      : Math.sin(time / 700 + n.gy) * 0.8;
    this.place(n.view.container, n.gx, n.gy);
  }

  private checkNearby() {
    let best: NearbyTarget | null = null;
    let bestDist = 2.4;
    for (const b of BUILDINGS) {
      const d = Math.hypot(b.door.gx - this.pgx, b.door.gy - this.pgy);
      if (d < bestDist) { bestDist = d; best = { kind: 'building', id: b.id, name: b.name }; }
    }
    for (const n of this.npcs) {
      const d = Math.hypot(n.gx - this.pgx, n.gy - this.pgy);
      if (d < 1.7 && d < bestDist + 0.4) { bestDist = d; best = { kind: 'npc', id: n.def.id, name: n.def.name }; }
    }
    const key = best ? `${best.kind}:${best.id}` : '';
    if (key !== this.lastNearby) { this.lastNearby = key; this.bridge.onNearby(best); }
  }
}
