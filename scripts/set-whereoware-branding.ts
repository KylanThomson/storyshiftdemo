import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { orgSettings } from '@/lib/db/schema';
import path from 'node:path';

// Load environment variables
config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

async function setWhereowareBranding() {
  const databaseUrl = process.env.WHEREOWARE_DATABASE_URL;

  if (!databaseUrl) {
    console.error(
      'Error: WHEREOWARE_DATABASE_URL environment variable is not set',
    );
    process.exit(1);
  }

  console.log('Setting Whereoware branding...\n');

  const client = postgres(databaseUrl);
  const db = drizzle(client);

  try {
    // Hardcoded Whereoware brand configuration (since brands.ts was removed)
    const brandConfig = {
      name: 'Whereoware',
      prompt:
        'You are a digital experience consultant representing Whereoware, the outcomes-driven digital consultancy. Use the retrieved information to provide expert guidance on digital strategy, marketing activation, UX design, digital platforms, and data analytics.',
      suggestedActions: [
        {
          title: 'How can digital transformation',
          label: 'drive measurable business growth?',
          action:
            'How can digital transformation drive measurable business growth and customer satisfaction?',
        },
        {
          title: 'What makes an effective',
          label: 'omni-channel customer experience?',
          action:
            'What makes an effective omni-channel customer experience strategy that increases engagement and loyalty?',
        },
        {
          title: 'How do I optimize',
          label: 'my digital platform for conversions?',
          action:
            'How do I optimize my digital platform and content strategy for higher conversion rates and revenue?',
        },
        {
          title: 'What are best practices',
          label: 'for data-driven personalization?',
          action:
            'What are best practices for implementing data-driven personalization and marketing automation?',
        },
      ],
    };

    console.log('Brand configuration:');
    console.log(`  Name: ${brandConfig.name}`);
    console.log(`  Prompt: ${brandConfig.prompt?.substring(0, 80)}...`);
    console.log(
      `  Suggested Actions: ${brandConfig.suggestedActions.length} actions`,
    );

    // Check if org settings exist
    const [existing] = await db.select().from(orgSettings).limit(1);

    if (existing) {
      // Update existing settings  (there should only be one org settings record)
      await db.update(orgSettings).set({
        customPrompt: brandConfig.prompt || null,
        suggestedActions: brandConfig.suggestedActions,
        updatedAt: new Date(),
      });

      console.log('\n✅ Successfully updated Whereoware branding!');
      console.log('   Settings ID:', existing.id);
    } else {
      // Insert new settings
      const [inserted] = await db
        .insert(orgSettings)
        .values({
          customPrompt: brandConfig.prompt || null,
          suggestedActions: brandConfig.suggestedActions,
        })
        .returning();

      console.log('\n✅ Successfully created Whereoware branding!');
      console.log('   Settings ID:', inserted.id);
    }

    console.log('\nBranding details:');
    console.log('  Custom Prompt: Set ✓');
    console.log('  Suggested Actions:');
    brandConfig.suggestedActions.forEach((action, index) => {
      console.log(`    ${index + 1}. ${action.title}`);
    });
  } catch (error) {
    console.error('❌ Error setting Whereoware branding:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setWhereowareBranding();
