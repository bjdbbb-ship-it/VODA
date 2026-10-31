const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../src/lib/data.ts');
console.log('Verifying:', filePath);

const content = fs.readFileSync(filePath, 'utf-8');
console.log('File size:', (content.length / 1024 / 1024).toFixed(2), 'MB');

// 1. Check syntax / compilation by evaluating or parsing
const dateMatches = [...content.matchAll(/publishedAt:\s*["'](.+?)["']/g)].map(m => m[1]);
const uniqueDates = [...new Set(dateMatches)].sort();
console.log('\n--- [1] 날짜 현황 ---');
console.log('총 기사 발행일 태그 수:', dateMatches.length);
console.log('고유 날짜 수:', uniqueDates.length);
console.log('가장 오래된 날짜:', uniqueDates[0]);
console.log('가장 최신 날짜:', uniqueDates[uniqueDates.length - 1]);

// Check date gaps
const start = new Date(uniqueDates[0]);
const end = new Date(uniqueDates[uniqueDates.length - 1]);
const allExpectedDates = [];
let curr = new Date(start);
while (curr <= end) {
  allExpectedDates.push(curr.toISOString().split('T')[0]);
  curr.setDate(curr.getDate() + 1);
}
const missing = allExpectedDates.filter(d => !uniqueDates.includes(d));
console.log('범위 내 누락 날짜 수:', missing.length);
if (missing.length > 0) {
  console.log('누락 날짜 목록:', missing.slice(0, 10));
}

// 1-1. Target period check (2026-07-14 ~ 2026-10-31)
console.log('\n--- [1-1] 타겟 기간 (2026-07-14 ~ 2026-10-31) 점검 ---');
const tStart = new Date('2026-07-14T00:00:00Z');
const tEnd = new Date('2026-10-31T00:00:00Z');
let tCurr = new Date(tStart);
const missingInTarget = [];
const uniqueDateSet = new Set(uniqueDates);
while (tCurr <= tEnd) {
  const d = tCurr.toISOString().split('T')[0];
  if (!uniqueDateSet.has(d)) missingInTarget.push(d);
  tCurr.setUTCDate(tCurr.getUTCDate() + 1);
}
console.log('타겟 기간 누락 날짜 수:', missingInTarget.length);
if (missingInTarget.length === 0) {
  console.log('✅ 2026-07-14부터 2026-10-31까지 단 하루의 공백 없이 100% 채워졌습니다!');
} else {
  console.log('❌ 누락 날짜:', missingInTarget);
}

console.log('\n--- [2] 식별자 고유성 검사 ---');
const idMatches = [...content.matchAll(/\bid:\s*["'](.+?)["']/g)].map(m => m[1]);
const seenIds = new Set();
const dupIds = [];
idMatches.forEach(id => {
  if (seenIds.has(id)) dupIds.push(id);
  else seenIds.add(id);
});
console.log('총 발견된 ID 수:', idMatches.length);
console.log('중복 ID 수:', dupIds.length);
if (dupIds.length > 0) console.log('중복 IDs (상위 5개):', dupIds.slice(0, 5));

const slugMatches = [...content.matchAll(/\bslug:\s*["'](.+?)["']/g)].map(m => m[1]);
const seenSlugs = new Set();
const dupSlugs = [];
slugMatches.forEach(slug => {
  if (seenSlugs.has(slug)) dupSlugs.push(slug);
  else seenSlugs.add(slug);
});
console.log('총 발견된 Slug 수:', slugMatches.length);
console.log('중복 Slug 수:', dupSlugs.length);
if (dupSlugs.length > 0) console.log('중복 Slugs (상위 5개):', dupSlugs.slice(0, 5));

// 3. Category distribution
console.log('\n--- [3] 카테고리 분포 ---');
const catMatches = [...content.matchAll(/\bcategory:\s*["'](.+?)["']/g)].map(m => m[1]);
const catCounts = {};
catMatches.forEach(c => catCounts[c] = (catCounts[c] || 0) + 1);
console.table(catCounts);

// 4. Check for broken template literals or syntax errors
console.log('\n--- [4] 문법 / 닫힘 태그 검사 ---');
const openBackticks = (content.match(/`/g) || []).length;
console.log('백틱(`) 총 개수 (짝수여야 정상):', openBackticks, openBackticks % 2 === 0 ? '✅ 정상' : '❌ 홀수 (오류 가능성)');

console.log('\n검증 완료!');
