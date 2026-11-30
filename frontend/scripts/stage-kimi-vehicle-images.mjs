import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicCarsDir = path.join(appRoot, 'public', 'images', 'cars');
const args = new Set(process.argv.slice(2));

function getArg(name) {
  const prefix = `${name}=`;
  const item = process.argv.slice(2).find(value => value.startsWith(prefix));
  return item ? item.slice(prefix.length) : '';
}

function defaultReportPath() {
  return path.join(appRoot, 'catalog-reports', 'kimi-vehicle-image-audit.json');
}

function defaultSourceDir() {
  const direct = getArg('--from');
  if (direct) return path.resolve(direct);
  const candidates = [
    path.join(os.homedir(), 'Documents', 'my cars'),
    path.join(os.homedir(), 'Downloads'),
  ];
  return candidates.find(candidate => fs.existsSync(candidate)) || '';
}

function walkImages(root) {
  if (!root || !fs.existsSync(root)) return [];
  const output = [];
  const allowed = new Set(['.jpg', '.jpeg', '.png', '.webp']);
  const stack = [root];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
        continue;
      }
      if (!entry.isFile()) continue;
      if (!allowed.has(path.extname(entry.name).toLowerCase())) continue;
      const stat = fs.statSync(full);
      if (stat.size < 8000) continue;
      output.push(full);
    }
  }
  return output;
}

function normalizeBaseName(value) {
  return path.basename(value, path.extname(value))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function readReport(file) {
  if (!fs.existsSync(file)) {
    throw new Error(`Report not found: ${file}. Run npm.cmd run catalog:report first.`);
  }
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(parsed)) throw new Error(`Invalid report format: ${file}`);
  return parsed;
}

function readManualMap(file) {
  if (!file) return new Map();
  const absolute = path.resolve(file);
  if (!fs.existsSync(absolute)) throw new Error(`Map file not found: ${absolute}`);
  const lines = fs.readFileSync(absolute, 'utf8')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .filter(line => !line.startsWith('#'));
  const map = new Map();
  for (const line of lines) {
    const [id, imageFile] = line.split(',').map(part => String(part || '').trim().replace(/^"|"$/g, ''));
    if (!id || !imageFile) continue;
    map.set(id, imageFile);
  }
  return map;
}

function targetFileName(row) {
  return path.basename(String(row.image || ''));
}

function buildSourceIndex(files) {
  const index = new Map();
  for (const file of files) {
    const key = normalizeBaseName(file);
    if (!index.has(key)) index.set(key, file);
  }
  return index;
}

function copyMatches(reportRows, sourceIndex, manualMap, sourceDir) {
  fs.mkdirSync(publicCarsDir, { recursive: true });
  const copied = [];
  const skipped = [];
  const force = args.has('--force');

  for (const row of reportRows) {
    if (row.imageStatus === 'OK') continue;
    const expectedFile = targetFileName(row);
    if (!expectedFile) {
      skipped.push({ id: row.id, reason: 'No target image filename' });
      continue;
    }
    const expectedKey = normalizeBaseName(expectedFile);
    const mappedFile = manualMap.get(row.id);
    const mappedPath = mappedFile ? path.resolve(sourceDir, mappedFile) : '';
    const sourceFile = (mappedPath && fs.existsSync(mappedPath))
      ? mappedPath
      : sourceIndex.get(expectedKey) || sourceIndex.get(normalizeBaseName(row.id || ''));
    if (!sourceFile) {
      skipped.push({ id: row.id, expectedFile, reason: 'No matching source image' });
      continue;
    }
    const destination = path.join(publicCarsDir, expectedFile);
    if (fs.existsSync(destination) && !force) {
      skipped.push({ id: row.id, expectedFile, reason: 'Destination already exists' });
      continue;
    }
    fs.copyFileSync(sourceFile, destination);
    copied.push({
      id: row.id,
      title: row.title,
      from: sourceFile,
      to: destination,
    });
  }
  return { copied, skipped };
}

const sourceDir = defaultSourceDir();
const reportPath = path.resolve(getArg('--report') || defaultReportPath());
if (!sourceDir || !fs.existsSync(sourceDir)) {
  console.error('No image source folder found. Pass --from=C:\\path\\to\\images');
  process.exit(1);
}

const reportRows = readReport(reportPath);
const sourceImages = walkImages(sourceDir);
const manualMapPath = getArg('--map');
const result = copyMatches(reportRows, buildSourceIndex(sourceImages), readManualMap(manualMapPath), sourceDir);

console.log(JSON.stringify({
  sourceDir,
  reportPath,
  manualMapPath: manualMapPath || null,
  sourceImages: sourceImages.length,
  copied: result.copied.length,
  skipped: result.skipped.length,
  copiedItems: result.copied.slice(0, 20),
  skippedSample: result.skipped.slice(0, 20),
}, null, 2));
