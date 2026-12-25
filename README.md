# Text Shortcuts website

Standalone landing pages and guides in nine languages. The repository contains only the product site. It does not publish to or modify the BRNV Apps website. The company and privacy links point to that external site.

## Local preview

Use Node.js 24 and a static file server. No dependencies are required to build.

```sh
node src/build.mjs
python -m http.server 8080 --directory dist
```

Open http://localhost:8080/ or http://localhost:8080/uk/. Edit the template, prices, styles, scripts and translations in src, then rerun the build.

## Checks

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node src/check.cjs
```

CHROME_BIN can point to an existing Chromium executable.

## Deployment

Publishing is intentionally separate. Set SITE_BASE to the destination origin (HTTPS, no subdirectory) before building and testing. Serve dist at the root of that origin. The default origin is localhost. Coordinate redirects from existing product URLs before moving traffic. No DNS records or deployment credentials are managed here.
