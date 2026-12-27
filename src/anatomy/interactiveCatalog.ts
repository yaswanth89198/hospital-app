import type { AppLocale } from '../locales/strings';
import type { AgeGroupId, BodyModelId } from './structureTabs';
import type { LayerId, ViewSide } from './types';
import { AGE_SEX_OVERVIEW_ASSETS } from './assetManifest';

export type QuickLocaleCode = 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml';

export interface InteractiveAnatomyItem {
  structureId: string;
  markerNumber: number;
  regionId: string;
  layer: Exclude<LayerId, 'overview'>;
  anatomicalName: string;
  localizedNames: Record<QuickLocaleCode, string>;
  location: string;
  functionText: string;
  relatedStructures: string[];
  applicableCount?: string;
  vesselKind?: 'artery' | 'vein' | 'nerve';
  referenceSource: string;
  reviewStatus: 'reviewed_text_reference' | 'educational_reference_unreviewed';
  supportedSides: ViewSide[];
}

export const VERIFIED_ADULT_COUNTS = {
  fullSkeleton: 'Typically 206 bones in adults (growing infants/children have more separate ossification centers that gradually fuse with age).',
  skull: '22 bones total: 8 cranial bones + 14 facial bones (excluding 6 ear ossicles).',
  handAndWrist: '27 bones per hand/wrist: 8 carpals + 5 metacarpals + 14 phalanges.',
  footAndAnkle: '26 bones per foot/ankle: 7 tarsals + 5 metatarsals + 14 phalanges.',
  cranialNerves: '12 pairs of cranial nerves (CN I–XII).',
  spinalNerves: '31 pairs of spinal nerves (8 cervical, 12 thoracic, 5 lumbar, 5 sacral, 1 coccygeal).',
  peripheralNerves: 'No single fixed count — peripheral nerves branch extensively to supply skin and muscle throughout the body.',
  bloodVessels: 'No single fixed total count — arteries (red convention) and veins (blue convention) branch from major trunks into microscopic capillaries.',
};

export const AGE_DEVELOPMENT_NOTES: Record<AgeGroupId, {
  label: string;
  range: string;
  skeleton: string;
  muscles: string;
  nervesAndOrgans: string;
  sexSpecificNote: Record<BodyModelId, string>;
}> = {
  early_childhood: {
    label: 'Early Childhood',
    range: '2–5 years',
    skeleton: 'Proportionally larger head and shorter limbs. Active growth plates (epiphyseal plates) remain open; many bones are still ossifying and fusing — do not apply the adult 206-bone count directly.',
    muscles: 'Rapid coordination development with lower absolute muscle mass and softer connective tissues.',
    nervesAndOrgans: 'Brain myelination and immune organ maturation progress quickly; chest/abdominal organs occupy compact proportions.',
    sexSpecificNote: {
      male: 'External body proportions differ subtly before puberty; reproductive organs remain immature.',
      female: 'External body proportions differ subtly before puberty; reproductive organs remain immature.',
    },
  },
  childhood: {
    label: 'Childhood',
    range: '6–12 years',
    skeleton: 'Limbs lengthen faster than the trunk; open growth plates remain vulnerable to traction or impact injury. Permanent teeth begin replacing primary teeth.',
    muscles: 'Steady gains in strength and endurance as motor pathways refine.',
    nervesAndOrgans: 'Lung alveoli multiply and heart volume scales steadily with body height.',
    sexSpecificNote: {
      male: 'Pre-pubertal skeletal width and lean body composition are broadly similar across sexes.',
      female: 'Later childhood (around 9–12 years) may show early onset of pubertal growth changes in some individuals.',
    },
  },
  teenager: {
    label: 'Teenager',
    range: '13–17 years',
    skeleton: 'Adolescent growth spurt lengthens long bones before epiphyseal growth plates fuse toward late teens; skull and jaw reach near-adult proportions.',
    muscles: 'Significant hypertrophy and strength gains occur alongside hormonal maturation.',
    nervesAndOrgans: 'Prefrontal cortex maturation continues; cardiac and respiratory capacity approach adult ranges.',
    sexSpecificNote: {
      male: 'Broader shoulder-to-hip ratio and increased lean muscle development typically emerge during puberty.',
      female: 'Broader pelvic inlet dimensions and breast tissue development typically emerge during puberty.',
    },
  },
  young_adult: {
    label: 'Young Adult',
    range: '18–39 years',
    skeleton: 'Standard adult reference applies: typically 206 fused bones; epiphyseal plates closed; peak bone mineral density reached in the late 20s to early 30s.',
    muscles: 'Peak baseline skeletal muscle mass and elastic tendon recovery.',
    nervesAndOrgans: 'Mature nervous, cardiovascular, and organ systems with stable reference counts (12 cranial + 31 spinal nerve pairs).',
    sexSpecificNote: {
      male: 'Standard adult male musculoskeletal and pelvic proportions.',
      female: 'Standard adult female pelvic anatomy, mammary gland structures, and reproductive system context.',
    },
  },
  middle_adult: {
    label: 'Middle-aged Adult',
    range: '40–59 years',
    skeleton: 'Gradual bone turnover shift; joint cartilage begins mild age-related wear in high-load regions such as knees and spine.',
    muscles: 'Slow, gradual decline in lean muscle mass (sarcopenia risk) unless maintained with resistance activity.',
    nervesAndOrgans: 'Arterial stiffness begins rising gently; screening for blood pressure, metabolic, and eye/lens changes becomes clinically important.',
    sexSpecificNote: {
      male: 'Prostate gland evaluation and cardiovascular risk monitoring become increasingly relevant with age.',
      female: 'Perimenopause/menopause hormonal shifts affect bone density turnover and cardiovascular profile.',
    },
  },
  older_adult: {
    label: 'Older Adult',
    range: '60–74 years',
    skeleton: 'Higher susceptibility to bone mineral thinning (osteopenia/osteoporosis) and intervertebral disc narrowing, which can slightly reduce stature.',
    muscles: 'Reduced fast-twitch muscle fiber volume and slower tendon healing.',
    nervesAndOrgans: 'Mild slowing in peripheral nerve conduction and visual/auditory acuity; skin thins with reduced subcutaneous elasticity.',
    sexSpecificNote: {
      male: 'Prostate enlargement and bone/balance screening are commonly reviewed by clinicians.',
      female: 'Post-menopausal bone mineral density loss accelerates fracture risk, especially in hip and spine.',
    },
  },
  advanced_older_adult: {
    label: 'Advanced Older Adult',
    range: '75+ years',
    skeleton: 'More pronounced joint remodeling, spinal curvature changes, and fragility fracture risk in hip, wrist, and vertebrae.',
    muscles: 'Lower baseline muscle reserve; balance, gait stability, and fall-prevention support are priorities.',
    nervesAndOrgans: 'Reduced organ physiological reserve (renal, cardiac, pulmonary) and thinner dermal barrier; medication dosing always requires clinical tailoring.',
    sexSpecificNote: {
      male: 'Cardiovascular, renal reserve, and mobility-safe dosing review are emphasized.',
      female: 'Osteoporosis protection, fall prevention, and gentle mobility support are emphasized.',
    },
  },
};

export const INTERACTIVE_ANATOMY_ITEMS: InteractiveAnatomyItem[] = [
  // BONES — Skull, Upper Limb, Hand, Lower Limb, Spine
  {
    structureId: 'bone_skull_cranium',
    markerNumber: 1,
    regionId: 'head',
    layer: 'bones',
    anatomicalName: 'Cranium (Neurocranium)',
    localizedNames: {
      en: 'Cranium (Skull vault)',
      te: 'పుర్రె (కపాళ ఎముకలు)',
      hi: 'कपाल (खोपड़ी की हड्डियाँ)',
      ta: 'மண்டையோடு (கபாலம்)',
      kn: 'ತಲೆಬುರುಡೆ (ಕಪಾಲ)',
      ml: 'തലയോട്ടി (കപാലം)',
    },
    location: 'Upper and posterior head enclosing the brain.',
    functionText: 'Forms a rigid protective vault around the brain and anchors scalp and jaw muscles.',
    relatedStructures: ['Frontal bone', 'Parietal bones (2)', 'Temporal bones (2)', 'Occipital bone', 'Sphenoid', 'Ethmoid'],
    applicableCount: VERIFIED_ADULT_COUNTS.skull,
    referenceSource: 'OpenStax Anatomy & Physiology 2e / Terminologia Anatomica',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front', 'back'],
  },
  {
    structureId: 'bone_eye_orbit',
    markerNumber: 2,
    regionId: 'eyes',
    layer: 'bones',
    anatomicalName: 'Orbital Socket & Eye Anatomy',
    localizedNames: {
      en: 'Eye & Orbit',
      te: 'కన్ను & కంటి గుంట',
      hi: 'आँख और नेत्र कोटर (ऑर्बिट)',
      ta: 'கண் மற்றும் கண்குழி',
      kn: 'ಕಣ್ಣು ಮತ್ತು ಕಣ್ಣಿನ ಕುಳಿ',
      ml: 'കണ്ണ് & കൺകുഴി',
    },
    location: 'Paired anterior facial cavities beneath the frontal bone.',
    functionText: 'Houses and protects the eyeball, extraocular muscles, optic nerve (CN II), and lacrimal apparatus.',
    relatedStructures: ['Cornea', 'Lens', 'Retina', 'Optic nerve (CN II)', 'Orbital walls (7 bones)'],
    applicableCount: 'Each bony orbit is formed by 7 cranial and facial bones.',
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'bone_clavicle',
    markerNumber: 3,
    regionId: 'shoulder_right',
    layer: 'bones',
    anatomicalName: 'Clavicle (Collarbone)',
    localizedNames: {
      en: 'Clavicle (Collarbone)',
      te: 'కాలర్ ఎముక (క్లావికిల్)',
      hi: 'हंसली की हड्डी (क्लैविकल)',
      ta: 'காலர் எலும்பு (காறை எலும்பு)',
      kn: 'ಕಾಲರ್ ಮೂಳೆ (ಕ್ಲಾವಿಕಲ್)',
      ml: 'കോളർ ബോൺ (ക്ലാവിക്കിൾ)',
    },
    location: 'Horizontal S-shaped bone connecting sternum to scapula above the first rib.',
    functionText: 'Acts as a strut keeping the shoulder positioned away from the chest wall for wide arm motion.',
    relatedStructures: ['Sternum', 'Scapula (acromion)', 'Brachial plexus', 'Subclavian vessels'],
    applicableCount: '2 clavicles (1 per side) in the adult skeleton.',
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'bone_hand_wrist',
    markerNumber: 4,
    regionId: 'hand_right',
    layer: 'bones',
    anatomicalName: 'Hand & Wrist Bones',
    localizedNames: {
      en: 'Hand & Wrist Skeleton',
      te: 'చేయి & మణికట్టు ఎముకలు',
      hi: 'हाथ और कलाई की हड्डियाँ',
      ta: 'கை மற்றும் மணிக்கட்டு எலும்புகள்',
      kn: 'ಕೈ ಮತ್ತು ಮಣಿಕಟ್ಟಿನ ಮೂಳೆಗಳು',
      ml: 'കൈ & കൈത്തണ്ട അസ്ഥികൾ',
    },
    location: 'Distal upper limb comprising wrist (carpus), palm (metacarpus), and digits (phalanges).',
    functionText: 'Enables precision grip, power grasp, and fine tactile manipulation.',
    relatedStructures: ['Scaphoid', 'Lunate', 'Metacarpals', 'Proximal/Middle/Distal phalanges'],
    applicableCount: VERIFIED_ADULT_COUNTS.handAndWrist,
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front', 'back'],
  },
  {
    structureId: 'bone_spine',
    markerNumber: 5,
    regionId: 'spine',
    layer: 'bones',
    anatomicalName: 'Vertebral Column (Spine)',
    localizedNames: {
      en: 'Spine (Vertebral Column)',
      te: 'వెన్నెముక',
      hi: 'रीढ़ की हड्डी',
      ta: 'முதுகெலும்புத் தொடர்',
      kn: 'ಬೆನ್ನುಮೂಳೆ',
      ml: 'നട്ടെല്ല്',
    },
    location: 'Midline posterior axis extending from skull base to pelvis.',
    functionText: 'Supports upright posture, transmits axial loads, and protects the spinal cord.',
    relatedStructures: ['7 cervical', '12 thoracic', '5 lumbar', 'Sacrum (fused)', 'Coccyx (fused)'],
    applicableCount: 'Typically 26 adult vertebral elements (33 individual vertebrae in childhood before sacral/coccygeal fusion).',
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['back'],
  },
  {
    structureId: 'bone_knee_patella',
    markerNumber: 6,
    regionId: 'knee_right',
    layer: 'bones',
    anatomicalName: 'Patella & Knee Joint Bones',
    localizedNames: {
      en: 'Patella (Kneecap)',
      te: 'మోకాలి చిప్ప (పటెల్లా)',
      hi: 'घुटने की कटोरी (पटेला)',
      ta: 'முழங்கால் சில்லு (பட்டெல்லா)',
      kn: 'ಮೊಣಕಾಲು ಚಿಪ್ಪು (ಪಟೆಲ್ಲಾ)',
      ml: 'മുട്ടുകാൽ ചിരട്ട (പറ്റെല്ല)',
    },
    location: 'Anterior knee joint embedded inside the quadriceps tendon.',
    functionText: 'Protects the front of the knee and increases leverage for straightening the leg.',
    relatedStructures: ['Femur', 'Tibia', 'Fibula', 'ACL/PCL ligaments', 'Menisci'],
    applicableCount: '2 patellae (1 per side); part of typically 206 adult bones.',
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'bone_foot_ankle',
    markerNumber: 7,
    regionId: 'foot_right',
    layer: 'bones',
    anatomicalName: 'Foot & Ankle Bones',
    localizedNames: {
      en: 'Foot & Ankle Skeleton',
      te: 'పాదం & చీలమండ ఎముకలు',
      hi: 'पैर और टखने की हड्डियाँ',
      ta: 'பாதம் மற்றும் கணுக்கால் எலும்புகள்',
      kn: 'ಪಾದ ಮತ್ತು ಕಣಕಾಲಿನ ಮೂಳೆಗಳು',
      ml: 'പാദം & കണങ്കാൽ അസ്ഥികൾ',
    },
    location: 'Distal lower limb supporting body weight during standing, walking, and running.',
    functionText: 'Forms resilient shock-absorbing arches that adapt to uneven terrain.',
    relatedStructures: ['Talus', 'Calcaneus', 'Navicular', 'Metatarsals', 'Phalanges'],
    applicableCount: VERIFIED_ADULT_COUNTS.footAndAnkle,
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front', 'back'],
  },

  // MUSCLES — Individual named muscles requested
  {
    structureId: 'mus_frontalis',
    markerNumber: 1,
    regionId: 'head',
    layer: 'muscles',
    anatomicalName: 'Frontalis (Epicranius)',
    localizedNames: {
      en: 'Frontalis muscle (Forehead)',
      te: 'నుదిటి కండరం (ఫ్రంటాలిస్)',
      hi: 'माथे की मांसपेशी (फ्रंटालिस)',
      ta: 'நெற்றித் தசை (பிராண்டாலிஸ்)',
      kn: 'ಹಣೆಯ ಸ್ನಾಯು (ಫ್ರಾಂಟಾಲಿಸ್)',
      ml: 'നെറ്റിയിലെ പേശി (ഫ്രോണ്ടാലിസ്)',
    },
    location: 'Broad superficial muscle covering the forehead over the frontal bone.',
    functionText: 'Raises the eyebrows and wrinkles the forehead during facial expression.',
    relatedStructures: ['Frontal bone', 'Orbicularis oculi', 'Facial nerve (CN VII)'],
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'mus_temporalis',
    markerNumber: 2,
    regionId: 'head',
    layer: 'muscles',
    anatomicalName: 'Temporalis',
    localizedNames: {
      en: 'Temporalis muscle',
      te: 'కణత కండరం (టెంపోరాలిస్)',
      hi: 'कनपटी की मांसपेशी (टेम्पोरालिस)',
      ta: 'நெற்றிப்பொட்டு தசை (டெம்போராலிஸ்)',
      kn: 'ಕಣತ ಸ್ನಾಯು (ಟೆಂಪೋರಾಲಿಸ್)',
      ml: 'ടെമ്പൊറാലിസ് പേശി',
    },
    location: 'Fan-shaped muscle on the lateral temple above the ear.',
    functionText: 'Elevates and retracts the mandible (jaw) for chewing.',
    relatedStructures: ['Temporal bone', 'Mandible', 'Trigeminal nerve (CN V3)'],
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'mus_masseter',
    markerNumber: 3,
    regionId: 'mouth',
    layer: 'muscles',
    anatomicalName: 'Masseter',
    localizedNames: {
      en: 'Masseter (Jaw chewing muscle)',
      te: 'దవడ కండరం (మాసెటర్)',
      hi: 'जबड़े की मांसपेशी (मासेटर)',
      ta: 'தாடைத் தசை (மாசெட்டர்)',
      kn: 'ದವಡೆಯ ಸ್ನಾಯು (ಮಾಸೆಟರ್)',
      ml: 'താടിയെല്ലിലെ പേശി (മാസ്സെറ്റർ)',
    },
    location: 'Lateral cheek spanning from zygomatic arch to lower jaw angle.',
    functionText: 'Primary powerful elevator of the jaw for biting and chewing.',
    relatedStructures: ['Mandible', 'Zygomatic arch', 'Temporomandibular joint (TMJ)'],
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'mus_deltoid',
    markerNumber: 4,
    regionId: 'shoulder_right',
    layer: 'muscles',
    anatomicalName: 'Deltoid',
    localizedNames: {
      en: 'Deltoid muscle (Shoulder)',
      te: 'భుజం కండరం (డెల్టాయిడ్)',
      hi: 'कंधे की मांसपेशी (डेल्टॉइड)',
      ta: 'தோள்பட்டை தசை (டெல்டாய்டு)',
      kn: 'ಭುಜದ ಸ್ನಾಯು (ಡೆಲ್ಟಾಯ್ಡ್)',
      ml: 'തോൾ പേശി (ഡെൽറ്റോയ്ഡ്)',
    },
    location: 'Rounded superficial cap over the glenohumeral shoulder joint.',
    functionText: 'Abducts (lifts sideways), flexes, and extends the upper arm.',
    relatedStructures: ['Clavicle', 'Scapula', 'Humerus', 'Axillary nerve'],
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front', 'back'],
  },
  {
    structureId: 'mus_biceps',
    markerNumber: 5,
    regionId: 'upper_arm_right',
    layer: 'muscles',
    anatomicalName: 'Biceps brachii',
    localizedNames: {
      en: 'Biceps brachii',
      te: 'బైసెప్స్ కండరం (పైచేయి ముందు)',
      hi: 'बाइसेप्स (ऊपरी बांह की आगे की मांसपेशी)',
      ta: 'பைசெப்ஸ் தசை',
      kn: 'ಬೈಸೆಪ್ಸ್ ಸ್ನಾಯು',
      ml: 'ബൈസെപ്സ് പേശി',
    },
    location: 'Anterior upper arm spanning from scapula across shoulder and elbow.',
    functionText: 'Flexes the elbow and supinates (turns palm upward) the forearm.',
    relatedStructures: ['Humerus', 'Radius', 'Musculocutaneous nerve'],
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'mus_triceps',
    markerNumber: 6,
    regionId: 'upper_arm_left',
    layer: 'muscles',
    anatomicalName: 'Triceps brachii',
    localizedNames: {
      en: 'Triceps brachii',
      te: 'ట్రైసెప్స్ కండరం (పైచేయి వెనుక)',
      hi: 'ट्राइसेप्स (ऊपरी बांह के पीछे की मांसपेशी)',
      ta: 'ட்ரைசெப்ஸ் தசை',
      kn: 'ಟ್ರೈಸೆಪ್ಸ್ ಸ್ನಾಯು',
      ml: 'ട്രൈസെപ്സ് പേശി',
    },
    location: 'Posterior compartment of the upper arm inserting onto the olecranon of ulna.',
    functionText: 'Primary extensor that straightens the elbow joint.',
    relatedStructures: ['Humerus', 'Ulna (olecranon)', 'Radial nerve'],
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['back'],
  },
  {
    structureId: 'mus_quadriceps',
    markerNumber: 7,
    regionId: 'thigh_right',
    layer: 'muscles',
    anatomicalName: 'Quadriceps femoris',
    localizedNames: {
      en: 'Quadriceps (Front thigh)',
      te: 'తొడ ముందు కండరం (క్వాడ్రిసెప్స్)',
      hi: 'जांघ की आगे की मांसपेशी (क्वाड्रिसेप्स)',
      ta: 'முன் தொடைத் தசை (குவாட்ரைசெப்ஸ்)',
      kn: 'ಮುಂಭಾಗದ ತೊಡೆಯ ಸ್ನಾಯು',
      ml: 'തുടയിലെ മുൻ പേശി (ക്വാഡ്രിസെപ്സ്)',
    },
    location: 'Four-muscle group covering the anterior thigh down to the patellar tendon.',
    functionText: 'Straightens the knee and stabilizes standing, walking, climbing, and squatting.',
    relatedStructures: ['Femur', 'Patella', 'Tibia', 'Femoral nerve'],
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'mus_gastrocnemius',
    markerNumber: 8,
    regionId: 'lower_leg_right',
    layer: 'muscles',
    anatomicalName: 'Gastrocnemius (Calf)',
    localizedNames: {
      en: 'Gastrocnemius (Calf muscle)',
      te: 'పిక్క కండరం (గ్యాస్ట్రోక్నెమియస్)',
      hi: 'पिंडली की मांसपेशी (गैस्ट्रोक्नेमियस)',
      ta: 'கெண்டைக்கால் தசை',
      kn: 'ಮೀನಖಂಡದ ಸ್ನಾಯು',
      ml: 'കണങ്കാൽ പേശി (ഗാസ്ട്രോക്നീമിയസ്)',
    },
    location: 'Superficial posterior lower leg joining the Achilles (calcaneal) tendon.',
    functionText: 'Plantarflexes the ankle (pushes off the foot during walking/running) and aids knee flexion.',
    relatedStructures: ['Achilles tendon', 'Calcaneus', 'Soleus', 'Tibial nerve'],
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['back'],
  },

  // NERVES — strictly yellow/gold illustration convention; never confused with veins
  {
    structureId: 'nerve_cranial',
    markerNumber: 1,
    regionId: 'head',
    layer: 'nerves',
    vesselKind: 'nerve',
    anatomicalName: 'Cranial Nerves (CN I–XII)',
    localizedNames: {
      en: 'Cranial Nerves (12 pairs)',
      te: 'కపాల నాడులు (12 జతలు)',
      hi: 'कपाल तंत्रिकाएँ (12 जोड़ी)',
      ta: 'மண்டையோட்டு நரம்புகள் (12 இணை)',
      kn: 'ಕಪಾಲ ನರಗಳು (12 ಜೋಡಿ)',
      ml: 'തലയോട്ടി നാഡികൾ (12 ജോഡി)',
    },
    location: 'Emerge directly from the brain and brainstem through skull foramina.',
    functionText: 'Carry smell, vision, eye movement, facial sensation/expression, hearing, balance, and autonomic signals.',
    relatedStructures: ['Optic nerve (CN II)', 'Trigeminal (CN V)', 'Facial (CN VII)', 'Vagus (CN X)'],
    applicableCount: VERIFIED_ADULT_COUNTS.cranialNerves,
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front', 'back'],
  },
  {
    structureId: 'nerve_spinal',
    markerNumber: 2,
    regionId: 'spine',
    layer: 'nerves',
    vesselKind: 'nerve',
    anatomicalName: 'Spinal Cord & Spinal Nerves',
    localizedNames: {
      en: 'Spinal Nerves (31 pairs)',
      te: 'వెన్నునాడులు (31 జతలు)',
      hi: 'मेरु तंत्रिकाएँ (31 जोड़ी)',
      ta: 'தண்டுவட நரம்புகள் (31 இணை)',
      kn: 'ಬೆನ್ನುಹುರಿ ನರಗಳು (31 ಜೋಡಿ)',
      ml: 'സുഷുമ്നാ നാഡികൾ (31 ജോഡി)',
    },
    location: 'Exit bilaterally between vertebrae along cervical, thoracic, lumbar, sacral, and coccygeal segments.',
    functionText: 'Transmit sensory feedback to the brain and motor commands to trunk and limb muscles.',
    relatedStructures: ['Brachial plexus', 'Intercostal nerves', 'Lumbar & sacral plexuses'],
    applicableCount: VERIFIED_ADULT_COUNTS.spinalNerves,
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['back', 'front'],
  },
  {
    structureId: 'nerve_median',
    markerNumber: 3,
    regionId: 'hand_right',
    layer: 'nerves',
    vesselKind: 'nerve',
    anatomicalName: 'Median Nerve',
    localizedNames: {
      en: 'Median nerve (Forearm & hand)',
      te: 'మీడియన్ నరం (చేతి & వేళ్ల స్పర్శ)',
      hi: 'मीडियन नर्व (कलाई व हाथ की नस)',
      ta: 'மீடியன் நரம்பு',
      kn: 'ಮೀಡಿಯನ್ ನರ',
      ml: 'മീഡിയൻ നാഡി',
    },
    location: 'Runs down the anterior forearm through the carpal tunnel into the palm.',
    functionText: 'Supplies sensation to thumb, index, middle, and half of ring finger and powers thumb opposition.',
    relatedStructures: ['Brachial plexus', 'Carpal tunnel', 'Ulnar nerve', 'Radial nerve'],
    applicableCount: VERIFIED_ADULT_COUNTS.peripheralNerves,
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'nerve_sciatic',
    markerNumber: 4,
    regionId: 'thigh_right',
    layer: 'nerves',
    vesselKind: 'nerve',
    anatomicalName: 'Sciatic Nerve',
    localizedNames: {
      en: 'Sciatic nerve',
      te: 'సయాటిక్ నరం',
      hi: 'सियाटिक तंत्रिका (नस)',
      ta: 'சயாடிக் நரம்பு',
      kn: 'ಸಿಯಾಟಿಕ್ ನರ',
      ml: 'സയാറ്റിക് നാഡി',
    },
    location: 'Largest single peripheral nerve running from lower pelvis down the back of the thigh.',
    functionText: 'Supplies posterior thigh muscles and splits near the knee into tibial and common fibular nerves.',
    relatedStructures: ['Sacral plexus (L4–S3)', 'Tibial nerve', 'Common fibular nerve'],
    applicableCount: VERIFIED_ADULT_COUNTS.peripheralNerves,
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['back'],
  },

  // BLOOD VESSELS — strictly red arteries & blue veins convention
  {
    structureId: 'vessel_aorta',
    markerNumber: 1,
    regionId: 'chest',
    layer: 'vessels',
    vesselKind: 'artery',
    anatomicalName: 'Thoracic Aorta & Major Arteries (Red)',
    localizedNames: {
      en: 'Aorta (Major artery)',
      te: 'బృహద్ధమని (మహాధమని)',
      hi: 'महाधमनी (एओर्टा - धमनी)',
      ta: 'பெருந்தமனி (அயோர்டா)',
      kn: 'ಮಹಾಧಮನಿ (ಅಯೋರ್ಟಾ)',
      ml: 'മഹാധമനി (അയോർട്ട)',
    },
    location: 'Originates from the left ventricle of the heart and arches upward and down through chest and abdomen.',
    functionText: 'Carries oxygenated blood under high pressure out from the heart to the entire body.',
    relatedStructures: ['Carotid arteries', 'Subclavian arteries', 'Coronary arteries', 'Femoral arteries'],
    applicableCount: VERIFIED_ADULT_COUNTS.bloodVessels,
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'vessel_vena_cava',
    markerNumber: 2,
    regionId: 'chest',
    layer: 'vessels',
    vesselKind: 'vein',
    anatomicalName: 'Superior & Inferior Vena Cava (Blue)',
    localizedNames: {
      en: 'Vena Cava (Major veins)',
      te: 'మహాసిరలు (రక్తం గుండెకు తెచ్చే నాళాలు)',
      hi: 'महाशिरा (वेना कावा - शिरा)',
      ta: 'பெருஞ்சிரை (வேனா காவா)',
      kn: 'ಮಹಾಸಿರೆ (ವೆನಾ ಕಾವಾ)',
      ml: 'മഹാസിര (വെന കാവ)',
    },
    location: 'Large low-pressure veins entering the right atrium of the heart from upper and lower body.',
    functionText: 'Returns deoxygenated venous blood back to the heart for re-oxygenation in the lungs. (Not nerves.)',
    relatedStructures: ['Jugular veins', 'Subclavian veins', 'Femoral veins', 'Saphenous veins'],
    applicableCount: VERIFIED_ADULT_COUNTS.bloodVessels,
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'vessel_femoral_artery',
    markerNumber: 3,
    regionId: 'thigh_right',
    layer: 'vessels',
    vesselKind: 'artery',
    anatomicalName: 'Femoral Artery (Red)',
    localizedNames: {
      en: 'Femoral artery',
      te: 'తొడ ధమని (ఫెమొరల్ ఆర్టరీ)',
      hi: 'जांघ की धमनी (फेमोरल आर्टरी)',
      ta: 'தொடைத் தமனி',
      kn: 'ತೊಡೆಯ ಧಮನಿ',
      ml: 'തുട ധമനി (ഫെമൊറൽ ആർട്ടറി)',
    },
    location: 'Continues from external iliac artery into the anterior medial thigh.',
    functionText: 'Primary arterial blood supply delivering oxygen to the thigh, knee, and lower leg.',
    relatedStructures: ['Femoral vein (blue)', 'Popliteal artery', 'Tibial arteries'],
    applicableCount: VERIFIED_ADULT_COUNTS.bloodVessels,
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
  {
    structureId: 'vessel_great_saphenous',
    markerNumber: 4,
    regionId: 'lower_leg_left',
    layer: 'vessels',
    vesselKind: 'vein',
    anatomicalName: 'Great Saphenous Vein (Blue)',
    localizedNames: {
      en: 'Great saphenous vein',
      te: 'సఫెనస్ సిర (కాలి సిర)',
      hi: 'ग्रेट सेफनस शिरा (पैर की नस नहीं — शिरा)',
      ta: 'சஃபீனஸ் சிரை',
      kn: 'ಸಫೀನಸ್ ಸಿರೆ',
      ml: 'സാഫെനസ് സിര',
    },
    location: 'Long superficial vein traveling up the inner ankle, calf, and thigh.',
    functionText: 'Drains superficial venous blood from the foot and leg back toward the femoral vein. (Blue vessel = vein, not nerve.)',
    relatedStructures: ['Femoral vein', 'Dorsal venous arch of foot'],
    applicableCount: VERIFIED_ADULT_COUNTS.bloodVessels,
    referenceSource: 'OpenStax Anatomy & Physiology 2e',
    reviewStatus: 'reviewed_text_reference',
    supportedSides: ['front'],
  },
];

export function getLocalizedStructureName(item: InteractiveAnatomyItem, locale: AppLocale): string {
  const key = (['en', 'te', 'hi', 'ta', 'kn', 'ml'].includes(locale)
    ? locale
    : 'en') as QuickLocaleCode;
  return item.localizedNames[key] || item.localizedNames.en;
}

export function getOverviewAssetCoverageSummary(): {
  totalCombinations: number;
  availableCount: number;
  missingKeys: string[];
} {
  const ages: AgeGroupId[] = [
    'early_childhood',
    'childhood',
    'teenager',
    'young_adult',
    'middle_adult',
    'older_adult',
    'advanced_older_adult',
  ];
  const sexes: BodyModelId[] = ['male', 'female'];
  const views: ViewSide[] = ['front', 'back'];
  const missingKeys: string[] = [];
  let availableCount = 0;

  for (const age of ages) {
    for (const sex of sexes) {
      for (const view of views) {
        const key = `${age}:${sex}:${view}`;
        if (AGE_SEX_OVERVIEW_ASSETS[key]) {
          availableCount += 1;
        } else {
          missingKeys.push(key);
        }
      }
    }
  }

  return {
    totalCombinations: ages.length * sexes.length * views.length,
    availableCount,
    missingKeys,
  };
}
