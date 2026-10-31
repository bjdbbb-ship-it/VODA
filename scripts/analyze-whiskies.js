const fs = require('fs');
const path = require('path');

const globalDataPath = path.join(__dirname, '../src/lib/global-data.ts');
const whiskyPoolPath = path.join(__dirname, '../src/lib/whisky-pool.ts');

const globalData = fs.readFileSync(globalDataPath, 'utf-8');
const whiskyPool = fs.readFileSync(whiskyPoolPath, 'utf-8');

console.log('=== 위스키 데이터 분석 ===');

// Function to extract whisky objects roughly
function extractWhiskies(content) {
  const matches = [...content.matchAll(/\{\s*id:\s*["']([^"']+)["'][\s\S]*?name:\s*["']([^"']+)["'][\s\S]*?imageUrl:\s*["']([^"']*)["'][\s\S]*?\}/g)];
  return matches.map(m => {
    const raw = m[0];
    const id = m[1];
    const name = m[2];
    const imageUrl = m[3];
    const typeMatch = raw.match(/type:\s*["']([^"']+)["']/);
    const regionMatch = raw.match(/region:\s*["']([^"']+)["']/);
    const dateMatch = raw.match(/availableDate:\s*["']([^"']+)["']/);
    return {
      id,
      name,
      imageUrl,
      type: typeMatch ? typeMatch[1] : '',
      region: regionMatch ? regionMatch[1] : '',
      availableDate: dateMatch ? dateMatch[1] : ''
    };
  });
}

const gWhiskies = extractWhiskies(globalData);
const pWhiskies = extractWhiskies(whiskyPool);

console.log('global-data 위스키 수:', gWhiskies.length);
console.log('whisky-pool 위스키 수:', pWhiskies.length);

const all = [...gWhiskies, ...pWhiskies];

// 1. 중복 이름 검사
const nameMap = new Map();
const duplicates = [];
all.forEach((w, idx) => {
  const norm = w.name.toLowerCase().trim();
  if (nameMap.has(norm)) {
    duplicates.push({ original: nameMap.get(norm), duplicate: w });
  } else {
    nameMap.set(norm, w);
  }
});
console.log('\n[1] 중복 위스키(이름 기준):', duplicates.length, '개');
duplicates.slice(0, 10).forEach(d => {
  console.log(` - 중복: "${d.duplicate.name}" (ID: ${d.duplicate.id} vs ${d.original.id})`);
});

// 2. 이미지 검사 (빈 이미지, 깨진 이미지, 언스플래시 범용 이미지 등)
console.log('\n[2] 이미지 현황 검사:');
const emptyImages = all.filter(w => !w.imageUrl || w.imageUrl.trim() === '');
console.log(' - 빈 이미지(없음):', emptyImages.length, '개');

const imageCounts = {};
all.forEach(w => {
  if (w.imageUrl) {
    imageCounts[w.imageUrl] = (imageCounts[w.imageUrl] || 0) + 1;
  }
});

const commonImages = Object.entries(imageCounts).filter(([url, count]) => count > 1);
console.log(' - 중복 재사용 이미지 URL 종류:', commonImages.length, '개');
commonImages.sort((a, b) => b[1] - a[1]).slice(0, 5).forEach(([url, count]) => {
  console.log(`   * ${count}회 사용: ${url.substring(0, 80)}...`);
});

// 3. availableDate 현황 (오늘 날짜 2026-10-31 포함)
console.log('\n[3] availableDate 현황:');
const dateCounts = {};
all.forEach(w => {
  const d = w.availableDate || '미지정';
  dateCounts[d] = (dateCounts[d] || 0) + 1;
});
console.log('날짜별 수 (최근 상위):', Object.entries(dateCounts).sort().reverse().slice(0, 10));

