const fs = require('fs');
const path = require('path');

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

console.log('Testing Gemini models...');
const models = ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-pro'];

async function test() {
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({contents: [{parts: [{text: 'Say hello in one word'}]}], generationConfig: {maxOutputTokens: 10}})
      });
      const data = await resp.json();
      if (data.error) {
        console.log(`${model}: ERROR - ${data.error.message.substring(0, 100)}`);
      } else {
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'response ok';
        console.log(`${model}: OK - "${text.trim()}"`);
      }
    } catch(e) {
      console.log(`${model}: EXCEPTION - ${e.message}`);
    }
  }
}

test();
