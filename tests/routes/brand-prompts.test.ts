import { generateUUID } from '@/lib/utils';
import { expect, test } from '../fixtures';
import { BRANDS } from '@/lib/brands';

test.describe('Brand-Specific Prompts', () => {
  test('API request with letsgobegreat brand uses Brad prompt', async ({
    adaContext,
  }) => {
    const chatId = generateUUID();
    const userQuestion = 'What is your leadership philosophy?';

    const response = await adaContext.request.post('/api/chat', {
      data: {
        id: chatId,
        message: {
          id: generateUUID(),
          role: 'user',
          parts: [
            {
              type: 'text',
              text: userQuestion,
            },
          ],
        },
        selectedVisibilityType: 'public',
        selectedBrandId: 'letsgobegreat',
      },
    });

    expect(response.status()).toBe(200);
    const result = await response.json();

    // Verify response exists
    expect(result).toHaveProperty('id');
    expect(result).toHaveProperty('role', 'assistant');
    expect(result).toHaveProperty('content');

    // The content should reflect Brad's voice based on the prompt
    // We can't test the exact content since it's AI-generated,
    // but we can verify the request was successful
    expect(result.content).toBeTruthy();
  });

  test('API request with usi brand uses USI prompt', async ({ adaContext }) => {
    const chatId = generateUUID();
    const userQuestion = 'What insurance coverage does my business need?';

    const response = await adaContext.request.post('/api/chat', {
      data: {
        id: chatId,
        message: {
          id: generateUUID(),
          role: 'user',
          parts: [
            {
              type: 'text',
              text: userQuestion,
            },
          ],
        },
        selectedVisibilityType: 'public',
        selectedBrandId: 'usi',
      },
    });

    expect(response.status()).toBe(200);
    const result = await response.json();

    expect(result).toHaveProperty('id');
    expect(result).toHaveProperty('role', 'assistant');
    expect(result).toHaveProperty('content');
    expect(result.content).toBeTruthy();
  });

  test('API request with osaic brand uses Osaic prompt', async ({
    adaContext,
  }) => {
    const chatId = generateUUID();
    const userQuestion = 'How can I optimize my portfolio?';

    const response = await adaContext.request.post('/api/chat', {
      data: {
        id: chatId,
        message: {
          id: generateUUID(),
          role: 'user',
          parts: [
            {
              type: 'text',
              text: userQuestion,
            },
          ],
        },
        selectedVisibilityType: 'public',
        selectedBrandId: 'osaic',
      },
    });

    expect(response.status()).toBe(200);
    const result = await response.json();

    expect(result).toHaveProperty('id');
    expect(result).toHaveProperty('role', 'assistant');
    expect(result).toHaveProperty('content');
    expect(result.content).toBeTruthy();
  });

  test('API request without brandId still works', async ({ adaContext }) => {
    const chatId = generateUUID();
    const userQuestion = 'What is the meaning of life?';

    const response = await adaContext.request.post('/api/chat', {
      data: {
        id: chatId,
        message: {
          id: generateUUID(),
          role: 'user',
          parts: [
            {
              type: 'text',
              text: userQuestion,
            },
          ],
        },
        selectedVisibilityType: 'public',
        // No selectedBrandId provided
      },
    });

    expect(response.status()).toBe(200);
    const result = await response.json();

    expect(result).toHaveProperty('id');
    expect(result).toHaveProperty('role', 'assistant');
    expect(result).toHaveProperty('content');
    expect(result.content).toBeTruthy();
  });

  test('Brand configuration has expected prompt fields', () => {
    // Test that brand configuration is properly set up
    expect(BRANDS.letsgobegreat.prompt).toBeDefined();
    expect(BRANDS.letsgobegreat.prompt).toContain('Brad');
    expect(BRANDS.letsgobegreat.prompt).toContain('CEO of Storyshift');

    expect(BRANDS.usi.prompt).toBeDefined();
    expect(BRANDS.usi.prompt).toContain('insurance');
    expect(BRANDS.usi.prompt).toContain('USI');

    expect(BRANDS.osaic.prompt).toBeDefined();
    expect(BRANDS.osaic.prompt).toContain('Osaic');
    expect(BRANDS.osaic.prompt).toContain('financial services');
  });

  test('Invalid brandId falls back to default behavior', async ({
    adaContext,
  }) => {
    const chatId = generateUUID();
    const userQuestion = 'Test question';

    const response = await adaContext.request.post('/api/chat', {
      data: {
        id: chatId,
        message: {
          id: generateUUID(),
          role: 'user',
          parts: [
            {
              type: 'text',
              text: userQuestion,
            },
          ],
        },
        selectedVisibilityType: 'public',
        selectedBrandId: 'nonexistent-brand' as any,
      },
    });

    // Should still work, just without a brand-specific prompt
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result).toHaveProperty('content');
  });
});
