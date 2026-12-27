export interface SkinCareSection {
  id: string;
  title: string;
  summary: string;
  points: string[];
  category: 'daily_care' | 'minor_scrape' | 'otc_guide' | 'red_flags';
}

export const SKIN_CARE_SECTIONS: SkinCareSection[] = [
  {
    id: 'everyday_barrier',
    title: 'Everyday skin barrier care',
    category: 'daily_care',
    summary: 'Healthy epidermis and dermis rely on moisture balance, gentle cleansing, and UV protection.',
    points: [
      'Wash gently with lukewarm water and fragrance-free mild cleansers rather than harsh soaps.',
      'Apply a plain emollient or moisturizer shortly after bathing to lock in hydration.',
      'Use broad-spectrum sun protection and protective clothing during strong daylight.',
      'Avoid picking, scratching, or popping bumps, blisters, or scabs.',
    ],
  },
  {
    id: 'minor_surface',
    title: 'General care for minor superficial scrapes',
    category: 'minor_scrape',
    summary: 'Educational steps commonly recommended for shallow everyday grazes (see NHS cuts & grazes).',
    points: [
      'Wash your hands first, then rinse the minor graze gently with clean running water.',
      'Pat dry gently with a clean tissue or sterile gauze and cover with a clean breathable dressing if exposed to friction or dirt.',
      'Watch closely over the next few days for spreading redness, warmth, increasing pain, swelling, or pus.',
      'Check with a healthcare professional if dirt/glass remains inside, the wound keeps bleeding, or you may need a tetanus booster.',
    ],
  },
  {
    id: 'otc_categories',
    title: 'Common OTC skin-care categories (educational only)',
    category: 'otc_guide',
    summary: 'General overview of non-prescription categories — not a prescription, personal dose, or recommendation.',
    points: [
      'Plain emollients / moisturizers: Fragrance-free creams or ointments supporting dry intact skin.',
      'Sterile saline / clean bandages: For gentle rinsing and protecting small superficial scrapes.',
      'Broad-spectrum sunscreen (SPF 30+): Helps shield healthy skin from UV damage.',
      'Always read manufacturer labels and ask a pharmacist or doctor before using medicated creams (antiseptics, steroids, antifungals, or oral pain relievers), especially for children, pregnancy, allergies, or diabetes.',
    ],
  },
  {
    id: 'when_to_see_doctor',
    title: 'When to seek medical assessment',
    category: 'red_flags',
    summary: 'Photos and home guides cannot rule out infection, allergy, deeper injury, or skin cancer.',
    points: [
      'Spreading redness, heat, pus, red streaks, or fever accompanying a skin change.',
      'Any deep cut, gaping wound, heavy bleeding, or injury from a dirty/rusty object or bite.',
      'A mole or spot that changes size, shape, or color, bleeds, crusts, or does not heal.',
      'Severe swelling, hives, trouble breathing, or facial/lip swelling (call emergency services — India: 112).',
    ],
  },
];

export const SKIN_SOURCES = [
  {
    title: 'Cuts and grazes',
    org: 'NHS (UK)',
    url: 'https://www.nhs.uk/conditions/cuts-and-grazes/',
  },
  {
    title: 'Skin Conditions Overview',
    org: 'MedlinePlus / U.S. NLM',
    url: 'https://medlineplus.gov/skinconditions.html',
  },
  {
    title: 'Emergency Response Support System (112)',
    org: 'Government of India',
    url: 'https://112.gov.in/',
  },
];
