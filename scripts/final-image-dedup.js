const fs = require('fs');
const path = require('path');

const poolPath = path.join(__dirname, '../src/lib/whisky-pool.ts');
let content = fs.readFileSync(poolPath, 'utf-8');

function replaceImageForId(content, id, newImageUrl) {
  const regex = new RegExp(`(id:\\s*"${id}"[\\s\\S]*?imageUrl:\\s*")[^"]+(")`);
  if (regex.test(content)) {
    content = content.replace(regex, `$1${newImageUrl}$2`);
    console.log(`✅ [${id}] 고유화 완료: ${newImageUrl.substring(0, 50)}...`);
  }
  return content;
}

content = replaceImageForId(content, 'nw-1773215127-10', 'https://images.unsplash.com/photo-1569058242252-623df46b5025?auto=format&fit=crop&q=80&w=1200');
content = replaceImageForId(content, 'nw-1772610218814-9', 'https://images.unsplash.com/photo-1510626176961-4b57d4fbad03?auto=format&fit=crop&q=80&w=1200');
content = replaceImageForId(content, 'nw-1772610218814-8', 'https://images.unsplash.com/photo-1516997121675-4c2d1684aa3e?auto=format&fit=crop&q=80&w=1200');
content = replaceImageForId(content, 'nw-1773215127-1', 'https://images.unsplash.com/photo-1528823872057-9c018a7a75b3?auto=format&fit=crop&q=80&w=1200');
content = replaceImageForId(content, 'nw-1772610218814-7', 'https://images.unsplash.com/photo-1584225064785-c62a8b43d148?auto=format&fit=crop&q=80&w=1200');
content = replaceImageForId(content, 'nw-1773215127-7', 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&q=80&w=1200');
content = replaceImageForId(content, 'nw-1773215127-5', 'https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?auto=format&fit=crop&q=80&w=1200');
content = replaceImageForId(content, 'nw-1773215127-9', 'https://images.unsplash.com/photo-1582819509237-d5b75f20ff7a?auto=format&fit=crop&q=80&w=1200');
content = replaceImageForId(content, 'nw-1773215127-4', 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&q=80&w=1200');

fs.writeFileSync(poolPath, content, 'utf-8');
console.log('✅ 100% 고유 이미지 분산 완료!');
