const fs = require('fs');
const path = require('path');

const pContent = fs.readFileSync(path.join(__dirname, '../src/lib/whisky-pool.ts'), 'utf-8');
const gContent = fs.readFileSync(path.join(__dirname, '../src/lib/global-data.ts'), 'utf-8');

const todayStr = process.argv[2] || new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().split('T')[0];
console.log(`=== 가치판단(Value) 오늘의 업데이트 위스키 (${todayStr}) 검증 ===`);

const matches = [...pContent.matchAll(/\{\s*id:\s*"([^"]+)"[\s\S]*?name:\s*"([^"]+)"[\s\S]*?availableDate:\s*"([^"]+)"[\s\S]*?basePrice:\s*(\d+)[\s\S]*?imageUrl:\s*"([^"]+)"/g)];

const todayWhiskies = matches.filter(m => m[3] === todayStr);

console.log(`오늘(${todayStr}) 날짜로 등록된 신규 위스키: ${todayWhiskies.length}개\n`);
todayWhiskies.forEach((m, idx) => {
  console.log(`${idx + 1}. [${m[1]}] ${m[2]}`);
  console.log(`   가격: $${m[4]} | 이미지: ${m[5].substring(0, 60)}...`);
});
