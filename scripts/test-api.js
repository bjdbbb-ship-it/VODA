const fs = require('fs');
const path = require('path');

// Load env
const envContent = fs.readFileSync(path.join(process.cwd(), '.env.local'), 'utf-8');
let apiKey = '';
envContent.split(/\r?\n/).forEach(line => {
  const eqIdx = line.indexOf('=');
  if (eqIdx > 0) {
    const key = line.substring(0, eqIdx).trim();
    const value = line.substring(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key === 'GEMINI_API_KEY') apiKey = value;
  }
});

console.log('API Key found:', apiKey ? 'YES (length ' + apiKey.length + ')' : 'NO');

async function testGenerate() {
  const model = 'gemini-3.6-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  
  console.log('\nTesting article generation...');
  const prompt = `Write a short 100-word Korean whisky magazine article about Scotch whisky for 2026-07-14. Return as JSON: {"title": "...", "content": "..."}`;
  
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        contents: [{parts: [{text: prompt}]}],
        generationConfig: {temperature: 0.8, maxOutputTokens: 500}
      })
    });
    const data = await resp.json();
    if (data.error) {
      console.log('ERROR:', JSON.stringify(data.error));
    } else {
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      console.log('SUCCESS! Preview:', text.substring(0, 200));
    }
  } catch(e) {
    console.log('EXCEPTION:', e.message);
  }
}

testGenerate();
