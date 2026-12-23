import type { APIRoute } from 'astro';

// Include the site's static pages, excluding error pages.
const pages = import.meta.glob(['./**/*.astro', '!./404.astro', '!./500.astro']);

export const GET: APIRoute = ({ site }) => {
  const entries = Object.keys(pages).sort().map(file => {
    const slug = file.slice(2, -6);
    const url = new URL(slug === 'index' ? '/' : `/${slug}/`, site);
    return `  <url><loc>${url}</loc></url>`;
  });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
};
