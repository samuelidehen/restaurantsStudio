// pnpm data:import [--province QC|all|QC,ON] [--include-chains]   (ADR-011, ADR-018)
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { formatReport, runImport } from '../import.ts';

const { values } = parseArgs({
  options: {
    province: { type: 'string', default: 'QC' },
    'include-chains': { type: 'boolean', default: false },
    csv: { type: 'string', default: 'data/raw/restomenu_restaurants.csv' },
    out: { type: 'string', default: 'content/restaurants' },
  },
});

const report = runImport({
  csvPath: values.csv,
  contentDir: values.out,
  provinces: values.province === 'all' ? 'all' : values.province.split(',').map((p) => p.trim()),
  includeChains: values['include-chains'],
  now: new Date().toISOString(),
});

const text = formatReport(report);
writeFileSync('data/import-report.md', text);
console.log(text);
console.log('Report written to data/import-report.md');
