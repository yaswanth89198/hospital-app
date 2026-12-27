import type { SourceRef, SystemOverview } from './types';

export const ANATOMY_SOURCES: SourceRef[] = [
  {
    id: 'openstax-ap2',
    title: 'Anatomy and Physiology 2e',
    organization: 'OpenStax / Rice University',
    url: 'https://openstax.org/details/books/anatomy-and-physiology-2e',
    category: 'anatomy',
    reviewNote: 'Standard peer-reviewed introductory human anatomy text.',
  },
  {
    id: 'terminologia',
    title: 'Terminologia Anatomica (TA2)',
    organization: 'FIPAT / IFAA',
    url: 'https://fipat.library.dal.ca/ta2/',
    category: 'anatomy',
    reviewNote: 'International standard reference for Latin and English anatomical names.',
  },
  {
    id: 'grays-summary',
    title: "Gray's Anatomy Reference (Clinical Overview)",
    organization: 'Standring (Reference Standard)',
    url: 'https://www.elsevier.com/books-and-journals/book-companion/9780702077050',
    category: 'anatomy',
    reviewNote: 'Cited for regional neurovascular relationships and variation notes.',
  },
  {
    id: 'nhs-cuts',
    title: 'Cuts and grazes',
    organization: 'NHS (UK)',
    url: 'https://www.nhs.uk/conditions/cuts-and-grazes/',
    category: 'guidance',
    reviewNote: 'Conservative self-care and infection warning guidance for minor surface scrapes.',
  },
  {
    id: 'nhs-sprains',
    title: 'Sprains and strains',
    organization: 'NHS (UK)',
    url: 'https://www.nhs.uk/conditions/sprains-and-strains/',
    category: 'guidance',
    reviewNote: 'Guidance on soft-tissue injuries and when to seek prompt assessment.',
  },
  {
    id: 'nhs-broken-leg',
    title: 'Broken leg',
    organization: 'NHS (UK)',
    url: 'https://www.nhs.uk/conditions/broken-leg/',
    category: 'guidance',
    reviewNote: 'Warning signs for possible fractures requiring urgent care.',
  },
  {
    id: 'nhs-chest-pain',
    title: 'Chest pain',
    organization: 'NHS (UK)',
    url: 'https://www.nhs.uk/conditions/chest-pain/',
    category: 'emergency',
    reviewNote: 'Emergency warning signs for severe chest pressure or breathing difficulty.',
  },
  {
    id: 'medlineplus-numbness',
    title: 'Numbness and tingling',
    organization: 'MedlinePlus / U.S. NLM',
    url: 'https://medlineplus.gov/ency/article/003206.htm',
    category: 'guidance',
    reviewNote: 'Overview of sensory changes and urgent neurological red flags.',
  },
  {
    id: 'india-112',
    title: 'Emergency Response Support System (112)',
    organization: 'Government of India',
    url: 'https://112.gov.in/',
    category: 'emergency',
    reviewNote: 'Single pan-India emergency helpline number (medical, fire, police).',
  },
];

export const SOURCE_MAP: Record<string, SourceRef> = Object.fromEntries(
  ANATOMY_SOURCES.map((s) => [s.id, s])
);

export const ELEVEN_ORGAN_SYSTEMS: SystemOverview[] = [
  {
    id: 'skeletal',
    name: 'Skeletal',
    primaryLayer: 'bones',
    summary: 'Framework of bones, cartilage, and ligaments that supports the body and protects organs.',
    referenceNote: 'Typically 206 bones in an adult skeleton (small sesamoid/sutural variations occur).',
  },
  {
    id: 'muscular',
    name: 'Muscular',
    primaryLayer: 'muscles',
    summary: 'Skeletal muscles and tendons that generate movement, maintain posture, and produce heat.',
    referenceNote: 'Commonly described as 600+ skeletal muscles; exact totals vary by counting convention.',
  },
  {
    id: 'nervous',
    name: 'Nervous',
    primaryLayer: 'nerves',
    summary: 'Brain, spinal cord, and peripheral pathways coordinating sensation, movement, and regulation.',
    referenceNote: '12 cranial nerve pairs + 31 spinal nerve pairs = 43 named pairs (not the total count of all nerves or neurons).',
  },
  {
    id: 'integumentary',
    name: 'Integumentary (Skin)',
    primaryLayer: 'skin',
    summary: 'Skin, hair, nails, and glands forming a protective barrier and regulating temperature.',
    referenceNote: 'Includes epidermis, dermis, and underlying subcutaneous tissue.',
  },
  {
    id: 'cardiovascular',
    name: 'Cardiovascular',
    primaryLayer: 'vessels',
    summary: 'Heart, arteries, veins, and capillaries circulating oxygen, nutrients, and waste.',
    referenceNote: 'Closed double-circuit system (pulmonary and systemic). Capillaries are microscopic and not assigned a fixed count here.',
  },
  {
    id: 'respiratory',
    name: 'Respiratory',
    primaryLayer: 'organs',
    summary: 'Airways and lungs enabling oxygen intake and carbon dioxide exchange.',
    referenceNote: 'Upper and lower tracts from nasal cavity to alveolar sacs.',
  },
  {
    id: 'digestive',
    name: 'Digestive',
    primaryLayer: 'organs',
    summary: 'Gastrointestinal tract and accessory organs breaking down food and absorbing nutrients.',
    referenceNote: 'Includes mouth, esophagus, stomach, intestines, liver, gallbladder, and pancreas.',
  },
  {
    id: 'urinary',
    name: 'Urinary',
    primaryLayer: 'organs',
    summary: 'Kidneys, ureters, bladder, and urethra filtering blood and maintaining fluid balance.',
    referenceNote: 'Regulates electrolytes, acid-base balance, and waste excretion.',
  },
  {
    id: 'endocrine',
    name: 'Endocrine',
    primaryLayer: 'organs',
    summary: 'Hormone-producing glands such as thyroid, pituitary, pancreas, and adrenal glands.',
    referenceNote: 'Coordinates long-term metabolism, growth, and internal homeostasis.',
  },
  {
    id: 'lymphatic',
    name: 'Lymphatic & Immune',
    primaryLayer: 'vessels',
    summary: 'Lymph vessels, nodes, spleen, and thymus returning tissue fluid and supporting immunity.',
    referenceNote: 'Works closely with both cardiovascular and immune defense tissues.',
  },
  {
    id: 'reproductive',
    name: 'Reproductive',
    primaryLayer: 'organs',
    summary: 'Organs responsible for producing gametes and hormones supporting human reproduction.',
    referenceNote: 'Anatomical structures differ by biological sex and individual variation.',
  },
];

export const LAYER_LABELS: { id: import('./types').LayerId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'bones', label: 'Bones' },
  { id: 'muscles', label: 'Muscles' },
  { id: 'nerves', label: 'Nerves' },
  { id: 'skin', label: 'Skin' },
  { id: 'organs', label: 'Organs' },
  { id: 'vessels', label: 'Blood Vessels' },
];

export const ACCURATE_COUNTS_CONTEXT = {
  bones: '206 bones (typical adult; small variations exist)',
  muscles: '600+ skeletal muscles (varies by counting convention)',
  nervePairs: '12 cranial + 31 spinal nerve pairs = 43 pairs (not total count of all nerves)',
  organSystems: '11 commonly taught organ systems',
};
