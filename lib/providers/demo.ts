import type { LibraryTrack } from "@/lib/top2000/types";
import { ProviderError, type ProviderOverview, type TrackPage } from "./types";

/**
 * A small, realistic sample library so the complete scan and results flow can
 * be explored without connecting a streaming account. The song titles and
 * artists are real; the selection is intentionally mixed to demonstrate
 * exact hits, remasters, collaborations, a version mismatch, overlaps between
 * playlists and songs that are not in the list.
 */
const CATALOG = {
  "bohemian-rhapsody": {
    id: "demo-bohemian-rhapsody",
    title: "Bohemian Rhapsody (2011 Remaster)",
    artist: "Queen",
    album: "A Night at the Opera",
    year: 1975,
  },
  "piano-man": {
    id: "demo-piano-man",
    title: "Piano Man",
    artist: "Billy Joel",
    album: "Piano Man",
    year: 1973,
  },
  "hotel-california": {
    id: "demo-hotel-california",
    title: "Hotel California",
    artist: "Eagles",
    album: "Hotel California",
    year: 1976,
  },
  "fix-you": {
    id: "demo-fix-you",
    title: "Fix You",
    artist: "Coldplay",
    album: "X&Y",
    year: 2005,
  },
  black: {
    id: "demo-black",
    title: "Black",
    artist: "Pearl Jam",
    album: "Ten",
    year: 1991,
  },
  avond: {
    id: "demo-avond",
    title: "Avond",
    artist: "Boudewijn de Groot",
    album: "Voor de overlevenden",
    year: 1997,
  },
  "roller-coaster": {
    id: "demo-roller-coaster",
    title: "Roller Coaster",
    artist: "Danny Vera",
    album: "Pressure Makes Diamonds",
    year: 2019,
  },
  stairway: {
    id: "demo-stairway",
    title: "Stairway to Heaven",
    artist: "Led Zeppelin",
    album: "Led Zeppelin IV",
    year: 1971,
  },
  jolene: {
    id: "demo-jolene",
    title: "Jolene",
    artist: "Dolly Parton",
    album: "Jolene",
    year: 1974,
  },
  "nothing-else-matters": {
    id: "demo-nothing-else-matters",
    title: "Nothing Else Matters",
    artist: "Metallica",
    album: "Metallica",
    year: 1991,
  },
  "purple-rain": {
    id: "demo-purple-rain",
    title: "Purple Rain",
    artist: "Prince & The Revolution",
    album: "Purple Rain",
    year: 1984,
  },
  "the-chain": {
    id: "demo-the-chain",
    title: "The Chain",
    artist: "Fleetwood Mac",
    album: "Rumours",
    year: 1977,
  },
  oceaan: {
    id: "demo-oceaan",
    title: "Oceaan",
    artist: "Racoon",
    album: "Liverpool Rain",
    year: 2012,
  },
  africa: {
    id: "demo-africa",
    title: "Africa",
    artist: "Toto",
    album: "Toto IV",
    year: 1982,
  },
  heroes: {
    id: "demo-heroes",
    title: "Heroes (2017 Remaster)",
    artist: "David Bowie",
    album: "\"Heroes\"",
    year: 1977,
  },
  "smells-like-teen-spirit": {
    id: "demo-smells-like-teen-spirit",
    title: "Smells Like Teen Spirit",
    artist: "Nirvana",
    album: "Nevermind",
    year: 1991,
  },
  "mr-brightside": {
    id: "demo-mr-brightside",
    title: "Mr. Brightside",
    artist: "The Killers",
    album: "Hot Fuss",
    year: 2004,
  },
  "viva-la-vida": {
    id: "demo-viva-la-vida",
    title: "Viva La Vida",
    artist: "Coldplay",
    album: "Viva la Vida or Death and All His Friends",
    year: 2008,
  },
  "het-dorp": {
    id: "demo-het-dorp",
    title: "Het Dorp",
    artist: "Wim Sonneveld",
    album: "Het Dorp",
    year: 1974,
  },
  yellow: {
    id: "demo-yellow",
    title: "Yellow",
    artist: "Coldplay",
    album: "Parachutes",
    year: 2000,
  },
  "dancing-queen": {
    id: "demo-dancing-queen",
    title: "Dancing Queen",
    artist: "ABBA",
    album: "Arrival",
    year: 1976,
  },
  zombie: {
    id: "demo-zombie-cranberries",
    title: "Zombie",
    artist: "The Cranberries",
    album: "No Need to Argue",
    year: 1994,
  },
  shallow: {
    id: "demo-shallow",
    title: "Shallow",
    artist: "Lady Gaga & Bradley Cooper",
    album: "A Star Is Born",
    year: 2018,
  },
  "het-regent-zonnestralen": {
    id: "demo-het-regent-zonnestralen",
    title: "Het Regent Zonnestralen",
    artist: "Acda en De Munnik",
    album: "Naar Huis",
    year: 1998,
  },
  angels: {
    id: "demo-angels",
    title: "Angels",
    artist: "Robbie Williams",
    album: "Life thru a Lens",
    year: 1997,
  },
  wonderwall: {
    id: "demo-wonderwall",
    title: "Wonderwall",
    artist: "Oasis",
    album: "(What's the Story) Morning Glory?",
    year: 1995,
  },
  "door-de-wind": {
    id: "demo-door-de-wind",
    title: "Door De Wind",
    artist: "Miss Montreal",
    album: "Over Zoveel Mensen",
    year: 2020,
  },
  "under-pressure": {
    id: "demo-under-pressure",
    title: "Under Pressure",
    artist: "Queen & David Bowie",
    album: "Hot Space",
    year: 1982,
  },
  "wake-me-up": {
    id: "demo-wake-me-up",
    title: "Wake Me Up",
    artist: "Avicii",
    album: "True",
    year: 2013,
  },
  "another-45-miles": {
    id: "demo-another-45-miles",
    title: "Another 45 Miles",
    artist: "Golden Earring",
    album: "The Continuing Story of Radar Love",
    year: 1992,
  },
  "blinding-lights": {
    id: "demo-blinding-lights",
    title: "Blinding Lights",
    artist: "The Weeknd",
    album: "After Hours",
    year: 2020,
  },
  hallelujah: {
    id: "demo-hallelujah",
    title: "Hallelujah",
    artist: "Jeff Buckley",
    album: "Grace",
    year: 1994,
  },
  "as-it-was": {
    id: "demo-as-it-was",
    title: "As It Was",
    artist: "Harry Styles",
    album: "Harry's House",
    year: 2022,
  },
  "zombie-yungblud": {
    id: "demo-zombie-yungblud",
    title: "Zombie",
    artist: "YUNGBLUD",
    album: "YUNGBLUD",
    year: 2025,
  },
  "beautiful-things": {
    id: "demo-beautiful-things",
    title: "Beautiful Things",
    artist: "Benson Boone",
    album: "Fireworks & Rollerblades",
    year: 2024,
  },
  "mag-het-licht-uit": {
    id: "demo-mag-het-licht-uit",
    title: "Mag Het Licht Uit",
    artist: "De Dijk",
    album: "Wakker In Een Vreemde Wereld",
    year: 1987,
  },
  "dromen-zijn-bedrog": {
    id: "demo-dromen-zijn-bedrog",
    title: "Dromen Zijn Bedrog",
    artist: "Marco Borsato",
    album: "Marco",
    year: 1994,
  },
  "slaap-lekker": {
    id: "demo-slaap-lekker",
    title: "Slaap Lekker (Fantastig Toch)",
    artist: "Diggy Dex & Eva De Roovere",
    album: "Slaap Lekker",
    year: 2009,
  },
  "zij-maakt-het-verschil": {
    id: "demo-zij-maakt-het-verschil",
    title: "Zij Maakt Het Verschil",
    artist: "De Poema's",
    album: "Zij Maakt Het Verschil",
    year: 2001,
  },
  espresso: {
    id: "demo-espresso",
    title: "Espresso",
    artist: "Sabrina Carpenter",
    album: "Short n' Sweet",
    year: 2024,
  },
  flowers: {
    id: "demo-flowers",
    title: "Flowers",
    artist: "Miley Cyrus",
    album: "Endless Summer Vacation",
    year: 2023,
  },
  believer: {
    id: "demo-believer",
    title: "Believer",
    artist: "Imagine Dragons",
    album: "Evolve",
    year: 2017,
  },
  "anti-hero": {
    id: "demo-anti-hero",
    title: "Anti-Hero",
    artist: "Taylor Swift",
    album: "Midnights",
    year: 2022,
  },
  "als-de-morgen-is-gekomen": {
    id: "demo-als-de-morgen-is-gekomen",
    title: "Als De Morgen Is Gekomen",
    artist: "Jan Smit",
    album: "Jan Smit",
    year: 2006,
  },
  "levitating": {
    id: "demo-levitating",
    title: "Levitating",
    artist: "Dua Lipa",
    album: "Future Nostalgia",
    year: 2020,
  },
  "not-like-us": {
    id: "demo-not-like-us",
    title: "Not Like Us",
    artist: "Kendrick Lamar",
    album: "Not Like Us",
    year: 2024,
  },
  "taste": {
    id: "demo-taste",
    title: "Taste",
    artist: "Sabrina Carpenter",
    album: "Short n' Sweet",
    year: 2024,
  },
  "fortnight": {
    id: "demo-fortnight",
    title: "Fortnight",
    artist: "Taylor Swift",
    album: "The Tortured Poets Department",
    year: 2024,
  },
  "zombie-bad-wolves": {
    id: "demo-zombie-bad-wolves",
    title: "Zombie",
    artist: "Bad Wolves",
    album: "Disobey",
    year: 2018,
  },
  "hallelujah-pentatonix": {
    id: "demo-hallelujah-pentatonix",
    title: "Hallelujah",
    artist: "Pentatonix",
    album: "PTX, Vol. IV - Classics",
    year: 2017,
  },
} satisfies Record<string, LibraryTrack>;

type CatalogKey = keyof typeof CATALOG;

const LIKED_IDS: CatalogKey[] = [
  "bohemian-rhapsody",
  "fix-you",
  "avond",
  "jolene",
  "heroes",
  "stairway",
  "the-chain",
  "oceaan",
  "mr-brightside",
  "smells-like-teen-spirit",
  "zombie",
  "under-pressure",
  "wake-me-up",
  "hallelujah",
  "as-it-was",
  "blinding-lights",
  "espresso",
  "levitating",
  "not-like-us",
  "taste",
  "zombie-bad-wolves",
  "hallelujah-pentatonix",
];

const PLAYLISTS: Array<{ id: string; name: string; keys: CatalogKey[] }> = [
  {
    id: "demo-roadtrip",
    name: "Roadtrip",
    keys: [
      "bohemian-rhapsody",
      "hotel-california",
      "piano-man",
      "africa",
      "the-chain",
      "mr-brightside",
      "smells-like-teen-spirit",
      "wonderwall",
      "yellow",
      "angels",
      "viva-la-vida",
      "nothing-else-matters",
      "as-it-was",
      "blinding-lights",
      "levitating",
      "fortnight",
    ],
  },
  {
    id: "demo-dutch",
    name: "Dutch classics",
    keys: [
      "avond",
      "roller-coaster",
      "oceaan",
      "door-de-wind",
      "het-dorp",
      "slaap-lekker",
      "another-45-miles",
      "dromen-zijn-bedrog",
      "het-regent-zonnestralen",
      "zij-maakt-het-verschil",
      "mag-het-licht-uit",
      "als-de-morgen-is-gekomen",
    ],
  },
  {
    id: "demo-guilty",
    name: "Guilty pleasures",
    keys: [
      "dancing-queen",
      "purple-rain",
      "fix-you",
      "jolene",
      "wake-me-up",
      "under-pressure",
      "zombie",
      "zombie-yungblud",
      "hallelujah",
      "espresso",
      "flowers",
      "beautiful-things",
      "anti-hero",
      "believer",
      "shallow",
    ],
  },
];

const PAGE_SIZE = 25;

function toTracks(keys: CatalogKey[]): LibraryTrack[] {
  return keys.map((key) => ({ ...CATALOG[key] }));
}

function paginate(tracks: LibraryTrack[], offset: number): TrackPage {
  const safeOffset = Math.max(0, offset);
  const page = tracks.slice(safeOffset, safeOffset + PAGE_SIZE);
  const nextOffset = safeOffset + PAGE_SIZE < tracks.length ? safeOffset + PAGE_SIZE : null;
  return { tracks: page, nextOffset, total: tracks.length, processed: page.length };
}

export function getDemoOverview(): ProviderOverview {
  return {
    provider: "demo",
    accountName: "Demo listener",
    likedCount: LIKED_IDS.length,
    playlists: PLAYLISTS.map((playlist) => ({
      id: playlist.id,
      name: playlist.name,
      trackCount: playlist.keys.length,
    })),
  };
}

export function getDemoLikedPage(offset: number): TrackPage {
  return paginate(toTracks(LIKED_IDS), offset);
}

export function getDemoPlaylistPage(playlistId: string, offset: number): TrackPage {
  const playlist = PLAYLISTS.find((item) => item.id === playlistId);
  if (!playlist) throw new ProviderError("not_found", "This demo playlist does not exist.");
  return paginate(toTracks(playlist.keys), offset);
}
