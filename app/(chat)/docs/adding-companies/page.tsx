import { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Adding Companies to Demo Environment - Documentation',
    description: 'Complete guide for integrating new brands into the AI chatbot system',
};

export default function AddingCompaniesPage() {
    return (
        <div className="max-w-4xl mx-auto p-6 prose prose-slate bg-white text-black" style={{ colorScheme: 'light' }}>
            <div className="not-prose mb-8">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-8 rounded-lg text-center">
                    <h1 className="text-3xl font-bold mb-2">Adding Companies to Demo Environment</h1>
                    <p className="text-lg opacity-90">Complete guide for integrating new brands into the AI chatbot system</p>
                </div>
            </div>

            <div className="not-prose bg-slate-50 p-6 rounded-lg mb-8 text-black">
                <h3 className="text-lg font-semibold mb-4">Table of Contents</h3>
                <ul className="space-y-2">
                    <li><a href="#overview" className="text-blue-600 hover:underline">1. System Overview</a></li>
                    <li><a href="#requirements" className="text-blue-600 hover:underline">2. Requirements & Preparation</a></li>
                    <li><a href="#step-by-step" className="text-blue-600 hover:underline">3. Step-by-Step Implementation</a></li>
                    <li><a href="#configuration" className="text-blue-600 hover:underline">4. Brand Configuration Details</a></li>
                    <li><a href="#testing" className="text-blue-600 hover:underline">5. Testing Your Changes</a></li>
                    <li><a href="#troubleshooting" className="text-blue-600 hover:underline">6. Troubleshooting</a></li>
                    <li><a href="#examples" className="text-blue-600 hover:underline">7. Real Examples</a></li>
                </ul>
            </div>

            <section id="overview">
                <h2>1. System Overview</h2>
                <p>The AI chatbot demo environment supports multiple company brands through a centralized configuration system. Each brand can have:</p>
                <ul>
                    <li><strong>Custom Logo:</strong> Company logo displayed throughout the interface</li>
                    <li><strong>Brand Colors:</strong> Primary, secondary, and accent colors that theme the entire UI</li>
                    <li><strong>Suggested Actions:</strong> Company-specific conversation starters</li>
                    <li><strong>Brand Name:</strong> Display name shown in the brand selector</li>
                </ul>

                <div className="not-prose bg-blue-50 border border-blue-200 p-4 rounded-lg my-4 text-black">
                    <strong>Key Files:</strong> The branding system is primarily managed through <code>lib/brands.ts</code> with logos stored in <code>public/images/</code>.
                </div>
            </section>

            <section id="requirements">
                <h2>2. Requirements & Preparation</h2>

                <h3>Before You Start</h3>
                <ul>
                    <li>Access to the codebase repository</li>
                    <li>Company logo files (preferably SVG, PNG, or WebP)</li>
                    <li>Brand colors (hex codes for primary, secondary, accent)</li>
                    <li>4-6 suggested conversation starters relevant to the company</li>
                    <li>Basic TypeScript knowledge</li>
                </ul>

                <h3>Logo Requirements</h3>
                <div className="not-prose bg-orange-50 border-l-4 border-orange-500 p-4 my-4 text-black">
                    <h4 className="font-semibold mb-2">Recommended Specifications:</h4>
                    <ul className="list-disc list-inside space-y-1">
                        <li><strong>Format:</strong> SVG (preferred), PNG, or WebP</li>
                        <li><strong>Background:</strong> Transparent preferred</li>
                        <li><strong>Size:</strong> Vector-based or high resolution (minimum 200x200px)</li>
                        <li><strong>Aspect Ratio:</strong> Works best with horizontal or square logos</li>
                        <li><strong>File Size:</strong> Keep under 100KB for optimal loading</li>
                    </ul>
                </div>

                <h3>Color Guidelines</h3>
                <p>You'll need three colors in hex format:</p>
                <ul>
                    <li><strong>Primary:</strong> Main brand color (used for buttons, links, highlights)</li>
                    <li><strong>Secondary:</strong> Supporting color (used for accents, secondary buttons)</li>
                    <li><strong>Accent:</strong> Complementary color (used for special highlights, borders)</li>
                </ul>
            </section>

            <section id="step-by-step">
                <h2>3. Step-by-Step Implementation</h2>

                <div className="not-prose space-y-6">
                    <div className="bg-slate-50 border-l-4 border-blue-500 p-6 rounded-r-lg text-black">
                        <div className="flex items-center mb-4">
                            <div className="bg-blue-500 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold mr-4">1</div>
                            <h3 className="text-xl font-semibold">Add Logo to Public Directory</h3>
                        </div>
                        <p className="mb-4">Place your company logo in the <code>public/images/</code> directory.</p>

                        <div className="bg-gray-100 p-4 rounded font-mono text-sm text-black">
                            public/images/<br />
                            ├── existing-logos...<br />
                            ├── your-company-logo.svg  ← Add your logo here<br />
                            └── other-files...
                        </div>

                        <div className="bg-red-50 border border-red-200 p-4 rounded mt-4 text-black">
                            <strong>Naming Convention:</strong> Use lowercase with hyphens (kebab-case): <code>acme-corp-logo.svg</code>
                        </div>
                    </div>

                    <div className="bg-slate-50 border-l-4 border-blue-500 p-6 rounded-r-lg text-black">
                        <div className="flex items-center mb-4">
                            <div className="bg-blue-500 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold mr-4">2</div>
                            <h3 className="text-xl font-semibold">Update Brand Type Definition</h3>
                        </div>
                        <p className="mb-4">Open <code>lib/brands.ts</code> and add your company ID to the <code>BrandId</code> type:</p>

                        <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{`// Before
export type BrandId = 'usi' | 'letsgobegreeat' | 'osaic';

// After - add your company ID
export type BrandId = 'usi' | 'letsgobegreeat' | 'osaic' | 'yourcompany';`}</code></pre>
                    </div>

                    <div className="bg-slate-50 border-l-4 border-blue-500 p-6 rounded-r-lg text-black">
                        <div className="flex items-center mb-4">
                            <div className="bg-blue-500 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold mr-4">3</div>
                            <h3 className="text-xl font-semibold">Add Brand Configuration</h3>
                        </div>
                        <p className="mb-4">In the same file, add your company to the <code>BRANDS</code> object:</p>

                        <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{`export const BRANDS: Record<BrandId, Brand> = {
    // ... existing brands ...
    
    yourcompany: {
        id: 'yourcompany',
        name: 'Your Company Name',
        logo: '/images/your-company-logo.svg',
        colors: {
            primary: '#1a365d',    // Your primary color
            secondary: '#2d3748',  // Your secondary color  
            accent: '#4299e1',     // Your accent color
        },
        suggestedActions: [
            {
                title: 'Tell me about',
                label: 'your services.',
                action: 'Tell me about Your Company Name services.',
            },
            {
                title: 'How can you help',
                label: 'with my project?',
                action: 'How can Your Company Name help with my project?',
            },
            {
                title: 'What makes you',
                label: 'different from competitors?',
                action: 'What makes Your Company Name different from competitors?',
            },
            {
                title: 'Show me your',
                label: 'portfolio examples.',
                action: 'Show me Your Company Name portfolio examples.',
            },
        ],
    },
};`}</code></pre>
                    </div>

                    <div className="bg-slate-50 border-l-4 border-blue-500 p-6 rounded-r-lg text-black">
                        <div className="flex items-center mb-4">
                            <div className="bg-blue-500 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold mr-4">4</div>
                            <h3 className="text-xl font-semibold">Optional: Set as Default Brand</h3>
                        </div>
                        <p className="mb-4">If you want your company to be the default brand, update the <code>defaultBrandId</code>:</p>

                        <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{`// Change this line if needed
export const defaultBrandId: BrandId = 'yourcompany';`}</code></pre>
                    </div>

                    <div className="bg-slate-50 border-l-4 border-blue-500 p-6 rounded-r-lg text-black">
                        <div className="flex items-center mb-4">
                            <div className="bg-blue-500 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold mr-4">5</div>
                            <h3 className="text-xl font-semibold">Save and Test</h3>
                        </div>
                        <p>Save all changes and test your implementation. The new brand should appear in the brand selector dropdown.</p>
                    </div>
                </div>
            </section>

            <section id="configuration">
                <h2>4. Brand Configuration Details</h2>

                <h3>Brand Object Structure</h3>
                <div className="not-prose overflow-x-auto">
                    <table className="min-w-full border border-gray-300 bg-white text-black">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Property</th>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Type</th>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Required</th>
                                <th className="border border-gray-300 px-4 py-2 text-left font-semibold text-black">Description</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>id</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">BrandId</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Yes</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Unique identifier, must match the key in BRANDS object</td>
                            </tr>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>name</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">string</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Yes</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Display name shown in the UI</td>
                            </tr>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>logo</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">string</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Yes</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Path to logo file under /public</td>
                            </tr>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>colors</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Colors | null</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Yes</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Brand colors or null for default theme</td>
                            </tr>
                            <tr>
                                <td className="border border-gray-300 px-4 py-2 text-black"><code>suggestedActions</code></td>
                                <td className="border border-gray-300 px-4 py-2 text-black">SuggestedAction[]</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Yes</td>
                                <td className="border border-gray-300 px-4 py-2 text-black">Array of conversation starters</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <h3>Using Default Theme</h3>
                <p>If you want to use the application's default color scheme instead of custom colors, set <code>colors</code> to <code>null</code>:</p>

                <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{`yourcompany: {
    id: 'yourcompany',
    name: 'Your Company Name',
    logo: '/images/your-company-logo.svg',
    colors: null, // Uses default theme
    suggestedActions: [
        // your actions here
    ],
},`}</code></pre>

                <h3>Suggested Actions Best Practices</h3>
                <ul>
                    <li><strong>Keep titles short:</strong> 2-4 words that complete "How can I help you..."</li>
                    <li><strong>Make labels descriptive:</strong> Complete the thought from the title</li>
                    <li><strong>Write clear actions:</strong> Full sentences the AI can understand</li>
                    <li><strong>Stay relevant:</strong> Focus on your company's core services</li>
                    <li><strong>Use 4-6 actions:</strong> Enough variety without overwhelming users</li>
                </ul>
            </section>

            <section id="testing">
                <h2>5. Testing Your Changes</h2>

                <h3>Visual Verification Checklist</h3>
                <ol>
                    <li><strong>Brand Selector:</strong> Your company appears in the dropdown</li>
                    <li><strong>Logo Display:</strong> Logo renders correctly in all sizes</li>
                    <li><strong>Color Theming:</strong> UI elements use your brand colors</li>
                    <li><strong>Suggested Actions:</strong> Your actions appear on the homepage</li>
                    <li><strong>Responsive Design:</strong> Everything works on mobile devices</li>
                </ol>

                <h3>Development Testing</h3>
                <p>If running locally, you can test immediately:</p>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{`# Start development server
npm run dev

# Open browser to http://localhost:3000
# Click brand selector in top right
# Select your new company
# Verify all elements display correctly`}</code></pre>

                <h3>Common Issues to Check</h3>
                <ul>
                    <li><strong>Logo not loading:</strong> Check file path and ensure file exists in <code>public/images/</code></li>
                    <li><strong>Colors not applying:</strong> Verify hex codes are valid (6 characters with #)</li>
                    <li><strong>TypeScript errors:</strong> Ensure BrandId type includes your company ID</li>
                    <li><strong>Brand not in selector:</strong> Make sure you added it to the BRANDS object</li>
                </ul>
            </section>

            <section id="troubleshooting">
                <h2>6. Troubleshooting</h2>

                <div className="not-prose space-y-6">
                    <div className="bg-white border-2 border-gray-200 p-6 rounded-lg text-black">
                        <h4 className="font-semibold text-lg mb-2">Problem: Logo not displaying</h4>
                        <p className="mb-2"><strong>Solutions:</strong></p>
                        <ul className="list-disc list-inside space-y-1">
                            <li>Verify file exists in <code>public/images/</code> directory</li>
                            <li>Check file extension matches what's in the configuration</li>
                            <li>Ensure logo path starts with <code>/images/</code></li>
                            <li>Try refreshing browser cache (Ctrl+F5 or Cmd+Shift+R)</li>
                        </ul>
                    </div>

                    <div className="bg-white border-2 border-gray-200 p-6 rounded-lg text-black">
                        <h4 className="font-semibold text-lg mb-2">Problem: Colors not applying</h4>
                        <p className="mb-2"><strong>Solutions:</strong></p>
                        <ul className="list-disc list-inside space-y-1">
                            <li>Ensure hex codes are valid 6-character format: <code>#1a365d</code></li>
                            <li>Don't forget the # symbol</li>
                            <li>Use uppercase or lowercase consistently</li>
                            <li>Clear browser cache after changes</li>
                        </ul>
                    </div>

                    <div className="bg-white border-2 border-gray-200 p-6 rounded-lg text-black">
                        <h4 className="font-semibold text-lg mb-2">Problem: TypeScript compilation errors</h4>
                        <p className="mb-2"><strong>Solutions:</strong></p>
                        <ul className="list-disc list-inside space-y-1">
                            <li>Ensure your brand ID is added to the <code>BrandId</code> type</li>
                            <li>Check all commas and brackets in the configuration</li>
                            <li>Verify suggested actions follow the correct structure</li>
                            <li>Run <code>npm run type-check</code> to see specific errors</li>
                        </ul>
                    </div>
                </div>
            </section>

            <section id="examples">
                <h2>7. Real Examples</h2>

                <h3>Example 1: Financial Services Company</h3>
                <div className="not-prose bg-white border-2 border-gray-200 p-6 rounded-lg mb-6 text-black">
                    <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto"><code>{`acmefinancial: {
    id: 'acmefinancial',
    name: 'Acme Financial',
    logo: '/images/acme-financial-logo.svg',
    colors: {
        primary: '#1e3a8a',   // Deep blue
        secondary: '#059669', // Green  
        accent: '#d97706',    // Orange
    },
    suggestedActions: [
        {
            title: 'Help me plan',
            label: 'for retirement.',
            action: 'Help me create a comprehensive retirement planning strategy.',
        },
        {
            title: 'What investment options',
            label: 'do you recommend?',
            action: 'What investment options does Acme Financial recommend for my portfolio?',
        },
        {
            title: 'Explain the benefits',
            label: 'of your advisory services.',
            action: 'Explain the benefits of Acme Financial advisory services.',
        },
        {
            title: 'How can I',
            label: 'reduce my tax burden?',
            action: 'How can I reduce my tax burden through strategic financial planning?',
        },
    ],
},`}</code></pre>
                </div>

                <div className="not-prose bg-green-50 border border-green-200 p-6 rounded-lg text-black">
                    <h4 className="font-semibold mb-2">Pro Tip: Color Inspiration</h4>
                    <p className="mb-2">Need help choosing colors? Use your company's existing brand guidelines, or try tools like:</p>
                    <ul className="list-disc list-inside space-y-1">
                        <li><strong>Adobe Color:</strong> color.adobe.com</li>
                        <li><strong>Coolors:</strong> coolors.co</li>
                        <li><strong>Brand color extractors</strong> from your logo</li>
                    </ul>
                </div>
            </section>

            <div className="not-prose bg-blue-50 border border-blue-200 p-6 rounded-lg mt-8 text-black">
                <h3 className="font-semibold text-lg mb-2">Quick Reference Summary</h3>
                <ol className="list-decimal list-inside space-y-1">
                    <li>Add logo to <code>public/images/</code></li>
                    <li>Update <code>BrandId</code> type in <code>lib/brands.ts</code></li>
                    <li>Add brand configuration to <code>BRANDS</code> object</li>
                    <li>Test in browser using brand selector</li>
                    <li>Verify logo, colors, and suggested actions work correctly</li>
                </ol>
            </div>
        </div>
    );
}
