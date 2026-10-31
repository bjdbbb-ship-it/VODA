#!/usr/bin/env node
/**
 * 2026-07-14 ~ 2026-10-31 누락 기간 기사 일괄 생성 스크립트
 * 실행: node scripts/catch-up-to-october.js
 */

const fs = require('fs');
const path = require('path');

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
        if (key && !key.startsWith('#')) process.env[key] = value;
      }
    });
    console.log('✅ .env.local 로드 완료');
  }
}
loadEnvLocal();

// 날짜 범위 생성
function getDatesInRange(startDate, endDate) {
  const dates = [];
  const current = new Date(startDate + 'T00:00:00Z');
  const end = new Date(endDate + 'T00:00:00Z');
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

// 현재 data.ts에서 존재하는 날짜 확인
function getExistingDates() {
  const dataPath = path.join(process.cwd(), 'src/lib/data.ts');
  const content = fs.readFileSync(dataPath, 'utf-8');
  const dateMatches = [...content.matchAll(/publishedAt:\s*["'](.+?)["']/g)].map(m => m[1]);
  return new Set(dateMatches);
}

// sleep
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 구분자 방식 응답 파싱
function parseDelimited(text) {
  const titleMatch = text.match(/TITLE:\s*(.+)/);
  const subtitleMatch = text.match(/SUBTITLE:\s*(.+)/);
  const contentMatch = text.match(/CONTENT_START\s*([\s\S]*?)\s*CONTENT_END/);
  if (titleMatch && contentMatch) {
    return {
      title: titleMatch[1].trim(),
      subtitle: subtitleMatch ? subtitleMatch[1].trim() : '',
      content: contentMatch[1].trim()
    };
  }
  return null;
}

// Gemini API 호출
async function callGemini(prompt, maxTokens = 5000) {
  const apiKeys = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_FALLBACK
  ].filter(Boolean);

  if (apiKeys.length === 0) throw new Error('GEMINI_API_KEY 없음');

  const models = [
    'gemini-3.6-flash',
    'gemini-3.5-flash',
    'gemini-3.5-flash-lite',
  ];

  for (const apiKey of apiKeys) {
    for (const model of models) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.85, maxOutputTokens: maxTokens }
            })
          });

          if (!response.ok) {
            if (response.status === 404) { break; } // 다음 모델
            if (response.status === 429) {
              await sleep(5000 * (attempt + 1));
              continue;
            }
            throw new Error(`HTTP ${response.status}`);
          }

          const data = await response.json();
          if (data.error) {
            if (data.error.code === 429) { await sleep(5000 * (attempt + 1)); continue; }
            if (data.error.code === 404) { break; }
            throw new Error(data.error.message);
          }

          const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (text) {
            console.log(`    📡 [${model}] 응답 성공`);
            return text;
          }
          throw new Error('응답 텍스트 없음');

        } catch (err) {
          if (attempt === 2) {
            console.warn(`    ⚠️ ${model} 실패: ${err.message}`);
            break;
          }
          await sleep(2000 * Math.pow(2, attempt));
        }
      }
    }
  }
  throw new Error('모든 Gemini API 키/모델 실패');
}

// 위스키 주제 풀
const topics = [
  { category: '리뷰', topic: 'Glenfarclas 25년 싱글몰트', brand: 'Glenfarclas 25년' },
  { category: '리뷰', topic: 'Redbreast 12년 Cask Strength 아이리시 위스키', brand: 'Redbreast 12년' },
  { category: '리뷰', topic: "Blanton's Original 버번 위스키", brand: "Blanton's Original" },
  { category: '리뷰', topic: 'Nikka From The Barrel 일본 위스키', brand: 'Nikka From The Barrel' },
  { category: '리뷰', topic: 'Macallan 18년 Sherry Oak 싱글몰트', brand: 'Macallan 18년' },
  { category: '리뷰', topic: 'Lagavulin 16년 아일라 위스키', brand: 'Lagavulin 16년' },
  { category: '리뷰', topic: 'Springbank 15년 캠벨타운 위스키', brand: 'Springbank 15년' },
  { category: '리뷰', topic: 'Dalmore 15년 하이랜드 위스키', brand: 'Dalmore 15년' },
  { category: '리뷰', topic: 'Green Spot 아이리시 팟스틸 위스키', brand: 'Green Spot' },
  { category: '리뷰', topic: 'WhistlePig 10년 아메리칸 라이 위스키', brand: 'WhistlePig 10년' },
  { category: '리뷰', topic: 'Kavalan Solist Vinho Barrique 타이완 위스키', brand: 'Kavalan Solist' },
  { category: '리뷰', topic: 'Johnnie Walker Blue Label 블렌디드 스카치', brand: 'Johnnie Walker Blue' },
  { category: '리뷰', topic: 'Highland Park 12년 Viking Honour', brand: 'Highland Park 12년' },
  { category: '리뷰', topic: 'Glenlivet 18년 스페이사이드 위스키', brand: 'Glenlivet 18년' },
  { category: '리뷰', topic: "Aberlour A'bunadh 캐스크 스트렝스", brand: "Aberlour A'bunadh" },
  { category: '리뷰', topic: 'Ardbeg 10년 아일라 피티드 위스키', brand: 'Ardbeg 10년' },
  { category: '리뷰', topic: 'Buffalo Trace 버번 위스키', brand: 'Buffalo Trace' },
  { category: '리뷰', topic: 'Glenfiddich 18년 스페이사이드', brand: 'Glenfiddich 18년' },
  { category: '가이드', topic: '위스키 캐스크 종류와 숙성의 영향', brand: null },
  { category: '가이드', topic: '위스키 테이스팅 노트 작성법', brand: null },
  { category: '가이드', topic: '스코틀랜드 6대 위스키 산지 완벽 가이드', brand: null },
  { category: '가이드', topic: '위스키 초보자를 위한 입문 가이드', brand: null },
  { category: '가이드', topic: '버번 위스키 기초부터 심화까지', brand: null },
  { category: '가이드', topic: '위스키와 음식 페어링의 즐거움', brand: null },
  { category: '가이드', topic: '위스키 컬렉팅 시작하기', brand: null },
  { category: '가이드', topic: '위스키 증류 과정의 모든 것', brand: null },
  { category: '가이드', topic: '싱글몰트 vs 블렌디드 위스키 차이', brand: null },
  { category: '가이드', topic: '위스키 숙성의 과학적 원리', brand: null },
  { category: '가이드', topic: '홈 바 위스키 컬렉션 구성법', brand: null },
  { category: '트렌드', topic: '2026년 글로벌 위스키 시장 트렌드', brand: null },
  { category: '트렌드', topic: '아시아 위스키 시장의 폭발적 성장', brand: null },
  { category: '트렌드', topic: '크래프트 증류소 혁명과 신흥 강자들', brand: null },
  { category: '트렌드', topic: '위스키 투자와 컬렉터블 시장', brand: null },
  { category: '트렌드', topic: '친환경 위스키 생산의 새 바람', brand: null },
  { category: '스토리', topic: '스코틀랜드 증류소 여행기', brand: null },
  { category: '스토리', topic: '위스키 마스터 블렌더의 하루', brand: null },
  { category: '스토리', topic: '위스키 역사와 문화 이야기', brand: null },
];

function getTopicForDate(date, usedTopics) {
  const dateNum = parseInt(date.replace(/-/g, ''));
  const available = topics.filter(t => !usedTopics.has(t.topic));
  if (available.length === 0) {
    usedTopics.clear();
    return topics[dateNum % topics.length];
  }
  return available[dateNum % available.length];
}

// 매거진 기사 생성 (구분자 방식)
async function generateMagazineArticle(date, topicInfo) {
  const { category, topic, brand } = topicInfo;
  const brandPart = brand ? `특히 "${brand}"를 중심으로 심층 분석해주세요.` : '';

  const prompt = `당신은 전문 위스키 매거진 에디터입니다. ${date} 날짜의 위스키 매거진 기사를 한국어로 작성해주세요.

주제: ${topic}
카테고리: ${category}
${brandPart}

요구사항:
1. 제목은 독창적이고 흥미롭게 (40자 이내)
2. 부제목은 기사 핵심을 담아서 (60자 이내)
3. 본문은 마크다운 형식으로 최소 1500자 이상
4. 전문적이면서도 읽기 쉬운 문체
5. 실제 위스키 지식에 기반한 정확한 내용

아래 형식을 정확히 지켜서 응답하세요 (형식 표시 텍스트는 제외하고):

TITLE: 여기에 기사 제목
SUBTITLE: 여기에 부제목
CONTENT_START
여기에 마크다운 본문 내용을 작성합니다
CONTENT_END`;

  const response = await callGemini(prompt, 5000);
  const parsed = parseDelimited(response);
  
  if (!parsed || !parsed.title || !parsed.content) {
    throw new Error(`매거진 파싱 실패. 응답 앞부분: ${response.substring(0, 100)}`);
  }

  return {
    title: parsed.title.replace(/"/g, '\\"'),
    subtitle: parsed.subtitle.replace(/"/g, '\\"'),
    content: parsed.content,
    category
  };
}

// 뉴스 기사 생성 (구분자 방식)
async function generateNewsArticle(date) {
  const [year, month] = date.split('-');
  const monthNames = ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'];
  const monthName = monthNames[parseInt(month) - 1];

  const prompt = `당신은 위스키 업계 전문 저널리스트입니다. ${year}년 ${monthName} 글로벌 위스키 업계 신제품/한정판 출시 소식을 한국어로 작성하세요.

내용:
- 3~5개의 위스키 출시 소식 (Macallan, Ardbeg, Lagavulin, Highland Park, Nikka, Buffalo Trace, Wild Turkey, Glenfarclas 등 실존 브랜드 활용)
- 각 소식마다 브랜드명, 제품명, 특징, 가격대, 출시 지역 포함
- 마크다운 형식, 최소 1200자

아래 형식을 정확히 지켜서 응답하세요:

TITLE: [글로벌 뉴스] ${year}년 ${monthName} 위스키 신제품 출시 소식
SUBTITLE: 글로벌 위스키 업계 최신 출시 및 한정판 발표 요약
CONTENT_START
여기에 마크다운 본문 작성
CONTENT_END`;

  const response = await callGemini(prompt, 4000);
  const parsed = parseDelimited(response);

  if (!parsed || !parsed.title || !parsed.content) {
    throw new Error(`뉴스 파싱 실패. 응답 앞부분: ${response.substring(0, 100)}`);
  }

  return {
    title: parsed.title.replace(/"/g, '\\"'),
    subtitle: parsed.subtitle.replace(/"/g, '\\"'),
    content: parsed.content,
    category: '뉴스/소식'
  };
}

// data.ts에 기사 추가 (배열 맨 앞에 삽입)
function appendArticleToData(articleStr) {
  const dataPath = path.join(process.cwd(), 'src/lib/data.ts');
  let content = fs.readFileSync(dataPath, 'utf-8');
  content = content.replace(
    /export const articles(?::\s*Article\[\])?\s*=\s*\[/,
    `export const articles: Article[] = [\n${articleStr},`
  );
  fs.writeFileSync(dataPath, content, 'utf-8');
}

// 기사 객체 문자열 생성
function buildArticleString(article, date, index) {
  const ts = Date.now();
  const id = `magazine-${ts}-${index}`;
  const slug = `article-${ts}-${index}`;

  const imageUrls = [
    'https://images.unsplash.com/photo-1527281405159-02071370b98f?q=80&w=2000&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1574482620826-40685ca5eef2?q=80&w=2000&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?q=80&w=2000&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1602584386310-2a3b93b3b5f3?q=80&w=2000&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?q=80&w=2000&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1544145945-f90425340c7e?q=80&w=2000&auto=format&fit=crop',
  ];
  const imageUrl = imageUrls[index % imageUrls.length];

  const tagsByCategory = {
    '리뷰': ['리뷰', '테이스팅', '위스키', '싱글몰트'],
    '가이드': ['가이드', '교육', '위스키', '초보자'],
    '트렌드': ['트렌드', '시장', '위스키', '2026'],
    '스토리': ['스토리', '문화', '위스키', '역사'],
    '뉴스/소식': ['뉴스', '출시', '한정판', '글로벌'],
  };
  const tags = tagsByCategory[article.category] || ['위스키', '매거진'];

  // 콘텐츠 이스케이프
  const safeContent = article.content
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$\{/g, '\\${');

  return `    {
        id: "${id}",
        slug: "${slug}",
        title: "${article.title}",
        subtitle: "${article.subtitle}",
        category: "${article.category}",
        author: "VODA",
        publishedAt: "${date}",
        imageUrl: "${imageUrl}",
        content: \`${safeContent}\`,
        tags: ${JSON.stringify(tags)},
        useTitleCover: false,
    }`;
}

async function main() {
  const START_DATE = '2026-07-14';
  const END_DATE = '2026-10-31';

  console.log('🚀 위스키매거진 기사 생성 시작!');
  console.log(`📅 기간: ${START_DATE} ~ ${END_DATE}`);

  const allDates = getDatesInRange(START_DATE, END_DATE);
  const existingDates = getExistingDates();
  const missingDates = allDates.filter(d => !existingDates.has(d));

  console.log(`\n📊 현황:`);
  console.log(`  전체 날짜: ${allDates.length}일`);
  console.log(`  기존 기사 있는 날짜: ${allDates.length - missingDates.length}일`);
  console.log(`  생성 필요 날짜: ${missingDates.length}일`);

  if (missingDates.length === 0) {
    console.log('\n✅ 모든 날짜에 기사가 있습니다!');
    return;
  }

  console.log('\n생성할 날짜 (첫 10개):');
  missingDates.slice(0, 10).forEach(d => console.log(`  - ${d}`));
  if (missingDates.length > 10) console.log(`  ... 외 ${missingDates.length - 10}개`);

  let successCount = 0;
  let failCount = 0;
  const usedTopics = new Set();

  for (let i = 0; i < missingDates.length; i++) {
    const date = missingDates[i];
    console.log(`\n[${i + 1}/${missingDates.length}] 📝 ${date} 기사 생성 중...`);

    // 매거진 기사
    try {
      const topicInfo = getTopicForDate(date, usedTopics);
      usedTopics.add(topicInfo.topic);
      console.log(`  📌 주제: ${topicInfo.topic} (${topicInfo.category})`);

      const article = await generateMagazineArticle(date, topicInfo);
      const articleStr = buildArticleString(article, date, i * 2);
      appendArticleToData(articleStr);
      console.log(`  ✅ 매거진: "${article.title.substring(0, 45)}..."`);
      successCount++;
    } catch (err) {
      console.error(`  ❌ 매거진 실패: ${err.message}`);
      failCount++;
    }

    await sleep(2000);

    // 3일에 한 번 뉴스 기사
    if (i % 3 === 0) {
      console.log(`  📰 뉴스 기사 생성 중...`);
      try {
        const news = await generateNewsArticle(date);
        const newsStr = buildArticleString(news, date, i * 2 + 1);
        appendArticleToData(newsStr);
        console.log(`  ✅ 뉴스: "${news.title.substring(0, 45)}..."`);
      } catch (err) {
        console.warn(`  ⚠️ 뉴스 실패: ${err.message}`);
      }
      await sleep(2000);
    }

    // Rate limit 방지 대기
    if (i < missingDates.length - 1) {
      console.log(`  ⏳ 3초 대기...`);
      await sleep(3000);
    }
  }

  console.log('\n🎉 기사 생성 완료!');
  console.log(`  ✅ 성공: ${successCount}개 날짜`);
  console.log(`  ❌ 실패: ${failCount}개 날짜`);

  const finalDates = getExistingDates();
  console.log(`\n📊 최종 총 날짜 수: ${finalDates.size}개`);
}

main().catch(err => {
  console.error('💥 치명적 오류:', err);
  process.exit(1);
});
