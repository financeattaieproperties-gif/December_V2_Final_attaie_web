#!/usr/bin/env node
/**
 * Automatic Sitemap.xml Crawler & Generator for Attaie Properties
 *
 * Crawls Properties, Projects, Careers, and Agents from:
 *   1. Live PHP API endpoints ({API_BASE}/get-properties.php, get-projects.php, get-careers.php, get-agents.php)
 *   2. Local SQL schema/migrations & seed data fallback when building offline
 * Historical seed fallback is retired. Empty catalogs stay empty; unavailable
 * endpoints are reported and never replaced with sample detail pages.
 *
 * Generates a standards-compliant Sitemap 0.9 + Google Image Sitemap 1.1 XML file at:
 *   - public/sitemap.xml (and dist/sitemap.xml if dist/ exists)
 *   - public/sitemap-status.json (and dist/sitemap-status.json if dist/ exists)
 *
 * Usage:
 *   node scripts/generate-sitemap.mjs
 *   SITE_URL=https://www.attaieproperties.com API_URL=https://www.attaieproperties.com/api node scripts/generate-sitemap.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const SITE_URL = (process.env.SITE_URL || process.env.VITE_SITE_URL || 'https://attaieproperties.com').replace(/\/+$/, '');
const API_BASE = (process.env.API_URL || process.env.VITE_API_URL || `${SITE_URL}/api`).replace(/\/+$/, '');
const TODAY = new Date().toISOString().slice(0, 10);
const NOW_ISO = new Date().toISOString();

const STATIC_ROUTES = [
  { path: '/',           changefreq: 'daily',   priority: '1.0', title: 'Home — Attaie Properties' },
  { path: '/properties', changefreq: 'daily',   priority: '0.9', title: 'Properties for Sale & Rent in Kabul' },
  { path: '/projects',   changefreq: 'weekly',  priority: '0.8', title: 'Real Estate Development Projects in Kabul' },
  { path: '/careers',    changefreq: 'daily',   priority: '0.8', title: 'Careers & Job Openings — Attaie Properties' },
  { path: '/agents',     changefreq: 'weekly',  priority: '0.7', title: 'Property Advisors & Agents' },
  { path: '/about',      changefreq: 'monthly', priority: '0.6', title: 'About Attaie Properties' },
  { path: '/contact',    changefreq: 'monthly', priority: '0.7', title: 'Contact Attaie Properties Kabul' },
];

// Fallback seed data matching the application catalog when building without a live database connection
// Bundled examples were removed: only records returned by the configured catalog may be indexed.

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toIsoDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return TODAY;
  const match = dateStr.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : TODAY;
}

function toAbsoluteUrl(urlOrPath) {
  if (!urlOrPath || typeof urlOrPath !== 'string') return null;
  const trimmed = urlOrPath.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${SITE_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

async function fetchJsonFromCandidates(endpoint) {
  const candidates = [
    `${API_BASE}/${endpoint}`,
  ];

  for (const url of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('json')) continue;
      const data = await res.json();
      if (Array.isArray(data)) {
        return data;
      }
    } catch {
      // try next candidate
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function crawlAndGenerateSitemap() {
  const [liveProperties, liveProjects, liveCareers, liveAgents] = await Promise.all([
    fetchJsonFromCandidates('get-properties.php'),
    fetchJsonFromCandidates('get-projects.php'),
    fetchJsonFromCandidates('get-careers.php'),
    fetchJsonFromCandidates('get-agents.php'),
  ]);

  const properties = liveProperties ?? [];
  const projects = liveProjects ?? [];
  const careers = liveCareers ?? [];
  const agents = liveAgents ?? [];

  const entries = [];
  let propertyCount = 0;
  let projectCount = 0;
  let careerCount = 0;
  let agentCount = 0;

  // 1. Core Static Pages
  for (const route of STATIC_ROUTES) {
    entries.push({
      loc: `${SITE_URL}${route.path}`,
      lastmod: TODAY,
      changefreq: route.changefreq,
      priority: route.priority,
      category: 'static',
      title: route.title,
      images: [],
    });
  }

  // 2. Crawled Properties (/properties/:id)
  for (const prop of properties) {
    const id = Number(prop?.id);
    if (!Number.isInteger(id) || id <= 0) continue;
    propertyCount++;

    const images = [];
    const primaryImg = toAbsoluteUrl(prop.image_url);
    if (primaryImg) {
      images.push({
        loc: primaryImg,
        title: `${prop.title || `Property #${id}`}${prop.serial_number ? ` (${prop.serial_number})` : ''}`,
        caption: prop.location ? `${prop.title || 'Property'} in ${prop.location}` : (prop.title || 'Attaie Properties Listing'),
      });
    }
    if (Array.isArray(prop.gallery_images)) {
      for (const gUrl of prop.gallery_images.slice(0, 5)) {
        const abs = toAbsoluteUrl(gUrl);
        if (abs && !images.some((img) => img.loc === abs)) {
          images.push({
            loc: abs,
            title: `${prop.title || `Property #${id}`} — Gallery`,
            caption: prop.location || 'Kabul, Afghanistan',
          });
        }
      }
    }

    const isAvailable = !prop.status || prop.status === 'available';
    entries.push({
      loc: `${SITE_URL}/properties/${id}`,
      lastmod: toIsoDate(prop.updated_at || prop.created_at),
      changefreq: isAvailable ? 'daily' : 'weekly',
      priority: isAvailable ? '0.85' : '0.70',
      category: 'properties',
      title: prop.title || `Property #${id}`,
      images,
    });
  }

  // 3. Crawled Projects (/projects/:id)
  for (const proj of projects) {
    const id = Number(proj?.id);
    if (!Number.isInteger(id) || id <= 0) continue;
    projectCount++;

    const images = [];
    const primaryImg = toAbsoluteUrl(proj.image_url);
    if (primaryImg) {
      images.push({
        loc: primaryImg,
        title: proj.name || `Project #${id}`,
        caption: proj.location ? `${proj.name || 'Development Project'} — ${proj.location}` : (proj.name || 'Attaie Properties Project'),
      });
    }
    if (proj.masterplan_image) {
      const mpUrl = toAbsoluteUrl(proj.masterplan_image);
      if (mpUrl && !images.some((img) => img.loc === mpUrl)) {
        images.push({
          loc: mpUrl,
          title: `${proj.name || `Project #${id}`} Masterplan`,
          caption: `Architectural Masterplan — ${proj.name || 'Project'}`,
        });
      }
    }

    entries.push({
      loc: `${SITE_URL}/projects/${id}`,
      lastmod: toIsoDate(proj.updated_at || proj.created_at),
      changefreq: 'weekly',
      priority: '0.85',
      category: 'projects',
      title: proj.name || `Project #${id}`,
      images,
    });
  }

  // 4. Crawled Career Announcements (/careers/:id)
  for (const job of careers) {
    const id = Number(job?.id);
    if (!Number.isInteger(id) || id <= 0) continue;
    if (job.status && job.status === 'draft') continue;
    careerCount++;

    const isOpen = !job.status || job.status === 'published';
    entries.push({
      loc: `${SITE_URL}/careers/${id}`,
      lastmod: toIsoDate(job.updated_at || job.created_at),
      changefreq: isOpen ? 'daily' : 'weekly',
      priority: isOpen ? '0.75' : '0.55',
      category: 'careers',
      title: job.title || `Career Opportunity #${id}`,
      images: [],
    });
  }

  // 5. Crawled Published Agents (/agents/:id)
  for (const agent of agents) {
    const id = Number(agent?.id);
    if (!Number.isInteger(id) || id <= 0 || agent?.published === false) continue;
    agentCount++;

    const images = [];
    const portraitUrl = toAbsoluteUrl(agent.portrait_url);
    if (portraitUrl) {
      images.push({
        loc: portraitUrl,
        title: `${agent.name || `Agent #${id}`} — ${agent.role || 'Property Advisor'}`,
        caption: `${agent.name || 'Agent'} at Attaie Properties`,
      });
    }

    entries.push({
      loc: `${SITE_URL}/agents/${id}`,
      lastmod: toIsoDate(agent.updated_at || agent.created_at),
      changefreq: 'monthly',
      priority: '0.65',
      category: 'agents',
      title: agent.name || `Agent #${id}`,
      images,
    });
  }

  const xmlLines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ];

  for (const entry of entries) {
    xmlLines.push('  <url>');
    xmlLines.push(`    <loc>${escapeXml(entry.loc)}</loc>`);
    xmlLines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
    xmlLines.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`);
    xmlLines.push(`    <priority>${escapeXml(entry.priority)}</priority>`);

    if (Array.isArray(entry.images) && entry.images.length > 0) {
      for (const img of entry.images) {
        xmlLines.push('    <image:image>');
        xmlLines.push(`      <image:loc>${escapeXml(img.loc)}</image:loc>`);
        if (img.title) {
          xmlLines.push(`      <image:title>${escapeXml(img.title)}</image:title>`);
        }
        if (img.caption) {
          xmlLines.push(`      <image:caption>${escapeXml(img.caption)}</image:caption>`);
        }
        xmlLines.push('    </image:image>');
      }
    }

    xmlLines.push('  </url>');
  }

  xmlLines.push('</urlset>');
  xmlLines.push('');

  const xmlContent = xmlLines.join('\n');

  const crawlReport = {
    catalog_status: Object.fromEntries(Object.entries({ properties: liveProperties, projects: liveProjects, careers: liveCareers, agents: liveAgents }).map(([name, records]) => [name, records === null ? 'unavailable' : 'loaded'])),
    generated_at: NOW_ISO,
    canonical_base_url: SITE_URL,
    sitemap_url: `${SITE_URL}/sitemap.xml`,
    counts: {
      static: STATIC_ROUTES.length,
      properties: propertyCount,
      projects: projectCount,
      careers: careerCount,
      agents: agentCount,
      total: entries.length,
    },
    urls: entries.map((e) => ({
      loc: e.loc,
      lastmod: e.lastmod,
      changefreq: e.changefreq,
      priority: e.priority,
      category: e.category,
      title: e.title,
      image_count: Array.isArray(e.images) ? e.images.length : 0,
    })),
  };

  const publicDir = path.join(ROOT_DIR, 'public');
  try {
    fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xmlContent, 'utf8');
    fs.writeFileSync(path.join(publicDir, 'sitemap-status.json'), JSON.stringify(crawlReport, null, 2), 'utf8');
  } catch (err) {
    console.warn(`[sitemap] Warning: public/sitemap.xml write deferred: ${err.message}`);
  }

  const distDir = path.join(ROOT_DIR, 'dist');
  if (fs.existsSync(distDir)) {
    try {
      fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xmlContent, 'utf8');
      fs.writeFileSync(path.join(distDir, 'sitemap-status.json'), JSON.stringify(crawlReport, null, 2), 'utf8');
    } catch (err) {
      console.warn(`[sitemap] Warning: dist/sitemap.xml write deferred: ${err.message}`);
    }
  }

  console.log(
    `[sitemap] Crawled & generated sitemap.xml with ${entries.length} URLs (${STATIC_ROUTES.length} static, ${propertyCount} properties, ${projectCount} projects, ${careerCount} careers, ${agentCount} agents).`
  );
}

crawlAndGenerateSitemap();
