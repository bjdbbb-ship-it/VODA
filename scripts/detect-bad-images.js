const fs = require('fs');
const path = require('path');

const gPath = path.join(__dirname, '../src/lib/global-data.ts');
const pPath = path.join(__dirname, '../src/lib/whisky-pool.ts');

const gContent = fs.readFileSync(gPath, 'utf-8');
const pContent = fs.readFileSync(pPath, 'utf-8');

function extractWhiskiesRobust(content, file) {
  const result = [];
  const lines = content.split('\n');
  let current = null;
  for (const line of lines) {
    const idM = line.match(/id:\s*"([^"]+)"/);
    if (idM) {
      if (current) result.push(current);
      current = { id: idM[1], file };
    }
    if (!current) continue;
    const nameM = line.match(/name:\s*"([^"]+)"/);
    if (nameM) current.name = nameM[1];
    const imgM = line.match(/imageUrl:\s*"([^"]+)"/);
    if (imgM) current.imageUrl = imgM[1];
    const typeM = line.match(/type:\s*"([^"]+)"/);
    if (typeM) current.type = typeM[1];
    const regionM = line.match(/region:\s*"([^"]+)"/);
    if (regionM) current.region = regionM[1];
  }
  if (current) result.push(current);
  return result;
}

const all = [...extractWhiskiesRobust(gContent, 'global-data'), ...extractWhiskiesRobust(pContent, 'whisky-pool')];

console.log('총 위스키 수:', all.length);

// Unsplash ID 추출하여 검사
const suspectIds = [
  'photo-1461896836934-ffe607ba8211', // running track
  'photo-1506744038136-46273834b3fb', // yosemite
  'photo-1560512823-829485b8bf24', // real estate keys
  'photo-1519692933481-e162a57d6721', // rain street
  'photo-1520174691701-bc555a3404ca', // city street
  'photo-1532634922-8fe0b757fb13', // generic
  'photo-1594498653385-d5172c532c00', // generic
  'photo-1597075687490-8f673c6c17f6', // generic
];

const badWhiskies = all.filter(w => {
  const url = w.imageUrl || '';
  if (!url.startsWith('http')) return true;
  if (!url.includes('.jpg') && !url.includes('.png') && !url.includes('unsplash') && !url.includes('images.')) return true;
  return suspectIds.some(id => url.includes(id));
});

console.log('\n❌ 내용과 전혀 맞지 않거나 잘못된 이미지 위스키들:');
badWhiskies.forEach(w => {
  console.log(`- [${w.id}] ${w.name}`);
  console.log(`  URL: ${w.imageUrl}`);
});

// 중복 사용된 Unsplash 이미지 그룹핑
const unsplashGroups = {};
all.forEach(w => {
  if (w.imageUrl && w.imageUrl.includes('unsplash.com')) {
    const baseId = w.imageUrl.split('?')[0];
    unsplashGroups[baseId] = unsplashGroups[baseId] || [];
    unsplashGroups[baseId].push(w);
  }
});

console.log('\n🔁 중복 사용된 Unsplash 베이스 이미지들:');
Object.entries(unsplashGroups).filter(([id, list]) => list.length > 1).forEach(([id, list]) => {
  console.log(`\nBase: ${id} (${list.length}회 중복)`);
  list.forEach(w => console.log(`  - [${w.id}] ${w.name}`));
});
