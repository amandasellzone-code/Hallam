import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = path.join(appRoot, 'public');
const reportDir = path.join(appRoot, 'catalog-reports');
const generatedPath = path.join(appRoot, 'src', 'data', 'verified-vehicle-expansion.generated.ts');
const catalogPath = path.join(appRoot, 'src', 'data', 'vehicle-catalog.ts');
const minPhotoBytes = Number(getArg('--min-bytes') || 45_000);
const limit = Number(getArg('--limit') || 0);
const apply = process.argv.includes('--apply');
const includeSourcePages = process.argv.includes('--source-pages');
const requestTimeoutMs = Number(getArg('--timeout-ms') || 8_000);

const headers = {
  'user-agent': 'MarketflowVehicleImageRepair/1.0 (+https://www.marketflowing.com)',
  accept: 'text/html,application/json,image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
};

function getArg(name) {
  const prefix = `${name}=`;
  const value = process.argv.slice(2).find(item => item.startsWith(prefix));
  return value ? value.slice(prefix.length) : '';
}

function readVehicleRecords() {
  const records = [
    ...parseJsonRecordLines(fs.readFileSync(generatedPath, 'utf8')),
    ...parseCatalogObjects(fs.readFileSync(catalogPath, 'utf8')),
  ];
  const seen = new Set();
  return records.filter(record => {
    if (!record.id || seen.has(record.id)) return false;
    seen.add(record.id);
    return true;
  });
}

function parseJsonRecordLines(content) {
  return content
    .split(/\r?\n/)
    .map(line => line.trim().replace(/,$/, ''))
    .filter(line => line.startsWith('{"id":'))
    .map(line => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function parseCatalogObjects(content) {
  const records = [];
  const objectMatches = content.matchAll(/\{\s*id:\s*'([^']+)'[\s\S]*?sourceLabel:\s*'([^']+)'[\s\S]*?\},/g);
  for (const match of objectMatches) {
    const block = match[0];
    const record = {
      id: readString(block, 'id'),
      year: readNumber(block, 'year'),
      make: readString(block, 'make'),
      model: readString(block, 'model'),
      trim: readString(block, 'trim'),
      category: readString(block, 'category'),
      country: readString(block, 'country'),
      basePrice: readNumber(block, 'basePrice'),
      vipRequired: readNumber(block, 'vipRequired'),
      image: readString(block, 'image'),
      sourceUrl: readString(block, 'sourceUrl'),
      sourceLabel: readString(block, 'sourceLabel'),
    };
    if (record.id && record.image) records.push(record);
  }
  return records;
}

function readString(block, field) {
  const match = block.match(new RegExp(`${field}:\\s*'([^']*)'`));
  return match ? match[1] : '';
}

function readNumber(block, field) {
  const match = block.match(new RegExp(`${field}:\\s*([\\d_]+)`));
  return match ? Number(match[1].replace(/_/g, '')) || 0 : 0;
}

function localPathForImage(publicPath) {
  if (!publicPath || !publicPath.startsWith('/')) return '';
  return path.join(publicRoot, publicPath.replace(/^\//, ''));
}

function needsRepair(record) {
  const localPath = localPathForImage(record.image);
  if (!localPath || !fs.existsSync(localPath)) return true;
  return fs.statSync(localPath).size < minPhotoBytes;
}

function titleOf(record) {
  return [record.year, record.make, record.model, record.trim].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

function queriesFor(record) {
  const title = titleOf(record);
  return [
    `${title} car`,
    `${record.make} ${record.model} ${record.trim} car`,
    `${record.year} ${record.make} ${record.model}`,
    `${record.make} ${record.model}`,
  ].map(value => value.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

async function fetchText(url) {
  const response = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(requestTimeoutMs) });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.text();
}

async function discoverFromSourcePage(record) {
  if (!record.sourceUrl || !/^https?:\/\//i.test(record.sourceUrl)) return [];
  try {
    const html = await fetchText(record.sourceUrl);
    const candidates = [
      ...readMetaImages(html, 'property', 'og:image'),
      ...readMetaImages(html, 'name', 'twitter:image'),
      ...readJsonLdImages(html),
    ];
    return candidates.map(url => resolveUrl(url, record.sourceUrl)).filter(Boolean);
  } catch {
    return [];
  }
}

function readMetaImages(html, attr, value) {
  const pattern = new RegExp(`<meta[^>]+${attr}=["']${escapeRegex(value)}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'gi');
  return [...html.matchAll(pattern)].map(match => decodeHtml(match[1]));
}

function readJsonLdImages(html) {
  const images = [];
  const scripts = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const match of scripts) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const queue = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (queue.length) {
        const item = queue.shift();
        if (!item || typeof item !== 'object') continue;
        const image = item.image;
        if (typeof image === 'string') images.push(image);
        if (Array.isArray(image)) images.push(...image.filter(value => typeof value === 'string'));
        Object.values(item).forEach(value => {
          if (value && typeof value === 'object') queue.push(value);
        });
      }
    } catch {
      // Ignore malformed JSON-LD.
    }
  }
  return images;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function decodeHtml(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'");
}

function resolveUrl(value, base) {
  try {
    return new URL(value, base).toString();
  } catch {
    return '';
  }
}

async function discoverFromWikimedia(record) {
  const found = [];
  for (const query of queriesFor(record)) {
    const url = new URL('https://commons.wikimedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('generator', 'search');
    url.searchParams.set('gsrnamespace', '6');
    url.searchParams.set('gsrlimit', '10');
    url.searchParams.set('gsrsearch', `${query} filetype:bitmap`);
    url.searchParams.set('prop', 'imageinfo');
    url.searchParams.set('iiprop', 'url|mime|size');
    url.searchParams.set('iiurlwidth', '1200');
    url.searchParams.set('format', 'json');
    url.searchParams.set('origin', '*');
    try {
      const response = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(requestTimeoutMs) });
      if (!response.ok) continue;
      const json = await response.json();
      const pages = Object.values(json?.query?.pages || {});
      for (const page of pages) {
        const info = page?.imageinfo?.[0];
        const imageUrl = info?.thumburl || info?.url;
        if (!imageUrl) continue;
        found.push({
          url: imageUrl,
          mime: info?.mime || '',
          title: page?.title || '',
          query,
        });
      }
    } catch {
      // Keep trying next query.
    }
  }
  return found;
}

async function discoverFromBingImages(record) {
  const found = [];
  for (const query of queriesFor(record).slice(0, 2)) {
    const url = `https://www.bing.com/images/search?q=${encodeURIComponent(query)}&form=HDRSC2`;
    try {
      const response = await fetch(url, { headers: { ...headers, 'user-agent': 'Mozilla/5.0' }, redirect: 'follow', signal: AbortSignal.timeout(requestTimeoutMs) });
      if (!response.ok) continue;
      const html = await response.text();
      const matches = html.matchAll(/murl&quot;:&quot;([^&]+)&quot;[\s\S]{0,600}?t&quot;:&quot;([^&]+)&quot;/g);
      for (const match of matches) {
        found.push({
          url: decodeHtml(match[1]),
          title: decodeHtml(match[2]).replace(/\\u[\da-f]{4}/gi, ''),
          source: 'bing-images',
          query,
        });
      }
    } catch {
      // Keep trying next query.
    }
  }
  return found;
}

function scoreCandidate(candidate, record) {
  const haystack = `${candidate.url || ''} ${candidate.title || ''}`.toLowerCase();
  const make = String(record.make || '').toLowerCase();
  const model = String(record.model || '').toLowerCase().replace(/[#]/g, '').trim();
  let score = 0;
  if (make && haystack.includes(make)) score += 5;
  for (const part of model.split(/\s+/).filter(Boolean)) {
    if (haystack.includes(part)) score += 3;
  }
  if (String(record.year || '') && haystack.includes(String(record.year))) score += 1;
  if (/logo|badge|emblem|interior|wheel|engine|key|seat|diagram|map|icon/i.test(haystack)) score -= 5;
  return score;
}

async function downloadImage(candidate, targetPath) {
  const response = await fetch(candidate.url || candidate, { headers, redirect: 'follow', signal: AbortSignal.timeout(requestTimeoutMs) });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  const contentType = response.headers.get('content-type') || candidate.mime || '';
  const ext = path.extname(targetPath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') {
    if (!/image\/jpe?g/i.test(contentType)) throw new Error(`Unsupported JPEG target content-type: ${contentType}`);
  } else if (ext === '.png') {
    if (!/image\/png/i.test(contentType)) throw new Error(`Unsupported PNG target content-type: ${contentType}`);
  } else {
    if (!/^image\//i.test(contentType)) throw new Error(`Unsupported content-type: ${contentType}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < minPhotoBytes) throw new Error(`Downloaded image too small: ${buffer.length}`);
  if (apply) fs.writeFileSync(targetPath, buffer);
  return { size: buffer.length, contentType };
}

async function repairOne(record) {
  const targetPath = localPathForImage(record.image);
  if (!targetPath) return { id: record.id, status: 'skipped', reason: 'non-local image path' };
  const sourceCandidates = includeSourcePages ? (await discoverFromSourcePage(record)).map(url => ({ url, source: 'source-page' })) : [];
  const wikiCandidates = await discoverFromWikimedia(record);
  const bingCandidates = await discoverFromBingImages(record);
  const candidates = [...sourceCandidates, ...wikiCandidates, ...bingCandidates]
    .filter(candidate => candidate.url && !/\.svg($|\?)/i.test(candidate.url))
    .filter(candidate => isAcceptableCandidate(candidate, record))
    .sort((a, b) => scoreCandidate(b, record) - scoreCandidate(a, record));

  for (const candidate of candidates) {
    try {
      const result = await downloadImage(candidate, targetPath);
      return {
        id: record.id,
        title: titleOf(record),
        status: apply ? 'repaired' : 'would-repair',
        image: record.image,
        source: candidate.url,
        contentType: result.contentType,
        bytes: result.size,
      };
    } catch (error) {
      // Try next candidate.
    }
  }
  return { id: record.id, title: titleOf(record), status: 'unrepaired', image: record.image, reason: 'no usable candidate found' };
}

function isAcceptableCandidate(candidate, record) {
  if (candidate.source === 'source-page') {
    const value = String(candidate.url || '').toLowerCase();
    return !/logo|badge|emblem|icon|favicon|sprite|placeholder|avatar|profile|press-kit|brand/i.test(value);
  }

  const score = scoreCandidate(candidate, record);
  const haystack = `${candidate.url || ''} ${candidate.title || ''}`.toLowerCase();
  const automotiveContext = /car|auto|vehicle|suv|sedan|coupe|cabrio|roadster|truck|pickup|wagon|hatchback|ev|electric|hybrid|motor|motors|model|gt|amg|bmw|audi|porsche|mercedes|toyota|honda|tesla|ferrari|lamborghini|bentley|rolls|rivian|byd|nio|lexus|cadillac|jeep|ford|chevrolet|maserati|renault|fiat|alfa|abarth/i.test(haystack);
  return score >= 4 && automotiveContext;
}

async function main() {
  fs.mkdirSync(reportDir, { recursive: true });
  const allRecords = readVehicleRecords();
  const targets = allRecords.filter(needsRepair);
  const selected = limit > 0 ? targets.slice(0, limit) : targets;
  const results = [];
  console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', totalRecords: allRecords.length, repairTargets: targets.length, selected: selected.length, minPhotoBytes }, null, 2));

  for (let index = 0; index < selected.length; index += 1) {
    const record = selected[index];
    const result = await repairOne(record);
    results.push(result);
    console.log(`[${index + 1}/${selected.length}] ${result.status}: ${record.id}${result.source ? ` <- ${result.source}` : ''}`);
    await new Promise(resolve => setTimeout(resolve, 150));
  }

  const summary = {
    mode: apply ? 'apply' : 'dry-run',
    totalRecords: allRecords.length,
    repairTargets: targets.length,
    selected: selected.length,
    repaired: results.filter(item => item.status === 'repaired').length,
    wouldRepair: results.filter(item => item.status === 'would-repair').length,
    unrepaired: results.filter(item => item.status === 'unrepaired').length,
    skipped: results.filter(item => item.status === 'skipped').length,
    results,
  };
  fs.writeFileSync(path.join(reportDir, 'vehicle-image-repair.json'), JSON.stringify(summary, null, 2), 'utf8');
  console.log(JSON.stringify({ repaired: summary.repaired, wouldRepair: summary.wouldRepair, unrepaired: summary.unrepaired, report: 'catalog-reports/vehicle-image-repair.json' }, null, 2));
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
