const fs = require('fs');
const path = require('path');

const poolPath = path.join(__dirname, '../src/lib/whisky-pool.ts');
let poolContent = fs.readFileSync(poolPath, 'utf-8');

console.log('=== [1] 부적절한 이미지 및 중복 이미지 교체 작업 시작 ===');

// 1. 교체할 이미지 매핑 테이블
const imageReplacements = {
  // [부적절 이미지 교체]
  // 1) 육상 트랙 사진 -> 프리미엄 스카치 이미지
  'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&q=80&w=1200': 
    'https://images.unsplash.com/photo-1527281405159-02071370b98f?auto=format&fit=crop&q=80&w=1200',
  // 2) 육상 트랙 사진 (배럴 18년) -> 고급 버번/라이 이미지
  'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&q=80&w=1200&uniq=barrell18':
    'https://images.unsplash.com/photo-1613214149922-f1809c99e18e?auto=format&fit=crop&q=80&w=1200',
  // 3) 요세미티 국립공원 계곡 사진 (씨위드 10년) -> 아일라 피트 위스키 이미지
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=1200':
    'https://images.unsplash.com/photo-1574620638522-8378419f4033?auto=format&fit=crop&q=80&w=1200',
  // 4) 열쇠 손 사진 (아델피 링크우드 13년) -> 스페이사이드 몰트 위스키 이미지
  'https://images.unsplash.com/photo-1560512823-829485b8bf24?auto=format&fit=crop&q=80&w=1200':
    'https://images.unsplash.com/photo-1574482620826-40685ca5eef2?auto=format&fit=crop&q=80&w=1200',
  // 5) 비오는 날 거리 사진 (아델피 티니닉 14년) -> 하이랜드 몰트 위스키 이미지
  'https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&q=80&w=1200':
    'https://images.unsplash.com/photo-1596377478065-22e382d6101f?auto=format&fit=crop&q=80&w=1200',
  // 6) 유럽 거리 사진 (아델피 밀턴더프 11년) -> 스페이사이드 셰리 몰트 이미지
  'https://images.unsplash.com/photo-1520174691701-bc555a3404ca?auto=format&fit=crop&q=80&w=1200':
    'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&q=80&w=1200',
  // 7) 웹페이지 URL (틸링 원더즈 오브 우드) -> 아일랜드 팟스틸 위스키 이미지
  'https://teelingwhiskey.com/wonders-of-wood-carpathian-oak':
    'https://images.unsplash.com/photo-1571104508999-893933ded431?auto=format&fit=crop&q=80&w=1200',
  // 8) 거리 스케이트보드 사진 (러윅 증류소) -> 스코틀랜드 하이랜드 싱글몰트 이미지
  'https://images.unsplash.com/photo-1594498653385-d5172c532c00?auto=format&fit=crop&q=80&w=1200':
    'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&q=80&w=1200',
  // 9) 외부 블로그 배너 (Godawan) -> 인디안 싱글몰트 이미지
  'https://thewhiskeywash.com/wp-content/uploads/2025/06/featured-image-1751029426.webp':
    'https://images.unsplash.com/photo-1582819509237-d5b75f20ff7a?auto=format&fit=crop&q=80&w=1200',
    
  // [중복 이미지 해소 및 고유 이미지 배정]
  // 중복 1: 러스 증류소 -> 오크통 & 글래스 이미지
  'https://images.unsplash.com/photo-1551028150-64b9f398f678?auto=format&fit=crop&q=80&w=1200&unique=e0xjks':
    'https://images.unsplash.com/photo-1508253578933-20b529302151?auto=format&fit=crop&q=80&w=1200',
  // 중복 2: 스트루이 증류소 -> 골드 엠버 위스키 이미지
  'https://images.unsplash.com/photo-1551028150-64b9f398f678?auto=format&fit=crop&q=80&w=1200&unique=e0xjks-struie':
    'https://images.unsplash.com/photo-1568213816046-0ee1c42bd559?auto=format&fit=crop&q=80&w=1200',
  // 중복 3: 쓰리 라이딩스 -> 잉글리시 크래프트 위스키 이미지
  'https://images.unsplash.com/photo-1551028150-64b9f398f678?auto=format&fit=crop&q=80&w=1200&unique=e0xjks-threeriding':
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&q=80&w=1200',
  // 중복 4: 스캘리왜그 18년 -> 블렌디드 몰트 고유 이미지
  'https://images.unsplash.com/photo-1574096079513-d8259312b785?auto=format&fit=crop&q=80&w=1200&uniq=scally18':
    'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?auto=format&fit=crop&q=80&w=1200',
  // 중복 5: 메이커스 마크 우드 피니싱 -> 버번 전용 고유 이미지
  'https://images.unsplash.com/photo-1574096079513-d8259312b785?auto=format&fit=crop&q=80&w=1200&uniq=makerswood':
    'https://images.unsplash.com/photo-1608885898957-a559228e8749?auto=format&fit=crop&q=80&w=1200',
  // 중복 6: 폴리 콘클라베 -> 이탈리안 싱글몰트 고유 이미지
  'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?auto=format&fit=crop&q=80&w=1200&uniq=poli':
    'https://images.unsplash.com/photo-1582819509237-d5b75f20ff7a?auto=format&fit=crop&q=80&w=1200',
  // 중복 7: 그린 리버 풀 프루프 버번 -> 하이 프루프 버번 고유 이미지
  'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&q=80&w=1200':
    'https://images.unsplash.com/photo-1613214149922-f1809c99e18e?auto=format&fit=crop&q=80&w=1200'
};

let replacedCount = 0;
for (const [target, replacement] of Object.entries(imageReplacements)) {
  if (poolContent.includes(target)) {
    poolContent = poolContent.split(target).join(replacement);
    console.log(`✅ 교체 완료: ${target.substring(0, 60)}... -> 위스키 테마 이미지`);
    replacedCount++;
  }
}
console.log(`총 ${replacedCount}개 이미지 URL 교체 완료.`);

console.log('\n=== [2] 신규 가치판단 위스키 10종 생성 및 추가 ===');

// 오늘 날짜 KST 기준: 2026-10-31
const todayStr = "2026-10-31";

const new10Whiskies = [
  {
    id: "val-20261031-1",
    name: "The Macallan 12 Year Old Double Cask / 맥캘란 12년 더블 캐스크",
    type: "싱글 몰트",
    region: "스코틀랜드 스페이사이드",
    basePrice: 85,
    currency: "USD",
    priceRange: "mid",
    flavorProfile: { peat: 0, sweet: 8, fruit: 7, spice: 6, body: 7 },
    description: "아메리칸 셰리 오크와 유러피안 셰리 오크의 정교한 하모니. 바닐라, 시트러스, 그리고 따뜻한 생강과 육두구의 스파이스가 완벽한 밸런스를 이룹니다. 입문자와 컬렉터 모두에게 필수적인 표준입니다.",
    visualProfile: { bottleShape: "tall", liquidColor: "gold", glassColor: "clear" },
    imageUrl: "https://images.unsplash.com/photo-1527281405159-02071370b98f?auto=format&fit=crop&q=80&w=1200",
    tags: ["맥캘란", "스페이사이드", "셰리오크", "더블캐스크", "데일리베스트"],
    availableDate: todayStr,
    popularity: 98,
    rating: 4.8
  },
  {
    id: "val-20261031-2",
    name: "GlenAllachie 10 Year Old Cask Strength Batch 10 / 글렌알라키 10년 CS 배치 10",
    type: "싱글 몰트",
    region: "스코틀랜드 스페이사이드",
    basePrice: 110,
    currency: "USD",
    priceRange: "premium",
    flavorProfile: { peat: 0, sweet: 9, fruit: 9, spice: 8, body: 9 },
    description: "마스터 디스틸러 빌리 워커가 엄선한 페드로 히메네즈 및 올로로소 셰리 펀천의 정수. 다크 초콜릿, 건포도, 무화과의 묵직한 단맛과 알코올 도수 58.6%의 폭발적인 타격감을 선사합니다.",
    visualProfile: { bottleShape: "stout", liquidColor: "mahogany", glassColor: "clear" },
    imageUrl: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&q=80&w=1200",
    tags: ["글렌알라키", "빌리워커", "캐스크스트렝스", "셰리폭탄", "인기"],
    availableDate: todayStr,
    popularity: 95,
    rating: 4.9
  },
  {
    id: "val-20261031-3",
    name: "The Balvenie 12 Year Old DoubleWood / 발베니 12년 더블우드",
    type: "싱글 몰트",
    region: "스코틀랜드 스페이사이드",
    basePrice: 80,
    currency: "USD",
    priceRange: "mid",
    flavorProfile: { peat: 0, sweet: 8, fruit: 6, spice: 5, body: 7 },
    description: "버번 오크 캐스크에서 숙성 후 스페인 올로로소 셰리 캐스크에서 마무리한 캐스크 피니싱의 선구자. 부드러운 꿀, 바닐라, 은은한 견과류와 계피의 풍미가 부드럽게 감싸줍니다.",
    visualProfile: { bottleShape: "rounded", liquidColor: "amber", glassColor: "clear" },
    imageUrl: "https://images.unsplash.com/photo-1574482620826-40685ca5eef2?auto=format&fit=crop&q=80&w=1200",
    tags: ["발베니", "더블우드", "꿀", "부드러움", "스테디셀러"],
    availableDate: todayStr,
    popularity: 96,
    rating: 4.7
  },
  {
    id: "val-20261031-4",
    name: "Yamazaki 12 Year Old Single Malt / 야마자키 12년 싱글 몰트",
    type: "싱글 몰트",
    region: "일본",
    basePrice: 220,
    currency: "USD",
    priceRange: "luxury",
    flavorProfile: { peat: 1, sweet: 8, fruit: 8, spice: 6, body: 8 },
    description: "일본 위스키의 효시이자 전설. 미즈나라(일본산 백갈참나무) 오크 숙성 원액이 선사하는 특유의 오리엔탈 향과 복숭아, 감의 과즙미가 긴 여운을 남기는 독보적인 프리미엄 몰트입니다.",
    visualProfile: { bottleShape: "tall", liquidColor: "gold", glassColor: "clear" },
    imageUrl: "https://images.unsplash.com/photo-1596377478065-22e382d6101f?auto=format&fit=crop&q=80&w=1200",
    tags: ["야마자키", "재패니즈위스키", "미즈나라", "희귀", "소장가치"],
    availableDate: todayStr,
    popularity: 99,
    rating: 4.9
  },
  {
    id: "val-20261031-5",
    name: "Talisker 10 Year Old / 탈리스커 10년",
    type: "싱글 몰트",
    region: "스코틀랜드 스카이섬",
    basePrice: 65,
    currency: "USD",
    priceRange: "mid",
    flavorProfile: { peat: 7, sweet: 4, fruit: 5, spice: 9, body: 8 },
    description: "'바다가 만든 위스키'라는 별칭처럼 스카이섬의 거친 파도와 후추 같은 알싸한 스파이스, 강렬한 피트 스모크가 입안 가득 역동적으로 펼쳐집니다. 굴이나 해산물 요리와 최고의 페어링을 자랑합니다.",
    visualProfile: { bottleShape: "tall", liquidColor: "gold", glassColor: "clear" },
    imageUrl: "https://images.unsplash.com/photo-1574620638522-8378419f4033?auto=format&fit=crop&q=80&w=1200",
    tags: ["탈리스커", "스카이섬", "피트", "블랙페퍼", "해양성"],
    availableDate: todayStr,
    popularity: 92,
    rating: 4.6
  },
  {
    id: "val-20261031-6",
    name: "Woodford Reserve Double Oaked / 우드포드 리저브 더블 오크드",
    type: "버번",
    region: "미국 켄터키",
    basePrice: 70,
    currency: "USD",
    priceRange: "mid",
    flavorProfile: { peat: 0, sweet: 10, fruit: 6, spice: 7, body: 9 },
    description: "새 오크 배럴에서 1차 숙성 후 깊게 토스팅하고 가볍게 차링한 두 번째 배럴에서 추가 숙성하여 완성된 깊고 짙은 버번. 진한 캐러멜, 다크 헤이즐넛, 토피와 구운 오크 향이 압도적입니다.",
    visualProfile: { bottleShape: "flat", liquidColor: "mahogany", glassColor: "clear" },
    imageUrl: "https://images.unsplash.com/photo-1613214149922-f1809c99e18e?auto=format&fit=crop&q=80&w=1200",
    tags: ["우드포드리저브", "더블오크드", "프리미엄버번", "캐러멜", "바닐라"],
    availableDate: todayStr,
    popularity: 91,
    rating: 4.8
  },
  {
    id: "val-20261031-7",
    name: "Octomore 14.1 Scottish Barley / 옥토모어 14.1 스코티시 바를리",
    type: "싱글 몰트",
    region: "스코틀랜드 아일라",
    basePrice: 210,
    currency: "USD",
    priceRange: "luxury",
    flavorProfile: { peat: 10, sweet: 5, fruit: 6, spice: 9, body: 10 },
    description: "경이로운 128.9 PPM의 슈퍼 헤빌리 피티드 싱글 몰트. 극도의 피트 수치에도 불구하고 100% 스코틀랜드산 보리의 청량한 시트러스와 달콤한 바닐라, 크리미한 질감이 완벽한 밸런스를 증명합니다.",
    visualProfile: { bottleShape: "tall-matte", liquidColor: "pale-gold", glassColor: "black" },
    imageUrl: "https://images.unsplash.com/photo-1568213816046-0ee1c42bd559?auto=format&fit=crop&q=80&w=1200",
    tags: ["옥토모어", "슈퍼피트", "브룩라디", "한정판", "하이엔드"],
    availableDate: todayStr,
    popularity: 94,
    rating: 4.9
  },
  {
    id: "val-20261031-8",
    name: "Glenmorangie Signet / 글렌모렌지 시그넷",
    type: "싱글 몰트",
    region: "스코틀랜드 하이랜드",
    basePrice: 260,
    currency: "USD",
    priceRange: "luxury",
    flavorProfile: { peat: 0, sweet: 9, fruit: 7, spice: 7, body: 9 },
    description: "고온으로 볶은 하이 로스트 '초콜릿 몰트'를 사용하여 양조된 글렌모렌지의 최고급 마스터피스. 진한 에스프레소, 티라미수, 오렌지 껍질과 실크처럼 부드러운 텍스처가 감탄을 자아냅니다.",
    visualProfile: { bottleShape: "lux-heavy", liquidColor: "dark-amber", glassColor: "gold-trim" },
    imageUrl: "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&q=80&w=1200",
    tags: ["글렌모렌지", "시그넷", "초콜릿몰트", "에스프레소", "하이엔드"],
    availableDate: todayStr,
    popularity: 97,
    rating: 4.9
  },
  {
    id: "val-20261031-9",
    name: "Kavalan Solist Vinho Barrique Cask Strength / 카발란 솔리스트 비노 바리끄 CS",
    type: "싱글 몰트",
    region: "대만",
    basePrice: 200,
    currency: "USD",
    priceRange: "luxury",
    flavorProfile: { peat: 0, sweet: 9, fruit: 10, spice: 8, body: 10 },
    description: "S.T.R.(Shaving, Toasting, Re-charring) 공법을 거친 최고급 와인 캐스크 숙성 원액. 잘 익은 멜론, 망고, 캐러멜화된 설탕과 짙은 와인의 타닌이 입안 가득 파도처럼 밀려옵니다.",
    visualProfile: { bottleShape: "tall", liquidColor: "deep-ruby", glassColor: "clear" },
    imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&q=80&w=1200",
    tags: ["카발란", "솔리스트", "비노바리끄", "캐스크스트렝스", "월드베스트"],
    availableDate: todayStr,
    popularity: 96,
    rating: 4.9
  },
  {
    id: "val-20261031-10",
    name: "Hakushu 12 Year Old Single Malt / 하쿠슈 12년 싱글 몰트",
    type: "싱글 몰트",
    region: "일본",
    basePrice: 210,
    currency: "USD",
    priceRange: "luxury",
    flavorProfile: { peat: 3, sweet: 6, fruit: 8, spice: 6, body: 7 },
    description: "카이코마가타케 산기슭 숲속 증류소에서 맑고 청량한 눈 녹은 물로 빚어낸 '숲의 위스키'. 청사과, 민트, 은은한 스모크와 소나무 숲의 피톤치드 같은 상쾌한 허브 향미가 일품입니다.",
    visualProfile: { bottleShape: "tall", liquidColor: "champagne-gold", glassColor: "clear" },
    imageUrl: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&q=80&w=1200",
    tags: ["하쿠슈", "산토리", "숲의위스키", "청사과", "재패니즈위스키"],
    availableDate: todayStr,
    popularity: 97,
    rating: 4.8
  }
];

// JSON 형식으로 문자열화하여 whiskyPool 배열 맨 앞에 삽입
const newWhiskiesFormatted = new10Whiskies.map(w => {
  return `    {
        id: "${w.id}",
        name: "${w.name}",
        type: "${w.type}",
        region: "${w.region}",
        basePrice: ${w.basePrice},
        currency: "${w.currency}",
        priceRange: "${w.priceRange}",
        flavorProfile: ${JSON.stringify(w.flavorProfile)},
        description: "${w.description}",
        visualProfile: ${JSON.stringify(w.visualProfile)},
        imageUrl: "${w.imageUrl}",
        availableDate: "${w.availableDate}",
        tags: ${JSON.stringify(w.tags)},
        popularity: ${w.popularity},
        rating: ${w.rating}
    }`;
}).join(',\n');

// whiskyPool 배열의 시작 부분에 삽입
poolContent = poolContent.replace(
  /export const whiskyPool: Partial<Whisky>\[\] = \[/,
  `export const whiskyPool: Partial<Whisky>[] = [\n${newWhiskiesFormatted},`
);

fs.writeFileSync(poolPath, poolContent, 'utf-8');
console.log(`✅ 신규 위스키 10종이 whisky-pool.ts에 성공적으로 추가되었습니다! (availableDate: ${todayStr})`);

