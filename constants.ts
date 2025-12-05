import { PricingPlan, FaqItem, NeuralVoice, ResolutionOption } from './types';

export const PRICING_PLANS: PricingPlan[] = [
  {
    name: 'Free',
    price: '$0',
    priceDetail: '/ month',
    features: [
      'Process 2 videos per month',
      'Basic narration cleanup',
      '1 standard neural voice',
      'Community Support',
    ],
    isFeatured: false,
  },
  {
    name: 'Pro',
    price: '$10',
    priceDetail: '/ month',
    features: [
      'Process 30 videos per month',
      'Advanced narration cleanup',
      'Access to all neural voices',
      'Premium Support',
      '30-day refund guarantee',
    ],
    isFeatured: false,
  },
  {
    name: 'Studio',
    price: '$120',
    priceDetail: '/ year',
    features: [
      'Unlimited videos',
      'Advanced narration cleanup',
      'Access to all neural voices',
      'Premium Support',
      '30-day refund guarantee',
      '20% discount on other products',
    ],
    isFeatured: false,
  },
  {
    name: 'Lifetime',
    price: '$300',
    priceDetail: 'Lifetime',
    features: [
      'Unlimited videos for life',
      'Advanced narration cleanup',
      'Access to all neural voices',
      'Premium Support',
      '30-day refund guarantee',
      'Future feature updates',
    ],
    isFeatured: true,
  },
];

export const FAQ_ITEMS: FaqItem[] = [
    {
        question: 'Which page builders does CloneWebX support?',
        answer: 'Our AI supports a wide range of video formats including MP4, MOV, AVI, and WebM. We are continuously working to expand compatibility.'
    },
    {
        question: 'Are there any limitations I should be aware of?',
        answer: 'The free plan has limits on the number of videos and processing features. For best results, ensure your source audio is clear and has minimal background noise.'
    },
    {
        question: 'How does the AI optimize the narration?',
        answer: 'Our AI analyzes the audio transcript to identify and remove filler words (like "um", "ah"), long pauses, and repetitive phrases. It then reframes sentences for clarity and impact, resulting in a professional-sounding narration.'
    },
    {
        question: 'Can I cancel my subscription?',
        answer: 'Yes, you can cancel your monthly or yearly subscription at any time from your account dashboard. Your access will continue until the end of the current billing period.'
    },
    {
        question: 'What are neural voices?',
        answer: 'Neural voices are advanced AI-generated voices that sound incredibly human-like. They can express different tones and emotions, making your video tutorials more engaging than standard text-to-speech voices.'
    },
];

export const SUPPORTED_LANGUAGES = [
    { id: 'American English', name: 'English (American)' },
    { id: 'British English', name: 'English (British)' },
    { id: 'Spanish', name: 'Spanish' },
    { id: 'Latin American Spanish', name: 'Spanish (Latin American)' },
    { id: 'French', name: 'French' },
    { id: 'German', name: 'German' },
];

export const NEURAL_VOICES: NeuralVoice[] = [
    // American English
    { id: 'Kore', name: 'Kore (Female)', lang: 'American English' },
    { id: 'Puck', name: 'Puck (Male)', lang: 'American English' },
    // British English
    { id: 'Zephyr', name: 'Zephyr (Female)', lang: 'British English' },
    { id: 'Charon', name: 'Charon (Male)', lang: 'British English' },
    // Spanish
    { id: 'Leda', name: 'Leda (Female)', lang: 'Spanish' },
    { id: 'Orus', name: 'Orus (Male)', lang: 'Spanish' },
    // Latin American Spanish
    { id: 'Erinome', name: 'Erinome (Female)', lang: 'Latin American Spanish' },
    { id: 'Umbriel', name: 'Umbriel (Male)', lang: 'Latin American Spanish' },
    // French
    { id: 'Callirrhoe', name: 'Callirrhoe (Female)', lang: 'French' },
    { id: 'Iapetus', name: 'Iapetus (Male)', lang: 'French' },
    // German
    { id: 'Autonoe', name: 'Autonoe (Female)', lang: 'German' },
    { id: 'Fenrir', name: 'Fenrir (Male)', lang: 'German' },
];

export const RECORD_RESOLUTIONS: ResolutionOption[] = [
  { id: 'yt_long_1080p', name: 'YouTube Long 1080p (16:9)', platform: 'YouTube', width: 1920, height: 1080 },
  { id: 'yt_shorts_1080x1920', name: 'YouTube Shorts 1080x1920 (9:16)', platform: 'YouTube', width: 1080, height: 1920 },
  { id: 'ig_square_1080', name: 'Instagram Square 1080x1080 (1:1)', platform: 'Instagram', width: 1080, height: 1080 },
  { id: 'ig_story_1080x1920', name: 'Instagram Story 1080x1920 (9:16)', platform: 'Instagram', width: 1080, height: 1920 },
  { id: 'ig_landscape_1080p', name: 'Instagram Landscape 1080p (16:9)', platform: 'Instagram', width: 1920, height: 1080 },
  { id: 'li_landscape_1080p', name: 'LinkedIn Landscape 1080p (16:9)', platform: 'LinkedIn', width: 1920, height: 1080 },
  { id: 'li_square_1080', name: 'LinkedIn Square 1080x1080 (1:1)', platform: 'LinkedIn', width: 1080, height: 1080 },
  { id: 'li_vertical_1080x1920', name: 'LinkedIn Vertical 1080x1920 (9:16)', platform: 'LinkedIn', width: 1080, height: 1920 },
  { id: 'tt_vertical_1080x1920', name: 'TikTok Vertical 1080x1920 (9:16)', platform: 'TikTok', width: 1080, height: 1920 },
];