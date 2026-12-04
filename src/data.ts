import { FFAccount } from './types';

// Let's import generated images to verify they load correctly or use their exact paths.
// Since Vite allows importing image assets, we can use their path values.
// @ts-ignore
import bannerImg from './assets/images/ff_home_hero_banner_1780503741542.png';
// @ts-ignore
import grandmasterImg from './assets/images/ff_grandmaster_avatar_1780503760567.png';
// @ts-ignore
import weaponImg from './assets/images/ff_evo_gun_showcase_1780503778746.png';

export const ASSETS = {
  heroBanner: bannerImg,
  grandmasterBadge: grandmasterImg,
  weaponShowcase: weaponImg,
};

export const INITIAL_ACCOUNTS: FFAccount[] = [
  {
    id: "FF-7391D",
    title: "GRANDMASTER MAX DRACO ACCOUNT | SEASON 2 ELITE PASS",
    level: 76,
    likes: 28430,
    price: 48000,
    region: "Colombo",
    rank: "Grandmaster",
    characters: ["Alok", "Chrono", "Tatsuya", "Wukong", "Homer", "Kelly", "Moco"],
    evoGuns: [
      "AK-47 Blue Flame Draco (Lvl 7)",
      "MP40 Cobra (Lvl 7)",
      "Scar Megalodon Alpha (Lvl 5)",
      "M1014 Green Flame Draco (Lvl 4)"
    ],
    rareBundles: ["Red Criminal Bundle", "Season 2 Elite Pass", "Angelic Pants", "Cobra Bundle"],
    description: "Ultimate maxed-out competitive account. Grandmaster division badge secured. Level 7 Draco AK and MP40 Cobra with full exclusive reload emojis. Safe account linking and fast middleman verified delivery via Sri Lanka bank transfer or EzCash.",
    descriptionSi: "උපරිම ගුණාත්මක තරඟකාරී ගිණුමකි. Grandmaster බැජ් එක සමගිනි. ලෙවල් 7 Draco AK සහ MP40 Cobra උපරිම මට්ටමේ පවතී. ඉතා සුරක්ෂිතව සහ කඩිනමින් Admin මැදහත්කම (Escrow) හරහා ලබාගත හැක.",
    contactNo: "0768303937",
    sellerName: "Kasun Malinda",
    paymentMethods: ["EzCash", "Bank Transfer"],
    images: ["https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=600"],
    verified: true,
    featured: true,
    postedDate: "2026-06-03"
  },
  {
    id: "FF-1052X",
    title: "HEROIC EVO COLLECTOR SPECIAL | ACTIVE ID SINCE 2021",
    level: 68,
    likes: 12500,
    price: 22500,
    region: "Gampaha",
    rank: "Heroic",
    characters: ["Alok", "Chrono", "K", "Dimitri", "A124", "Jota"],
    evoGuns: [
      "MP40 Cobra (Lvl 5)",
      "Scar Megalodon Alpha (Lvl 4)"
    ],
    rareBundles: ["Cobra Bundle", "Street Boy Bundle", "Angelic Pants"],
    description: "Very clean personal account, level 68 with multiple classic season items. Rare weapon attachments and elite pass vehicles included. Negotiable price, contact admin immediately.",
    descriptionSi: "ඉතා පිරිසිදු පුද්ගලික ගිණුමකි, මට්ටම 68. MP40 Cobra (ලෙවල් 5) සහ Scar Megalodon (ලෙවල් 4) ඇත. මිල ගණන් සාකච්ඡා කරගත හැක.",
    contactNo: "0771234567",
    sellerName: "Tharindu Perera",
    paymentMethods: ["Bank Transfer", "EzCash"],
    images: ["https://images.unsplash.com/photo-1560253023-3ec5d502959f?auto=format&fit=crop&q=80&w=600"],
    verified: true,
    featured: false,
    postedDate: "2026-06-04"
  },
  {
    id: "FF-88439",
    title: "BUDGET GREEN CRIMINAL TIER ACCOUNT",
    level: 59,
    likes: 4200,
    price: 9500,
    region: "Kandy",
    rank: "Diamond",
    characters: ["Alok", "Wukong", "Chrono", "Maxim"],
    evoGuns: [
      "AK-47 Blue Flame Draco (Lvl 2)"
    ],
    rareBundles: ["Green Criminal Bundle", "Bunny Bundle"],
    description: "Great starting or intermediate player account featuring the ultra-rare Green Criminal bundle. Low price, ideal for people who want a decent showcase account without spending too much.",
    descriptionSi: "අඩු මිලකට ලබාගත හැකි විශිෂ්ඨ ගිණුමකි. මෙහි Green Criminal බණ්ඩලය සහ Draco AK පවතී. ආරම්භක ක්‍රීඩකයෙකුට කදිමයි.",
    contactNo: "0719876543",
    sellerName: "Janith Silva",
    paymentMethods: ["Bank Transfer"],
    images: ["https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&q=80&w=600"],
    verified: false,
    featured: false,
    postedDate: "2026-06-04"
  }
];

export const POPULAR_GUN_SKINS = [
  'AK-47 Blue Flame Draco',
  'MP40 Cobra',
  'Scar Megalodon Alpha',
  'M1014 Green Flame Draco',
  'M1887 Rapper Underworld',
  'XM8 Destiny Guardian',
  'UMP Booyah Day',
  'FAMOS Demonic Grin'
];

export const POPULAR_BUNDLES = [
  'Red Criminal Bundle',
  'Green Criminal Bundle',
  'Angelic Pants',
  'Hip Hop Bundle',
  'Season 2 Elite Pass',
  'Cobra Bundle',
  'Bunny Bundle',
  'Street Boy Bundle'
];

export const SL_REGIONS = [
  'All of Sri Lanka',
  'Colombo',
  'Gampaha',
  'Kalutara',
  'Kandy',
  'Galle',
  'Matara',
  'Kurunegala',
  'Anuradhapura',
  'Ratnapura',
  'Jaffna'
];
