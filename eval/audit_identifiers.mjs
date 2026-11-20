import fs from "fs";

const content = fs.readFileSync("static/app.js", "utf-8");

// Check addEventListener targets
const listenerMatches = [...content.matchAll(/([a-zA-Z0-9_$]+)\.addEventListener\(/g)];
const listenerTargets = [...new Set(listenerMatches.map(m => m[1]))];

console.log(`Checking ${listenerTargets.length} addEventListener targets...`);
let undeclared = [];
for (const target of listenerTargets) {
  if (target === "document" || target === "window" || target === "e" || target === "target" || target === "proofBtn" || target === "btn") continue;
  const declRegex = new RegExp(`(?:const|let|var|function)\\s+${target}\\b`);
  if (!declRegex.test(content)) {
    undeclared.push(target);
  }
}

if (undeclared.length > 0) {
  console.error("UNDECLARED addEventListener targets:", undeclared);
  process.exit(1);
} else {
  console.log("All addEventListener targets are declared!");
}

// Check if (foo) guards
const ifMatches = [...content.matchAll(/if\s*\(\s*([a-zA-Z0-9_$]+)\s*\)/g)];
const ifTargets = [...new Set(ifMatches.map(m => m[1]))];
console.log(`Checking ${ifTargets.length} if(identifier) guards...`);
let undeclaredIf = [];
for (const target of ifTargets) {
  if (["true", "false", "null", "undefined", "e", "err", "error", "item", "data", "res", "blob", "file", "photoFile", "sigFile", "markFile", "cleanQuote", "isClosed", "isNotEligible", "failedWithStructured", "decl", "photoSizeDone", "sigSizeDone"].includes(target)) continue;
  const declRegex = new RegExp(`(?:const|let|var|function|async function|class)\\s+${target}\\b|(?:\\bfunction\\b.*?\\b${target}\\b)`);
  if (!declRegex.test(content)) {
    undeclaredIf.push(target);
  }
}
if (undeclaredIf.length > 0) {
  console.warn("Potential undeclared if guards:", undeclaredIf);
} else {
  console.log("All if guards are declared!");
}
