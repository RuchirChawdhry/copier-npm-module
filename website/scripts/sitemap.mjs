import { readdir, rename, unlink } from 'node:fs/promises';

// Preserve Astro's generated URL set while publishing a conventional single sitemap.
const chunks = (await readdir('dist')).filter((name) => /^sitemap-\d+\.xml$/.test(name));
if (chunks.length !== 1 || chunks[0] !== 'sitemap-0.xml') {
  throw new Error('Expected one sitemap chunk; use a sitemap index when the site grows.');
}
await rename('dist/sitemap-0.xml', 'dist/sitemap.xml');
await unlink('dist/sitemap-index.xml');
