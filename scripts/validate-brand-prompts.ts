#!/usr/bin/env tsx
/**
 * Simple validation script to test brand-specific prompt configuration
 */

import { BRANDS, type BrandId } from '../lib/brands';

console.log('🔍 Validating Brand-Specific Prompts...\n');

let allTestsPassed = true;

// Test 1: All brands have prompts
console.log('Test 1: Checking all brands have prompts defined...');
const brandIds: BrandId[] = ['letsgobegreat', 'usi', 'osaic'];
let test1Pass = true;

brandIds.forEach((brandId) => {
  const brand = BRANDS[brandId];
  if (!brand.prompt || brand.prompt.length === 0) {
    console.log(`  ❌ FAIL: ${brandId} missing prompt`);
    test1Pass = false;
    allTestsPassed = false;
  } else {
    console.log(
      `  ✅ PASS: ${brandId} has prompt (${brand.prompt.length} chars)`,
    );
  }
});

console.log(test1Pass ? '✅ Test 1 PASSED\n' : '❌ Test 1 FAILED\n');

// Test 2: letsgobegreat has Brad prompt
console.log('Test 2: Checking letsgobegreat has Brad prompt...');
const lgbgBrand = BRANDS.letsgobegreat;
const test2Pass =
  lgbgBrand.prompt?.includes('Brad') &&
  lgbgBrand.prompt?.includes('CEO of Storyshift') &&
  lgbgBrand.prompt?.includes('tone and voice');

if (test2Pass) {
  console.log('  ✅ PASS: letsgobegreat prompt contains required content');
  console.log(`  Prompt: "${lgbgBrand.prompt}"`);
} else {
  console.log('  ❌ FAIL: letsgobegreat prompt missing required content');
  allTestsPassed = false;
}
console.log(test2Pass ? '✅ Test 2 PASSED\n' : '❌ Test 2 FAILED\n');

// Test 3: USI has insurance prompt
console.log('Test 3: Checking USI has insurance advisor prompt...');
const usiBrand = BRANDS.usi;
const test3Pass =
  usiBrand.prompt?.includes('insurance') &&
  usiBrand.prompt?.includes('USI') &&
  usiBrand.prompt?.includes('risk management');

if (test3Pass) {
  console.log('  ✅ PASS: USI prompt contains required content');
  console.log(`  Prompt: "${usiBrand.prompt}"`);
} else {
  console.log('  ❌ FAIL: USI prompt missing required content');
  allTestsPassed = false;
}
console.log(test3Pass ? '✅ Test 3 PASSED\n' : '❌ Test 3 FAILED\n');

// Test 4: Osaic has financial services prompt
console.log('Test 4: Checking Osaic has financial services prompt...');
const osaicBrand = BRANDS.osaic;
const test4Pass =
  osaicBrand.prompt?.includes('Osaic') &&
  osaicBrand.prompt?.includes('financial services') &&
  osaicBrand.prompt?.includes('wealth management');

if (test4Pass) {
  console.log('  ✅ PASS: Osaic prompt contains required content');
  console.log(`  Prompt: "${osaicBrand.prompt}"`);
} else {
  console.log('  ❌ FAIL: Osaic prompt missing required content');
  allTestsPassed = false;
}
console.log(test4Pass ? '✅ Test 4 PASSED\n' : '❌ Test 4 FAILED\n');

// Test 5: Prompt prepending logic
console.log('Test 5: Testing prompt prepending logic...');
const userQuestion = 'What is your leadership philosophy?';
const brandId: BrandId = 'letsgobegreat';
const brand = BRANDS[brandId];
const brandPrompt = brand?.prompt;

const modifiedQuestion = brandPrompt
  ? `${brandPrompt}\n\n${userQuestion}`
  : userQuestion;

const test5Pass =
  modifiedQuestion.includes(brandPrompt || '') &&
  modifiedQuestion.includes(userQuestion) &&
  /Brad[\s\S]*What is your leadership philosophy/.test(modifiedQuestion);

if (test5Pass) {
  console.log('  ✅ PASS: Prompt prepending works correctly');
  console.log(
    `  Modified question preview: "${modifiedQuestion.substring(0, 100)}..."`,
  );
} else {
  console.log('  ❌ FAIL: Prompt prepending logic failed');
  allTestsPassed = false;
}
console.log(test5Pass ? '✅ Test 5 PASSED\n' : '❌ Test 5 FAILED\n');

// Test 6: All prompts are unique
console.log('Test 6: Checking all prompts are unique...');
const prompts = [
  BRANDS.letsgobegreat.prompt,
  BRANDS.usi.prompt,
  BRANDS.osaic.prompt,
];

const test6Pass =
  prompts[0] !== prompts[1] &&
  prompts[1] !== prompts[2] &&
  prompts[0] !== prompts[2];

if (test6Pass) {
  console.log('  ✅ PASS: All brand prompts are unique');
} else {
  console.log('  ❌ FAIL: Some prompts are duplicated');
  allTestsPassed = false;
}
console.log(test6Pass ? '✅ Test 6 PASSED\n' : '❌ Test 6 FAILED\n');

// Summary
console.log('═'.repeat(50));
if (allTestsPassed) {
  console.log(
    '🎉 All tests PASSED! Brand-specific prompts are configured correctly.',
  );
  process.exit(0);
} else {
  console.log('❌ Some tests FAILED. Please review the configuration.');
  process.exit(1);
}
