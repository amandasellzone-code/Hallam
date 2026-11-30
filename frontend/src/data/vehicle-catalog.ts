import { accountLocalStorage } from '@/services/account-context';
import { resolveMediaUrl } from '@/services/media-url';
﻿import type { TradeOpportunity } from '@/types';
import { calculateVehicleOrderProfit, getStoredVehicleVipRules } from './vehicle-program';
import { GENERATED_VERIFIED_VEHICLES } from './verified-vehicle-expansion.generated';

type VerifiedVehicle = {
  id: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  category: string;
  country: string;
  basePrice: number;
  vipRequired: number;
  image: string;
  sourceUrl: string;
  sourceLabel: string;
  dealership?: string;
};

export type GeneratedVehicleRecord = VerifiedVehicle;

const DISPLAY_LIQUIDITY_LOTS = 250_000;
const VERIFIED_LOTS_PER_MODEL = 1;
const ADMIN_VEHICLES_KEY = 'mf_admin_vehicle_catalog';
const DASHBOARD_VEHICLES_KEY = 'mf_dashboard_vehicle_ids';
const HIDDEN_VEHICLE_IDS_KEY = 'mf_hidden_vehicle_ids';
const SEQUENCE_VERSIONS_KEY = 'mf_vehicle_sequence_versions';
const DISALLOWED_VEHICLE_CATEGORIES = new Set([
  'bus',
  'commercial vehicle',
  'minibus',
  'motorcycle',
  'pickup',
  'quadricycle',
  'scooter',
  'truck',
  'van',
]);
const DISALLOWED_VEHICLE_TERMS = [
  /\bambulance\b/i,
  /\btaxi\b/i,
  /\bpolice\b/i,
  /\bdelivery\b/i,
  /\bbus\b/i,
  /\bminibus\b/i,
  /\bcoach\b/i,
  /\btruck\b/i,
  /\bpickup\b/i,
  /\bvan\b/i,
  /\bsemi\b/i,
  /\btrike\b/i,
  /\bmotorcycle\b/i,
  /\bscooter\b/i,
  /\bquadricycle\b/i,
  /\brobotaxi\b/i,
  /\bmilitary\b/i,
  /\bministry\b/i,
  /\bcommercial\b/i,
  /\btransport\b/i,
  /\butility\b/i,
  /\bute\b/i,
];
const REJECTED_NON_CAR_VEHICLE_IDS = new Set([
  'agrale-9200-2024',
  'agrale-marrua-2024',
  'any-sedan-2025',
  'any-suv-2025',
  'alpine-a290-2024',
  'any-aero-2024',
  'any-e-2024',
  'any-gt-2026',
  'any-roadster-2024',
  'aro-10-2024',
  'aro-sport-2024',
  'bac-mono-e-2026',
  'bac-mono-r-2025',
  'bac-mono-v-2025',
  'bmw-ix-2024',
  'bajaj-chetak-2024',
  'bajaj-dominar-2024',
  'bajaj-trike-2024',
  'birkin-tourer-2023',
  'bmc-fatih-2024',
  'bmc-neocity-2024',
  'bmc-otobus-2024',
  'bmc-procity-2024',
  'bmc-tugra-2024',
  'bugatti-mistral-2024',
  'bugatti-tourbillon-2026',
  'campagna-e-2025',
  'caterham-170-2024',
  'citroen-c5x-2024',
  'ceer-luxury-2027',
  'chery-tiggo8-2024',
  'devel-d1-2024',
  'devel-d-2024',
  'devel-e-2025',
  'devel-sixteen-2025',
  'devel-sixty-2024',
  'doking-mv10-2024',
  'doking-mv4-2023',
  'doking-mv-10-2024',
  'doking-mv-4-2023',
  'dr-3-2024',
  'dr-5-2024',
  'dr-6-2024',
  'dr-30-2024',
  'dr-50-2024',
  'dr-60-2024',
  'ds-9-2024',
  'elnasr-128-2024',
  'esemka-bima-2024',
  'esemka-e-bima-2025',
  'fiat-600-2024',
  'fiat-tipo-2024',
  'fiat-topolino-2024',
  'force-delivery-2024',
  'force-gurkha-2024',
  'gaia-phoebe-2025',
  'gaia-rhea-2025',
  'gaia-tethys-2026',
  'gaia-theia-2026',
  'geely-geometry-2024',
  'gillet-e-2025',
  'gmc-acadia-2024',
  'gmc-canyon-2024',
  'gta-spano-2024',
  'haval-bigdog-2024',
  'hiphi-y-2024',
  'hongqi-l5-2024',
  'hydre-ev-2024',
  'hydre-suv-2025',
  'hummer-ev-suv-2024',
  'imperia-gt-2026',
  'imperia-grand-2024',
  'imperia-racing-2023',
  'inferno-gt-2024',
  'inferno-sport-2023',
  'infiniti-q50-2024',
  'infiniti-q60-2023',
  'isuzu-fseries-2023',
  'isuzu-giga-2024',
  'karsan-atak-2024',
  'karsan-autonomous-2025',
  'karsan-eata-2024',
  'karsan-e-ata-2024',
  'karsan-jest-2024',
  'jeep-recon-2025',
  'kraz-e-truck-2025',
  'kraz-fiona-2024',
  'kraz-h12-2024',
  'kraz-k12-2024',
  'leapmotor-t03-2024',
  'leopard-offroad-2025',
  'leopard-van-2024',
  'lexus-lc-2024',
  'lexus-ls-2024',
  'lexus-is-2024',
  'li-mega-2024',
  'lotus-eletre-2024',
  'maxus-deliver9-2024',
  'maruti-grandvitara-2024',
  'maruti-swift-2024',
  'mkb-road-2024',
  'mobius-iii-2024',
  'mobius-truck-2024',
  'moss-classic-2024',
  'moss-m5-2024',
  'moss-cars-2024',
  'moss-track-2024',
  'neta-l-2024',
  'neta-s-2024',
  'nevs-9-3-2024',
  'nevs-pons-2024',
  'nord-arya-2024',
  'nord-bus-2025',
  'nord-max-2024',
  'nord-tusk-2024',
  'ola-s1pro-2024',
  'ora-05-2024',
  'otocar-ekent-2024',
  'otocar-kent-2024',
  'otocar-navigo-2024',
  'otocar-sultan-2024',
  'otocar-terra-2024',
  'perodua-aruz-2024',
  'perana-classic-2024',
  'piecha-audi-2023',
  'pininfarina-b95-2024',
  'polestar-5-2025',
  'praga-monza-2025',
  'proto-ev-2025',
  'proto-ps-2023',
  'ram-1500-2024',
  'dodge-ram1500-2024',
  'ree-p7-2024',
  'rinspeed-micro-2024',
  'rinspeed-oasis-2024',
  'rinspeed-squba-2024',
  'ruf-btr2-2022',
  'selo-a1-2024',
  'selo-a2-2025',
  'selo-b1-2024',
  'selo-p1-2024',
  'selo-s1-2025',
  'selo-bus-2024',
  'selo-pickup-2024',
  'selo-sedan-2025',
  'selo-suv-2024',
  'selo-suv2-2025',
  'seat-tarraco-2023',
  'siam-bus-2024',
  'siam-truck-2025',
  'tesla-semi-2024',
  'suzuki-across-2024',
  'suzuki-jimny-2024',
  'thaco-bus-2024',
  'thaco-ebus-2025',
  'thaco-e-bus-2025',
  'tiger-mini-2024',
  'tiger-star-2024',
  'tiger-van-2025',
  'toroidion-concept-2023',
  'tramontana-a-2025',
  'tramontana-gt-2024',
  'tramontana-r-2024',
  'tramontana-s-2022',
  'troller-e-2025',
  'uaz-profi-2024',
  'uaz-e-patriot-2025',
  'venturi-america-2022',
  'venturi-antarctica-2024',
  'venturi-buckeye-2023',
  'venturi-electric-2022',
  'wiesmann-gt-2024',
  'wiesmann-spyder-2024',
  'wmotors-lykan-2024',
  'aixam-coupe-2024',
  'aito-s7-2024',
  'arrinera-hussarya-2024',
  'chrysler-pacifica-h-2024',
  'hurtan-grand-albaycin-2024',
  'innoson-keke-2024',
  'innoson-otuku-2024',
  'innoson-umunnachi-2024',
  'kaipan-57-2022',
  'laraki-epitome-2024',
  'laraki-fulgura-2023',
  'lucid-sapphire-2024',
  'oullim-spirra-ex-2024',
  'proto-spirra-2022',
  'renault-5-ev-2025',
  'rimac-nevera-r-2024',
  'toyota-supra-mk5-2025',
]);

export const VEHICLE_SEQUENCE_TARGETS: Record<number, { sequenceSize: number; targetProfitRate: number }> = {
  0: { sequenceSize: 10, targetProfitRate: 0.004 },
  1: { sequenceSize: 15, targetProfitRate: 0.005 },
  2: { sequenceSize: 20, targetProfitRate: 0.006 },
  3: { sequenceSize: 25, targetProfitRate: 0.008 },
  4: { sequenceSize: 35, targetProfitRate: 0.01 },
};

export const VERIFIED_VEHICLES: VerifiedVehicle[] = [
  {
    id: 'rolls-royce-cullinan-2024',
    year: 2024,
    make: 'Rolls-Royce',
    model: 'Cullinan',
    trim: 'Black Badge',
    category: 'Ultra Luxury SUV',
    country: 'United Kingdom',
    basePrice: 410_000,
    vipRequired: 4,
    image: '/images/cars/rolls-royce-cullinan.jpg',
    sourceUrl: 'https://www.rolls-roycemotorcars.com/en_US/showroom/cullinan.html',
    sourceLabel: 'Rolls-Royce official model page',
  },
  {
    id: 'porsche-911-gt3-2024',
    year: 2024,
    make: 'Porsche',
    model: '911',
    trim: 'GT3',
    category: 'Performance Sports Car',
    country: 'Germany',
    basePrice: 184_550,
    vipRequired: 0,
    image: '/images/cars/porsche-911-gt3.jpg',
    sourceUrl: 'https://www.porsche.com/usa/models/911/911-gt3-models/911-gt3/',
    sourceLabel: 'Porsche official model page',
  },
  {
    id: 'porsche-panamera-gts-2026',
    year: 2026,
    make: 'Porsche',
    model: 'Panamera',
    trim: 'GTS',
    category: 'Luxury Performance Sedan',
    country: 'Germany',
    basePrice: 160_000,
    vipRequired: 2,
    image: '/images/cars/porsche-panamera-gts-2026.jpg',
    sourceUrl: 'https://www.porsche.com/international/models/panamera/',
    sourceLabel: 'Porsche official Panamera page',
  },
  {
    id: 'mercedes-amg-g63-2025',
    year: 2025,
    make: 'Mercedes-AMG',
    model: 'G-Class',
    trim: 'G 63',
    category: 'Luxury Performance SUV',
    country: 'Germany',
    basePrice: 186_100,
    vipRequired: 1,
    image: '/images/cars/mercedes-g63.jpg',
    sourceUrl: 'https://www.mbusa.com/en/vehicles/class/g-class/suv',
    sourceLabel: 'Mercedes-Benz official model page',
  },
  {
    id: 'bmw-i7-2026',
    year: 2026,
    make: 'BMW',
    model: 'i7',
    trim: 'xDrive60',
    category: 'Electric Luxury Sedan',
    country: 'Germany',
    basePrice: 110_000,
    vipRequired: 2,
    image: '/images/cars/bmw-i7-2026.jpg',
    sourceUrl: 'https://www.bmw.com/en/models/bmw-i7.html',
    sourceLabel: 'BMW official i7 page',
  },
  {
    id: 'suzuki-jimny-landcruiser-2024',
    year: 2024,
    make: 'Suzuki',
    model: 'Jimny',
    trim: 'Land Cruiser Style Package',
    category: 'Compact SUV',
    country: 'Japan',
    basePrice: 32_000,
    vipRequired: 0,
    image: '/images/cars/suzuki-jimny-landcruiser-2024.jpg',
    sourceUrl: 'https://www.globalsuzuki.com/automobile/',
    sourceLabel: 'Suzuki official automobile page',
  },
  {
    id: 'lamborghini-urus-2024',
    year: 2024,
    make: 'Lamborghini',
    model: 'Urus',
    trim: 'Performante',
    category: 'Super SUV',
    country: 'Italy',
    basePrice: 270_000,
    vipRequired: 3,
    image: '/images/cars/lamborghini-urus.jpg',
    sourceUrl: 'https://www.lamborghini.com/en-en/models/urus',
    sourceLabel: 'Lamborghini official model page',
  },
  {
    id: 'ferrari-sf90-stradale-2024',
    year: 2024,
    make: 'Ferrari',
    model: 'SF90 Stradale',
    trim: 'Assetto Fiorano',
    category: 'Plug-in Hybrid Supercar',
    country: 'Italy',
    basePrice: 524_815,
    vipRequired: 4,
    image: '/images/cars/ferrari-sf90.jpg',
    sourceUrl: 'https://www.ferrari.com/en-US/auto/sf90-stradale',
    sourceLabel: 'Ferrari official model page',
  },
  {
    id: 'bentley-continental-gt-2025',
    year: 2025,
    make: 'Bentley',
    model: 'Continental GT',
    trim: 'Speed',
    category: 'Ultra Luxury Grand Tourer',
    country: 'United Kingdom',
    basePrice: 302_100,
    vipRequired: 4,
    image: '/images/cars/bentley-continental.jpg',
    sourceUrl: 'https://www.bentleymotors.com/en/models/continental-gt.html',
    sourceLabel: 'Bentley official model page',
  },
  {
    id: 'toyota-camry-hybrid-2025',
    year: 2025,
    make: 'Toyota',
    model: 'Camry',
    trim: 'Hybrid XSE',
    category: 'Hybrid Sedan',
    country: 'Japan',
    basePrice: 36_125,
    vipRequired: 0,
    image: '/images/cars/porsche-911-gt3.jpg',
    sourceUrl: 'https://www.toyota.com/camry/',
    sourceLabel: 'Toyota official model page',
  },
  {
    id: 'honda-crv-hybrid-2025',
    year: 2025,
    make: 'Honda',
    model: 'CR-V',
    trim: 'Sport Touring Hybrid',
    category: 'Hybrid SUV',
    country: 'Japan',
    basePrice: 41_100,
    vipRequired: 0,
    image: '/images/cars/mercedes-g63.jpg',
    sourceUrl: 'https://automobiles.honda.com/cr-v',
    sourceLabel: 'Honda official model page',
  },
  {
    id: 'hyundai-ioniq-5-2025',
    year: 2025,
    make: 'Hyundai',
    model: 'IONIQ 5',
    trim: 'Limited AWD',
    category: 'Electric SUV',
    country: 'South Korea',
    basePrice: 58_100,
    vipRequired: 0,
    image: '/images/cars/lamborghini-urus.jpg',
    sourceUrl: 'https://www.hyundaiusa.com/us/en/vehicles/ioniq-5',
    sourceLabel: 'Hyundai official model page',
  },
  {
    id: 'byd-seal-2025',
    year: 2025,
    make: 'BYD',
    model: 'Seal',
    trim: 'Excellence AWD',
    category: 'Electric Sedan',
    country: 'China',
    basePrice: 52_000,
    vipRequired: 0,
    image: '/images/cars/ferrari-sf90.jpg',
    sourceUrl: 'https://www.byd.com/eu/car/seal',
    sourceLabel: 'BYD official model page',
  },
  {
    id: 'tesla-model-y-2025',
    year: 2025,
    make: 'Tesla',
    model: 'Model Y',
    trim: 'Long Range AWD',
    category: 'Electric SUV',
    country: 'United States',
    basePrice: 47_990,
    vipRequired: 0,
    image: '/images/cars/bentley-continental.jpg',
    sourceUrl: 'https://www.tesla.com/modely',
    sourceLabel: 'Tesla official model page',
  },
  {
    id: 'ceer-sports-2027',
    year: 2027,
    make: 'Ceer',
    model: 'Sports',
    trim: 'EV 600HP',
    category: 'Electric Sports Car',
    country: 'Saudi Arabia',
    basePrice: 75_000,
    vipRequired: 0,
    image: '/images/cars/ceer-sports-2027.jpg',
    sourceUrl: 'https://ceermotors.com/about-us/',
    sourceLabel: 'Ceer official brand page',
  },
  {
    id: 'ceer-luxury-2027',
    year: 2027,
    make: 'Ceer',
    model: 'Luxury',
    trim: 'EV 500HP',
    category: 'Electric Luxury Car',
    country: 'Saudi Arabia',
    basePrice: 85_000,
    vipRequired: 0,
    image: '/images/cars/ceer-luxury-2027.jpg',
    sourceUrl: 'https://ceermotors.com/about-us/',
    sourceLabel: 'Ceer official brand page',
  },
  {
    id: 'honda-prelude-2026',
    year: 2026,
    make: 'Honda',
    model: 'Prelude',
    trim: 'Hybrid Sport',
    category: 'Hybrid Coupe',
    country: 'Japan',
    basePrice: 36_000,
    vipRequired: 0,
    image: '/images/cars/honda-prelude-2026.jpg',
    sourceUrl: 'https://automobiles.honda.com/honda-automobiles/home/prelude',
    sourceLabel: 'Honda official Prelude page',
  },
  {
    id: 'rivian-r2-2026',
    year: 2026,
    make: 'Rivian',
    model: 'R2',
    trim: 'Launch Edition AWD',
    category: 'Electric Adventure SUV',
    country: 'United States',
    basePrice: 47_000,
    vipRequired: 0,
    image: '/images/cars/rivian-r2-2026.png',
    sourceUrl: 'https://rivian.com/r2',
    sourceLabel: 'Rivian official R2 page',
  },
  {
    id: 'rivian-r3-2026',
    year: 2026,
    make: 'Rivian',
    model: 'R3',
    trim: 'X AWD Performance',
    category: 'Electric Performance Crossover',
    country: 'United States',
    basePrice: 38_000,
    vipRequired: 0,
    image: '/images/cars/rivian-r3-2026.jpg',
    sourceUrl: 'https://rivian.com/r3',
    sourceLabel: 'Rivian official R3 page',
  },
  {
    id: 'alpine-a310-2026',
    year: 2026,
    make: 'Alpine',
    model: 'A310',
    trim: 'E-TENSE Electric',
    category: 'Electric Sport Fastback',
    country: 'France',
    basePrice: 95_000,
    vipRequired: 2,
    image: '/images/cars/alpine-a310-2026.jpg',
    sourceUrl: 'https://www.alpinecars.com/',
    sourceLabel: 'Alpine official brand page',
  },
  {
    id: 'bmw-x5-2025',
    year: 2025,
    make: 'BMW',
    model: 'X5',
    trim: 'xDrive40i',
    category: 'Luxury SUV',
    country: 'Germany',
    basePrice: 67_500,
    vipRequired: 1,
    image: '/images/cars/rolls-royce-cullinan.jpg',
    sourceUrl: 'https://www.bmwusa.com/vehicles/x-models/x5/sports-activity-vehicle/overview.html',
    sourceLabel: 'BMW official model page',
  },
  {
    id: 'audi-q8-etron-2025',
    year: 2025,
    make: 'Audi',
    model: 'Q8 e-tron',
    trim: 'Prestige',
    category: 'Electric Luxury SUV',
    country: 'Germany',
    basePrice: 79_800,
    vipRequired: 1,
    image: '/images/cars/porsche-911-gt3.jpg',
    sourceUrl: 'https://www.audiusa.com/us/web/en/models/q8/q8-e-tron/2025/overview.html',
    sourceLabel: 'Audi official model page',
  },
  {
    id: 'lexus-rx-500h-2025',
    year: 2025,
    make: 'Lexus',
    model: 'RX',
    trim: '500h F SPORT Performance',
    category: 'Performance Hybrid SUV',
    country: 'Japan',
    basePrice: 65_450,
    vipRequired: 1,
    image: '/images/cars/mercedes-g63.jpg',
    sourceUrl: 'https://www.lexus.com/models/RX',
    sourceLabel: 'Lexus official model page',
  },
  {
    id: 'genesis-gv80-2025',
    year: 2025,
    make: 'Genesis',
    model: 'GV80',
    trim: '3.5T Prestige',
    category: 'Luxury SUV',
    country: 'South Korea',
    basePrice: 79_300,
    vipRequired: 1,
    image: '/images/cars/lamborghini-urus.jpg',
    sourceUrl: 'https://www.genesis.com/us/en/gv80',
    sourceLabel: 'Genesis official model page',
  },
  {
    id: 'nio-et7-2025',
    year: 2025,
    make: 'NIO',
    model: 'ET7',
    trim: 'Executive',
    category: 'Electric Executive Sedan',
    country: 'China',
    basePrice: 72_000,
    vipRequired: 1,
    image: '/images/cars/ferrari-sf90.jpg',
    sourceUrl: 'https://www.nio.com/et7',
    sourceLabel: 'NIO official model page',
  },
  {
    id: 'range-rover-sport-2025',
    year: 2025,
    make: 'Land Rover',
    model: 'Range Rover Sport',
    trim: 'Autobiography',
    category: 'Luxury SUV',
    country: 'United Kingdom',
    basePrice: 118_700,
    vipRequired: 2,
    image: '/images/cars/bentley-continental.jpg',
    sourceUrl: 'https://www.landroverusa.com/range-rover/range-rover-sport/index.html',
    sourceLabel: 'Land Rover official model page',
  },
  {
    id: 'mercedes-eqs-suv-2025',
    year: 2025,
    make: 'Mercedes-Benz',
    model: 'EQS SUV',
    trim: '580 4MATIC',
    category: 'Electric Luxury SUV',
    country: 'Germany',
    basePrice: 127_350,
    vipRequired: 2,
    image: '/images/cars/mercedes-g63.jpg',
    sourceUrl: 'https://www.mbusa.com/en/vehicles/class/eqs/suv',
    sourceLabel: 'Mercedes-Benz official model page',
  },
  {
    id: 'lucid-air-2025',
    year: 2025,
    make: 'Lucid',
    model: 'Air',
    trim: 'Grand Touring',
    category: 'Electric Luxury Sedan',
    country: 'United States',
    basePrice: 110_900,
    vipRequired: 2,
    image: '/images/cars/porsche-911-gt3.jpg',
    sourceUrl: 'https://lucidmotors.com/air',
    sourceLabel: 'Lucid official model page',
  },
  {
    id: 'zeekr-001-2025',
    year: 2025,
    make: 'ZEEKR',
    model: '001',
    trim: 'FR',
    category: 'Electric Performance Shooting Brake',
    country: 'China',
    basePrice: 105_000,
    vipRequired: 2,
    image: '/images/cars/ferrari-sf90.jpg',
    sourceUrl: 'https://www.zeekr.eu/models/001',
    sourceLabel: 'ZEEKR official model page',
  },
  {
    id: 'mclaren-artura-2025',
    year: 2025,
    make: 'McLaren',
    model: 'Artura',
    trim: 'Spider',
    category: 'Hybrid Supercar',
    country: 'United Kingdom',
    basePrice: 273_800,
    vipRequired: 3,
    image: '/images/cars/ferrari-sf90.jpg',
    sourceUrl: 'https://cars.mclaren.com/us-en/artura',
    sourceLabel: 'McLaren official model page',
  },
  {
    id: 'aston-martin-db12-2025',
    year: 2025,
    make: 'Aston Martin',
    model: 'DB12',
    trim: 'Coupe',
    category: 'Luxury Grand Tourer',
    country: 'United Kingdom',
    basePrice: 248_086,
    vipRequired: 3,
    image: '/images/cars/bentley-continental.jpg',
    sourceUrl: 'https://www.astonmartin.com/en-us/models/db12',
    sourceLabel: 'Aston Martin official model page',
  },
  {
    id: 'maserati-mc20-2025',
    year: 2025,
    make: 'Maserati',
    model: 'MC20',
    trim: 'Cielo',
    category: 'Super Sports Car',
    country: 'Italy',
    basePrice: 276_995,
    vipRequired: 3,
    image: '/images/cars/lamborghini-urus.jpg',
    sourceUrl: 'https://www.maserati.com/us/en/models/mc20',
    sourceLabel: 'Maserati official model page',
  },
  {
    id: 'rimac-nevera-2025',
    year: 2025,
    make: 'Rimac',
    model: 'Nevera',
    trim: 'Time Attack',
    category: 'Electric Hypercar',
    country: 'Croatia',
    basePrice: 2_200_000,
    vipRequired: 4,
    image: '/images/cars/ferrari-sf90.jpg',
    sourceUrl: 'https://www.rimac-automobili.com/nevera/',
    sourceLabel: 'Rimac official model page',
  },
  {
    id: 'bugatti-tourbillon-2026',
    year: 2026,
    make: 'Bugatti',
    model: 'Tourbillon',
    trim: 'Coupe',
    category: 'Hybrid Hypercar',
    country: 'France',
    basePrice: 4_000_000,
    vipRequired: 4,
    image: '/images/cars/porsche-911-gt3.jpg',
    sourceUrl: 'https://www.bugatti.com/the-bugatti-models/tourbillon/',
    sourceLabel: 'Bugatti official model page',
  },
];

export type AdminVehicleRecord = {
  id: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  category: string;
  country: string;
  basePrice: number;
  vipRequired: number;
  image: string;
  sourceUrl: string;
  sourceLabel?: string;
  dealership?: string;
};

export function getVehicleCatalog(): TradeOpportunity[] {
  return buildVehicleCatalog();
}

export function getVehicleOrdersForVip(vipLevel: number): TradeOpportunity[] {
  const eligible = getVehicleCatalog().filter((vehicle) => vehicle.demand.vipRequired <= vipLevel);
  return eligible.length > 0 ? eligible : getVehicleCatalog();
}

export function getVehicleOrderSequence(userKey: string, vipLevel: number, balance: number, projectedPrices: { sequencePosition: number; orderPrice: number }[] = []): TradeOpportunity[] {
  const storedRule = getStoredVehicleVipRules().find(rule => rule.level === vipLevel);
  const target = VEHICLE_SEQUENCE_TARGETS[vipLevel] || VEHICLE_SEQUENCE_TARGETS[0];
  const rule = {
    sequenceSize: storedRule?.sequenceSize || target.sequenceSize,
    targetProfitRate: storedRule?.grossProfitRate || target.targetProfitRate,
    balanceUsageMin: storedRule?.balanceUsageMin ?? 0.60,
    balanceUsageMax: storedRule?.balanceUsageMax ?? 0.95,
  };
  const pool = getVehicleOrdersForVip(vipLevel);
  const sequenceVersion = getVehicleSequenceVersion(userKey);
  const seed = hashString(`${userKey || 'guest'}-${vipLevel}-${sequenceVersion}-${new Date().toISOString().slice(0, 10)}`);
  const prices = buildAffordableSequenceLotPrices(rule.sequenceSize, Number(balance) || 0, vipLevel, rule.balanceUsageMin, rule.balanceUsageMax, seed);
  const uniqueModelPool = getUniqueModelPool(pool);
  const sourcePool = uniqueModelPool.length >= rule.sequenceSize ? uniqueModelPool : pool;
  const shuffledPool = deterministicShuffle(sourcePool, seed);

  return Array.from({ length: rule.sequenceSize }, (_, index) => {
    const base = shuffledPool[index % shuffledPool.length] || sourcePool[index % sourcePool.length];
    const projectedPrice = projectedPrices.find(position => position.sequencePosition === index + 1)?.orderPrice;
    return cloneVehicleForSequence(base, index + 1, projectedPrice ?? prices[index], rule.targetProfitRate);
  });
}

export function getVehicleSequenceVersion(userKey: string): number {
  if (typeof localStorage === 'undefined') return 0;
  const key = normalizeSequenceUserKey(userKey);
  try {
    const parsed = JSON.parse(accountLocalStorage.getItem(SEQUENCE_VERSIONS_KEY) || '{}');
    return Math.max(0, Number(parsed?.[key]) || 0);
  } catch {
    return 0;
  }
}

export function bumpVehicleSequenceVersion(userKey: string): number {
  if (typeof localStorage === 'undefined') return 0;
  const key = normalizeSequenceUserKey(userKey);
  try {
    const parsed = JSON.parse(accountLocalStorage.getItem(SEQUENCE_VERSIONS_KEY) || '{}');
    const next = Math.max(0, Number(parsed?.[key]) || 0) + 1;
    accountLocalStorage.setItem(SEQUENCE_VERSIONS_KEY, JSON.stringify({ ...parsed, [key]: next }));
    return next;
  } catch {
    accountLocalStorage.setItem(SEQUENCE_VERSIONS_KEY, JSON.stringify({ [key]: 1 }));
    return 1;
  }
}

export function getAdminVehicleRecords(): AdminVehicleRecord[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed = JSON.parse(accountLocalStorage.getItem(ADMIN_VEHICLES_KEY) || '[]');
    return Array.isArray(parsed)
      ? (parsed.map(normalizeAdminVehicleRecord).filter(Boolean) as AdminVehicleRecord[])
        .map(record => ({ ...record, image: resolveMediaUrl(record.image) }))
      : [];
  } catch {
    return [];
  }
}

export function saveAdminVehicleRecord(record: AdminVehicleRecord): AdminVehicleRecord[] {
  const records = getAdminVehicleRecords();
  const normalized = normalizeAdminVehicleRecord(record);
  if (!normalized || getVehicleCatalogIssue(normalized)) return records;
  const next = [...records.filter(item => item.id !== normalized.id), normalized];
  accountLocalStorage.setItem(ADMIN_VEHICLES_KEY, JSON.stringify(next));
  window.dispatchEvent(new StorageEvent('storage', { key: ADMIN_VEHICLES_KEY }));
  return next;
}

export function deleteAdminVehicleRecord(id: string): AdminVehicleRecord[] {
  const next = getAdminVehicleRecords().filter(item => item.id !== id);
  accountLocalStorage.setItem(ADMIN_VEHICLES_KEY, JSON.stringify(next));
  window.dispatchEvent(new StorageEvent('storage', { key: ADMIN_VEHICLES_KEY }));
  return next;
}

export function getHiddenVehicleIds(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed = JSON.parse(accountLocalStorage.getItem(HIDDEN_VEHICLE_IDS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function hideVehicleRecord(id: string): string[] {
  const canonicalId = String(id || '').replace(/^admin-/, '').replace(/-lot-\d+.*$/, '');
  const next = Array.from(new Set([...getHiddenVehicleIds(), canonicalId]));
  accountLocalStorage.setItem(HIDDEN_VEHICLE_IDS_KEY, JSON.stringify(next));
  window.dispatchEvent(new StorageEvent('storage', { key: HIDDEN_VEHICLE_IDS_KEY }));
  return next;
}

export function getDashboardVehicleIds(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed = JSON.parse(accountLocalStorage.getItem(DASHBOARD_VEHICLES_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function saveDashboardVehicleIds(ids: string[]) {
  accountLocalStorage.setItem(DASHBOARD_VEHICLES_KEY, JSON.stringify(ids.slice(0, 12)));
  window.dispatchEvent(new StorageEvent('storage', { key: DASHBOARD_VEHICLES_KEY }));
}

export function getTodayDueDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildVehicleCatalog(): TradeOpportunity[] {
  const catalog: TradeOpportunity[] = [];

  const adminRecords = getAdminVehicleRecords();
  const overriddenIds = new Set(adminRecords.map(record => record.id));
  const hiddenIds = new Set(getHiddenVehicleIds());
  const generatedVehicles = GENERATED_VERIFIED_VEHICLES.map(normalizeGeneratedVehicleRecord).filter(Boolean) as VerifiedVehicle[];
  const baseVehicles = dedupeVehiclesById([...VERIFIED_VEHICLES.map(withResolvedImage), ...generatedVehicles])
    .filter(isEligiblePassengerVehicle)
    .filter(vehicle => !hiddenIds.has(vehicle.id))
    .filter(vehicle => !overriddenIds.has(vehicle.id));
  const vehicles = [...baseVehicles, ...adminRecords.map(adminToVerifiedVehicle)]
    .filter(isEligiblePassengerVehicle);
  vehicles.forEach((vehicle, vehicleIndex) => {
    for (let index = 0; index < VERIFIED_LOTS_PER_MODEL; index += 1) {
      const lotPrice = Math.max(40, Math.round(45 + ((vehicleIndex * 11 + index * 7) % 38)));
      catalog.push(buildVehicleOpportunity(vehicle, index + 1, lotPrice));
    }
  });

  return catalog;
}

function withResolvedImage(vehicle: VerifiedVehicle): VerifiedVehicle {
  return { ...vehicle, image: resolveMediaUrl(vehicle.image) };
}

function dedupeVehiclesById(vehicles: VerifiedVehicle[]): VerifiedVehicle[] {
  const seen = new Set<string>();
  return vehicles.filter(vehicle => {
    if (seen.has(vehicle.id)) return false;
    seen.add(vehicle.id);
    return true;
  });
}

export function getVehicleCatalogIssue(vehicle: Pick<AdminVehicleRecord, 'id' | 'make' | 'model' | 'trim' | 'category' | 'image' | 'sourceLabel'>): string | null {
  const canonicalId = String(vehicle.id || '').replace(/^admin-/, '');
  if (REJECTED_NON_CAR_VEHICLE_IDS.has(canonicalId)) {
    return 'This catalog entry is blocked because its image or vehicle type is not suitable for the passenger-car catalog.';
  }

  const category = String(vehicle.category || '').trim().toLowerCase();
  if (DISALLOWED_VEHICLE_CATEGORIES.has(category)) {
    return 'Only passenger cars, SUVs, coupes, sedans, hatchbacks, wagons, roadsters and supercars are allowed.';
  }

  const searchableText = [
    canonicalId,
    vehicle.make,
    vehicle.model,
    vehicle.trim,
    vehicle.category,
    vehicle.sourceLabel,
  ].join(' ');
  if (DISALLOWED_VEHICLE_TERMS.some(pattern => pattern.test(searchableText))) {
    return 'Service vehicles, taxis, ambulances, buses, vans, pickups, trucks and motorcycles are not allowed.';
  }

  const image = String(vehicle.image || '').trim();
  const hasSupportedImage = image.startsWith('/images/cars/')
    || image.startsWith('https://')
    || image.startsWith('data:image/');
  if (!hasSupportedImage) {
    return 'A valid local car image, HTTPS image URL, or uploaded image is required.';
  }

  return null;
}

function isEligiblePassengerVehicle(vehicle: VerifiedVehicle): boolean {
  return getVehicleCatalogIssue(vehicle) === null;
}

function buildVehicleOpportunity(vehicle: VerifiedVehicle, lotNumber: number, lotPrice: number): TradeOpportunity {
  const currentPrice = Math.max(40, Math.round(lotPrice));
  const orderPrice = Math.round(currentPrice * 1.006);
  const roi = ((orderPrice - currentPrice) / currentPrice) * 100;
  const lotLabel = `Lot ${lotNumber.toString().padStart(4, '0')}`;
  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim} ${lotLabel}`;
  const dealership = String(vehicle.dealership || 'Non défini').trim() || 'Non défini';

  return {
    id: `${vehicle.id}-lot-${lotNumber}`,
    demand: {
      id: `${vehicle.id}-lot-${lotNumber}-listing`,
      title,
      clientName: 'Hallam Station Visibility Center',
      description: `Dealership: ${dealership}. ${vehicle.sourceLabel}. Verified promotion listing with controlled local image and official model reference.`,
      category: vehicle.category,
      country: vehicle.country,
      specifications: `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`,
      quantityNeeded: DISPLAY_LIQUIDITY_LOTS,
      quantityFilled: 0,
      quantityRemaining: DISPLAY_LIQUIDITY_LOTS,
      pricePerUnit: orderPrice,
      totalBudget: orderPrice,
      lotSize: 1,
      totalLots: DISPLAY_LIQUIDITY_LOTS,
      minLots: 1,
      maxLots: 1,
      pricePerLot: orderPrice,
      deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      urgency: 'High',
      image: vehicle.image,
      vipRequired: vehicle.vipRequired,
      companyRefs: {
        taxId: 'verified-dealer-source',
        businessReg: dealership,
        website: vehicle.sourceUrl,
        rating: 4.9,
        yearsActive: 10,
        completedOrders: 1000,
      },
      contactEmail: 'official@hallam.services',
      sourceUrl: vehicle.sourceUrl,
    },
    supplyOffers: [
      {
        id: `${vehicle.id}-source-${lotNumber}`,
        supplierName: dealership === 'Non défini' ? vehicle.sourceLabel : dealership,
        supplierCountry: vehicle.country,
        description: `Verified automotive dealer source for ${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}.`,
        pricePerUnit: currentPrice,
        pricePerLot: currentPrice,
        lotSize: 1,
        totalLots: DISPLAY_LIQUIDITY_LOTS,
        minLots: 1,
        maxLots: 1,
        stock: DISPLAY_LIQUIDITY_LOTS,
        roi,
        deliveryTime: 'Promotion listing',
        image: vehicle.image,
        vipRequired: vehicle.vipRequired,
        verified: true,
        verificationLabel: 'Verified model source',
        sourceUrl: vehicle.sourceUrl,
      },
    ],
    bestRoi: roi,
    profileImage: vehicle.image,
  };
}

function cloneVehicleForSequence(base: TradeOpportunity, sequencePosition: number, lotPrice: number, targetProfitRate: number): TradeOpportunity {
  const sellPrice = Math.round(lotPrice * (1 + targetProfitRate / Math.max(sequencePosition, 1)));
  const source = base.supplyOffers[0];
  const cleanTitle = base.demand.title.replace(/\s+Lot\s+\d+$/i, '');

  return {
    ...base,
    id: `${base.id}-seq-${sequencePosition}`,
    demand: {
      ...base.demand,
      id: `${base.demand.id}-seq-${sequencePosition}`,
      title: `${sequencePosition}. ${cleanTitle}`,
      pricePerUnit: sellPrice,
      pricePerLot: sellPrice,
      totalBudget: sellPrice,
      minLots: 1,
      maxLots: 1,
      totalLots: DISPLAY_LIQUIDITY_LOTS,
      quantityNeeded: DISPLAY_LIQUIDITY_LOTS,
      quantityRemaining: DISPLAY_LIQUIDITY_LOTS,
      deadline: getTodayDueDate(),
    },
    supplyOffers: [{
      ...source,
      id: `${source.id}-seq-${sequencePosition}`,
      pricePerUnit: lotPrice,
      pricePerLot: lotPrice,
      minLots: 1,
      maxLots: 1,
      totalLots: DISPLAY_LIQUIDITY_LOTS,
      stock: DISPLAY_LIQUIDITY_LOTS,
      roi: ((sellPrice - lotPrice) / Math.max(lotPrice, 1)) * 100,
    }],
    bestRoi: ((sellPrice - lotPrice) / Math.max(lotPrice, 1)) * 100,
  };
}

function getUniqueModelPool(pool: TradeOpportunity[]): TradeOpportunity[] {
  const seen = new Set<string>();
  return pool.filter((item) => {
    const key = modelKeyFromTitle(item.demand.title);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function modelKeyFromTitle(title: string): string {
  return String(title || '')
    .replace(/^\d+\.\s*/, '')
    .replace(/\s+Lot\s+\d+$/i, '')
    .trim()
    .toLowerCase();
}

function normalizeAdminVehicleRecord(raw: unknown): AdminVehicleRecord | null {
  const source = raw && typeof raw === 'object'
    ? raw as Partial<AdminVehicleRecord> & { price?: number }
    : {};
  const make = String(source.make || '').trim();
  const model = String(source.model || '').trim();
  if (!make || !model) return null;
  const year = Number(source.year) || new Date().getFullYear();
  const id = String(source.id || `${make}-${model}-${year}-${Date.now()}`)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return {
    id,
    year,
    make,
    model,
    trim: String(source.trim || '').trim(),
    category: String(source.category || 'Car').trim(),
    country: String(source.country || 'Verified market').trim(),
    basePrice: Math.max(40, Number(source.basePrice) || Number(source.price) || 40),
    vipRequired: Math.max(0, Math.min(4, Number(source.vipRequired) || 0)),
    image: String(source.image || '/images/cars/rolls-royce-cullinan.jpg').trim(),
    sourceUrl: String(source.sourceUrl || 'https://www.hallam.services').trim(),
    sourceLabel: String(source.sourceLabel || `${make} verified source`).trim(),
    dealership: String(source.dealership || 'Non défini').trim() || 'Non défini',
  };
}

function normalizeGeneratedVehicleRecord(raw: unknown): VerifiedVehicle | null {
  const normalized = normalizeAdminVehicleRecord(raw);
  if (!normalized) return null;
  return {
    ...normalized,
    image: resolveMediaUrl(normalized.image),
    sourceLabel: normalized.sourceLabel || `${normalized.make} verified source`,
  };
}

function adminToVerifiedVehicle(record: AdminVehicleRecord): VerifiedVehicle {
  return {
    ...record,
    id: `admin-${record.id}`,
    sourceLabel: record.sourceLabel || `${record.make} verified source`,
  };
}

function buildAffordableSequenceLotPrices(sequenceSize: number, startingBalance: number, vipLevel: number, balanceUsageMin: number, balanceUsageMax: number, seed: number): number[] {
  let projectedBalance = Math.max(50, Number(startingBalance) || 50);
  const prices: number[] = [];
  const minUse = Math.max(0.05, Math.min(0.98, Number(balanceUsageMin) || 0.60));
  const maxUse = Math.max(minUse, Math.min(0.98, Number(balanceUsageMax) || 0.95));

  for (let index = 0; index < sequenceSize; index += 1) {
    const spread = ((seed + index * 19) % 100) / 100;
    const useRate = minUse + (maxUse - minUse) * spread;
    const desiredPrice = Math.round(projectedBalance * useRate);
    const maxAffordable = Math.max(40, Math.floor(projectedBalance * maxUse));
    const price = Math.max(40, Math.min(desiredPrice, maxAffordable, Math.max(40, Math.floor(projectedBalance * 0.98))));
    prices.push(price);
    projectedBalance = Math.round((projectedBalance + calculateVehicleOrderProfit(price, vipLevel).netProfit) * 100) / 100;
  }

  return prices;
}

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function normalizeSequenceUserKey(userKey: string): string {
  return String(userKey || 'guest').trim().toLowerCase() || 'guest';
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const shuffled = [...items];
  let state = seed || 1;
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const swapIndex = state % (index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}


