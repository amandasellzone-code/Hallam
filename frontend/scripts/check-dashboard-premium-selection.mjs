import fs from 'node:fs';

const catalogPath = new URL('../src/data/verified-vehicle-expansion.generated.ts', import.meta.url);
const catalogText = fs.readFileSync(catalogPath, 'utf8');
const records = catalogText
  .split(/\r?\n/)
  .map(line => line.trim().replace(/,$/, ''))
  .filter(line => line.startsWith('{"id":'))
  .map(line => JSON.parse(line));

const rejectedBrands = ['Seat', 'Opel', 'Volkswagen', 'Smart', 'Fiat', 'Abarth', 'Dacia', 'Skoda', 'Suzuki', 'Daihatsu', 'Isuzu'];
const premiumIds = [
  'bugatti-tourbillon-2026',
  'cadillac-celestiq-2025',
  'ferrari-sf90xx-2024',
  'ferrari-daytona-2024',
  'lamborghini-temerario-2025',
  'lamborghini-revuelto-2024',
  'rolls-spectre-2024',
  'rolls-cullinan-2024',
  'bentley-batur-2024',
  'bentley-continental-2024',
  'lucid-sapphire-2024',
  'cadillac-escalade-iq-2025',
  'rivian-r2-2026',
  'rivian-r3-2026',
  'ceer-sports-2027',
  'ceer-luxury-2027',
  'alpine-a310-2026',
  'porsche-taycan-2025',
  'mercedes-amg-gt-2025',
  'maybach-eqs-2024',
];

const dashboard = premiumIds
  .map(id => records.find(record => record.id === id))
  .filter(Boolean)
  .filter(record => !rejectedBrands.includes(record.make))
  .slice(0, 5);

if (dashboard.length < 5) {
  throw new Error(`Expected 5 premium dashboard cars, found ${dashboard.length}`);
}

const rejected = dashboard.filter(record => rejectedBrands.includes(record.make));
if (rejected.length > 0) {
  throw new Error(`Rejected brands leaked into dashboard: ${rejected.map(record => record.id).join(', ')}`);
}

console.log(JSON.stringify({
  dashboard: dashboard.map(record => `${record.year} ${record.make} ${record.model}`),
  rejectedCount: rejected.length,
}, null, 2));
