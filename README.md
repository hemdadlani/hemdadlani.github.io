# hemdadlani.github.io

Source code for [my personal website](https://hemdadlani.github.io/). Astro builds the site as static HTML, CSS, and JavaScript for GitHub Pages. The simulations run entirely in the browser.

## Features

- **Command palette** — Press `Ctrl+K` or `⌘+K`, or use the search icon, to find pages and actions. Use the arrow keys to move through results, Enter to select, and Escape to close.
- **Lorenz attractor** — Select the blue period in a page heading to load the [Canvas simulation](src/lorenz.ts). Adjust σ, ρ, and β, drag to rotate, or scroll to zoom. Back and Forward close and reopen the visualization.
- **[Mathematical modeling](src/pages/projects/modeling.astro)** — Three SVG simulations demonstrate planetary orbits, cycloids, and epicycloids. The controls let you change orbital eccentricity, scrub through a wheel’s rotation, and compare curves at different radius ratios.
- **[LeanProofs](src/pages/projects/leanproofs.astro)** — A project page connects worked examples to research notes and Lean 4 proofs in a [separate repository](https://github.com/hemdadlani/LeanProofs).
- **Timelines** — Projects are organized by date. Coursework expands by semester, with the latest term at each school open by default. Printing includes all semesters.
- **Preferences** — The site follows the system color scheme until you choose a theme. The Berkeley clock switches between 12- and 24-hour time. Both preferences persist locally. Reduced-motion settings disable simulation autoplay and animated page transitions.
- **Search and sharing** — The build generates a sitemap and `robots.txt`. Public pages include canonical URLs and Open Graph metadata using a shared [1200 × 630 preview](public/share.png).

## Stack

| Area | Tools |
| --- | --- |
| Static pages and client-side navigation | Astro 7 and Astro’s ClientRouter |
| Styling | Tailwind CSS 4 and scoped CSS |
| Interactions and visualization | TypeScript, custom elements, native HTML dialogs, SVG, and Canvas 2D |
| Typography | Self-hosted Newsreader and Inter variable fonts via Fontsource |
| Hosting and deployment | GitHub Pages and GitHub Actions |

## Local development

Use Node.js 24 to match [`.nvmrc`](.nvmrc) and the deployment workflow. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Astro, usually [localhost:4321](http://localhost:4321/).

| Command | Purpose |
| --- | --- |
| `npm run check` | Check Astro components and TypeScript for errors. |
| `npm run build` | Run `astro check` and generate the production site in `dist/` if checks pass. |
| `npm run preview` | Serve the most recent production build locally. |

## Working on the site

- [`src/pages/`](src/pages/) contains the routes. Update the timelines in [`education.astro`](src/pages/education.astro) and [`projects.astro`](src/pages/projects.astro). Project detail pages live in [`src/pages/projects/`](src/pages/projects/).
- [`src/layouts/Site.astro`](src/layouts/Site.astro) defines the shared navigation, footer, theme controls, and metadata.
- [`src/components/`](src/components/) contains the page heading, command palette, and Lorenz dialog. The palette inherits the main navigation links. Add secondary destinations in [`Palette.astro`](src/components/Palette.astro).
- [`src/styles/global.css`](src/styles/global.css) defines the color themes, typography, and page transitions.
- [`public/`](public/) holds the favicon and social preview image.

## Deployment

The [GitHub Actions workflow](.github/workflows/pages.yml) builds and deploys the site to GitHub Pages on every push to `main`. It can also be run manually from the Actions tab.

To check a release locally, run `npm run build` followed by `npm run preview`. Rebuild after editing source files because the preview serves the contents of `dist/`.

### Public résumé

The Pages build runs on `main`. If the token is missing or the new PDF cannot be downloaded or validated, the build tries the currently published `https://hemdadlani.github.io/resume.pdf`. If neither copy passes validation, deployment continues without the homepage link. To intentionally remove the résumé, set the Actions repository variable `DISABLE_RESUME` to `true` and redeploy. Local builds require no credentials.

1. Review the public PDF before enabling deployment. The source repository must have a file at `public/resume.pdf` on `main`.
2. In this repository, set `RESUME_READ_TOKEN` to a fine-grained token with read-only Contents access to the résumé repository. Run the Pages workflow manually and check `/resume.pdf`.
3. For automatic updates, the résumé repository can dispatch `pages.yml` on `main` when the public PDF changes. Store `WEBSITE_DEPLOY_TOKEN` there with Actions read and write access to this website repository.

Only the download step receives the read token. After validation the build sets `PUBLIC_HAS_RESUME=true` to show the link. Astro copies the ignored PDF into the public site. Validation checks file format, not personal information. Never commit credentials or copy a private résumé into `public/`.
