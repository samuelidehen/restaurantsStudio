// Lighthouse CI budgets (constitution §5). Mobile emulation is Lighthouse's default.
const { readFileSync } = require('node:fs');

const slug = process.env.E2E_SLUG ?? 'ozias-pizza';
const { token } = JSON.parse(readFileSync(`content/restaurants/${slug}/deploy.json`, 'utf8'));
const demo = `http://localhost:4322/${slug}-${token}/`;

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'pnpm exec tsx scripts/serve-dist.ts --port 4322',
      startServerReadyPattern: 'Serving',
      url: [`${demo}fr/`],
      numberOfRuns: 3,
      settings: {
        // SEO is measured with noindex disabled (constitution §5), so the crawlability audit is skipped.
        skipAudits: ['is-crawlable'],
        chromeFlags: '--no-sandbox',
      },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.95 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:best-practices': ['error', { minScore: 1 }],
        'categories:seo': ['error', { minScore: 1 }],
        'largest-contentful-paint': ['error', { maxNumericValue: 2000 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.05 }],
        // Home page JS budget: < 50 KB gzipped (transfer size). Menu/cart budgets arrive with T020.
        'resource-summary:script:size': ['error', { maxNumericValue: 51200 }],
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci/reports' },
  },
};
