const fs = require('fs');
const path = require('path');

const gPath = path.join(__dirname, '../src/lib/global-data.ts');
const pPath = path.join(__dirname, '../src/lib/whisky-pool.ts');

const gContent = fs.readFileSync(gPath, 'utf-8');
const pContent = fs.readFileSync(pPath, 'utf-8');

function extractWhiskiesRobust(content) {
  const result = [];
  // match each object block
  const lines = content.split('\n');
  let current = null;
  for (const line of lines) {
    const idM = line.match(/id:\s*"([^"]+)"/);
    if (idM) {
      if (current) result.push(current);
      current = { id: idM[1] };
    }
    if (!current) continue;
    const nameM = line.match(/name:\s*"([^"]+)"/);
    if (nameM) current.name = nameM[1];
    const imgM = line.match(/imageUrl:\s*"([^"]+)"/);
    if (imgM) current.imageUrl = imgM[1];
    const typeM = line.match(/type:\s*"([^"]+)"/);
    if (typeM) current.type = typeM[1];
    const dateM = line.match(/availableDate:\s*"([^"]+)"/);
    if (dateM) current.availableDate = dateM[1];
  }
  if (current) result.push(current);
  return result;
}

const gList = extractWhiskiesRobust(gContent);
const pList = extractWhiskiesRobust(pContent);

console.log('--- GLOBAL DATA WHISKIES ---');
gList.forEach(w => console.log(`[${w.id}] ${w.name} -> ${w.imageUrl || 'NO IMAGE'}`));

console.log('\n--- WHISKY POOL (FIRST 30) ---');
pList.slice(0, 30).forEach(w => console.log(`[${w.id}] ${w.name} -> ${w.imageUrl || 'NO IMAGE'}`));

console.log('\n--- WHISKY POOL (LAST 30) ---');
pList.slice(-30).forEach(w => console.log(`[${w.id}] ${w.name} -> ${w.imageUrl || 'NO IMAGE'}`));
