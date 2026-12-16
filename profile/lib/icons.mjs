import * as simpleIcons from 'simple-icons';

const ALIAS_MAP = {
  'node.js': 'siNodedotjs',
  nodejs: 'siNodedotjs',
  'next.js': 'siNextdotjs',
  nextjs: 'siNextdotjs',
  'tailwind css': 'siTailwindcss',
  tailwindcss: 'siTailwindcss',
  tailwind: 'siTailwindcss',
  typescript: 'siTypescript',
  javascript: 'siJavascript',
  react: 'siReact',
  python: 'siPython',
  postgresql: 'siPostgresql',
  postgres: 'siPostgresql',
  mysql: 'siMysql',
  'spring boot': 'siSpringboot',
  springboot: 'siSpringboot',
  spring: 'siSpring',
  'bootstrap 5': 'siBootstrap',
  bootstrap: 'siBootstrap',
  css3: 'siCss',
  'android studio': 'siAndroidstudio',
  androidstudio: 'siAndroidstudio',
  'intellij idea': 'siIntellijidea',
  intellij: 'siIntellijidea',
  tomcat: 'siApachetomcat',
  redis: 'siRedis',
  docker: 'siDocker',
  graphql: 'siGraphql',
  git: 'siGit',
  github: 'siGithub',
  'github actions': 'siGithubactions',
  githubactions: 'siGithubactions',
  linux: 'siLinux',
  figma: 'siFigma',
  vercel: 'siVercel',
  instagram: 'siInstagram',
  gmail: 'siGmail',
  'c++': 'siCplusplus',
  cpp: 'siCplusplus',
  'c#': 'siSharp',
  csharp: 'siSharp',
  go: 'siGo',
  golang: 'siGo',
  rust: 'siRust',
  vue: 'siVuedotjs',
  'vue.js': 'siVuedotjs',
  svelte: 'siSvelte',
  mongodb: 'siMongodb',
  mysql: 'siMysql',
  sqlite: 'siSqlite',
  prisma: 'siPrisma',
  kubernetes: 'siKubernetes',
  terraform: 'siTerraform',
  cloudflare: 'siCloudflare',
  supabase: 'siSupabase',
  firebase: 'siFirebase',
  astro: 'siAstro',
  vite: 'siVite',
  bun: 'siBun',
  deno: 'siDeno',
  css: 'siCss',
  html: 'siHtml5',
  html5: 'siHtml5',
  x: 'siX',
  twitter: 'siX',
  youtube: 'siYoutube',
};

/**
 * Simple 24x24 line-icon fallbacks when simple-icons does not include an icon.
 */
const LINE_FALLBACKS = {
  linkedin: [
    '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<line x1="8" y1="10.5" x2="8" y2="17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    '<circle cx="8" cy="7.5" r="1" fill="currentColor"/>',
    '<path d="M12 17v-6.5M12 13a3 3 0 0 1 5 2.2V17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  ].join(''),
  email: [
    '<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<path d="M4 6.5l8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  ].join(''),
  mail: [
    '<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<path d="M4 6.5l8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  ].join(''),
  aws: [
    '<path d="M5 14.5c2.2 2 5 3 7 3s4.8-1 7-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    '<path d="M17.5 13.5l2 1-0.5 2.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    '<path d="M6.5 11L8.5 5.5L10.5 11M7.2 9.2h2.6M12.5 5.5l1.2 5.5l1.3-3.5l1.3 3.5l1.2-5.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  ].join(''),
  vscode: [
    '<path d="M16.5 3.5L20 5.2v13.6l-3.5 1.7L7.5 12l9-8.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    '<path d="M4 8.5l4.5 3.5L4 15.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  ].join(''),
  java: [
    '<path d="M7 14h8v2a4 4 0 0 1-8 0v-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    '<path d="M15 14h1.5a2 2 0 0 1 0 4H15" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<path d="M9.5 10.5c0-1.5 2-2 2-3.5M12.5 10.5c0-1.5 2-2 2-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  ].join(''),
  sql: [
    '<ellipse cx="12" cy="6" rx="7" ry="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<path d="M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  ].join(''),
  'rest api': [
    '<path d="M8 7L4 12l4 5M16 7l4 5-4 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    '<path d="M13.5 6.5l-3 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  ].join(''),
  'jsp & servlet': [
    '<rect x="4" y="4" width="16" height="6" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<rect x="4" y="14" width="16" height="6" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<circle cx="7.5" cy="7" r="1" fill="currentColor"/><circle cx="7.5" cy="17" r="1" fill="currentColor"/>',
  ].join(''),
  globe: [
    '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<ellipse cx="12" cy="12" rx="4" ry="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    '<line x1="3.8" y1="12" x2="20.2" y2="12" stroke="currentColor" stroke-width="1.6"/>',
  ].join(''),
  default: [
    '<rect x="3" y="4" width="18" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    '<path d="M8 9.5l3 2.5-3 2.5M13 14.5h3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  ].join(''),
};

function toSimpleIconExportName(name) {
  const cleaned = name
    .toLowerCase()
    .replace(/\+/g, 'plus')
    .replace(/#/g, 'sharp')
    .replace(/\./g, 'dot')
    .replace(/[^a-z0-9]/g, '');
  if (!cleaned) return '';
  return 'si' + cleaned[0].toUpperCase() + cleaned.slice(1);
}

/**
 * Render an inline SVG <g> icon scaled to `size` at `(x, y)` in `color`.
 */
export function renderIcon(name, { x = 0, y = 0, size = 24, color = 'currentColor' } = {}) {
  const lower = String(name || '').trim().toLowerCase();
  const aliasKey = ALIAS_MAP[lower] || toSimpleIconExportName(lower);
  const si = aliasKey ? simpleIcons[aliasKey] : null;
  const scale = size / 24;

  if (si?.path) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${si.path}" fill="${color}"/></g>`;
  }

  const fallback = LINE_FALLBACKS[lower] || LINE_FALLBACKS.default;
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})" color="${color}">${fallback}</g>`;
}
