import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(appRoot, 'public');
const reportDir = path.join(appRoot, 'catalog-reports');
const generatedPath = path.join(appRoot, 'src', 'data', 'verified-vehicle-expansion.generated.ts');
const currentCatalogPath = path.join(appRoot, 'src', 'data', 'vehicle-catalog.ts');
const args = new Set(process.argv.slice(2));

function getArg(name) {
  const prefix = `${name}=`;
  const item = process.argv.slice(2).find(value => value.startsWith(prefix));
  return item ? item.slice(prefix.length) : '';
}

function findDefaultSource() {
  const downloads = path.join(os.homedir(), 'Downloads');
  const direct = getArg('--source');
  if (direct) return path.resolve(direct);
  if (!fs.existsSync(downloads)) return '';
  const folder = fs.readdirSync(downloads, { withFileTypes: true })
    .find(entry => entry.isDirectory() && entry.name.toLowerCase().startsWith('kimi_agent_catalogue'));
  if (!folder) return '';
  const candidate = path.join(downloads, folder.name, 'VERIFIED_VEHICLES_EXPANSION.ts');
  return fs.existsSync(candidate) ? candidate : '';
}

function parseVehicles(content) {
  return content
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.startsWith('{ id:'))
    .map(line => {
      const id = readStringField(line, 'id');
      const year = readNumberField(line, 'year');
      const make = readStringField(line, 'make');
      const model = readStringField(line, 'model');
      const trim = readStringField(line, 'trim');
      const category = readStringField(line, 'category');
      const country = readStringField(line, 'country');
      const basePrice = readNumberField(line, 'basePrice');
      const vipRequired = readBareField(line, 'vipRequired');
      const image = readStringField(line, 'image');
      const sourceUrl = readStringField(line, 'sourceUrl');
      const sourceLabel = readStringField(line, 'sourceLabel');
      if (!id || !year || !make || !model || !image) return null;
      return {
        id: normalizeId(id),
        year,
        make: clean(make),
        model: clean(model),
        trim: clean(trim),
        category: normalizeCategory(category),
        country: normalizeCountry(country),
        basePrice,
        vipRequired: normalizeVip(vipRequired, basePrice),
        image,
        sourceUrl,
        sourceLabel,
      };
    })
    .filter(Boolean);
}

function readStringField(line, field) {
  const match = line.match(new RegExp(`${field}:\\s*'([^']*)'`));
  return match ? match[1] : '';
}

function readBareField(line, field) {
  const match = line.match(new RegExp(`${field}:\\s*([^,}]+)`));
  return match ? match[1].trim() : '';
}

function readNumberField(line, field) {
  const raw = readBareField(line, field).replace(/_/g, '');
  return Number(raw) || 0;
}

function getImageInfo(publicImagePath) {
  if (!publicImagePath.startsWith('/')) {
    return {
      exists: false,
      valid: false,
      reason: 'Image path must start with /',
      absolutePath: '',
      size: 0,
    };
  }
  const absolutePath = path.join(publicRoot, publicImagePath.replace(/^\//, ''));
  if (!fs.existsSync(absolutePath)) {
    return {
      exists: false,
      valid: false,
      reason: 'Missing local image',
      absolutePath,
      size: 0,
    };
  }
  const stat = fs.statSync(absolutePath);
  if (!stat.isFile()) {
    return {
      exists: true,
      valid: false,
      reason: 'Image path is not a file',
      absolutePath,
      size: 0,
    };
  }
  if (stat.size < 8000) {
    return {
      exists: true,
      valid: false,
      reason: 'Image file is too small to trust',
      absolutePath,
      size: stat.size,
    };
  }
  return {
    exists: true,
    valid: true,
    reason: 'OK',
    absolutePath,
    size: stat.size,
  };
}

function clean(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function normalizeId(value) {
  return clean(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function normalizeCategory(value) {
  const map = {
    SportsCar: 'Sports Car',
    Supercar: 'Supercar',
    Hypercar: 'Hypercar',
    Electric: 'Electric Vehicle',
    Luxury: 'Luxury Car',
    SUV: 'SUV',
    Sedan: 'Sedan',
    Coupe: 'Coupe',
    Hatchback: 'Hatchback',
    Convertible: 'Convertible',
    Wagon: 'Wagon',
    Hybrid: 'Hybrid Vehicle',
    Pickup: 'Pickup',
    Roadster: 'Roadster',
  };
  return map[value] || clean(value || 'Car');
}

function normalizeCountry(value) {
  const map = {
    DE: 'Germany',
    JP: 'Japan',
    US: 'United States',
    FR: 'France',
    IT: 'Italy',
    GB: 'United Kingdom',
    KR: 'South Korea',
    CN: 'China',
    SE: 'Sweden',
    ES: 'Spain',
    CZ: 'Czech Republic',
    IN: 'India',
    BR: 'Brazil',
    AU: 'Australia',
    NL: 'Netherlands',
    DK: 'Denmark',
    HR: 'Croatia',
    FI: 'Finland',
    RO: 'Romania',
    TR: 'Turkey',
    AE: 'United Arab Emirates',
    SA: 'Saudi Arabia',
    CH: 'Switzerland',
    CA: 'Canada',
    PL: 'Poland',
    ZA: 'South Africa',
  };
  return map[value] || clean(value || 'Verified market');
}

function normalizeVip(value, price) {
  const raw = String(value).trim();
  if (/^\d+$/.test(raw)) return Math.max(0, Math.min(4, Number(raw)));
  if (raw !== 'true') return 0;
  if (price >= 250000) return 4;
  if (price >= 150000) return 3;
  if (price >= 90000) return 2;
  return 1;
}

function imageExists(publicImagePath) {
  return getImageInfo(publicImagePath).valid;
}

function getExistingIds() {
  const content = fs.existsSync(currentCatalogPath) ? fs.readFileSync(currentCatalogPath, 'utf8') : '';
  return new Set([...content.matchAll(/id:\s*'([^']+)'/g)].map(match => match[1]));
}

function dedupeById(items) {
  const seen = new Set();
  return items.filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function dedupeByImage(items) {
  const seen = new Set();
  return items.filter(item => {
    const key = normalizeId(item.image || item.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function writeGeneratedFile(records) {
  const body = [
    "import type { GeneratedVehicleRecord } from './vehicle-catalog';",
    '',
    'export const GENERATED_VERIFIED_VEHICLES: GeneratedVehicleRecord[] = [',
    ...records.map(record => `  ${JSON.stringify(record)},`),
    '];',
    '',
  ].join('\n');
  fs.writeFileSync(generatedPath, body, 'utf8');
}

function writeReports(records) {
  fs.mkdirSync(reportDir, { recursive: true });
  const rows = records.map(vehicle => {
    const info = getImageInfo(vehicle.image);
    return {
      id: vehicle.id,
      title: `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`.replace(/\s+/g, ' ').trim(),
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      country: vehicle.country,
      category: vehicle.category,
      basePrice: vehicle.basePrice,
      vipRequired: vehicle.vipRequired,
      image: vehicle.image,
      localImagePath: info.absolutePath,
      imageStatus: info.reason,
      sourceUrl: vehicle.sourceUrl,
      sourceLabel: vehicle.sourceLabel,
    };
  });
  const missingRows = rows.filter(row => row.imageStatus !== 'OK');
  fs.writeFileSync(path.join(reportDir, 'kimi-vehicle-image-audit.json'), JSON.stringify(rows, null, 2), 'utf8');
  fs.writeFileSync(path.join(reportDir, 'kimi-missing-images.csv'), toCsv(missingRows), 'utf8');
  return {
    json: path.join(reportDir, 'kimi-vehicle-image-audit.json'),
    csv: path.join(reportDir, 'kimi-missing-images.csv'),
    missing: missingRows.length,
  };
}

function toCsv(rows) {
  const columns = ['id', 'title', 'basePrice', 'vipRequired', 'image', 'localImagePath', 'imageStatus', 'sourceUrl'];
  const escape = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
  return [
    columns.join(','),
    ...rows.map(row => columns.map(column => escape(row[column])).join(',')),
    '',
  ].join('\n');
}

const source = findDefaultSource();
if (!source || !fs.existsSync(source)) {
  console.error('Kimi catalogue source file not found. Pass --source=C:\\path\\VERIFIED_VEHICLES_EXPANSION.ts');
  process.exit(1);
}

const sourceContent = fs.readFileSync(source, 'utf8');
const existingIds = getExistingIds();
const rawParsed = parseVehicles(sourceContent);
const parsedById = dedupeById(rawParsed);
const parsed = dedupeByImage(parsedById);
const withImages = parsed.filter(vehicle => imageExists(vehicle.image));
const missingImages = parsed.filter(vehicle => !imageExists(vehicle.image));
const newValid = withImages.filter(vehicle => !existingIds.has(vehicle.id));
const alreadyPresent = withImages.filter(vehicle => existingIds.has(vehicle.id));
const limit = Number(getArg('--limit')) || 0;
const outputRecords = limit > 0 ? newValid.slice(0, limit) : newValid;

const report = args.has('--report') ? writeReports(parsed) : null;

console.log(JSON.stringify({
  source,
  sourceRows: rawParsed.length,
  duplicateIdsSkipped: rawParsed.length - parsedById.length,
  duplicateImagesSkipped: parsedById.length - parsed.length,
  parsed: parsed.length,
  validLocalImages: withImages.length,
  missingOrTinyImages: missingImages.length,
  alreadyPresent: alreadyPresent.length,
  readyToImport: newValid.length,
  willWrite: args.has('--apply') ? outputRecords.length : 0,
  report: report ? {
    missingImages: report.missing,
    json: report.json,
    csv: report.csv,
  } : null,
  mode: args.has('--apply') ? 'apply' : 'audit',
}, null, 2));

if (args.has('--apply')) {
  writeGeneratedFile(outputRecords);
  console.log(`Generated ${path.relative(appRoot, generatedPath)} with ${outputRecords.length} vehicles.`);
}
