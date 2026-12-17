/** A cat's rarity, which sets the box odds. */
export type Rarity = 'common' | 'rare' | 'legendary';

/** One cat in the cast, its art in `/art/cats/` as `poses/<id>-<pose>.svg`, `loops/<id>.png` and `sheets/<id>.png`. */
interface CastCat {
  /** The lowercase name, as the art files and the server name it. */
  id: string;
  name: string;
  coat: string;
  rarity: Rarity;
  trait: string;
  bio: string;
}

/** The 28 cats, 15 common, 8 rare and 5 legendary, in the cast's order. */
export const CAST: readonly CastCat[] = [
  { id: 'miso', name: 'Miso', coat: 'Calico', rarity: 'common', trait: 'Daisy', bio: 'Naps wherever the sun is.' },
  { id: 'soot', name: 'Soot', coat: 'Black', rarity: 'common', trait: 'Witch hat', bio: 'Knows a few spells. Mostly naps.' },
  { id: 'juniper', name: 'Juniper', coat: 'Siamese', rarity: 'rare', trait: 'Science goggles', bio: 'Runs small experiments on your keyboard.' },
  { id: 'ember', name: 'Ember', coat: 'Tortoiseshell', rarity: 'legendary', trait: 'Crown', bio: 'Rules the cafe. Kindly.' },
  { id: 'biscuit', name: 'Biscuit', coat: 'Ginger tabby', rarity: 'common', trait: 'Chef hat', bio: 'Kneads dough. Also your lap.' },
  { id: 'pepper', name: 'Pepper', coat: 'Gray tabby', rarity: 'common', trait: 'Round glasses', bio: 'Reads over your shoulder.' },
  { id: 'tofu', name: 'Tofu', coat: 'White', rarity: 'common', trait: 'Pink bow', bio: 'Very soft. Very polite.' },
  { id: 'olive', name: 'Olive', coat: 'Tuxedo', rarity: 'common', trait: 'Bow tie', bio: 'Dressed for every occasion.' },
  { id: 'fig', name: 'Fig', coat: 'Brown tabby', rarity: 'rare', trait: 'Beret', bio: 'Paints with their paws.' },
  { id: 'mochi', name: 'Mochi', coat: 'Cream', rarity: 'common', trait: 'Knit beanie', bio: 'Always a little chilly.' },
  { id: 'sesame', name: 'Sesame', coat: 'Gray', rarity: 'common', trait: 'Headphones', bio: 'Types to lo-fi beats.' },
  { id: 'pumpkin', name: 'Pumpkin', coat: 'Ginger and white', rarity: 'common', trait: 'Bandana', bio: 'Brave, mostly.' },
  { id: 'bean', name: 'Bean', coat: 'Black and white', rarity: 'common', trait: 'Bell collar', bio: "You'll hear Bean coming." },
  { id: 'clover', name: 'Clover', coat: 'Gray and white', rarity: 'common', trait: 'Four leaf clover', bio: 'Lucky. Probably.' },
  { id: 'noodle', name: 'Noodle', coat: 'Lynx point', rarity: 'rare', trait: 'Long scarf', bio: 'Goes nowhere without the scarf.' },
  { id: 'waffle', name: 'Waffle', coat: 'Golden', rarity: 'common', trait: 'Party hat', bio: 'Every day is a party.' },
  { id: 'sage', name: 'Sage', coat: 'Russian blue', rarity: 'rare', trait: 'Monocle', bio: 'Has opinions about your form.' },
  { id: 'taro', name: 'Taro', coat: 'Dilute calico', rarity: 'rare', trait: 'Star clip', bio: 'Collects shiny things.' },
  { id: 'marble', name: 'Marble', coat: 'Silver tabby', rarity: 'rare', trait: 'Detective cap', bio: 'Finds your typos first.' },
  { id: 'butter', name: 'Butter', coat: 'Cream tabby', rarity: 'common', trait: 'Sun hat', bio: 'Sunbathes professionally.' },
  { id: 'inky', name: 'Inky', coat: 'Black with socks', rarity: 'common', trait: 'Pencil', bio: 'Takes notes. Loses pencils.' },
  { id: 'comet', name: 'Comet', coat: 'White, odd eyes', rarity: 'legendary', trait: 'Starry hat', bio: 'Fell from somewhere bright.' },
  { id: 'duchess', name: 'Duchess', coat: 'Cream persian', rarity: 'legendary', trait: 'Tiara and pearls', bio: 'Accepts compliments.' },
  { id: 'naru', name: 'Naru', coat: 'Orange tabby', rarity: 'legendary', trait: 'Headband and a shy blush', bio: 'Shy at first. Clingy forever.' },
  { id: 'sasu', name: 'Sasu', coat: 'White and tabby', rarity: 'legendary', trait: 'Headband and a drumstick', bio: 'Loves you. Loves chicken more.' },
  { id: 'pip', name: 'Pip', coat: 'Chocolate', rarity: 'common', trait: 'Sprout', bio: 'New here. Very curious.' },
  { id: 'catnip', name: 'Catnip', coat: 'Fawn tabby', rarity: 'rare', trait: 'A side braid and a bird pin', bio: 'Volunteers for every test.' },
  { id: 'pita', name: 'Pita', coat: 'Golden tabby', rarity: 'rare', trait: 'A warm loaf and a flour smudge', bio: 'Burns the bread on purpose. For you.' },
];

/** The cast by id. */
export const CAST_BY_ID: ReadonlyMap<string, CastCat> = new Map(CAST.map((cat) => [cat.id, cat]));
