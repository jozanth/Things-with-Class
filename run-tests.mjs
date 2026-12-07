import { testSuites } from './js/labs/test-suites.js';

globalThis.document = {
  documentElement: { lang: 'pt-BR' },
  querySelector(selector) {
    if (selector === '[data-theme-toggle]' || selector === '.skip-link' || selector === 'link[rel="manifest"]') {
      return {};
    }
    return null;
  },
  querySelectorAll() {
    return [];
  }
};

function normalize(value) {
  if (value === undefined) return '__undefined__';
  if (typeof value === 'number' && Number.isNaN(value)) return '__NaN__';
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    const output = {};
    for (const key of Object.keys(value).sort()) output[key] = normalize(value[key]);
    return output;
  }
  return value;
}
const text = (value) => JSON.stringify(normalize(value), null, 2);
let total = 0;
let passed = 0;
let failed = 0;
for (const suite of testSuites) {
  for (const testCase of suite.cases) {
    total += 1;
    try {
      const actual = await testCase.run();
      if (text(actual) === text(testCase.expected)) {
        passed += 1;
      } else {
        failed += 1;
        console.log(`FAIL ${suite.id} :: ${testCase.name}`);
        console.log(' expected:', text(testCase.expected));
        console.log(' actual:  ', text(actual));
      }
    } catch (error) {
      failed += 1;
      console.log(`ERROR ${suite.id} :: ${testCase.name}`);
      console.log(' ', error.stack || error.message);
    }
  }
}
console.log(`RESULT ${passed}/${total} passed, ${failed} failed`);
