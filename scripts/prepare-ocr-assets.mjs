import { cp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tesseractRoot = join(projectRoot, 'node_modules', 'tesseract.js');
const coreRoot = join(projectRoot, 'node_modules', 'tesseract.js-core');
const outputRoot = join(projectRoot, 'public', 'ocr');
const languageRoot = join(outputRoot, 'lang');
const tessdataRevision = '4.1.0';
const languages = ['eng', 'ind'];

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

await rm(outputRoot, { recursive: true, force: true });
await mkdir(languageRoot, { recursive: true });

await cp(
  join(tesseractRoot, 'dist', 'worker.min.js'),
  join(outputRoot, 'worker.min.js'),
);

const coreFiles = [
  'tesseract-core-lstm.wasm.js',
  'tesseract-core-lstm.wasm',
  'tesseract-core-simd-lstm.wasm.js',
  'tesseract-core-simd-lstm.wasm',
  'tesseract-core-relaxedsimd-lstm.wasm.js',
  'tesseract-core-relaxedsimd-lstm.wasm',
];

const availableCoreFiles = new Set(await readdir(coreRoot));
const missingCoreFiles = coreFiles.filter((fileName) => !availableCoreFiles.has(fileName));
if (missingCoreFiles.length > 0) {
  throw new Error(`Missing Tesseract.js LSTM runtime files: ${missingCoreFiles.join(', ')}`);
}

await Promise.all(
  coreFiles.map((fileName) => cp(join(coreRoot, fileName), join(outputRoot, fileName))),
);

for (const language of languages) {
  const modelUrl = `https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/${tessdataRevision}/${language}.traineddata`;
  const model = await download(modelUrl);
  await writeFile(join(languageRoot, `${language}.traineddata.gz`), gzipSync(model, { level: 9 }));
}

await cp(join(tesseractRoot, 'LICENSE.md'), join(outputRoot, 'LICENSE-tesseract.js.txt'));
await cp(join(coreRoot, 'LICENSE'), join(outputRoot, 'LICENSE-tesseract.js-core.txt'));
const modelLicense = await download(
  `https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/${tessdataRevision}/LICENSE`,
);
await writeFile(join(outputRoot, 'LICENSE-tessdata_fast.txt'), modelLicense);

await writeFile(
  join(outputRoot, 'THIRD_PARTY_NOTICES.txt'),
  [
    'Tesseract.js and tesseract.js-core are distributed under the Apache License 2.0.',
    `The eng and ind traineddata models are from tesseract-ocr/tessdata_fast release ${tessdataRevision} and are distributed under the Apache License 2.0.`,
    'See the accompanying LICENSE files for the full license texts.',
  ].join('\n'),
);

console.log(`Prepared ${coreFiles.length} Tesseract core runtime files and ${languages.join(', ')} models.`);
