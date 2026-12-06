import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightThemeNova from 'starlight-theme-nova';

const base = '/copier-npm-module';
const repository = 'https://github.com/RuchirChawdhry/copier-npm-module';

export default defineConfig({
  site: 'https://ruchirchawdhry.github.io',
  base,
  output: 'static',
  devToolbar: { enabled: false },
  integrations: [
    starlight({
      title: 'copier-npm-module',
      description: 'Agent-first Copier template for TypeScript npm libraries.',
      logo: { src: './src/assets/replicator-paradox.png', alt: 'Replicator Paradox emblem' },
      head: [{ tag: 'link', attrs: { rel: 'sitemap', href: base + '/sitemap.xml' } }],
      favicon: '/replicator-paradox.png',
      plugins: [
        starlightThemeNova({
          nav: [
            { label: 'Guide', href: base + '/guide/quick-start/' },
            { label: 'Reference', href: base + '/reference/tasks/' },
            { label: 'Roadmap', href: base + '/roadmap/' },
          ],
        }),
      ],
      social: [{ icon: 'github', label: 'GitHub', href: repository }],
      editLink: { baseUrl: repository + '/edit/main/website/' },
      sidebar: [
        { label: 'Start here', items: ['guide/quick-start', 'guide/configuration', 'guide/develop', 'guide/release'] },
        { label: 'Reference', items: ['reference/toolchain', 'reference/tasks', 'reference/agent-mcp'] },
        { label: 'Project', items: ['roadmap', 'contributing'] },
      ],
      customCss: ['./src/styles/brand.css'],
    }),
  ],
});
