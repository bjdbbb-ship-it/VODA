const fs = require('fs');
const path = require('path');

const content = fs.readFileSync(path.join(process.cwd(), 'src/lib/data.ts'), 'utf-8');

// Extract all titles
const titleMatches = [...content.matchAll(/title:\s*["'](.+?)["'],/g)].map(m => m[1]);
const seenTitles = {};
const dupTitles = [];
titleMatches.forEach(t => {
  if (seenTitles[t]) dupTitles.push(t);
  else seenTitles[t] = true;
});

console.log('Total articles:', titleMatches.length);
console.log('Duplicate title count:', dupTitles.length);
if (dupTitles.length > 0) {
  console.log('Duplicate titles:');
  dupTitles.forEach(t => console.log(' -', t));
}

// Get all dates sorted
const dateMatches = [...content.matchAll(/publishedAt:\s*["'](.+?)["']/g)].map(m => m[1]);
const sorted = [...new Set(dateMatches)].sort();
console.log('\nFirst date:', sorted[0]);
console.log('Latest date:', sorted[sorted.length-1]);
console.log('Last 10 unique dates:', sorted.slice(-10));

// Check today (KST)
const today = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().split('T')[0];
const hasToday = dateMatches.some(d => d === today);
console.log(`\nHas today (${today}):`, hasToday);

// Check how many articles are missing (from latest to today)
const latest = sorted[sorted.length-1];
console.log('Days gap since latest:', Math.floor((new Date(today) - new Date(latest)) / (1000*60*60*24)));
