import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = 'src/content/docs';
const site = 'https://ruchirchawdhry.github.io/copier-npm-module';

// Use the same authored pages for both human and agent-facing documentation.
const entries = (await readdir(root, { recursive: true }))
  .filter((path) => /\.mdx?$/.test(path))
  .sort();
const docs = await Promise.all(entries.map(async (path) => {
  const source = await readFile(join(root, path), 'utf8');
  const [, frontmatter, body] = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const title = frontmatter.match(/^title: (.+)$/m)[1];
  const description = frontmatter.match(/^description: (.+)$/m)[1];
  const slug = path.replace(/\\/g, '/').replace(/\.mdx?$/, '').replace(/(^|\/)index$/, '$1');
  return { title, description, url: site + '/' + (slug ? slug.replace(/\/$/, '') + '/' : ''), body: body.trim() };
}));
await mkdir('public', { recursive: true });
const intro = '# copier-npm-module\n\n> Agent-first Copier template for TypeScript npm libraries.\n\n';
await writeFile('public/llms.txt', intro + '## Documentation\n\n' + docs.map(({ title, url, description }) => '- [' + title + '](' + url + '): ' + description).join('\n') + '\n');
await writeFile('public/llms-full.txt', intro + docs.map(({ title, url, body }) => '## ' + title + '\n\nSource: ' + url + '\n\n' + body).join('\n\n---\n\n') + '\n');
