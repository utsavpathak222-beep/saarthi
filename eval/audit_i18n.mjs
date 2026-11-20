import { readFileSync } from 'node:fs';

const code = readFileSync('static/app.js', 'utf8');

// Find all \bt("...") calls
const regex = /\bt\(\s*["']([^"']+)["']/g;
const usedKeys = new Set();
let m;
while ((m = regex.exec(code)) !== null) {
  usedKeys.add(m[1]);
}

// Evaluate I18N object
const i18nStart = code.indexOf('const I18N = {');
const i18nEnd = code.indexOf('function t(key, params', i18nStart);
const i18nCode = code.slice(i18nStart, i18nEnd);

const enObj = {};
const hiObj = {};
// Evaluate safely
const fn = new Function(i18nCode + '; return I18N;');
const I18N = fn();

console.log('Total unique keys used in t():', usedKeys.size);

const missingInEn = [];
const missingInHi = [];

for (const k of usedKeys) {
  if (I18N.en[k] === undefined) missingInEn.push(k);
  if (I18N.hi[k] === undefined) missingInHi.push(k);
}

console.log('Missing in I18N.en:', missingInEn);
console.log('Missing in I18N.hi:', missingInHi);

// Also check for dynamic keys like doc_label_${k}
console.log('\nDynamic keys in code:');
const dynRegex = /t\(`([^`]+)`\)/g;
while ((m = dynRegex.exec(code)) !== null) {
  console.log('Dynamic template:', m[1]);
}
