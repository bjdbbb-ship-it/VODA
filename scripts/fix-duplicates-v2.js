#!/usr/bin/env node
/**
 * 중복 제목 기사를 강력하게 제거하는 스크립트 v2
 * - title 기반 중복 제거 (첫 번째 유지, 나머지 삭제)
 * - 백업 생성 후 진행
 */

const fs = require('fs');
const path = require('path');

const dataPath = path.join(process.cwd(), 'src/lib/data.ts');
const backupPath = path.join(process.cwd(), 'src/lib/data.ts.backup-dedup');

// 백업 생성
fs.copyFileSync(dataPath, backupPath);
console.log('✅ 백업 생성: src/lib/data.ts.backup-dedup');

let content = fs.readFileSync(dataPath, 'utf-8');
console.log(`📄 파일 크기: ${content.length} 바이트`);

// articles 배열 찾기
const arrayStartMatch = content.match(/export const articles(?::\s*Article\[\])?\s*=\s*\[/);
if (!arrayStartMatch) {
  console.error('❌ articles 배열을 찾을 수 없습니다!');
  process.exit(1);
}

const arrayStart = content.indexOf(arrayStartMatch[0]);
const arrayContentStart = arrayStart + arrayStartMatch[0].length;

// 배열 끝 찾기 (중첩 고려)
function findArrayEnd(str, startIdx) {
  let depth = 1;
  let i = startIdx;
  let inTemplate = false;
  let inString = false;
  let stringChar = '';

  while (i < str.length && depth > 0) {
    const ch = str[i];

    if (inTemplate) {
      if (ch === '`') {
        inTemplate = false;
      } else if (ch === '\\') {
        i++; // 이스케이프 문자 스킵
      }
      i++;
      continue;
    }

    if (inString) {
      if (ch === '\\') {
        i++; // 이스케이프 스킵
      } else if (ch === stringChar) {
        inString = false;
      }
      i++;
      continue;
    }

    if (ch === '`') {
      inTemplate = true;
    } else if (ch === '"' || ch === "'") {
      inString = true;
      stringChar = ch;
    } else if (ch === '[') {
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth === 0) {
        return i;
      }
    }
    i++;
  }
  return -1;
}

const arrayEnd = findArrayEnd(content, arrayContentStart);
if (arrayEnd === -1) {
  console.error('❌ 배열 끝을 찾을 수 없습니다!');
  process.exit(1);
}

const arrayContent = content.substring(arrayContentStart, arrayEnd);
const prefix = content.substring(0, arrayContentStart);
const suffix = content.substring(arrayEnd);

console.log(`\n📊 배열 내용 길이: ${arrayContent.length} 바이트`);

// 객체 블록 추출 (중첩 괄호 고려)
function extractObjectBlocks(str) {
  const blocks = [];
  let depth = 0;
  let start = -1;
  let inTemplate = false;
  let inString = false;
  let stringChar = '';

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];

    if (inTemplate) {
      if (ch === '`') {
        inTemplate = false;
      } else if (ch === '\\') {
        i++;
      }
      continue;
    }

    if (inString) {
      if (ch === '\\') {
        i++;
      } else if (ch === stringChar) {
        inString = false;
      }
      continue;
    }

    if (ch === '`') {
      inTemplate = true;
    } else if (ch === '"' || ch === "'") {
      inString = true;
      stringChar = ch;
    } else if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start !== -1) {
        blocks.push({ text: str.substring(start, i + 1), start, end: i });
        start = -1;
      }
    }
  }

  return blocks;
}

const blocks = extractObjectBlocks(arrayContent);
console.log(`\n🔍 발견된 기사 블록: ${blocks.length}개`);

// 각 블록에서 title 추출
function extractTitle(block) {
  // title 필드 추출 (다양한 형식 지원)
  const match = block.match(/title:\s*["'](.+?)["'],/s) ||
                block.match(/title:\s*`(.+?)`/s);
  return match ? match[1].trim() : null;
}

function extractDate(block) {
  const match = block.match(/publishedAt:\s*["'](.+?)["']/);
  return match ? match[1] : '0000-00-00';
}

// 중복 제거 (제목 기준, 날짜 빠른 것 유지)
const seenTitles = new Map(); // title -> block index
const titleBlockMap = new Map(); // title -> {block, date}

for (let i = 0; i < blocks.length; i++) {
  const title = extractTitle(blocks[i].text);
  const date = extractDate(blocks[i].text);

  if (!title) {
    continue;
  }

  if (titleBlockMap.has(title)) {
    // 이미 있음 → 더 오래된 것 유지
    const existing = titleBlockMap.get(title);
    if (date < existing.date) {
      titleBlockMap.set(title, { index: i, date });
    }
    // 중복이므로 둘 중 하나를 제거 표시
  } else {
    titleBlockMap.set(title, { index: i, date });
  }
}

// 유지할 블록 인덱스 세트
const keepIndices = new Set();
for (const [title, info] of titleBlockMap.entries()) {
  keepIndices.add(info.index);
}

// 제목이 없는 블록도 유지
for (let i = 0; i < blocks.length; i++) {
  const title = extractTitle(blocks[i].text);
  if (!title) keepIndices.add(i);
}

const uniqueBlocks = blocks.filter((_, i) => keepIndices.has(i));
const removedCount = blocks.length - uniqueBlocks.length;

console.log(`\n🗑️  제거된 중복 기사: ${removedCount}개`);
console.log(`✅ 남은 기사: ${uniqueBlocks.length}개`);

if (removedCount === 0) {
  console.log('\n✨ 중복이 없습니다!');
} else {
  // 어떤 제목들이 중복이었는지 출력
  const seenForReport = new Set();
  const dupTitles = [];
  for (const block of blocks) {
    const title = extractTitle(block.text);
    if (title) {
      if (seenForReport.has(title)) {
        if (!dupTitles.includes(title)) dupTitles.push(title);
      } else {
        seenForReport.add(title);
      }
    }
  }
  console.log('\n🔁 중복 제목들:');
  dupTitles.forEach(t => console.log(`  - ${t}`));
}

// 새 배열 내용 구성
const newArrayContent = '\n' + uniqueBlocks.map(b => b.text).join(',\n') + '\n';
const newContent = prefix + newArrayContent + suffix;

fs.writeFileSync(dataPath, newContent, 'utf-8');
console.log('\n✅ data.ts 업데이트 완료!');
console.log(`📄 새 파일 크기: ${newContent.length} 바이트`);
