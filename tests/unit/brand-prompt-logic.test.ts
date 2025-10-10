import { describe, test, expect } from '@jest/globals';
import { BRANDS, type BrandId } from '@/lib/brands';

describe('Brand Prompt Configuration', () => {
  test('letsgobegreat brand has Brad prompt', () => {
    const brand = BRANDS.letsgobegreat;

    expect(brand.prompt).toBeDefined();
    expect(brand.prompt).toContain('Brad');
    expect(brand.prompt).toContain('CEO of Storyshift');
    expect(brand.prompt).toContain('writer of this blog');
    expect(brand.prompt).toContain('tone and voice');
  });

  test('usi brand has insurance advisor prompt', () => {
    const brand = BRANDS.usi;

    expect(brand.prompt).toBeDefined();
    expect(brand.prompt).toContain('insurance');
    expect(brand.prompt).toContain('risk management');
    expect(brand.prompt).toContain('USI');
  });

  test('osaic brand has financial services prompt', () => {
    const brand = BRANDS.osaic;

    expect(brand.prompt).toBeDefined();
    expect(brand.prompt).toContain('financial services');
    expect(brand.prompt).toContain('Osaic');
    expect(brand.prompt).toContain('wealth management');
  });

  test('all active brands have prompts defined', () => {
    const brandIds: BrandId[] = ['letsgobegreat', 'usi', 'osaic'];

    brandIds.forEach((brandId) => {
      const brand = BRANDS[brandId];
      expect(brand.prompt).toBeDefined();
      expect(brand.prompt!.length).toBeGreaterThan(0);
    });
  });

  test('prompt prepending logic works correctly', () => {
    // Simulate the logic in the API route
    const userQuestion = 'What is your leadership philosophy?';
    const brandId: BrandId = 'letsgobegreat';

    const brand = BRANDS[brandId];
    const brandPrompt = brand?.prompt;

    const modifiedQuestion = brandPrompt
      ? `${brandPrompt}\n\n${userQuestion}`
      : userQuestion;

    expect(modifiedQuestion).toContain(brandPrompt!);
    expect(modifiedQuestion).toContain(userQuestion);
    expect(modifiedQuestion).toMatch(
      /Brad[\s\S]*What is your leadership philosophy/,
    );
  });

  test('no prompt uses question as-is', () => {
    const userQuestion = 'Test question';
    const brand = null;
    const brandPrompt = brand?.prompt;

    const modifiedQuestion = brandPrompt
      ? `${brandPrompt}\n\n${userQuestion}`
      : userQuestion;

    expect(modifiedQuestion).toBe(userQuestion);
  });

  test('each brand prompt is unique', () => {
    const prompts = [
      BRANDS.letsgobegreat.prompt,
      BRANDS.usi.prompt,
      BRANDS.osaic.prompt,
    ];

    // Check all prompts are different from each other
    expect(prompts[0]).not.toBe(prompts[1]);
    expect(prompts[1]).not.toBe(prompts[2]);
    expect(prompts[0]).not.toBe(prompts[2]);
  });
});
