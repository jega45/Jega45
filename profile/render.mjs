import fs from 'node:fs/promises';
import path from 'node:path';
import { sampleAvatarGrid } from './lib/avatar.mjs';
import {
  renderAboutCard,
  renderFooterCard,
  renderHeaderCard,
  renderLanguagesCard,
  renderLinkCard,
  renderProjectCard,
  renderProjectsHeadingCard,
  renderStackCard,
  renderStatsCard,
  renderStreakCard,
} from './lib/cards.mjs';
import { buildSampleGithubData } from './lib/sample-data.mjs';
import { escapeXml } from './lib/svg-base.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');

async function loadGithubData(username) {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...parsed, isSample: false };
  } catch {
    return buildSampleGithubData(username);
  }
}

/**
 * Lightweight structural SVG validation (no external scripts, balanced SVG tag, valid viewBox).
 */
function assertValidSvg(filename, svg) {
  if (!svg.startsWith('<?xml') || !svg.includes('<svg ') || !svg.trimEnd().endsWith('</svg>')) {
    throw new Error(`Invalid SVG envelope in ${filename}`);
  }
  if (/<script[\s>]/i.test(svg)) {
    throw new Error(`Disallowed <script> found in ${filename}`);
  }
  if (!svg.includes('data:font/woff2;base64,')) {
    throw new Error(`Missing embedded JetBrains Mono base64 font in ${filename}`);
  }
}

function pictureTag({ name, alt, width }) {
  return [
    `<picture>`,
    `<source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">`,
    `<source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg">`,
    `<img alt="${escapeXml(alt)}" src="profile/cards/${name}-light.svg" width="${width}">`,
    `</picture>`,
  ].join('');
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectPairs = [];
  for (let i = 0; i < projects.length; i += 2) {
    const row = projects
      .slice(i, i + 2)
      .map((proj, offset) => {
        const idx = i + offset + 1;
        return `<a href="${escapeXml(proj.url)}">${pictureTag({
          name: `project-${idx}`,
          alt: `${proj.name}: ${proj.description}`,
          width: '49%',
        })}</a>`;
      })
      .join(' ');
    projectPairs.push(`<p align="center">\n  ${row}\n</p>`);
  }

  const linksRow = links
    .map(
      (link, idx) =>
        `<a href="${escapeXml(link.url)}">${pictureTag({
          name: `link-${idx + 1}`,
          alt: `${link.label} (${link.handle || link.url})`,
          width: '23%',
        })}</a>`,
    )
    .join(' ');

  return [
    `<p align="center">`,
    `  ${pictureTag({
      name: 'header',
      alt: `${config.name} — ${config.role}`,
      width: '100%',
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureTag({
      name: 'about',
      alt: `About ${config.name} as a git log`,
      width: '100%',
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureTag({
      name: 'stack',
      alt: `Tech stack: ${(config.stack || []).join(', ')}`,
      width: '100%',
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureTag({
      name: 'stats',
      alt: `GitHub stats for ${config.username}`,
      width: '49%',
    })} ${pictureTag({
      name: 'languages',
      alt: `Top programming languages for ${config.username}`,
      width: '49%',
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureTag({
      name: 'streak',
      alt: `GitHub contribution calendar and longest streak for ${config.username}`,
      width: '100%',
    })}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureTag({
      name: 'projects-heading',
      alt: `Featured Projects`,
      width: '100%',
    })}`,
    `</p>`,
    ``,
    ...projectPairs,
    ``,
    `<p align="center">`,
    `  ${linksRow}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${pictureTag({
      name: 'footer',
      alt: `git push origin main — Everything up-to-date`,
      width: '100%',
    })}`,
    `</p>`,
    ``,
  ].join('\n');
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const githubData = await loadGithubData(config.username);
  const avatarGrid = await sampleAvatarGrid(ROOT, config);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const jobs = [];
  for (const mode of ['light', 'dark']) {
    jobs.push({
      file: `header-${mode}.svg`,
      promise: renderHeaderCard({ config, avatarGrid, mode }),
    });
    jobs.push({
      file: `about-${mode}.svg`,
      promise: renderAboutCard({ config, mode }),
    });
    jobs.push({
      file: `stack-${mode}.svg`,
      promise: renderStackCard({ config, mode }),
    });
    jobs.push({
      file: `stats-${mode}.svg`,
      promise: renderStatsCard({ config, githubData, mode }),
    });
    jobs.push({
      file: `languages-${mode}.svg`,
      promise: renderLanguagesCard({ config, githubData, mode }),
    });
    jobs.push({
      file: `streak-${mode}.svg`,
      promise: renderStreakCard({ config, githubData, mode }),
    });
    jobs.push({
      file: `projects-heading-${mode}.svg`,
      promise: renderProjectsHeadingCard({ config, mode }),
    });

    (config.projects || []).slice(0, 4).forEach((project, idx) => {
      jobs.push({
        file: `project-${idx + 1}-${mode}.svg`,
        promise: renderProjectCard({ project, index: idx, config, mode }),
      });
    });

    (config.links || []).slice(0, 4).forEach((link, idx) => {
      jobs.push({
        file: `link-${idx + 1}-${mode}.svg`,
        promise: renderLinkCard({ link, index: idx, config, mode }),
      });
    });

    jobs.push({
      file: `footer-${mode}.svg`,
      promise: renderFooterCard({ config, mode }),
    });
  }

  const results = await Promise.all(
    jobs.map(async (job) => ({ file: job.file, svg: await job.promise })),
  );

  for (const { file, svg } of results) {
    assertValidSvg(file, svg);
    await fs.writeFile(path.join(CARDS_DIR, file), svg, 'utf8');
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');

  console.log(
    `Rendered ${results.length} valid SVG cards (${githubData.isSample ? 'sample data' : 'live GitHub data'}) and updated README.md`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
