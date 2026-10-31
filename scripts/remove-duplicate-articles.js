#!/usr/bin/env node
/**
 * 중복 제목 기사를 제거하는 스크립트
 * - 동일한 title을 가진 기사 중 첫 번째만 남기고 나머지 삭제
 * - 삭제 전 백업 파일 생성
 */

const fs = require('fs');
const path = require('path');

const dataPath = path.join(process.cwd(), 'src/lib/data.ts');
const backupPath = path.join(process.cwd(), 'src/lib/data.ts.backup');

// 백업 생성
fs.copyFileSync(dataPath, backupPath);
console.log('Backup created: src/lib/data.ts.backup');

// 파일 읽기
let content = fs.readFileSync(dataPath, 'utf-8');

// 기사 블록 파싱: { ... } 형태로 각 기사 추출
// articles 배열 내부만 추출
const arrayMatch = content.match(/export const articles(?::\s*Article\[\])?\s*=\s*\[([\s\S]*?)\];/);
if (!arrayMatch) {
    console.error('articles array not found!');
    process.exit(1);
}

const arrayContent = arrayMatch[1];
const prefix = content.substring(0, content.indexOf(arrayMatch[0]));
const suffix = content.substring(content.indexOf(arrayMatch[0]) + arrayMatch[0].length);

// 기사 블록 분리 - 각 객체를 파싱
// 중첩 괄호를 고려하여 { } 블록 단위로 분리
function extractArticleBlocks(str) {
    const blocks = [];
    let depth = 0;
    let start = -1;
    
    for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        
        // 템플릿 리터럴 스킵
        if (ch === '`') {
            i++;
            let escaped = false;
            while (i < str.length) {
                const tch = str[i];
                if (escaped) { escaped = false; i++; continue; }
                if (tch === '\\') { escaped = true; i++; continue; }
                if (tch === '`') break;
                i++;
            }
            continue;
        }
        
        // 일반 문자열 스킵 (작은따옴표, 큰따옴표)
        if (ch === '"' || ch === "'") {
            const quote = ch;
            i++;
            while (i < str.length) {
                const qch = str[i];
                if (qch === '\\') { i += 2; continue; }
                if (qch === quote) break;
                i++;
            }
            continue;
        }
        
        if (ch === '{') {
            if (depth === 0) start = i;
            depth++;
        } else if (ch === '}') {
            depth--;
            if (depth === 0 && start !== -1) {
                blocks.push(str.substring(start, i + 1));
                start = -1;
            }
        }
    }
    
    return blocks;
}

const blocks = extractArticleBlocks(arrayContent);
console.log(`Total article blocks found: ${blocks.length}`);

// 각 블록에서 title 추출
function extractTitle(block) {
    const match = block.match(/title:\s*["'](.+?)["'],/);
    return match ? match[1] : null;
}

// 중복 제거 (첫 번째 등장 유지)
const seenTitles = new Set();
const uniqueBlocks = [];
const removedBlocks = [];

for (const block of blocks) {
    const title = extractTitle(block);
    if (!title) {
        uniqueBlocks.push(block);
        continue;
    }
    
    if (seenTitles.has(title)) {
        removedBlocks.push(title);
    } else {
        seenTitles.add(title);
        uniqueBlocks.push(block);
    }
}

console.log(`\nDuplicates removed: ${removedBlocks.length}`);
console.log(`Remaining articles: ${uniqueBlocks.length}`);

if (removedBlocks.length > 0) {
    console.log('\nRemoved duplicate titles:');
    removedBlocks.forEach(t => console.log(' -', t));
}

// 새로운 배열 내용 생성
const newArrayContent = '\n' + uniqueBlocks.join(',\n') + '\n';
const newContent = prefix + `export const articles: Article[] = [${newArrayContent}];` + suffix;

fs.writeFileSync(dataPath, newContent, 'utf-8');
console.log('\ndata.ts updated successfully!');
console.log(`Removed ${removedBlocks.length} duplicate articles.`);
