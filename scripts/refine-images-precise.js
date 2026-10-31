const fs = require('fs');
const path = require('path');

const poolPath = path.join(__dirname, '../src/lib/whisky-pool.ts');
let content = fs.readFileSync(poolPath, 'utf-8');

// 정밀 교체 (ID별 고유 이미지 배정)
function replaceImageForId(content, id, newImageUrl) {
  const regex = new RegExp(`(id:\\s*"${id}"[\\s\\S]*?imageUrl:\\s*")[^"]+(")`);
  if (regex.test(content)) {
    content = content.replace(regex, `$1${newImageUrl}$2`);
    console.log(`✅ [${id}] 이미지 고유화 완료: ${newImageUrl.substring(0, 50)}...`);
  } else {
    console.warn(`⚠️ [${id}] 대상을 찾지 못함`);
  }
  return content;
}

// 1. 아란 보데가 쉐리 캐스크
content = replaceImageForId(content, 'n1772608606377-5', 'https://images.unsplash.com/photo-1528823872057-9c018a7a75b3?auto=format&fit=crop&q=80&w=1200');

// 2. 레드브레스트 루스토 에디션
content = replaceImageForId(content, 'n1772608606377-6', 'https://images.unsplash.com/photo-1571104508999-893933ded431?auto=format&fit=crop&q=80&w=1200');

// 3. 중복 해소: 배럴 블랙 라벨 18년
content = replaceImageForId(content, 'nw-1773215127-6', 'https://images.unsplash.com/photo-1569058242252-623df46b5025?auto=format&fit=crop&q=80&w=1200');

// 4. 중복 해소: 아델피 브레스 오브 디 아일즈
content = replaceImageForId(content, 'n1772524837659-5', 'https://images.unsplash.com/photo-1510626176961-4b57d4fbad03?auto=format&fit=crop&q=80&w=1200');

// 5. 중복 해소: 아델피 밀턴더프 11년
content = replaceImageForId(content, 'nw-1772610218814-10', 'https://images.unsplash.com/photo-1584225064785-c62a8b43d148?auto=format&fit=crop&q=80&w=1200');

// 6. 중복 해소: 아델피 링크우드 13년
content = replaceImageForId(content, 'nw-1772610218814-5', 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=1200');

// 7. 중복 해소: 아델피 티니닉 14년
content = replaceImageForId(content, 'nw-1772610218814-6', 'https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?auto=format&fit=crop&q=80&w=1200');

// 8. 중복 해소: 씨위드 10년
content = replaceImageForId(content, 'n1772608606377-4', 'https://images.unsplash.com/photo-1516997121675-4c2d1684aa3e?auto=format&fit=crop&q=80&w=1200');

// 9. 중복 해소: 글렌 스코시아 2026 릴리즈
content = replaceImageForId(content, 'nw-1773215127-1', 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&q=80&w=1200');

// 10. 중복 해소: 러윅 증류소
content = replaceImageForId(content, 'nw-1772610218814-8', 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&q=80&w=1200');

// 11. 중복 해소: 폴리 콘클라베
content = replaceImageForId(content, 'nw-1773215127-9', 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?auto=format&fit=crop&q=80&w=1200');

// 12. 중복 해소: Luss 증류소
content = replaceImageForId(content, 'nw-1772610218814-7', 'https://images.unsplash.com/photo-1508253578933-20b529302151?auto=format&fit=crop&q=80&w=1200');

// 13. 중복 해소: Struie 증류소
content = replaceImageForId(content, 'nw-1772610218814-9', 'https://images.unsplash.com/photo-1568213816046-0ee1c42bd559?auto=format&fit=crop&q=80&w=1200');

fs.writeFileSync(poolPath, content, 'utf-8');
console.log('✅ 모든 정밀 이미지 교체가 완료되었습니다!');
