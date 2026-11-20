import fs from 'node:fs';

const base = process.env.BASE_URL || 'https://ver2---saarthi-tzmkvprbra-el.a.run.app';
console.log(`Testing target URL: ${base}\n`);

// 1. Check Favicon & Static Assets
console.log('=== 1. CHECKING FAVICON & 404s ===');
const favRes = await fetch(`${base}/favicon.ico`);
console.log(`/favicon.ico status: ${favRes.status} (expected: 204 or 200)`);
if (favRes.status === 404) {
  console.error('❌ FAIL: /favicon.ico returned 404');
} else {
  console.log('✓ PASS: /favicon.ico handled properly');
}

// 2. Measure Individual Endpoint Timings (Sequential)
console.log('\n=== 2. INDIVIDUAL ENDPOINT TIMINGS (SEQUENTIAL) ===');
const t0 = Date.now();
const rStatus = await fetch(base + '/api/status/nta_jeemain2027');
const dStatus = Date.now() - t0;
console.log(`1. /api/status/nta_jeemain2027: ${rStatus.status} (${dStatus}ms)`);

const t1 = Date.now();
const rAsk = await fetch(base + '/api/ask', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    exam_id: 'nta_jeemain2027',
    profile: { name: 'RAHUL K SHARMA', dob: '2008-08-14', class12: 'appearing', category: 'GEN', gender: 'Male', lang: 'English' },
    question: 'Am I eligible to apply?'
  })
});
const dAsk = Date.now() - t1;
console.log(`2. /api/ask (eligibility): ${rAsk.status} (${dAsk}ms)`);

const photoBuf = fs.readFileSync('static/samples/photo_bad_too_big.jpg');
const sigBuf = fs.readFileSync('static/samples/signature_bad_too_big.jpg');
const msBuf = fs.readFileSync('static/samples/marksheet_class10_sample.jpg');

// Test stage=code
const tCodePhoto = Date.now();
const fdPhotoCode = new FormData();
fdPhotoCode.append('file', new Blob([photoBuf], { type: 'image/jpeg' }), 'photo_bad_too_big.jpg');
fdPhotoCode.append('doc_type', 'photo');
fdPhotoCode.append('exam_id', 'nta_jeemain2027');
fdPhotoCode.append('stage', 'code');
const rPhotoCode = await fetch(base + '/api/check-doc', { method: 'POST', body: fdPhotoCode });
const dPhotoCode = Date.now() - tCodePhoto;
console.log(`3a. /api/check-doc (photo stage=code): ${rPhotoCode.status} (${dPhotoCode}ms)`);

const t2 = Date.now();
const fdPhoto = new FormData();
fdPhoto.append('file', new Blob([photoBuf], { type: 'image/jpeg' }), 'photo_bad_too_big.jpg');
fdPhoto.append('doc_type', 'photo');
fdPhoto.append('exam_id', 'nta_jeemain2027');
fdPhoto.append('stage', 'full');
const rPhoto = await fetch(base + '/api/check-doc', { method: 'POST', body: fdPhoto });
const photoJson = await rPhoto.json();
const dPhoto = Date.now() - t2;
console.log(`3b. /api/check-doc (photo stage=full): ${rPhoto.status} (${dPhoto}ms) status=${photoJson.status}`);

const t3 = Date.now();
const fdSig = new FormData();
fdSig.append('file', new Blob([sigBuf], { type: 'image/jpeg' }), 'signature_bad_too_big.jpg');
fdSig.append('doc_type', 'signature');
fdSig.append('exam_id', 'nta_jeemain2027');
fdSig.append('stage', 'full');
const rSig = await fetch(base + '/api/check-doc', { method: 'POST', body: fdSig });
const sigJson = await rSig.json();
const dSig = Date.now() - t3;
console.log(`4. /api/check-doc (signature stage=full): ${rSig.status} (${dSig}ms) status=${sigJson.status}`);

const t4 = Date.now();
const fdMs = new FormData();
fdMs.append('file', new Blob([msBuf], { type: 'image/jpeg' }), 'marksheet_class10_sample.jpg');
fdMs.append('doc_type', 'marksheet');
fdMs.append('exam_id', 'nta_jeemain2027');
fdMs.append('typed_name', 'RAHUL K SHARMA');
fdMs.append('typed_dob', '2008-08-14');
fdMs.append('stage', 'full');
const rMs = await fetch(base + '/api/check-doc', { method: 'POST', body: fdMs });
const msJson = await rMs.json();
const dMs = Date.now() - t4;
console.log(`5. /api/check-doc (marksheet stage=full): ${rMs.status} (${dMs}ms) status=${msJson.status}`);

// 3. Simulate Full Parallel Sample Student Flow (Browser client Promise.all)
console.log('\n=== 3. FULL SAMPLE STUDENT FLOW (PARALLEL PROMISE.ALL) ===');
async function runParallelSampleFlow(label) {
  const start = Date.now();

  const pStatus = fetch(base + '/api/status/nta_jeemain2027').then(r => r.json());
  const pAsk = fetch(base + '/api/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      exam_id: 'nta_jeemain2027',
      profile: { name: 'RAHUL K SHARMA', dob: '2008-08-14', class12: 'appearing', category: 'GEN', gender: 'Male', lang: 'English' },
      question: 'Am I eligible to apply?'
    })
  }).then(r => r.json());

  const fdP = new FormData();
  fdP.append('file', new Blob([photoBuf], { type: 'image/jpeg' }), 'photo_bad_too_big.jpg');
  fdP.append('doc_type', 'photo');
  fdP.append('exam_id', 'nta_jeemain2027');
  fdP.append('stage', 'full');
  const pPhoto = fetch(base + '/api/check-doc', { method: 'POST', body: fdP }).then(r => r.json());

  const fdS = new FormData();
  fdS.append('file', new Blob([sigBuf], { type: 'image/jpeg' }), 'signature_bad_too_big.jpg');
  fdS.append('doc_type', 'signature');
  fdS.append('exam_id', 'nta_jeemain2027');
  fdS.append('stage', 'full');
  const pSig = fetch(base + '/api/check-doc', { method: 'POST', body: fdS }).then(r => r.json());

  const fdM = new FormData();
  fdM.append('file', new Blob([msBuf], { type: 'image/jpeg' }), 'marksheet_class10_sample.jpg');
  fdM.append('doc_type', 'marksheet');
  fdM.append('exam_id', 'nta_jeemain2027');
  fdM.append('typed_name', 'RAHUL K SHARMA');
  fdM.append('typed_dob', '2008-08-14');
  fdM.append('stage', 'full');
  const pMs = fetch(base + '/api/check-doc', { method: 'POST', body: fdM }).then(r => r.json());

  const results = await Promise.all([pStatus, pAsk, pPhoto, pSig, pMs]);
  const duration = Date.now() - start;
  console.log(`${label} Duration: ${duration}ms (total time from click to final report)`);
  return { duration, results };
}

await runParallelSampleFlow('Warm Run 1');
await runParallelSampleFlow('Warm Run 2');
