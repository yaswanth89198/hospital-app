/**
 * Numbered clickable body regions for the AnatoScan AI Home Page full-length
 * human body reference (`ya_male_front_clinical_1798190570675.jpg`).
 *
 * Anatomical Left / Right convention (front view):
 *   Subject's RIGHT side = viewer's LEFT (x < 50%)
 *   Subject's LEFT side  = viewer's RIGHT (x > 50%)
 */

export interface HomeBodyPart {
  number: number;
  id: string;
  regionId: string;
  nameEn: string;
  nameTe: string;
  /** Horizontal percentage (0..100) on the full-length body image */
  x: number;
  /** Vertical percentage (0..100) on the full-length body image */
  y: number;
  imageSrc: string;
  imageAlt: string;
  summary: string;
  keyStructures: string[];
  functionText: string;
}

export const HOME_FULL_BODY_IMAGE = {
  src: '/src/assets/images/ya_male_front_clinical_1798190570675.jpg',
  alt: 'Full-length realistic human body educational reference showing numbered major body regions',
};

export const HOME_BODY_PARTS: HomeBodyPart[] = [
  {
    number: 1,
    id: 'head',
    regionId: 'head',
    nameEn: 'Head',
    nameTe: 'తల (హెడ్)',
    x: 50,
    y: 12,
    imageSrc: '/src/assets/images/body_head_realistic_1798031418241.jpg',
    imageAlt: 'Educational anatomical illustration of the human head and skull region',
    summary: 'Houses the brain inside the protective skull (22 bones: 8 cranial and 14 facial), along with sensory organs for vision, hearing, smell, and taste.',
    keyStructures: ['Skull (cranium & facial bones)', 'Brain (soft organ inside skull)', 'Eyes, ears, nose & jaw'],
    functionText: 'Protects the central nervous system control center and supports thinking, memory, senses, speech, and eating.',
  },
  {
    number: 2,
    id: 'neck',
    regionId: 'neck',
    nameEn: 'Neck',
    nameTe: 'మెడ (నెక్)',
    x: 50,
    y: 20,
    imageSrc: '/src/assets/images/atlas/organ_thyroid_anterior.jpg',
    imageAlt: 'Anterior neck educational view showing the thyroid gland and central airway',
    summary: 'Connects the head to the torso and carries the airway, food pipe, major blood vessels to the brain, thyroid gland, and cervical spine.',
    keyStructures: ['Cervical vertebrae (C1–C7)', 'Trachea, larynx & thyroid gland', 'Carotid arteries & jugular veins'],
    functionText: 'Supports head movement, conducts air and food, produces voice, and supplies blood to the brain.',
  },
  {
    number: 3,
    id: 'right_shoulder',
    regionId: 'shoulder_right',
    nameEn: 'Right Shoulder',
    nameTe: 'కుడి భుజం',
    x: 37,
    y: 25,
    imageSrc: '/src/assets/images/atlas_shoulder_right_1798140129687.jpg',
    imageAlt: 'Right shoulder joint educational cutaway',
    summary: 'Highly mobile ball-and-socket joint linking the right collarbone (clavicle), shoulder blade (scapula), and upper arm bone (humerus).',
    keyStructures: ['Clavicle, scapula & humerus', 'Deltoid & rotator cuff muscles', 'Brachial plexus nerves'],
    functionText: 'Allows lifting, reaching, and circular arm movement while anchoring upper-body strength.',
  },
  {
    number: 4,
    id: 'left_shoulder',
    regionId: 'shoulder_left',
    nameEn: 'Left Shoulder',
    nameTe: 'ఎడమ భుజం',
    x: 63,
    y: 25,
    imageSrc: '/src/assets/images/atlas_shoulder_left_mirrored.jpg',
    imageAlt: 'Left shoulder joint educational cutaway',
    summary: 'Highly mobile ball-and-socket joint linking the left collarbone, shoulder blade, and upper arm bone, stabilized by rotator cuff tendons.',
    keyStructures: ['Clavicle, scapula & humerus', 'Deltoid & rotator cuff muscles', 'Axillary & brachial nerves'],
    functionText: 'Enables wide multi-direction arm mobility for carrying, reaching, and balance.',
  },
  {
    number: 5,
    id: 'chest',
    regionId: 'chest',
    nameEn: 'Chest',
    nameTe: 'ఛాతీ (చెస్ట్)',
    x: 50,
    y: 29,
    imageSrc: '/src/assets/images/service_organs_card_1797673792088.jpg',
    imageAlt: 'Thoracic organs educational reference showing the heart, trachea, and lungs',
    summary: 'Protective thoracic cage formed by ribs, sternum, and thoracic spine enclosing the heart, lungs, and major central vessels.',
    keyStructures: ['Ribcage & sternum', 'Heart & great vessels', 'Right (3-lobed) & left (2-lobed) lungs'],
    functionText: 'Protects vital heart and breathing organs and expands/contracts during respiration.',
  },
  {
    number: 6,
    id: 'right_arm',
    regionId: 'upper_arm_right',
    nameEn: 'Right Arm',
    nameTe: 'కుడి చేయి (పైభాగం)',
    x: 36,
    y: 35,
    imageSrc: '/src/assets/images/service_muscular_card_1797673792481.jpg',
    imageAlt: 'Upper body muscular reference highlighting arm muscles',
    summary: 'Upper limb segment containing the humerus bone, biceps and triceps muscles, brachial artery, and major peripheral nerve trunks.',
    keyStructures: ['Humerus bone', 'Biceps brachii & triceps brachii', 'Brachial artery & radial/median/ulnar nerves'],
    functionText: 'Powers pulling, pushing, lifting, and positioning the elbow and hand.',
  },
  {
    number: 7,
    id: 'left_arm',
    regionId: 'upper_arm_left',
    nameEn: 'Left Arm',
    nameTe: 'ఎడమ చేయి (పైభాగం)',
    x: 64,
    y: 35,
    imageSrc: '/src/assets/images/service_muscular_card_1797673792481.jpg',
    imageAlt: 'Upper body muscular reference highlighting arm muscles',
    summary: 'Upper limb segment between shoulder and elbow driven by paired flexor and extensor muscles around the left humerus.',
    keyStructures: ['Humerus bone', 'Biceps brachii & triceps brachii', 'Brachial vessels & peripheral nerves'],
    functionText: 'Controls arm bending, straightening, and lifting strength.',
  },
  {
    number: 8,
    id: 'abdomen',
    regionId: 'abdomen',
    nameEn: 'Abdomen',
    nameTe: 'ఉదరం (పొట్ట)',
    x: 50,
    y: 41,
    imageSrc: '/src/assets/images/region_abdomen_realistic_1798031420019.jpg',
    imageAlt: 'Abdominal internal organs educational reference',
    summary: 'Mid-torso cavity below the diaphragm housing the liver, stomach, pancreas, spleen, gallbladder, intestines, and kidneys posteriorly.',
    keyStructures: ['Liver, stomach & gallbladder', 'Small & large intestines', 'Abdominal wall muscles'],
    functionText: 'Digests food, absorbs nutrients and water, filters waste, and stabilizes core posture.',
  },
  {
    number: 9,
    id: 'right_elbow',
    regionId: 'elbow_right',
    nameEn: 'Right Elbow',
    nameTe: 'కుడి మోచేయి',
    x: 35,
    y: 43,
    imageSrc: '/src/assets/images/service_skeletal_card_1797673790548.jpg',
    imageAlt: 'Human skeletal reference highlighting the elbow hinge joint',
    summary: 'Hinge joint connecting the humerus to the forearm bones (radius and ulna), allowing flexion, extension, and forearm rotation.',
    keyStructures: ['Humerus, radius & ulna', 'Collateral ligaments & tendons', 'Ulnar, median & radial nerves'],
    functionText: 'Positions the forearm and hand close to or away from the body with precision.',
  },
  {
    number: 10,
    id: 'left_elbow',
    regionId: 'elbow_left',
    nameEn: 'Left Elbow',
    nameTe: 'ఎడమ మోచేయి',
    x: 65,
    y: 43,
    imageSrc: '/src/assets/images/service_skeletal_card_1797673790548.jpg',
    imageAlt: 'Human skeletal reference highlighting the elbow hinge joint',
    summary: 'Flexible hinge joint uniting the left upper arm and forearm, guarded by strong ligaments and crossing forearm tendons.',
    keyStructures: ['Humerus, radius & ulna', 'Biceps/triceps tendon insertions', 'Ulnar nerve groove'],
    functionText: 'Bends, straightens, and twists the forearm for everyday lifting and reaching.',
  },
  {
    number: 11,
    id: 'hips',
    regionId: 'pelvis_right',
    nameEn: 'Hips & Pelvis',
    nameTe: 'తుంటి & కటి భాగం',
    x: 50,
    y: 51,
    imageSrc: '/src/assets/images/service_skeletal_card_1797673790548.jpg',
    imageAlt: 'Human skeletal reference showing the pelvis and hip sockets',
    summary: 'Strong bony basin linking the spine to both thigh bones (femurs) through deep ball-and-socket hip joints.',
    keyStructures: ['Pelvic ring & sacrum', 'Hip joints (acetabulum & femur head)', 'Gluteal & hip-flexor muscles'],
    functionText: 'Transfers upper-body weight to the legs, protects lower pelvic organs, and powers walking and sitting.',
  },
  {
    number: 12,
    id: 'right_hand',
    regionId: 'hand_right',
    nameEn: 'Right Hand',
    nameTe: 'కుడి అరచేయి & వేళ్లు',
    x: 34,
    y: 55,
    imageSrc: '/src/assets/images/atlas_hand_realistic_1798140105530.jpg',
    imageAlt: 'Right hand and wrist anatomy educational reference',
    summary: 'Precision gripping structure containing 27 bones (8 carpals, 5 metacarpals, and 14 phalanges), dense touch receptors, and thick palmar skin (5 epidermal layers).',
    keyStructures: ['27 hand & wrist bones', 'Intrinsic palm muscles & flexor tendons', 'Median, ulnar & radial nerves'],
    functionText: 'Enables opposing thumb pinch, writing, fine touch, and strong gripping.',
  },
  {
    number: 13,
    id: 'left_hand',
    regionId: 'hand_left',
    nameEn: 'Left Hand',
    nameTe: 'ఎడమ అరచేయి & వేళ్లు',
    x: 66,
    y: 55,
    imageSrc: '/src/assets/images/atlas_hand_left_mirrored.jpg',
    imageAlt: 'Left hand and wrist anatomy educational reference',
    summary: 'Dexterous structure matching 27 bones per hand/wrist with gliding tendons, digital nerves, and thick glabrous palmar skin.',
    keyStructures: ['8 carpals, 5 metacarpals & 14 phalanges', 'Thumb & finger tendons', 'Palmar arches & digital nerves'],
    functionText: 'Supports delicate object handling, balance, touch feedback, and daily tasks.',
  },
  {
    number: 14,
    id: 'right_knee',
    regionId: 'knee_right',
    nameEn: 'Right Knee',
    nameTe: 'కుడి మోకాలు',
    x: 43,
    y: 70,
    imageSrc: '/src/assets/images/atlas_knee_right_1798140102967.jpg',
    imageAlt: 'Right knee joint educational cutaway showing bones and ligaments',
    summary: 'Largest weight-bearing hinge joint joining the femur, shin bone (tibia), and kneecap (patella), cushioned by menisci cartilage.',
    keyStructures: ['Femur, patella & tibia', 'Menisci shock absorbers', 'ACL, PCL, MCL & LCL ligaments'],
    functionText: 'Bends and stabilizes the leg during standing, walking, climbing, and squatting.',
  },
  {
    number: 15,
    id: 'left_knee',
    regionId: 'knee_left',
    nameEn: 'Left Knee',
    nameTe: 'ఎడమ మోకాలు',
    x: 57,
    y: 70,
    imageSrc: '/src/assets/images/atlas_knee_left_mirrored.jpg',
    imageAlt: 'Left knee joint educational cutaway showing bones and ligaments',
    summary: 'Weight-bearing hinge joint reinforced by cruciate and collateral ligaments plus smooth joint cartilage between thigh and lower leg.',
    keyStructures: ['Femur, patella & tibia', 'Joint cartilage & menisci', 'Quadriceps & hamstring attachments'],
    functionText: 'Absorbs ground-reaction force and coordinates smooth lower-limb bending.',
  },
  {
    number: 16,
    id: 'right_leg',
    regionId: 'lower_leg_right',
    nameEn: 'Right Leg',
    nameTe: 'కుడి కాలు',
    x: 43,
    y: 81,
    imageSrc: '/src/assets/images/service_vessels_card_1797781126701.jpg',
    imageAlt: 'Lower limb circulation and blood vessels educational reference',
    summary: 'Lower leg segment built on the weight-bearing tibia and slender fibula, wrapped by calf and shin muscles, arteries, and return veins.',
    keyStructures: ['Tibia & fibula bones', 'Calf muscles & Achilles tendon', 'Tibial arteries & saphenous veins'],
    functionText: 'Supports standing body weight, propels walking steps, and pumps venous blood upward.',
  },
  {
    number: 17,
    id: 'left_leg',
    regionId: 'lower_leg_left',
    nameEn: 'Left Leg',
    nameTe: 'ఎడమ కాలు',
    x: 57,
    y: 81,
    imageSrc: '/src/assets/images/service_vessels_card_1797781126701.jpg',
    imageAlt: 'Lower limb circulation and blood vessels educational reference',
    summary: 'Lower leg segment pairing the tibia and fibula with anterior/posterior muscle compartments, nerves, and major blood vessels.',
    keyStructures: ['Tibia & fibula bones', 'Gastrocnemius & soleus calf muscles', 'Tibial vessels & nerves'],
    functionText: 'Balances posture and powers ankle flexion and push-off when moving.',
  },
  {
    number: 18,
    id: 'right_foot',
    regionId: 'foot_right',
    nameEn: 'Right Foot',
    nameTe: 'కుడి పాదం',
    x: 41,
    y: 93,
    imageSrc: '/src/assets/images/atlas_ankle_foot_1798140104843.jpg',
    imageAlt: 'Right ankle and foot anatomy educational reference',
    summary: 'Arched base containing 26 bones (7 tarsals, 5 metatarsals, and 14 phalanges), supportive plantar fascia, and thick sole skin (5 epidermal layers).',
    keyStructures: ['26 ankle & foot bones', 'Heel bone (calcaneus) & arch', 'Plantar fascia & tibial nerves'],
    functionText: 'Absorbs walking impact, maintains upright balance, and acts as a lever for push-off.',
  },
  {
    number: 19,
    id: 'left_foot',
    regionId: 'foot_left',
    nameEn: 'Left Foot',
    nameTe: 'ఎడమ పాదం',
    x: 59,
    y: 93,
    imageSrc: '/src/assets/images/atlas_ankle_foot_left_mirrored.jpg',
    imageAlt: 'Left ankle and foot anatomy educational reference',
    summary: 'Arched 26-bone weight-bearing foundation linking the ankle to all five toes, protected underneath by thick plantar skin.',
    keyStructures: ['7 tarsals, 5 metatarsals & 14 phalanges', 'Achilles tendon insertion', 'Dorsalis pedis & plantar vessels'],
    functionText: 'Stabilizes standing balance and distributes body weight evenly during every step.',
  },
];

export function mapRegionToHomePartId(regionId: string): string {
  const r = regionId.toLowerCase();
  if (r.includes('eye') || r.includes('ear') || r.includes('nose') || r.includes('face') || r.includes('jaw') || r.includes('mouth') || r.includes('brain') || r.includes('head')) return 'head';
  if (r.includes('neck') || r.includes('thyroid') || r.includes('larynx') || r.includes('trachea')) return 'neck';
  if (r.includes('shoulder_left') || r.includes('scapula_left')) return 'left_shoulder';
  if (r.includes('shoulder')) return 'right_shoulder';
  if (r.includes('chest') || r.includes('heart') || r.includes('lung') || r.includes('rib')) return 'chest';
  if (r.includes('elbow_left')) return 'left_elbow';
  if (r.includes('elbow')) return 'right_elbow';
  if (r.includes('hand_left') || r.includes('wrist_left') || r.includes('finger_left')) return 'left_hand';
  if (r.includes('hand') || r.includes('wrist') || r.includes('finger') || r.includes('thumb')) return 'right_hand';
  if (r.includes('arm_left') || r.includes('forearm_left')) return 'left_arm';
  if (r.includes('arm') || r.includes('forearm')) return 'right_arm';
  if (r.includes('abdomen') || r.includes('stomach') || r.includes('liver') || r.includes('kidney') || r.includes('pancreas') || r.includes('spleen') || r.includes('intestine') || r.includes('bladder')) return 'abdomen';
  if (r.includes('hip') || r.includes('pelvis') || r.includes('back') || r.includes('spine') || r.includes('buttock')) return 'hips';
  if (r.includes('knee_left')) return 'left_knee';
  if (r.includes('knee')) return 'right_knee';
  if (r.includes('foot_left') || r.includes('ankle_left') || r.includes('toe_left') || r.includes('heel_left') || r.includes('sole_left')) return 'left_foot';
  if (r.includes('foot') || r.includes('ankle') || r.includes('toe') || r.includes('heel') || r.includes('sole')) return 'right_foot';
  if (r.includes('leg_left') || r.includes('thigh_left') || r.includes('calf_left') || r.includes('shin_left')) return 'left_leg';
  if (r.includes('leg') || r.includes('thigh') || r.includes('calf') || r.includes('shin')) return 'right_leg';
  return 'head';
}
