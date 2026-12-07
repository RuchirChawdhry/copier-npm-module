---
title: Contributing
description: Validate changes to the Copier template itself.
---

## Template development

From a clone of the source repository:

```sh
uv run --no-project --with-requirements tests/requirements.txt pytest -q
```

CI renders the template with local MCP enabled and disabled, installs dependencies and runs package validation. Review the [Actions results](https://github.com/RuchirChawdhry/copier-npm-module/actions) before declaring changes complete.

## Documentation

The site lives in website/, outside the template/ directory.

```sh
cd website
npm install
npm run dev
npm run build
npm run preview
```

Edit Markdown and MDX files in src/content/docs/. The build generates llms.txt and llms-full.txt from those pages. Do not modify generated outputs.
