#!/usr/bin/env node
/**
 * 2026-07-14 ~ 2026-09-09까지 빠진 날짜의 기사를 순차 생성하는 배치 스크립트
 * 
 * 실행: node scripts/batch-generate-articles.js
 */

const fs = require('fs');
const path = require('path');
const { execSync, spawnSync } = require('child_process');

// .env.local 로드
function loadEnvLocal() {
    const envPath = path.join(process.cwd(), '.env.local');
    if (fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf-8');
        envContent.split(/\r?\n/).forEach(line => {
            const eqIdx = line.indexOf('=');
            if (eqIdx > 0) {
                const key = line.substring(0, eqIdx).trim();
                const value = line.substring(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
                if (key) process.env[key] = value;
            }
        });
    }
}
loadEnvLocal();

// 날짜 생성 헬퍼
function getDatesInRange(startDate, endDate) {
    const dates = [];
    const current = new Date(startDate);
    const end = new Date(endDate);
    
    while (current <= end) {
        dates.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
    }
    return dates;
}

// 현재 data.ts에서 이미 존재하는 날짜 확인
function getExistingDates() {
    const dataPath = path.join(process.cwd(), 'src/lib/data.ts');
    const content = fs.readFileSync(dataPath, 'utf-8');
    const dateMatches = [...content.matchAll(/publishedAt:\s*["'](.+?)["']/g)].map(m => m[1]);
    return new Set(dateMatches);
}

// sleep 함수
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// 단일 날짜 기사 생성 (뉴스 기사 생성기 사용)
async function generateArticleForDate(date) {
    console.log(`\n📅 [${date}] 기사 생성 중...`);
    
    // generateNewsArticle.js 를 해당 날짜로 실행
    const result = spawnSync('node', ['scripts/generateNewsArticle.js', `--date=${date}`], {
        cwd: process.cwd(),
        env: process.env,
        stdio: 'pipe',
        encoding: 'utf-8',
        timeout: 120000  // 2분 타임아웃
    });
    
    const stdout = result.stdout || '';
    const stderr = result.stderr || '';
    
    if (result.status !== 0) {
        console.warn(`  ⚠️ 뉴스 기사 생성 실패 (exit code: ${result.status})`);
        if (stderr) console.warn('  STDERR:', stderr.substring(0, 200));
        
        // 뉴스 실패시 매거진 기사 시도
        console.log(`  📝 매거진 기사로 대체 시도...`);
        const result2 = spawnSync('node', ['scripts/generateDailyArticle.js', `--date=${date}`], {
            cwd: process.cwd(),
            env: process.env,
            stdio: 'pipe',
            encoding: 'utf-8',
            timeout: 120000
        });
        
        const stdout2 = result2.stdout || '';
        if (result2.status === 0) {
            console.log(`  ✅ 매거진 기사 생성 성공`);
            if (stdout2) console.log('  ', stdout2.split('\n').slice(-3).join('\n  '));
            return true;
        } else {
            console.error(`  ❌ 매거진 기사도 실패 (exit code: ${result2.status})`);
            return false;
        }
    }
    
    if (stdout.includes('이미 존재') || stdout.includes('건너뜁')) {
        console.log(`  ⏭️ 이미 존재하는 날짜, 스킵`);
        return true;
    }
    
    console.log(`  ✅ 뉴스 기사 생성 성공`);
    if (stdout) {
        const lines = stdout.split('\n').filter(l => l.trim());
        lines.slice(-5).forEach(l => console.log('  ', l));
    }
    return true;
}

async function main() {
    const startDate = '2026-07-14';
    const endDate = '2026-09-09';
    
    console.log('🚀 배치 기사 생성 시작!');
    console.log(`📅 기간: ${startDate} ~ ${endDate}`);
    
    const allDates = getDatesInRange(startDate, endDate);
    const existingDates = getExistingDates();
    
    // 기사가 없는 날짜만 필터링
    const missingDates = allDates.filter(d => !existingDates.has(d));
    
    console.log(`\n📊 현황:`);
    console.log(`  총 날짜: ${allDates.length}일`);
    console.log(`  기존 기사 있는 날짜: ${allDates.length - missingDates.length}일`);
    console.log(`  생성 필요 날짜: ${missingDates.length}일`);
    
    if (missingDates.length === 0) {
        console.log('\n✅ 모든 날짜에 기사가 있습니다!');
        return;
    }
    
    console.log(`\n생성할 날짜 목록:`);
    missingDates.forEach(d => console.log(`  - ${d}`));
    
    let successCount = 0;
    let failCount = 0;
    
    for (let i = 0; i < missingDates.length; i++) {
        const date = missingDates[i];
        console.log(`\n[${i + 1}/${missingDates.length}] 진행 중...`);
        
        const success = await generateArticleForDate(date);
        if (success) {
            successCount++;
        } else {
            failCount++;
        }
        
        // API 속도 제한을 위한 딜레이 (3초)
        if (i < missingDates.length - 1) {
            console.log(`  ⏳ 3초 대기...`);
            await sleep(3000);
        }
    }
    
    console.log('\n🎉 배치 생성 완료!');
    console.log(`  ✅ 성공: ${successCount}개`);
    console.log(`  ❌ 실패: ${failCount}개`);
    
    // 최종 중복 검사
    console.log('\n🔍 최종 중복 검사 실행...');
    const result = spawnSync('node', ['scripts/check-status.js'], {
        cwd: process.cwd(),
        env: process.env,
        stdio: 'pipe',
        encoding: 'utf-8'
    });
    if (result.stdout) console.log(result.stdout);
}

main().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
