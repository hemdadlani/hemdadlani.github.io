# hemdadlani.github.io

Source code for [my personal website](https://hemdadlani.github.io/). Astro generates a static site that runs on GitHub Pages. Interactive features like the command palette and Lorenz attractor run in the browser.

## Features

- **Command palette** — Press `Ctrl+K` or `⌘K`, or use the search icon, to find pages and actions. Use the arrow keys to move through results, Enter to select, and Escape to close.
- **Interactive Lorenz attractor** — Click the blue period at the end of any page heading to open the simulation. Adjust σ, ρ, and β, rotate the trajectory, or pause to inspect the coordinates. The [simulation code](src/lorenz.ts) loads on demand and uses the midpoint method to solve the Lorenz equations.
- **Timelines** — Browse projects by date and expand coursework by semester. The latest semester at each school opens by default.
- **Appearance and navigation** — The site follows the system color scheme until you choose a theme. It remembers that choice across visits and respects reduced-motion preferences for page transitions and the simulation.
- **Search and sharing** — The build generates a sitemap and `robots.txt`. Public pages include canonical URLs and Open Graph metadata for link previews.

## Stack

| Area | Tools |
| --- | --- |
| Static pages and client-side navigation | Astro 7 and Astro’s ClientRouter |
| Styling | Tailwind CSS 4 and scoped CSS |
| Interactions and visualization | TypeScript, native HTML dialogs, and the Canvas 2D API |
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
| `npm run build` | Generate the production site in `dist/`. |
| `npm run preview` | Serve the most recent production build locally. |

## Project structure

- [`src/pages/`](src/pages/) contains the page routes, sitemap, and crawler instructions.
- [`src/layouts/Site.astro`](src/layouts/Site.astro) defines the shared navigation, footer, theme controls, and metadata.
- [`src/components/`](src/components/) contains the page heading, command palette, and Lorenz dialog.
- [`src/styles/global.css`](src/styles/global.css) defines the color themes, typography, and page transitions.
- [`public/`](public/) holds the favicon and social preview image.

## Deployment

The [GitHub Actions workflow](.github/workflows/pages.yml) builds and deploys the site to GitHub Pages on every push to `main`. It can also be run manually from the Actions tab.
