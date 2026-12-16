import { mulberry32 } from './svg-base.mjs';

/**
 * Deterministic sample GitHub metrics used only when profile/data/github.json
 * has not been fetched yet. Cards using this data display a "Sample data" badge.
 */
export function buildSampleGithubData(username = 'your-username') {
  const rand = mulberry32(20261216);
  const weeks = [];
  const totalWeeks = 53;
  const start = new Date(Date.UTC(2025, 11, 14));

  // Create a visible 21-day longest streak in weeks 30..32 and an 8-day current streak at the end
  let totalContributions = 0;
  const allDays = [];

  for (let w = 0; w < totalWeeks; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const idx = w * 7 + d;
      const dt = new Date(start.getTime() + idx * 86400000);
      const dateStr = dt.toISOString().slice(0, 10);

      let count = 0;
      const inLongest = idx >= 210 && idx <= 230;
      const inCurrent = idx >= totalWeeks * 7 - 8;

      if (inLongest) {
        count = 4 + Math.floor(rand() * 10);
      } else if (inCurrent) {
        count = 3 + Math.floor(rand() * 7);
      } else {
        const roll = rand();
        if (roll > 0.36) {
          count = 1 + Math.floor(Math.pow(rand(), 1.6) * 12);
        }
      }

      const level =
        count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 9 ? 3 : 4;
      totalContributions += count;
      const entry = { date: dateStr, count, level };
      days.push(entry);
      allDays.push(entry);
    }
    weeks.push(days);
  }

  return {
    isSample: true,
    username,
    followers: 42,
    stats: {
      commits: 648,
      pullRequests: 39,
      issues: 24,
      stars: 118,
      repos: 27,
    },
    calendar: {
      totalContributions,
      weeks,
      streaks: {
        current: {
          length: 8,
          start: allDays[allDays.length - 8].date,
          end: allDays[allDays.length - 1].date,
        },
        longest: {
          length: 21,
          start: allDays[210].date,
          end: allDays[230].date,
        },
      },
    },
    languages: [
      { name: 'TypeScript', color: '#3178c6', percent: 42 },
      { name: 'JavaScript', color: '#f1e05a', percent: 26 },
      { name: 'Python', color: '#3572A5', percent: 16 },
      { name: 'CSS', color: '#563d7c', percent: 10 },
      { name: 'Shell', color: '#89e051', percent: 6 },
    ],
  };
}
