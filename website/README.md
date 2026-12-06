# Documentation website

Astro + Starlight Nova, Node.js 24 and npm. This website is not copied into generated libraries.

```sh
cd website
npm install
npm run dev
npm run build
npm run preview
```

Commit package-lock.json after the first successful dependency resolution. The website build creates llms.txt and llms-full.txt automatically from the documentation pages. Starlight provides search and discovers sitemap URLs. The build publishes a single sitemap.xml, preserving Astro's generated URL set. If the site grows enough to require multiple sitemap chunks, the build fails rather than dropping URLs.

## GitHub Pages

Target: https://ruchirchawdhry.github.io/copier-npm-module/

In repository Settings → Pages, select GitHub Actions as the source. The Website workflow builds on changes and publishes only from main. The initial standalone build supports bootstrapping the npm lockfile; after committing it, the centralized ci-workflows pages-astro workflow can be used.
