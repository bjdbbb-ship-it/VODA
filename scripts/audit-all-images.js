const fs = require('fs');
const path = require('path');

const gPath = path.join(__dirname, '../src/lib/global-data.ts');
const pPath = path.join(__dirname, '../src/lib/whisky-pool.ts');

const gContent = fs.readFileSync(gPath, 'utf-8');
const pContent = fs.readFileSync(pPath, 'utf-8');

function parseWhiskies(content, fileLabel) {
  const list = [];
  // Split by id: "
  const parts = content.split(/\{\s*id:\s*["']/);
  parts.slice(1).forEach((part, i) => {
    const id = part.split(/["']/)[0];
    const nameMatch = part.match(/name:\s*["']([^"']+)["']/);
    const imgMatch = part.match(/imageUrl:\s*["']([^"']*)["']/);
    const typeMatch = part.match(/type:\s*["']([^"']+)["']/);
    const regionMatch = part.match(/region:\s*["']([^"']+)["']/);
    const dateMatch = part.match(/availableDate:\s*["']([^"']+)["']/);
    const descMatch = part.match(/description:\s*["']([^"']+)["']/);

    if (nameMatch) {
      list.push({
        file: fileLabel,
        id,
        name: nameMatch[1],
        imageUrl: imgMatch ? imgMatch[1] : '',
        type: typeMatch ? typeMatch[1] : '',
        region: regionMatch ? regionMatch[1] : '',
        availableDate: dateMatch ? dateMatch[1] : '',
        desc: descMatch ? descMatch[1] : '',
        raw: '{ id: "' + id + '"' + part.split(/\},\s*\{/)[0]
      });
    }
  });
  return list;
}

const gList = parseWhiskies(gContent, 'global-data');
const pList = parseWhiskies(pContent, 'whisky-pool');
const allWhiskies = [...gList, ...pList];

console.log(`총 ${allWhiskies.length}개 위스키 분석 시작...`);

// 1. 중복 검사
const names = new Map();
const duplicates = [];
allWhiskies.forEach(w => {
  const key = w.name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (names.has(key)) {
    duplicates.push({ prev: names.get(key), curr: w });
  } else {
    names.set(key, w);
  }
});

console.log('\n=== [1] 이름 중복 위스키 ===');
if (duplicates.length === 0) {
  console.log('중복 없음!');
} else {
  duplicates.forEach(d => {
    console.log(`[중복 발견] "${d.curr.name}" (${d.curr.id} in ${d.curr.file}) <=> "${d.prev.name}" (${d.prev.id} in ${d.prev.file})`);
  });
}

// 2. 이미지 URL 일치도 검사 (위스키 이름의 연수와 이미지 URL의 연수 비교 등)
console.log('\n=== [2] 이미지와 내용(연수/브랜드) 불일치 의심 항목 ===');
const imageIssues = [];

function extractAge(str) {
  const m = str.match(/(\d+)\s*(?:year|yr|년)/i);
  return m ? m[1] : null;
}

allWhiskies.forEach(w => {
  const nameAge = extractAge(w.name);
  const url = w.imageUrl.toLowerCase();

  // 1) 연수 불일치 확인 (예: 이름은 18년인데 이미지 URL에는 /12_ 또는 12year 등)
  if (nameAge) {
    const commonAges = ['10', '12', '14', '15', '16', '18', '21', '25', '30'].filter(a => a !== nameAge);
    for (const wrongAge of commonAges) {
      // url에 명시적으로 다른 연수 파일명이 포함된 경우
      if (url.includes(`${wrongAge}yo`) || url.includes(`${wrongAge}-year`) || url.includes(`${wrongAge}_year`) || url.includes(`_${wrongAge}.`)) {
        imageIssues.push({
          whisky: w,
          reason: `이름은 ${nameAge}년인데 이미지 URL에 ${wrongAge}년 표기 포함: ${w.imageUrl}`
        });
        break;
      }
    }
  }

  // 2) 이미지 URL이 비어있거나 플레이스홀더인 경우
  if (!w.imageUrl || w.imageUrl.includes('placeholder') || w.imageUrl.trim() === '') {
    imageIssues.push({
      whisky: w,
      reason: '이미지 URL이 비어있거나 플레이스홀더임'
    });
  }

  // 3) 브랜드 불일치 확인
  const brandKeywords = [
    { brand: 'macallan', key: 'macallan' },
    { brand: 'ardbeg', key: 'ardbeg' },
    { brand: 'balvenie', key: 'balvenie' },
    { brand: 'glenfiddich', key: 'glenfiddich' },
    { brand: 'lagavulin', key: 'lagavulin' },
    { brand: 'laphroaig', key: 'laphroaig' },
    { brand: 'bowmore', key: 'bowmore' },
    { brand: 'highland park', key: 'highland-park' },
    { brand: 'yamazaki', key: 'yamazaki' },
    { brand: 'hibiki', key: 'hibiki' },
    { brand: 'hakushu', key: 'hakushu' }
  ];

  for (const b of brandKeywords) {
    if (w.name.toLowerCase().includes(b.brand)) {
      // 이미지 URL에 다른 브랜드 키워드가 명시적으로 들어간 경우
      for (const other of brandKeywords) {
        if (other.brand !== b.brand && url.includes(other.key)) {
          imageIssues.push({
            whisky: w,
            reason: `이름은 ${w.name}인데 이미지 URL에 ${other.brand} 포함: ${w.imageUrl}`
          });
          break;
        }
      }
    }
  }
});

console.log(`의심 건수: ${imageIssues.length}건`);
imageIssues.forEach((issue, idx) => {
  console.log(`${idx + 1}. [${issue.whisky.id}] ${issue.whisky.name} (${issue.whisky.file})`);
  console.log(`   이유: ${issue.reason}`);
  console.log(`   현재 URL: ${issue.whisky.imageUrl}`);
});

// 3. 중복된 이미지 URL 검사
console.log('\n=== [3] 동일한 이미지 URL을 서로 다른 위스키가 공유하는 경우 ===');
const urlToWhiskies = new Map();
allWhiskies.forEach(w => {
  if (!w.imageUrl) return;
  if (!urlToWhiskies.has(w.imageUrl)) {
    urlToWhiskies.set(w.imageUrl, []);
  }
  urlToWhiskies.get(w.imageUrl).push(w);
});

const sharedImages = [...urlToWhiskies.entries()].filter(([url, list]) => list.length > 1);
console.log(`공유된 이미지 URL: ${sharedImages.length}개`);
sharedImages.forEach(([url, list], idx) => {
  console.log(`[공유 이미지 ${idx + 1}] (${list.length}개 위스키가 공유) URL: ${url.substring(0, 80)}...`);
  list.forEach(w => console.log(`   - [${w.id}] ${w.name} (${w.file})`));
});
