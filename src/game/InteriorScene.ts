import Phaser from 'phaser';
import { isTypingTarget } from '../lib/keyboard';
import { ACCOMMODATIONS, BUILDINGS, NPCS, type AccommodationType, type Character } from './data';
import { drawPerson, findPath, shade, type NearbyTarget, type SceneBridge } from './CampusScene';

// ── Building interiors ───────────────────────────────────────────────────────
// One isometric room per building. React owns actions/economy; this scene
// owns the room, movement, collision and nearby prompts.

const RW = 16; // room width in tiles
const RH = 13; // room depth in tiles
const TW = 64, TH = 32;
const OX = RH * (TW / 2);
const OY = 150;
const iso = (gx: number, gy: number) => ({
  x: (gx - gy) * (TW / 2) + OX,
  y: (gx + gy) * (TH / 2) + OY,
});
const fromIso = (sx: number, sy: number) => {
  const a = (sx - OX) / (TW / 2);
  const b = (sy - OY) / (TH / 2);
  return { gx: (a + b) / 2, gy: (b - a) / 2 };
};

interface Furniture {
  gx: number; gy: number; w: number; h: number; height: number;
  colour: number; label?: string; kind: string;
}
interface RoomNpc { npcId?: string; name: string; role: string; gx: number; gy: number;
  skin: string; hairStyle: string; hairColour: string; top: string; bottom: string; shoes: string; female?: boolean }
interface RoomDef {
  floorA: number; floorB: number; wall: number; rug: number;
  posters: string[];
  furniture: Furniture[];
  npcs: RoomNpc[];
  interact: { id: string; label: string; gx: number; gy: number };
}

const npc = (id: string, gx: number, gy: number): RoomNpc => {
  const d = NPCS.find((n) => n.id === id)!;
  return { npcId: id, name: d.name, role: d.role, gx, gy, skin: d.skin,
    hairStyle: d.hairStyle, hairColour: d.hairColour, top: d.top,
    bottom: d.bottom, shoes: d.shoes,
    female: ['Blessing', 'Amara', 'Fatima', 'Ngozi', 'Temi'].includes(d.name) };
};
const staff = (name: string, role: string, gx: number, gy: number, top: string,
  skin = '#8d5524', hairStyle = 'Low cut', female = false): RoomNpc => ({
  name, role, gx, gy, skin, hairStyle, hairColour: '#14100c', top,
  bottom: '#273469', shoes: '#111111', female,
});
const F = (gx: number, gy: number, w: number, h: number, height: number,
  colour: number, kind: string, label?: string): Furniture =>
  ({ gx, gy, w, h, height, colour, kind, label });

const ROOMS: Record<string, RoomDef> = {
  admin: {
    floorA: 0xe8dcc0, floorB: 0xdfd0ac, wall: 0xf2e3c6, rug: 0x0b5d3b,
    posters: ['NSU', 'REGISTRATION', 'NO QUEUE JUMPING'],
    furniture: [
      F(6, 2, 5, 1.4, 42, 0x8a5a2b, 'desk', 'Registration desk'),
      F(2, 5, 1.6, 3, 70, 0x5b4a2f, 'shelf', 'Files'),
      F(12.5, 5, 1.6, 3, 70, 0x5b4a2f, 'shelf', 'Records'),
      F(3, 9, 3, 1, 26, 0x1f6fb2, 'bench', 'Waiting bench'),
      F(10, 9, 3, 1, 26, 0x1f6fb2, 'bench'),
      F(7, 5.5, 2, 1, 8, 0xf5b301, 'rug'),
    ],
    npcs: [staff('Mrs. Okonkwo', 'Admin officer', 8.5, 1.2, '#7d3c98', '#6b3f1d', 'Bun', true)],
    interact: { id: 'admin-desk', label: 'Registration desk', gx: 8.5, gy: 4 },
  },
  faculty: {
    floorA: 0xd9c9a8, floorB: 0xcdbb94, wall: 0xf6d8a8, rug: 0xb3541e,
    posters: ['THIS COURSE IS VERY SIMPLE', 'NO PHONES', '100 LEVEL'],
    furniture: [
      F(5.5, 1.6, 5, 0.8, 90, 0x14532d, 'board', 'Whiteboard'),
      F(7, 3, 2, 1, 40, 0x8a5a2b, 'desk', "Lecturer's desk"),
      ...[4.5, 7, 9.5].flatMap((y) => [2.5, 6, 9.5].map((x) =>
        F(x, y + 1.5, 2.6, 1.1, 34, 0xa9743f, 'lecture-desk'))),
      F(13, 3, 1.4, 4, 66, 0x5b4a2f, 'shelf', 'Handouts'),
    ],
    npcs: [
      staff('Dr. Adeyemi', 'Lecturer', 8, 2.2, '#22223b', '#4a2c14'),
      npc('tunde', 4, 8.6), npc('amara', 11.5, 8.6),
    ],
    interact: { id: 'lecture-desk', label: 'Lecture seat', gx: 8, gy: 9.8 },
  },
  library: {
    floorA: 0xcfd8c3, floorB: 0xc2cdb2, wall: 0xe8e3d3, rug: 0x273469,
    posters: ['SILENCE PLEASE', 'READ · RESEARCH', 'PAST QUESTIONS'],
    furniture: [
      F(1.6, 2, 4.5, 1.2, 84, 0x5b4a2f, 'bookshelf', 'Bookshelves'),
      F(9.8, 2, 4.5, 1.2, 84, 0x5b4a2f, 'bookshelf'),
      F(1.6, 5.5, 1.2, 4, 84, 0x5b4a2f, 'bookshelf'),
      F(13.2, 5.5, 1.2, 4, 84, 0x5b4a2f, 'bookshelf'),
      F(4.5, 6, 3, 1.6, 36, 0x8a5a2b, 'reading-table', 'Reading table'),
      F(8.8, 6, 3, 1.6, 36, 0x8a5a2b, 'reading-table'),
      F(6.5, 9.1, 3, 1.6, 36, 0x8a5a2b, 'reading-table'),
      F(12, 10.2, 1.6, 1.4, 44, 0x273469, 'desk', 'Librarian'),
    ],
    npcs: [npc('fatima', 5.6, 8.4), npc('ibrahim', 10, 8.4),
      staff('Mr. Bello', 'Librarian', 12.8, 9.2, '#0b5d3b', '#a0662c')],
    interact: { id: 'reading-table', label: 'Reading table', gx: 8, gy: 8.6 },
  },
  hostel: {
    floorA: 0xe6cfae, floorB: 0xdcc09a, wall: 0xf3c6a5, rug: 0x8e2f32,
    posters: ['HOME SWEET HOSTEL', 'NSU FRESHERS', 'NO NOISE AFTER 10PM'],
    furniture: [
      F(1.8, 2, 2.2, 4.2, 34, 0x1f6fb2, 'bed', 'Your bed'),
      F(11.8, 2, 2.2, 4.2, 34, 0xe91e63, 'bed', "Blessing's bed"),
      F(5.2, 2, 2.4, 1.3, 42, 0x8a5a2b, 'desk', 'Study desk'),
      F(8.4, 2, 2.4, 1.3, 42, 0x8a5a2b, 'desk'),
      F(13.6, 7, 1.6, 3.4, 88, 0x5b4a2f, 'wardrobe', 'Wardrobe'),
      F(1.8, 8, 1.6, 3.4, 88, 0x5b4a2f, 'wardrobe'),
      F(6, 6.5, 4, 2.4, 6, 0x8e2f32, 'rug', 'Rug'),
      F(10.6, 10, 2.2, 1, 30, 0xf5b301, 'box', 'Ghana-must-go'),
    ],
    npcs: [npc('blessing', 10.6, 5.4)],
    interact: { id: 'bed', label: 'Your bed', gx: 4.6, gy: 5 },
  },
  centre: {
    floorA: 0xd5e8c8, floorB: 0xc7ddb6, wall: 0xd9ead3, rug: 0x7d3c98,
    posters: ['FRESHERS HANGOUT', 'JOIN AN ASSOCIATION', 'TALENT NIGHT'],
    furniture: [
      F(5.5, 1.8, 5, 0.7, 78, 0x1c1c1c, 'tv', 'TV screen'),
      F(3, 6, 3.4, 1.5, 36, 0x7d3c98, 'couch', 'Couch'),
      F(9.6, 6, 3.4, 1.5, 36, 0xe91e63, 'couch'),
      F(6.2, 9, 3.6, 1.5, 36, 0x0b7a4b, 'couch'),
      F(6.8, 4.6, 2.4, 1.2, 30, 0x8a5a2b, 'table', 'Games table'),
      F(1.8, 3, 1.4, 3, 70, 0xf5b301, 'shelf', 'Noticeboard'),
      F(13, 3, 1.4, 3, 70, 0x1f6fb2, 'shelf', 'Trophies'),
    ],
    npcs: [npc('ngozi', 8, 8.2), npc('temi', 4.6, 9.6)],
    interact: { id: 'couch', label: 'Hangout couch', gx: 8, gy: 8.4 },
  },
  cafeteria: {
    floorA: 0xf2ddba, floorB: 0xe9cf9f, wall: 0xffe3b3, rug: 0xe4572e,
    posters: ['JOLLOF ₦1,500', 'SWALLOW READY', 'COLD DRINKS'],
    furniture: [
      F(4, 2, 8, 1.6, 48, 0xe4572e, 'counter', 'Food counter'),
      F(5, 1.2, 2, 0.8, 30, 0xf5b301, 'pot', 'Jollof pot'),
      F(8, 1.2, 2, 0.8, 30, 0x0b7a4b, 'pot', 'Egusi pot'),
      F(11, 1.2, 1.6, 0.8, 44, 0x9fd4e8, 'fridge', 'Drinks fridge'),
      ...[6, 9.5].flatMap((y) => [2.6, 6.4, 10.2].map((x) =>
        F(x, y, 2.4, 1.5, 34, 0xffffff, 'table'))),
    ],
    npcs: [staff('Mama Nkechi', 'Food vendor', 8, 1.1, '#e4572e', '#6b3f1d', 'Bun', true),
      npc('temi', 7.4, 8.4)],
    interact: { id: 'counter', label: 'Food counter', gx: 8, gy: 4.4 },
  },
  shops: {
    floorA: 0xe9e2cf, floorB: 0xddd2b8, wall: 0xfdebd0, rug: 0x1f6fb2,
    posters: ['DATA · PRINTING', 'PROVISIONS', 'BEST PRICE'],
    furniture: [
      F(1.8, 2.4, 4.6, 1.2, 76, 0x1f6fb2, 'shelf', 'Provisions shelf'),
      F(9.6, 2.4, 4.6, 1.2, 76, 0xf5b301, 'shelf', 'Stationery'),
      F(1.8, 6, 1.3, 4, 76, 0x0b7a4b, 'shelf', 'Snacks'),
      F(13, 6, 1.3, 4, 76, 0xe91e63, 'shelf', 'Toiletries'),
      F(5.8, 5.2, 4.4, 1.5, 46, 0x8a5a2b, 'counter', 'Shop counter'),
      F(6.4, 9.2, 3.2, 1.4, 40, 0x273469, 'computer', 'Cyber café corner'),
    ],
    npcs: [npc('chidi', 8, 4.2),
      staff('Aunty Funmi', 'Shop owner', 11.8, 8.8, '#f5b301', '#8d5524', 'Braids', true)],
    interact: { id: 'counter', label: 'Shop counter', gx: 8, gy: 7.6 },
  },
  sports: {
    floorA: 0x3fae62, floorB: 0x359a55, wall: 0xd9ead3, rug: 0xffffff,
    posters: ['DEPARTMENTAL MATCH FRIDAY', 'NO PAIN NO GAIN', 'NSU EAGLES'],
    furniture: [
      F(2.5, 2.5, 11, 7.5, 4, 0x2e9e5b, 'court', 'Indoor court'),
      F(1.6, 10.6, 3, 1, 30, 0x8a5a2b, 'bench', 'Team bench'),
      F(11.4, 10.6, 3, 1, 30, 0x8a5a2b, 'bench'),
      F(13.4, 4, 1.2, 3, 60, 0x3a3a3a, 'gym', 'Weights'),
      F(1.4, 4, 1.2, 3, 60, 0xe4572e, 'gym', 'Training gear'),
    ],
    npcs: [npc('seun', 8, 6.4)],
    interact: { id: 'court', label: 'Indoor court', gx: 8, gy: 10.6 },
  },
  gate: {
    floorA: 0xdcd6c4, floorB: 0xcfc7ae, wall: 0xe8e3d3, rug: 0x0b5d3b,
    posters: ['SHOW YOUR ID CARD', 'SECURITY POST', 'KEKE PARK →'],
    furniture: [
      F(5.5, 2.4, 5, 1.5, 46, 0x0b5d3b, 'desk', 'Security desk'),
      F(2, 6, 2.6, 1, 28, 0x8a5a2b, 'bench', 'Waiting bench'),
      F(11.4, 6, 2.6, 1, 28, 0x8a5a2b, 'bench'),
      F(12.6, 2.4, 1.5, 3, 72, 0x5b4a2f, 'shelf', 'Lost & found'),
      F(6.6, 6.4, 2.8, 1.6, 34, 0xf5b301, 'table', 'Notice table'),
    ],
    npcs: [staff('Officer Musa', 'Security', 8, 1.4, '#14532d', '#4a2c14')],
    interact: { id: 'security-desk', label: 'Security desk', gx: 8, gy: 4.8 },
  },
};

export class InteriorScene extends Phaser.Scene {
  private bridge!: SceneBridge;
  private character!: Character;
  private buildingId = 'hostel';
  private room!: RoomDef;
  private player!: ReturnType<typeof drawPerson>;
  private pgx = 8; private pgy = 11;
  private path: { gx: number; gy: number }[] = [];
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private pausedGame = false;
  private marker!: Phaser.GameObjects.Graphics;
  private lastNearby = '';
  private nearbyTimer = 0;
  private moveTimer = 0;
  private walkPhase = 0;
  private roomNpcs: { def: RoomNpc; view: ReturnType<typeof drawPerson> }[] = [];
  private home?: { type: AccommodationType; room: string; furniture: string[] };
  private bagColour?: string;

  constructor() { super('interior'); }

  init(data: { character: Character; buildingId: string; bridge: SceneBridge;
    startPos?: { gx: number; gy: number }; bagColour?: string;
    home?: { type: AccommodationType; room: string; furniture: string[] } }) {
    this.bagColour = data.bagColour;
    this.character = data.character;
    this.buildingId = data.buildingId;
    this.bridge = data.bridge;
    this.home = data.home;
    this.room = JSON.parse(JSON.stringify(ROOMS[data.buildingId] ?? ROOMS.hostel)) as RoomDef;
    // re-attach npc defs (JSON clone loses nothing: RoomNpc is plain data)
    if (data.buildingId === 'hostel' && this.home) this.adaptHostel();
    this.pgx = data.startPos?.gx ?? 8;
    this.pgy = data.startPos?.gy ?? 11.2;
    this.path = [];
    this.roomNpcs = [];
    this.lastNearby = '';
  }

  private adaptHostel() {
    const home = this.home!;
    const acc = ACCOMMODATIONS[home.type];
    this.room.posters = [acc.name.toUpperCase(), home.room.toUpperCase(), 'HOME SWEET HOME'];
    if (home.type === 'private-apartment') {
      this.room.npcs = [];
      const guest = this.room.furniture.find((f) => f.label === "Blessing's bed");
      if (guest) { guest.label = 'Guest bed'; guest.colour = 0x0b7a4b; }
    }
    if (home.type === 'university') {
      this.room.furniture.push(F(6.2, 9.6, 2.2, 3.4, 34, 0xf5b301, 'bed', "Neighbour's bed"));
    }
    const spots: Record<string, Furniture> = {
      poster: F(6, 0.7, 2.4, 0.5, 64, 0xe91e63, 'poster', 'Your poster'),
      lamp: F(5.4, 3.6, 0.8, 0.8, 52, 0xf5b301, 'lamp', 'Reading lamp'),
      rug: F(6.4, 6.8, 3.2, 1.8, 5, 0x7d3c98, 'rug', 'Your rug'),
      curtain: F(10.4, 0.7, 2.6, 0.5, 92, 0x1f6fb2, 'curtain', 'Curtains'),
      chair: F(6.2, 4.2, 1, 1, 40, 0x8e2f32, 'chair', 'Study chair'),
      fan: F(12.6, 9.8, 1, 1, 74, 0x9fd4e8, 'fan', 'Standing fan'),
      fridge: F(4.4, 9.8, 1.4, 1.4, 62, 0xffffff, 'fridge', 'Mini fridge'),
    };
    for (const id of home.furniture) if (spots[id]) this.room.furniture.push(spots[id]);
  }

  create() {
    const b = BUILDINGS.find((x) => x.id === this.buildingId);
    this.cameras.main.setBackgroundColor('#2c4a34');
    this.cameras.main.fadeIn(320, 0, 0, 0);
    this.drawRoom(this.buildingId === 'hostel' && this.home ? `${ACCOMMODATIONS[this.home.type].name} · ${this.home.room}` : (b?.name ?? 'Interior'));
    this.marker = this.add.graphics().setDepth(5);

    for (const def of this.room.npcs) {
      const view = drawPerson(this, {
        skin: def.skin, hairStyle: def.hairStyle, hairColour: def.hairColour,
        top: def.top, bottom: def.bottom, shoes: def.shoes, female: def.female,
      }, def.name);
      this.place(view.container, def.gx, def.gy);
      this.roomNpcs.push({ def, view });
    }

    const c = this.character;
    this.player = drawPerson(this, {
      skin: c.skin, hairStyle: c.hairStyle, hairColour: c.hairColour,
      top: c.topColour, bottom: c.bottomColour, shoes: c.shoeColour,
      female: c.gender === 'Female', bag: this.bagColour,
    }, c.nickname || c.firstName, true);
    this.place(this.player.container, this.pgx, this.pgy);

    const cam = this.cameras.main;
    const centre = iso(RW / 2, RH / 2);
    cam.centerOn(centre.x, centre.y - 30);
    cam.startFollow(this.player.container, true, 0.06, 0.06);
    this.fitZoom();
    this.scale.on('resize', () => this.fitZoom());

    const kb = this.input.keyboard!;
    // enableCapture=false: Phaser must not preventDefault WASD/arrows, or typing in chat/name/email inputs loses those letters.
    this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT', false) as Record<string, Phaser.Input.Keyboard.Key>;
    kb.on('keydown-E', () => { if (!isTypingTarget()) this.bridge.onInteractKey(); });
    kb.on('keydown-ESC', () => { if (!isTypingTarget()) this.bridge.onExitInterior?.(); });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.pausedGame) return;
      const world = cam.getWorldPoint(p.x, p.y);
      const { gx, gy } = fromIso(world.x, world.y);
      for (const n of this.roomNpcs) {
        if (Math.hypot(n.def.gx - gx, n.def.gy - gy) < 1.1) {
          if (n.def.npcId) this.bridge.onNpcClick(n.def.npcId);
          else this.bridge.onObjectClick?.(this.buildingId);
          return;
        }
      }
      const it = this.room.interact;
      if (Math.hypot(it.gx - gx, it.gy - gy) < 1.6) {
        this.goTo(it.gx, it.gy);
        return;
      }
      if (Math.hypot(8 - gx, 12.4 - gy) < 1.4) { this.goTo(8, 11.6); return; }
      this.goTo(gx, gy);
    });
  }

  private fitZoom() {
    const zoom = Phaser.Math.Clamp(Math.min(this.scale.width / 900, this.scale.height / 680), 0.48, 1.05);
    this.cameras.main.setZoom(zoom);
  }

  private place(obj: Phaser.GameObjects.Container, gx: number, gy: number) {
    const p = iso(gx, gy);
    obj.setPosition(p.x, p.y);
    obj.setDepth((gx + gy) * 10 + 20);
  }

  private blocked = (gx: number, gy: number) => {
    if (gx < 0.6 || gy < 0.6 || gx > RW - 0.6 || gy > RH - 0.4) return true;
    return this.room.furniture.some((f) => f.kind !== 'rug' && f.kind !== 'court' &&
      gx > f.gx - 0.25 && gx < f.gx + f.w + 0.25 &&
      gy > f.gy - 0.25 && gy < f.gy + f.h + 0.25);
  };

  goTo(gx: number, gy: number) {
    this.path = findPath(this.pgx, this.pgy, gx, gy, this.blocked);
    const end = this.path[this.path.length - 1];
    this.marker.clear();
    if (end) {
      const p = iso(end.gx, end.gy);
      this.marker.lineStyle(3, 0xf5b301, 1);
      this.marker.strokePoints([
        { x: p.x, y: p.y - 16 }, { x: p.x + 32, y: p.y },
        { x: p.x, y: p.y + 16 }, { x: p.x - 32, y: p.y },
      ], true);
    }
  }

  setPaused(p: boolean) { this.pausedGame = p; }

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
    this.cameras.main.startFollow(this.player.container, true, 0.06, 0.06);
    old.destroy();
  }
  getPos() { return { gx: this.pgx, gy: this.pgy }; }

  // ── Drawing ────────────────────────────────────────────────────────────────
  private box(g: Phaser.GameObjects.Graphics, f: Furniture) {
    const A = iso(f.gx, f.gy), B = iso(f.gx + f.w, f.gy),
      C = iso(f.gx + f.w, f.gy + f.h), D = iso(f.gx, f.gy + f.h);
    const up = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - f.height });
    g.fillStyle(0x000000, 0.16);
    g.fillPoints([{ x: D.x + 8, y: D.y + 5 }, { x: C.x + 8, y: C.y + 5 }, { x: B.x + 8, y: B.y + 5 }, C], true);
    g.fillStyle(shade(f.colour, 0.78), 1); g.fillPoints([D, C, up(C), up(D)], true);
    g.fillStyle(shade(f.colour, 0.92), 1); g.fillPoints([B, C, up(C), up(B)], true);
    g.fillStyle(shade(f.colour, 1.12), 1); g.fillPoints([up(A), up(B), up(C), up(D)], true);
    const top = iso(f.gx + f.w / 2, f.gy + f.h / 2);
    const ty = top.y - f.height;
    // kind details
    if (f.kind === 'bed') {
      g.fillStyle(0xffffff, 1); g.fillEllipse(iso(f.gx + f.w / 2, f.gy + 0.7).x, iso(f.gx + f.w / 2, f.gy + 0.7).y - f.height, 44, 20);
      g.fillStyle(0xffffff, 0.55); g.fillPoints([up(iso(f.gx, f.gy + 1.6)), up(iso(f.gx + f.w, f.gy + 1.6)), up(C), up(D)], true);
    } else if (f.kind === 'bookshelf' || f.kind === 'shelf') {
      const cols = [0xe4572e, 0xf5b301, 0x1f6fb2, 0x0b7a4b, 0xe91e63, 0xffffff];
      for (let i = 0; i < 10; i++) {
        const p = iso(f.gx + 0.3 + (i / 10) * (f.w - 0.4), f.gy + f.h);
        g.fillStyle(cols[i % cols.length], 1);
        g.fillRect(p.x - 3, p.y - f.height + 12 + (i % 3) * 20, 6, 16);
      }
    } else if (f.kind === 'computer' || f.kind === 'desk' || f.kind === 'reading-table' || f.kind === 'lecture-desk') {
      g.fillStyle(0x1c1c1c, 1); g.fillRoundedRect(top.x - 17, ty - 30, 34, 24, 3);
      g.fillStyle(0x9fd4e8, 1); g.fillRoundedRect(top.x - 14, ty - 27, 28, 18, 2);
      g.fillStyle(0xffffff, 0.9); g.fillRect(top.x - 10, ty - 4, 20, 3);
    } else if (f.kind === 'board' || f.kind === 'tv') {
      g.fillStyle(f.kind === 'tv' ? 0x1f6fb2 : 0xffffff, 1);
      g.fillRoundedRect(top.x - 62, ty - 58, 124, 52, 4);
      g.lineStyle(2, 0x14532d, 0.7);
      g.lineBetween(top.x - 48, ty - 42, top.x + 30, ty - 42);
      g.lineBetween(top.x - 48, ty - 28, top.x + 44, ty - 28);
      g.lineBetween(top.x - 48, ty - 14, top.x + 8, ty - 14);
    } else if (f.kind === 'pot') {
      g.fillStyle(0x3a3a3a, 1); g.fillEllipse(top.x, ty - 8, 54, 24);
      g.fillStyle(0xe4572e, 1); g.fillEllipse(top.x, ty - 12, 46, 18);
    } else if (f.kind === 'fridge') {
      g.fillStyle(0xffffff, 0.85); g.fillRect(top.x - 16, ty - 34, 32, 30);
      g.fillStyle(0xe4572e, 1); g.fillCircle(top.x - 7, ty - 20, 4);
      g.fillStyle(0xf5b301, 1); g.fillCircle(top.x + 6, ty - 20, 4);
    } else if (f.kind === 'couch') {
      g.fillStyle(shade(f.colour, 1.25), 1);
      g.fillRoundedRect(top.x - 52, ty - 22, 48, 20, 8);
      g.fillRoundedRect(top.x + 4, ty - 22, 48, 20, 8);
    } else if (f.kind === 'court') {
      g.lineStyle(3, 0xffffff, 0.9);
      g.strokePoints([A, B, C, D], true);
      const m1 = iso(f.gx + f.w / 2, f.gy), m2 = iso(f.gx + f.w / 2, f.gy + f.h);
      g.lineBetween(m1.x, m1.y, m2.x, m2.y);
      g.strokeEllipse(top.x, top.y, 110, 55);
    } else if (f.kind === 'wardrobe') {
      g.lineStyle(3, shade(f.colour, 0.6), 1);
      g.lineBetween(top.x, ty + 4, top.x, top.y - 6);
      g.fillStyle(0xf5b301, 1); g.fillCircle(top.x - 7, ty + 34, 3.5); g.fillCircle(top.x + 7, ty + 34, 3.5);
    } else if (f.kind === 'gym') {
      g.fillStyle(0x1c1c1c, 1);
      g.fillCircle(top.x - 18, ty - 12, 12); g.fillCircle(top.x + 18, ty - 12, 12);
      g.fillRect(top.x - 18, ty - 15, 36, 6);
    } else if (f.kind === 'counter') {
      g.fillStyle(0xffffff, 0.35); g.fillPoints([up(A), up(B), up(C), up(D)], true);
    }
    g.setDepth((f.gx + f.w + f.gy + f.h) * 10);
    if (f.label) {
      this.add.text(top.x, ty - (f.kind === 'board' || f.kind === 'tv' ? 66 : 10), f.label, {
        fontFamily: 'system-ui, sans-serif', fontSize: '12px', fontStyle: 'bold',
        color: '#17301f', backgroundColor: 'rgba(255,247,224,0.88)',
        padding: { x: 6, y: 2 },
      }).setOrigin(0.5, 1).setDepth(9000);
    }
  }

  private drawRoom(name: string) {
    const room = this.room;
    const g = this.add.graphics().setDepth(0);
    // floor
    for (let gy = 0; gy < RH; gy++) for (let gx = 0; gx < RW; gx++) {
      const p = iso(gx, gy);
      g.fillStyle((gx + gy) % 2 ? room.floorA : room.floorB, 1);
      g.fillPoints([
        { x: p.x, y: p.y - 16 }, { x: p.x + 32, y: p.y },
        { x: p.x, y: p.y + 16 }, { x: p.x - 32, y: p.y },
      ], true);
    }
    // rug
    const r1 = iso(5.5, 5.5), r2 = iso(10.5, 5.5), r3 = iso(10.5, 9), r4 = iso(5.5, 9);
    g.fillStyle(room.rug, 0.35); g.fillPoints([r1, r2, r3, r4], true);
    // back walls (north-west edge gy=0, north-east edge gx=0)
    const wallH = 118;
    const wA = iso(0, 0), wB = iso(RW, 0), wD = iso(0, RH);
    const up = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - wallH });
    g.fillStyle(shade(room.wall, 0.94), 1);
    g.fillPoints([wA, wB, up(wB), up(wA)], true);
    g.fillStyle(shade(room.wall, 0.8), 1);
    g.fillPoints([wA, wD, up(wD), up(wA)], true);
    g.lineStyle(5, 0x0b5d3b, 1);
    g.lineBetween(up(wA).x, up(wA).y, up(wB).x, up(wB).y);
    g.lineBetween(up(wA).x, up(wA).y, up(wD).x, up(wD).y);
    // windows on both walls
    for (const gx of [2.5, 6.5, 10.5, 13.5]) {
      const p = iso(gx, 0);
      g.fillStyle(0xbfe6f5, 1); g.fillRoundedRect(p.x - 26, p.y - wallH + 18, 52, 58, 6);
      g.lineStyle(3, 0xffffff, 1); g.lineBetween(p.x, p.y - wallH + 18, p.x, p.y - wallH + 76);
      g.fillStyle(0xf5b301, 0.9); g.fillCircle(p.x + 13, p.y - wallH + 34, 7);
    }
    for (const gy of [3, 7, 10.5]) {
      const p = iso(0, gy);
      g.fillStyle(0x9fd4e8, 1); g.fillRoundedRect(p.x - 24, p.y - wallH + 20, 48, 54, 6);
      g.lineStyle(3, 0xffffff, 1); g.lineBetween(p.x, p.y - wallH + 20, p.x, p.y - wallH + 74);
    }
    // ceiling fan
    const fan = iso(RW / 2, RH / 2);
    g.lineStyle(3, 0x666666, 1); g.lineBetween(fan.x, fan.y - wallH - 46, fan.x, fan.y - wallH - 18);
    g.fillStyle(0x8a5a2b, 0.9);
    g.fillEllipse(fan.x - 44, fan.y - wallH - 16, 76, 15);
    g.fillEllipse(fan.x + 44, fan.y - wallH - 16, 76, 15);
    g.fillStyle(0x3a3a3a, 1); g.fillCircle(fan.x, fan.y - wallH - 16, 9);
    // exit door mat at south edge
    const door = iso(8, RH - 0.4);
    g.fillStyle(0x4a2c14, 1);
    g.fillPoints([
      { x: door.x - 44, y: door.y - 8 }, { x: door.x, y: door.y - 30 },
      { x: door.x + 44, y: door.y - 8 }, { x: door.x, y: door.y + 14 },
    ], true);
    g.fillStyle(0xf5b301, 1); g.fillCircle(door.x + 24, door.y - 8, 4);
    this.add.text(door.x, door.y + 20, '🚪 Exit to campus', {
      fontFamily: 'system-ui, sans-serif', fontSize: '13px', fontStyle: 'bold',
      color: '#ffffff', backgroundColor: 'rgba(11,60,38,0.88)', padding: { x: 8, y: 3 },
    }).setOrigin(0.5, 0).setDepth(9000);

    // posters
    room.posters.forEach((text, i) => {
      const p = iso(4 + i * 4, 0);
      this.add.text(p.x, p.y - wallH + 92, text, {
        fontFamily: 'system-ui, sans-serif', fontSize: '11px', fontStyle: 'bold',
        color: '#0b5d3b', backgroundColor: '#fff7e0', padding: { x: 6, y: 3 },
      }).setOrigin(0.5, 0).setDepth(2);
    });
    // room title
    const title = iso(RW / 2, 0);
    this.add.text(title.x, title.y - wallH - 58, name, {
      fontFamily: 'system-ui, sans-serif', fontSize: '20px', fontStyle: 'bold',
      color: '#ffffff', backgroundColor: 'rgba(11,60,38,0.9)', padding: { x: 14, y: 6 },
    }).setOrigin(0.5, 1).setDepth(9001);

    for (const f of room.furniture) this.box(this.add.graphics(), f);
  }

  // ── Simulation ─────────────────────────────────────────────────────────────
  update(time: number, deltaMs: number) {
    const dt = Math.min(deltaMs, 50) / 1000;
    if (this.pausedGame) return;
    let vx = 0, vy = 0;
    const k = this.keys;
    if (!isTypingTarget()) { // never move while typing in chat/name/email inputs
      if (k.W.isDown || k.UP.isDown) { vx -= 1; vy -= 1; }
      if (k.S.isDown || k.DOWN.isDown) { vx += 1; vy += 1; }
      if (k.A.isDown || k.LEFT.isDown) { vx -= 1; vy += 1; }
      if (k.D.isDown || k.RIGHT.isDown) { vx += 1; vy -= 1; }
    }
    let moving = false;
    const collides = (gx: number, gy: number) => {
      const r = 0.28;
      return this.blocked(gx - r, gy - r) || this.blocked(gx + r, gy - r) ||
             this.blocked(gx - r, gy + r) || this.blocked(gx + r, gy + r);
    };
    if (vx || vy) {
      this.path = [];
      const len = Math.hypot(vx, vy), speed = 3.2;
      const nx = this.pgx + (vx / len) * speed * dt;
      const ny = this.pgy + (vy / len) * speed * dt;
      if (!collides(nx, this.pgy)) this.pgx = nx;
      if (!collides(this.pgx, ny)) this.pgy = ny;
      moving = true;
      this.player.body.setScale(vx - vy < 0 ? -1 : 1, 1);
    } else if (this.path.length) {
      const t = this.path[0];
      const dx = t.gx - this.pgx, dy = t.gy - this.pgy;
      const dist = Math.hypot(dx, dy), step = 3.2 * dt;
      if (dist <= step) { this.pgx = t.gx; this.pgy = t.gy; this.path.shift(); }
      else { this.pgx += (dx / dist) * step; this.pgy += (dy / dist) * step; }
      moving = true;
      this.player.body.setScale(dx - dy < 0 ? -1 : 1, 1);
    }
    this.walkPhase += dt * (moving ? 11 : 0);
    this.player.body.y = moving ? -Math.abs(Math.sin(this.walkPhase)) * 4 : Math.sin(time / 600) * 0.8;
    this.place(this.player.container, this.pgx, this.pgy);
    for (const n of this.roomNpcs)
      n.view.body.y = Math.sin(time / 700 + n.def.gx) * 0.8;

    this.nearbyTimer -= dt;
    if (this.nearbyTimer <= 0) { this.nearbyTimer = 0.15; this.checkNearby(); }
    this.moveTimer -= dt;
    if (this.moveTimer <= 0) {
      this.moveTimer = 0.6;
      this.bridge.onInteriorMove?.(this.buildingId, this.pgx, this.pgy);
    }
  }

  private checkNearby() {
    let best: NearbyTarget | null = null;
    let bestDist = 2.6;
    const it = this.room.interact;
    const dIt = Math.hypot(it.gx - this.pgx, it.gy - this.pgy);
    if (dIt < bestDist) { bestDist = dIt; best = { kind: 'object', id: this.buildingId, name: it.label }; }
    for (const n of this.roomNpcs) {
      const d = Math.hypot(n.def.gx - this.pgx, n.def.gy - this.pgy);
      if (d < 1.9 && d < bestDist + 0.5) {
        bestDist = d;
        best = n.def.npcId
          ? { kind: 'npc', id: n.def.npcId, name: n.def.name }
          : { kind: 'object', id: this.buildingId, name: `${n.def.name} (${n.def.role})` };
      }
    }
    const dExit = Math.hypot(8 - this.pgx, 11.9 - this.pgy);
    if (dExit < 1.8) best = { kind: 'exit', id: this.buildingId, name: 'Exit to campus' };
    const key = best ? `${best.kind}:${best.id}:${best.name}` : '';
    if (key !== this.lastNearby) { this.lastNearby = key; this.bridge.onNearby(best); }
  }
}
