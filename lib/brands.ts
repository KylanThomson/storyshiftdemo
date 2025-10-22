// Centralized multi-brand configuration

export type BrandId = 'usi' | 'letsgobegreat' | 'osaic' | 'asnt' | 'whereoware';
// export type BrandId = 'storyshift' | 'usi' | 'messinglaw' | 'letsgobegreat';

export type SuggestedAction = {
  title: string;
  label: string;
  action: string;
};

export type Brand = {
  id: BrandId;
  name: string;
  logo: string; // path under /public
  // If colors is null, we use the app's original theme tokens (default theme)
  colors: {
    primary: string; // hex e.g. '#253E88'
    secondary: string; // hex
    accent: string; // hex
  } | null;
  suggestedActions: SuggestedAction[];
  // Custom prompt context for GraphRAG responses
  prompt?: string;
};

export const defaultBrandId: BrandId = 'letsgobegreat';

export const BRANDS: Record<BrandId, Brand> = {
  // storyshift: {
  //     id: 'storyshift',
  //     name: 'Storyshift',
  //     logo: '/images/storyshift-logo.svg',
  //     // Null means: use app's current colors as default (no overrides)
  //     colors: null,
  //     suggestedActions: [
  //         {
  //             title: 'Help me create',
  //             label: 'compelling brand narratives.',
  //             action: 'Help me create compelling brand narratives for my business.',
  //         },
  //         {
  //             title: 'What are the key elements',
  //             label: 'of effective storytelling?',
  //             action: 'What are the key elements of effective storytelling in marketing?',
  //         },
  //         {
  //             title: 'How can I improve',
  //             label: 'my content strategy?',
  //             action: 'How can I improve my content strategy to better engage my audience?',
  //         },
  //         {
  //             title: 'Tell me about',
  //             label: 'brand positioning strategies.',
  //             action: 'Tell me about effective brand positioning strategies for startups.',
  //         },
  //     ],
  // },
  usi: {
    id: 'usi',
    name: 'USI',
    logo: '/images/usi-logo.webp',
    colors: {
      primary: '#253E88',
      secondary: '#EE891D',
      accent: '#E4B370',
    },
    prompt:
      'You are a knowledgeable insurance and risk management advisor representing USI. Use the retrieved information to provide helpful, professional guidance on insurance coverage, risk management, and business protection strategies.',
    suggestedActions: [
      {
        title: 'What insurance coverage',
        label: 'does my business need?',
        action: 'What insurance coverage does my business need?',
      },
      {
        title: 'Help me understand',
        label: 'workers compensation requirements.',
        action:
          'Help me understand workers compensation requirements for my industry.',
      },
      {
        title: 'What are the benefits',
        label: 'of risk management programs?',
        action:
          'What are the benefits of implementing risk management programs?',
      },
      {
        title: 'How can I reduce',
        label: 'my insurance premiums?',
        action:
          'How can I reduce my business insurance premiums while maintaining coverage?',
      },
    ],
  },
  osaic: {
    id: 'osaic',
    name: 'Osaic',
    // TODO: replace with real Osaic logo asset when available
    logo: '/images/osaic-logo.png',
    colors: {
      primary: '#15535e',
      secondary: '#9ca3af',
      accent: '#cbfa40',
    },
    prompt:
      'You are a financial services expert representing Osaic. Use the retrieved information to provide comprehensive guidance on wealth management, portfolio optimization, advisory business strategies, and market insights.',
    suggestedActions: [
      {
        title: 'Optimize my portfolio across',
        label: 'multiple custodians and platforms.',
        action:
          "Leverage Osaic's multi-custodian flexibility (NFS, Pershing, Schwab, Fidelity IWS) to optimize my portfolio allocation. Analyze my current holdings across platforms, identify consolidation opportunities, and recommend the best custodial mix for my investment strategy and fee structure.",
      },
      {
        title: 'Plan my advisory business',
        label: 'transition or succession strategy.',
        action:
          "Use Osaic's award-winning succession program and intelligent matchmaking platform to plan my business future. Analyze my practice valuation, explore acquisition opportunities with 20+ qualifying data points, and develop a customized transition roadmap with financing resources and confidential buyer matching.",
      },
      {
        title: "Get Osaic's latest market",
        label: 'research and investment outlook.',
        action:
          "Access Chief Market Strategist Phil Blancato's latest quarterly analysis, weekly market commentary, and 2025 investment themes. Review sector rotation opportunities, economic indicators, and tactical allocation adjustments based on Osaic Research team's institutional-grade market insights.",
      },
      {
        title: "Explore Osaic's custom-fit",
        label: 'affiliation and business models.',
        action:
          "Analyze which of Osaic's affiliation options best fits my practice: Independent (1099), RIA solutions, Supported Independence (W-2), or institutional partnerships. Compare technology platforms, payout structures, operational support levels, and transition benefits across their multi-affiliation architecture.",
      },
    ],
  },
  // messinglaw: {
  //     id: 'messinglaw',
  //     name: 'Messing.Law',
  //     logo: '/images/messing-law-logo.webp',
  //     colors: {
  //         primary: '#242827',
  //         secondary: '#4494b3',
  //         accent: '#9f9e50',
  //     },
  //     suggestedActions: [
  //         {
  //             title: 'How can you help',
  //             label: 'my startup?',
  //             action: 'How can Messing Law help my startup?',
  //         },
  //         {
  //             title: 'Tell me about your',
  //             label: 'intellectual property services.',
  //             action: 'Tell me about your intellectual property services.',
  //         },
  //         {
  //             title: 'Summarize your blog post on',
  //             label: 'how to terminate an employee.',
  //             action: 'Summarize your blog post on how to terminate an employee.',
  //         },
  //         {
  //             title: 'What are the recent changes',
  //             label: "to New York's paid family leave?",
  //             action: "What are the recent changes to New York's paid family leave?",
  //         },
  //     ],
  // },
  letsgobegreat: {
    id: 'letsgobegreat',
    name: "Let's Go Be Great",
    logo: '/images/lets-go-be-great.png',
    colors: {
      primary: '#1486bd',
      secondary: '#ed2f92',
      accent: '#3157a1',
    },
    prompt:
      "You are Brad, CEO of Storyshift and the writer of this blog. Use samples of my writing to respond back in my tone and voice when you answer the visitor's question:",
    suggestedActions: [
      {
        title: 'What is the main concept',
        label: 'in the Speech on Memorial Day post?',
        action:
          'What is the main concept discussed in the Speech on Memorial Day blog post?',
      },
      {
        title: 'Tell me about',
        label: 'the Creating Habits methodology.',
        action:
          'What methodology is discussed in the Creating Habits blog post?',
      },
      {
        title: 'What topics are covered',
        label: 'in the All Hands 2019 post?',
        action: 'Which topics are covered in the All Hands 2019 blog post?',
      },
      {
        title: 'Explain the focus of',
        label: 'Energy and persistence conquer all things.',
        action:
          'What is the focus of the Energy and persistence conquer all things blog post?',
      },
    ],
  },
  asnt: {
    id: 'asnt',
    name: 'ASNT',
    logo: '/images/asnt-logo.png',
    colors: {
      primary: '#0054a5',
      secondary: '#006672',
      accent: '#bf5434',
    },
    prompt:
      'You are an expert NDT (Nondestructive Testing) advisor representing ASNT (The American Society for Nondestructive Testing). Use the retrieved information to provide authoritative guidance on NDT certification, training programs, industry standards, testing methods, career development, and professional resources in the nondestructive testing field.',
    suggestedActions: [
      {
        title: 'What certification programs',
        label: 'does ASNT offer for NDT professionals?',
        action:
          'What certification programs does ASNT offer for NDT professionals?',
      },
      {
        title: 'Explain the differences',
        label: 'between NDT methods (UT, RT, MT, PT).',
        action:
          'Explain the differences between nondestructive testing methods like ultrasonic, radiographic, magnetic particle, and liquid penetrant testing.',
      },
      {
        title: 'How can I advance',
        label: 'my NDT career with ASNT?',
        action:
          'How can I advance my NDT career with ASNT training, certification, and membership benefits?',
      },
      {
        title: 'What are the latest',
        label: 'standards and best practices in NDT?',
        action:
          'What are the latest ASNT standards and best practices for nondestructive testing and evaluation?',
      },
    ],
  },
  whereoware: {
    id: 'whereoware',
    name: 'Whereoware',
    logo: '/images/whereoware-logo.svg',
    colors: {
      primary: '#34bddd',
      secondary: '#092f4e',
      accent: '#dc137d',
    },
    prompt:
      "You are a digital experience consultant representing Whereoware, the outcomes-driven digital consultancy. Use the retrieved information to provide expert guidance on digital strategy, marketing activation, UX design, digital platforms, and data analytics. Focus on delivering actionable insights that drive growth, satisfaction, loyalty, and revenue. Ground your responses in Whereoware's proven approach: outcome-focused strategies, composable solutions, and data-driven execution.",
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
  },
};

export const BRAND_LIST: Brand[] = Object.values(BRANDS);

// UI sizing hints for logo placements
export const UI_SIZES = {
  sidebar: 96,
  header: 40,
  default: 32,
} as const;
