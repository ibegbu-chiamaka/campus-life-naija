// ── Campus shop catalogue ────────────────────────────────────────────────────
// Single source of truth for everything buyable at the Campus Shops.
// Prices are in naira (₦). Items marked `consumable` are used up from the
// inventory and apply their `needs` / `academics` effects when used.
// Equipable items carry an `equipSlot` and a `colour` used to render the
// outfit. `sellable` defaults to true when omitted; it is only set to
// `false` for perishables and activated bundles that cannot be resold.

export type ItemCategory =
  | 'clothing'
  | 'shoes'
  | 'bags'
  | 'books'
  | 'stationery'
  | 'food'
  | 'personal'
  | 'electronics'
  | 'furniture';

export type ShopSection =
  | 'Supermarket'
  | 'Clothing'
  | 'Bookshop'
  | 'Electronics'
  | 'Food'
  | 'Personal Care';

export interface ShopItem {
  id: string;
  name: string;
  icon: string;
  category: ItemCategory;
  section: ShopSection;
  price: number;
  blurb: string;
  consumable?: boolean;
  equipSlot?: 'top' | 'bottom' | 'shoes' | 'bag';
  colour?: string;
  needs?: Partial<
    Record<'hunger' | 'energy' | 'hygiene' | 'social' | 'fun' | 'comfort', number>
  >;
  academics?: number;
  passive?: string;
  sellable?: boolean;
}

/** Shop sections in the order they should be displayed in the UI. */
export const SHOP_SECTIONS: ShopSection[] = [
  'Supermarket',
  'Clothing',
  'Bookshop',
  'Electronics',
  'Food',
  'Personal Care',
];

/** Human-readable label for each item category. */
export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  clothing: 'Clothing',
  shoes: 'Shoes',
  bags: 'Bags',
  books: 'Books',
  stationery: 'Stationery',
  food: 'Food & Drinks',
  personal: 'Personal Care',
  electronics: 'Electronics',
  furniture: 'Furniture',
};

export const SHOP_ITEMS: ShopItem[] = [
  // ── Clothing: tops ─────────────────────────────────────────────────────────
  {
    id: 'ankara-shirt',
    name: 'Ankara shirt',
    icon: '👕',
    category: 'clothing',
    section: 'Clothing',
    price: 6500,
    blurb: 'Bold print, tailored fit. Friday lectures never looked this good.',
    equipSlot: 'top',
    colour: '#e65100',
  },
  {
    id: 'senator-wear',
    name: 'Senator wear',
    icon: '🥼',
    category: 'clothing',
    section: 'Clothing',
    price: 15000,
    blurb: 'Clean two-piece for presentations, dinners and big-man energy.',
    equipSlot: 'top',
    colour: '#263238',
  },
  {
    id: 'graphic-tee',
    name: 'Graphic tee',
    icon: '🎽',
    category: 'clothing',
    section: 'Clothing',
    price: 4500,
    blurb: 'Soft cotton tee with a print everybody will ask about.',
    equipSlot: 'top',
    colour: '#f5b301',
  },
  {
    id: 'hoodie',
    name: 'Hoodie',
    icon: '🧥',
    category: 'clothing',
    section: 'Clothing',
    price: 9000,
    blurb: 'For harmattan mornings and over-air-conditioned lecture halls.',
    equipSlot: 'top',
    colour: '#1f6fb2',
  },

  // ── Clothing: bottoms ──────────────────────────────────────────────────────
  {
    id: 'jeans',
    name: 'Jeans',
    icon: '👖',
    category: 'clothing',
    section: 'Clothing',
    price: 8000,
    blurb: 'Sturdy denim that survives a whole semester of keke rides.',
    equipSlot: 'bottom',
    colour: '#2c4a7c',
  },
  {
    id: 'chinos',
    name: 'Chinos',
    icon: '🩳',
    category: 'clothing',
    section: 'Clothing',
    price: 7000,
    blurb: 'Smart-casual trousers that pass for serious when it matters.',
    equipSlot: 'bottom',
    colour: '#b08968',
  },
  {
    id: 'skirt',
    name: 'Skirt',
    icon: '👗',
    category: 'clothing',
    section: 'Clothing',
    price: 5500,
    blurb: 'Flowy and comfortable, from morning lectures to evening gist.',
    equipSlot: 'bottom',
    colour: '#8e24aa',
  },
  {
    id: 'shorts',
    name: 'Shorts',
    icon: '🩲',
    category: 'clothing',
    section: 'Clothing',
    price: 4000,
    blurb: 'Hostel-to-market shorts for hot afternoons and football days.',
    equipSlot: 'bottom',
    colour: '#00897b',
  },

  // ── Shoes ──────────────────────────────────────────────────────────────────
  {
    id: 'sneakers',
    name: 'Sneakers',
    icon: '👟',
    category: 'shoes',
    section: 'Clothing',
    price: 18000,
    blurb: 'Fresh kicks for the long walk from hostel to faculty.',
    equipSlot: 'shoes',
    colour: '#ffffff',
    passive: 'Comfortable for long walks across campus.',
  },
  {
    id: 'slippers',
    name: 'Slippers',
    icon: '🩴',
    category: 'shoes',
    section: 'Clothing',
    price: 2500,
    blurb: 'Bathroom, corridor, quick suya run — slippers handle it all.',
    equipSlot: 'shoes',
    colour: '#ef5350',
  },
  {
    id: 'sandals',
    name: 'Sandals',
    icon: '👡',
    category: 'shoes',
    section: 'Clothing',
    price: 6000,
    blurb: 'Leather sandals that dress up any outfit without stress.',
    equipSlot: 'shoes',
    colour: '#6d4c41',
  },
  {
    id: 'loafers',
    name: 'Loafers',
    icon: '👞',
    category: 'shoes',
    section: 'Clothing',
    price: 14000,
    blurb: 'Polished loafers for defence day and departmental dinners.',
    equipSlot: 'shoes',
    colour: '#3e2723',
  },

  // ── Bags ───────────────────────────────────────────────────────────────────
  {
    id: 'backpack',
    name: 'Backpack',
    icon: '🎒',
    category: 'bags',
    section: 'Clothing',
    price: 12000,
    blurb: 'Fits laptop, textbooks and emergency snacks with room to spare.',
    equipSlot: 'bag',
    colour: '#37474f',
  },
  {
    id: 'tote-bag',
    name: 'Tote bag',
    icon: '👜',
    category: 'bags',
    section: 'Clothing',
    price: 3500,
    blurb: 'Light canvas tote for handouts, novels and market runs.',
    equipSlot: 'bag',
    colour: '#d7ccc8',
  },
  {
    id: 'crossbody',
    name: 'Crossbody bag',
    icon: '👝',
    category: 'bags',
    section: 'Clothing',
    price: 7500,
    blurb: 'Phone, wallet and lip gloss — everything important, hands free.',
    equipSlot: 'bag',
    colour: '#ad1457',
  },

  // ── Books ──────────────────────────────────────────────────────────────────
  {
    id: 'textbook',
    name: 'Course textbook',
    icon: '📚',
    category: 'books',
    section: 'Bookshop',
    price: 8500,
    blurb: 'The big one the lecturer keeps quoting. Worth every kobo.',
    passive: 'Study boost: reading sessions are more effective.',
  },
  {
    id: 'past-questions',
    name: 'Past questions pack',
    icon: '🗂️',
    category: 'books',
    section: 'Bookshop',
    price: 2500,
    blurb: 'Five years of past questions, compiled by a final-year plug.',
    passive: 'Study boost: tests and exams feel more familiar.',
  },
  {
    id: 'dictionary',
    name: 'Dictionary',
    icon: '📖',
    category: 'books',
    section: 'Bookshop',
    price: 6000,
    blurb: 'For essays, presentations and winning hostel arguments.',
    passive: 'Study boost: writing and revision come easier.',
  },

  // ── Stationery ─────────────────────────────────────────────────────────────
  {
    id: 'notebook',
    name: 'Notebook & pen',
    icon: '📓',
    category: 'stationery',
    section: 'Bookshop',
    price: 800,
    blurb: 'Academics boost when used.',
    consumable: true,
    academics: 6,
  },
  {
    id: 'stationery-set',
    name: 'Stationery set',
    icon: '✏️',
    category: 'stationery',
    section: 'Bookshop',
    price: 1800,
    blurb: 'Pens, pencils, ruler, eraser and sticky notes in one pack.',
    consumable: true,
    academics: 3,
    needs: { comfort: 2 },
  },
  {
    id: 'calculator',
    name: 'Scientific calculator',
    icon: '🧮',
    category: 'stationery',
    section: 'Bookshop',
    price: 9500,
    blurb: 'Approved for exams and essential for every calculation course.',
    passive: 'Study boost: calculation-heavy courses are less stressful.',
  },

  // ── Food & drinks ──────────────────────────────────────────────────────────
  {
    id: 'snack',
    name: 'Meat pie & drink',
    icon: '🥧',
    category: 'food',
    section: 'Food',
    price: 600,
    blurb: 'Restores hunger a bit.',
    consumable: true,
    needs: { hunger: 25, fun: 5 },
    sellable: false,
  },
  {
    id: 'suya-pack',
    name: 'Suya pack',
    icon: '🍢',
    category: 'food',
    section: 'Food',
    price: 2000,
    blurb: 'Spicy evening suya with onions and yaji. No sharing, abeg.',
    consumable: true,
    needs: { hunger: 40, fun: 12 },
    sellable: false,
  },
  {
    id: 'chin-chin',
    name: 'Chin chin jar',
    icon: '🍪',
    category: 'food',
    section: 'Food',
    price: 800,
    blurb: 'Crunchy chin chin for reading marathons and hostel gist.',
    consumable: true,
    needs: { hunger: 15, fun: 8 },
  },
  {
    id: 'bottled-drink',
    name: 'Bottled drink',
    icon: '🥤',
    category: 'food',
    section: 'Food',
    price: 500,
    blurb: 'Ice-cold soft drink straight from the shop freezer.',
    consumable: true,
    needs: { hunger: 8, energy: 6, comfort: 5 },
    sellable: false,
  },
  {
    id: 'noodles-carton',
    name: 'Noodles carton',
    icon: '🍜',
    category: 'food',
    section: 'Food',
    price: 6500,
    blurb: 'A full carton of instant noodles — hostel survival insurance.',
    consumable: true,
    needs: { hunger: 60, comfort: 8 },
  },

  // ── Personal care ──────────────────────────────────────────────────────────
  {
    id: 'toiletries',
    name: 'Toiletries pack',
    icon: '🧼',
    category: 'personal',
    section: 'Personal Care',
    price: 1500,
    blurb: 'Hygiene boost.',
    consumable: true,
    needs: { hygiene: 45, comfort: 10 },
  },
  {
    id: 'perfume',
    name: 'Perfume / body spray',
    icon: '🌸',
    category: 'personal',
    section: 'Personal Care',
    price: 4500,
    blurb: 'Smell fresh from 8am lectures to evening hangouts.',
    consumable: true,
    needs: { hygiene: 15, social: 12, comfort: 5 },
  },
  {
    id: 'hair-cream',
    name: 'Hair cream',
    icon: '💆',
    category: 'personal',
    section: 'Personal Care',
    price: 2000,
    blurb: 'Keeps your hair soft and your edges laid all week.',
    consumable: true,
    needs: { hygiene: 12, comfort: 8 },
  },

  // ── Electronics ────────────────────────────────────────────────────────────
  {
    id: 'data',
    name: 'Data bundle 2GB',
    icon: '📶',
    category: 'electronics',
    section: 'Electronics',
    price: 1000,
    blurb: 'Fun + social, online gist.',
    consumable: true,
    needs: { fun: 20, social: 15 },
    sellable: false,
  },
  {
    id: 'power-bank',
    name: 'Power bank',
    icon: '🔋',
    category: 'electronics',
    section: 'Electronics',
    price: 12000,
    blurb: '20,000mAh of freedom from NEPA wahala and dead batteries.',
    passive: 'Your phone stays charged through power cuts.',
  },
  {
    id: 'earbuds',
    name: 'Wireless earbuds',
    icon: '🎧',
    category: 'electronics',
    section: 'Electronics',
    price: 8000,
    blurb: 'Music for the walk to class, podcasts for the queue.',
    passive: 'Music anywhere: fun and focus on the go.',
  },
  {
    id: 'phone-charger',
    name: 'Phone charger',
    icon: '🔌',
    category: 'electronics',
    section: 'Electronics',
    price: 3500,
    blurb: 'Fast charger with a cable that actually lasts.',
    passive: 'Charge up quickly whenever there is light.',
  },
  {
    id: 'laptop-sleeve',
    name: 'Laptop sleeve',
    icon: '💻',
    category: 'electronics',
    section: 'Electronics',
    price: 5000,
    blurb: 'Padded sleeve that keeps your laptop safe in your bag.',
    passive: 'Protects your laptop on the move.',
  },
  {
    id: 'usb-drive',
    name: 'USB flash drive',
    icon: '💾',
    category: 'electronics',
    section: 'Electronics',
    price: 4000,
    blurb: '32GB for projects, handouts and last-minute printing.',
    passive: 'Carry your coursework and projects anywhere.',
  },

  // ── Furniture (Supermarket home corner) ─────────────────────────────────────
  {
    id: 'poster',
    name: 'Wall poster',
    icon: '🖼️',
    category: 'furniture',
    section: 'Supermarket',
    price: 2000,
    blurb: 'Your corner, your vibe.',
    passive: '+3 comfort in your room.',
  },
  {
    id: 'lamp',
    name: 'Reading lamp',
    icon: '💡',
    category: 'furniture',
    section: 'Supermarket',
    price: 3500,
    blurb: 'Night reading without wahala.',
    passive: '+4 comfort in your room.',
  },
  {
    id: 'rug',
    name: 'Soft rug',
    icon: '🧶',
    category: 'furniture',
    section: 'Supermarket',
    price: 4000,
    blurb: 'Warm feet, cosy room.',
    passive: '+4 comfort in your room.',
  },
  {
    id: 'curtain',
    name: 'Curtains',
    icon: '🪟',
    category: 'furniture',
    section: 'Supermarket',
    price: 5000,
    blurb: 'Privacy and shade.',
    passive: '+5 comfort in your room.',
  },
  {
    id: 'chair',
    name: 'Study chair',
    icon: '🪑',
    category: 'furniture',
    section: 'Supermarket',
    price: 9000,
    blurb: 'Back pain, cancelled.',
    passive: '+6 comfort in your room.',
  },
  {
    id: 'fan',
    name: 'Standing fan',
    icon: '🌀',
    category: 'furniture',
    section: 'Supermarket',
    price: 12000,
    blurb: 'Heat cannot win again.',
    passive: '+8 comfort in your room.',
  },
  {
    id: 'fridge',
    name: 'Mini fridge',
    icon: '🧊',
    category: 'furniture',
    section: 'Supermarket',
    price: 35000,
    blurb: 'Cold drinks and stored food.',
    passive: '+10 comfort in your room.',
  },
];

/** Lookup of shop items by id, built from {@link SHOP_ITEMS}. */
export const ITEM_BY_ID: Record<string, ShopItem> = Object.fromEntries(
  SHOP_ITEMS.map((item) => [item.id, item]),
);
