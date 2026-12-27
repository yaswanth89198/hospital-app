import { REGION_MAP } from '../anatomy';

export interface AnatomicalStructureItem {
  name: string;
  role: string;
}

export interface BodyRegionDetailProfile {
  bonesAndFunctions: AnatomicalStructureItem[];
  musclesAndSoftTissues: AnatomicalStructureItem[];
  nerves: AnatomicalStructureItem[];
  generalPossibleCauses: string[];
  cannotConfirmList: string[];
}

const SPECIFIC_REGION_DETAILS: Record<string, BodyRegionDetailProfile> = {
  knee: {
    bonesAndFunctions: [
      {
        name: 'Femur (lower thigh bone)',
        role: 'Forms the rounded upper condyles of the knee joint and transfers body weight downward toward the shin.',
      },
      {
        name: 'Tibia (shin bone)',
        role: 'Primary weight-bearing lower-leg bone forming the flat tibial plateau that supports the knee joint.',
      },
      {
        name: 'Patella (kneecap)',
        role: 'Protects the front of the joint and increases the leverage of the thigh muscles when straightening the leg.',
      },
      {
        name: 'Fibula (lateral outer bone)',
        role: 'Runs alongside the outer lower leg and anchors stabilizing ligaments and muscles (does not bear primary knee weight).',
      },
    ],
    musclesAndSoftTissues: [
      {
        name: 'Quadriceps & patellar tendon',
        role: 'Straighten the knee and guide smooth patellar tracking during walking, climbing stairs, and standing.',
      },
      {
        name: 'Hamstrings & gastrocnemius',
        role: 'Bend the knee and control leg deceleration while running, squatting, or stepping down.',
      },
      {
        name: 'Cruciate & collateral ligaments (ACL, PCL, MCL, LCL)',
        role: 'Stabilize the knee against forward/backward slipping and side-to-side twisting forces.',
      },
      {
        name: 'Menisci & articular cartilage',
        role: 'Cushion shock between femur and tibia and provide a smooth, low-friction gliding surface.',
      },
    ],
    nerves: [
      {
        name: 'Femoral nerve (saphenous branch)',
        role: 'Drives front-thigh quadriceps contraction and provides sensation along the inner knee and lower leg.',
      },
      {
        name: 'Tibial nerve',
        role: 'Passes behind the knee to power calf muscles and carry sensation from the back of the leg and sole.',
      },
      {
        name: 'Common fibular (peroneal) nerve',
        role: 'Curves around the outer fibular head to lift the foot and ankle and supply sensation to the outer shin.',
      },
    ],
    generalPossibleCauses: [
      'Temporary muscle or tendon strain from walking, squatting, running, or prolonged standing',
      'Mild joint overuse irritation or localized soft-tissue bruising after a bump',
      'Ligament or meniscus irritation following a sudden twist or pivot (requires physical exam)',
      'Age-related cartilage wear or generalized inflammatory joint stiffness',
    ],
    cannotConfirmList: [
      'Whether a fracture, hairline crack, or bone bruise is present (requires X-ray or imaging)',
      'Whether an ACL/PCL/MCL/LCL ligament or meniscus tear exists (requires clinical exam and often MRI)',
      'Internal joint fluid swelling, crystal arthritis, or deep infection',
      'Any diagnosis from an ordinary external photograph or symptom text alone',
    ],
  },
  hand: {
    bonesAndFunctions: [
      {
        name: 'Distal radius & ulna',
        role: 'Forearm bones meeting the wrist to support rotation, flexion, extension, and grip load.',
      },
      {
        name: 'Carpal bones (8 small wrist bones)',
        role: 'Compact archway allowing multi-directional wrist motion and forming the roof/floor of the carpal tunnel.',
      },
      {
        name: 'Metacarpals (5 palm bones)',
        role: 'Form the structural framework of the palm and anchor the knuckles for grasping and pinching.',
      },
      {
        name: 'Phalanges (14 finger & thumb bones)',
        role: 'Hinged segments enabling fine dexterity, typing, gripping, and precise thumb-to-finger pinching.',
      },
    ],
    musclesAndSoftTissues: [
      {
        name: 'Thenar & hypothenar muscles',
        role: 'Fleshy muscle pads at the base of the thumb and little finger powering opposition and secure grip.',
      },
      {
        name: 'Flexor & extensor tendons',
        role: 'Cord-like bands transmitting forearm muscle pull cleanly into each fingertip to curl and straighten.',
      },
      {
        name: 'Collateral ligaments & joint capsules',
        role: 'Prevent finger joints from bending sideways and stabilize knuckles during daily tasks.',
      },
      {
        name: 'Transverse carpal ligament & palmar fascia',
        role: 'Hold flexor tendons smoothly in place and protect deeper nerves and vessels in the palm.',
      },
    ],
    nerves: [
      {
        name: 'Median nerve',
        role: 'Passes through the carpal tunnel; supplies thumb, index, middle, and half of ring finger sensation plus thumb grip.',
      },
      {
        name: 'Ulnar nerve',
        role: 'Supplies sensation to the little finger and outer ring finger and powers fine intrinsic hand muscles.',
      },
      {
        name: 'Radial nerve (superficial branch)',
        role: 'Carries sensation along the back of the thumb and index/middle hand; deeper branch powers wrist extension.',
      },
    ],
    generalPossibleCauses: [
      'Repetitive typing, gripping, lifting, or manual strain affecting tendons or small joints',
      'Minor ligament sprain, jammed finger, or surface bruise/scrape from daily activity',
      'Temporary nerve pressure irritation causing tingling around wrist or fingers',
      'Localized skin dryness, contact irritation, or mild joint stiffness',
    ],
    cannotConfirmList: [
      'Hairline scaphoid, metacarpal, or finger fractures (requires dedicated hand/wrist X-ray)',
      'Complete or partial tendon or ligament tears',
      'Confirmed carpal tunnel syndrome or systemic arthritis (requires clinical exam/tests)',
      'Deeper infection beneath the skin or inside tendon sheaths from an external photo',
    ],
  },
  ankle_foot: {
    bonesAndFunctions: [
      {
        name: 'Tibia & fibula (ankle malleoli)',
        role: 'Form the mortise socket on either side of the ankle that stabilizes walking and turning.',
      },
      {
        name: 'Talus',
        role: 'Central ankle hinge bone transmitting full body weight from the leg into the foot arch.',
      },
      {
        name: 'Calcaneus (heel bone)',
        role: 'Largest foot bone; absorbs heel-strike impact and anchors the Achilles tendon and plantar fascia.',
      },
      {
        name: 'Tarsals, metatarsals & phalanges',
        role: 'Create the shock-absorbing arch and forefoot lever required for balance and push-off.',
      },
    ],
    musclesAndSoftTissues: [
      {
        name: 'Achilles tendon & calf muscles',
        role: 'Pull the heel upward for walking, climbing, jumping, and standing on tiptoes.',
      },
      {
        name: 'Lateral & deltoid ankle ligaments',
        role: 'Keep the ankle stable against inward rolling or outward twisting on uneven ground.',
      },
      {
        name: 'Peroneal & tibialis tendons',
        role: 'Balance the foot side-to-side and support the natural inner arch.',
      },
      {
        name: 'Plantar fascia & intrinsic foot muscles',
        role: 'Stiffen the sole arch like a spring during push-off and cushion downward weight.',
      },
    ],
    nerves: [
      {
        name: 'Tibial nerve (plantar branches)',
        role: 'Supplies sensation along the sole of the foot and powers small muscles that curl the toes.',
      },
      {
        name: 'Deep & superficial fibular nerves',
        role: 'Supply top-of-foot sensation and control muscles that lift the toes and ankle.',
      },
      {
        name: 'Sural nerve',
        role: 'Provides sensation along the outer heel and lateral border of the foot.',
      },
    ],
    generalPossibleCauses: [
      'Mild rolling/twisting strain of the ankle ligaments on uneven surfaces',
      'Footwear pressure, prolonged standing, or impact soreness along the heel or arch',
      'Superficial skin friction, blister, or stubbed-toe bruising',
      'Overuse irritation of the plantar fascia or surrounding tendons',
    ],
    cannotConfirmList: [
      'Whether an ankle, heel, or stress fracture is present (requires clinical exam and X-ray)',
      'Severity/grade of a ligament sprain or partial Achilles tendon tear',
      'Deep soft-tissue infection, circulation impairment, or diabetic foot complications',
      'Gout or inflammatory arthritis diagnosis without laboratory/clinical evaluation',
    ],
  },
  head: {
    bonesAndFunctions: [
      {
        name: 'Frontal, parietal, temporal & occipital bones',
        role: 'Interlocking cranial vault protecting the brain and anchoring major scalp and jaw muscles.',
      },
      {
        name: 'Maxilla & zygomatic (cheek) bones',
        role: 'Frame the eyes, nose, and upper teeth while shaping the mid-face.',
      },
      {
        name: 'Mandible (lower jaw)',
        role: 'Hinged mobile bone supporting lower teeth and chewing mechanics.',
      },
    ],
    musclesAndSoftTissues: [
      {
        name: 'Occipitofrontalis & temporalis muscles',
        role: 'Control forehead/brow expression and assist powerful jaw closure.',
      },
      {
        name: 'Scalp layers & connective tissue',
        role: 'Richly vascularized protective cushion covering the skull bones.',
      },
      {
        name: 'Suboccipital & upper neck attachments',
        role: 'Stabilize head posture and fine turning movements.',
      },
    ],
    nerves: [
      {
        name: 'Trigeminal nerve (CN V)',
        role: 'Main sensory nerve of the forehead, face, sinuses, and anterior scalp.',
      },
      {
        name: 'Facial nerve (CN VII)',
        role: 'Controls facial expression muscles such as smiling and closing the eyelids.',
      },
      {
        name: 'Greater occipital nerve (C2)',
        role: 'Supplies sensation across the back of the head and upper scalp.',
      },
    ],
    generalPossibleCauses: [
      'Tension-related discomfort linked to screen fatigue, poor sleep, dehydration, or neck posture',
      'Sinus/upper-airway congestion or mild viral illness',
      'Minor superficial scalp bump or skin irritation',
      'Primary headache patterns such as migraine (requires clinician confirmation)',
    ],
    cannotConfirmList: [
      'Internal cranial causes, concussion, bleeding, or sinus infection from symptoms alone',
      'Skull or facial bone fracture after trauma (requires medical imaging)',
      'Exact neurological cause of dizziness, vision changes, or recurring headaches',
      'Any diagnosis from a photo or brief description',
    ],
  },
  neck: {
    bonesAndFunctions: [
      {
        name: 'Cervical vertebrae (C1–C7)',
        role: 'Seven flexible spinal segments supporting head weight and shielding the upper spinal cord.',
      },
      {
        name: 'Hyoid bone',
        role: 'U-shaped anterior neck bone anchoring tongue and swallowing muscles.',
      },
    ],
    musclesAndSoftTissues: [
      {
        name: 'Sternocleidomastoid & scalene muscles',
        role: 'Turn, tilt, and stabilize the head while assisting deep breathing.',
      },
      {
        name: 'Upper trapezius & levator scapulae',
        role: 'Connect skull and neck to the shoulder blade; frequently hold postural tension.',
      },
      {
        name: 'Intervertebral discs & cervical ligaments',
        role: 'Cushion motion between neck vertebrae and guard joint alignment.',
      },
    ],
    nerves: [
      {
        name: 'Cervical plexus (C1–C4)',
        role: 'Supplies sensation to the neck skin and posterior scalp and includes the phrenic nerve to the diaphragm.',
      },
      {
        name: 'Brachial plexus roots (C5–T1)',
        role: 'Branch from the neck into the shoulders, arms, and hands for movement and sensation.',
      },
      {
        name: 'Vagus & accessory nerves (CN X, XI)',
        role: 'Support voice/swallowing coordination and shrugging/head-turning muscles.',
      },
    ],
    generalPossibleCauses: [
      'Postural muscle strain from desk work, phone posture, or awkward sleep position',
      'Mild joint stiffness or ligament soreness after sudden head turning',
      'Upper respiratory throat tenderness or reactive neck lymph nodes',
      'Cervical nerve irritation causing arm tingling (requires clinical exam)',
    ],
    cannotConfirmList: [
      'Cervical disc bulge, stenosis, or nerve root compression (requires exam/MRI if indicated)',
      'Vertebral fracture or ligament instability after impact',
      'Thyroid, vascular, or infectious neck causes without clinical assessment',
    ],
  },
  shoulder: {
    bonesAndFunctions: [
      {
        name: 'Clavicle (collarbone)',
        role: 'Acts as a horizontal strut linking the shoulder blade to the breastbone and keeping the arm clear of the chest.',
      },
      {
        name: 'Scapula (shoulder blade & glenoid)',
        role: 'Provides the shallow socket and broad attachment base for overhead arm mobility.',
      },
      {
        name: 'Humerus (upper arm head)',
        role: 'Ball-shaped head moving smoothly inside the glenoid socket across a wide arc.',
      },
    ],
    musclesAndSoftTissues: [
      {
        name: 'Rotator cuff muscles & tendons',
        role: 'Four deep stabilizers centering the humeral head inside the socket during lifting and rotation.',
      },
      {
        name: 'Deltoid & pectoralis major',
        role: 'Primary power muscles raising, pushing, and drawing the arm across the body.',
      },
      {
        name: 'Glenoid labrum, bursa & biceps tendon',
        role: 'Deepen the socket, minimize friction under the bone arch, and stabilize anterior motion.',
      },
    ],
    nerves: [
      {
        name: 'Axillary nerve',
        role: 'Wraps near the upper humerus to drive the deltoid muscle and supply outer shoulder skin sensation.',
      },
      {
        name: 'Suprascapular nerve',
        role: 'Powers key rotator cuff muscles stabilizing overhead lifting.',
      },
      {
        name: 'Brachial plexus cords',
        role: 'Major nerve highway passing beneath the collarbone into the entire arm and hand.',
      },
    ],
    generalPossibleCauses: [
      'Overhead lifting, repetitive reaching, or sports strain of the rotator cuff/tendons',
      'Postural stiffness or mild subacromial irritation (impingement pattern)',
      'Minor ligament sprain or muscle soreness after carrying heavy loads',
      'Frozen-shoulder-like stiffness or referred discomfort from the neck',
    ],
    cannotConfirmList: [
      'Partial or full rotator cuff tendon tears or labral tears (requires exam / ultrasound or MRI)',
      'Dislocation, subluxation, or hairline fracture of collarbone/humerus',
      'Cardiac or internal referred pain (chest/jaw/left-arm symptoms require urgent evaluation)',
    ],
  },
  back_spine: {
    bonesAndFunctions: [
      {
        name: 'Lumbar & thoracic vertebrae',
        role: 'Load-bearing stacked bones protecting the spinal cord and supporting upright posture.',
      },
      {
        name: 'Sacrum & iliac crests',
        role: 'Anchor the base of the spine securely into the pelvic ring and lower limbs.',
      },
      {
        name: 'Facet joints & spinous processes',
        role: 'Guide controlled bending/twisting and anchor strong stabilizing back muscles.',
      },
    ],
    musclesAndSoftTissues: [
      {
        name: 'Erector spinae & multifidus muscles',
        role: 'Run lengthwise beside the spine to maintain upright posture and assist lifting.',
      },
      {
        name: 'Intervertebral discs',
        role: 'Shock-absorbing cushions between vertebrae allowing smooth spinal flexibility.',
      },
      {
        name: 'Spinal ligaments & thoracolumbar fascia',
        role: 'Reinforce alignment and connect core abdominal stability to the lower back.',
      },
    ],
    nerves: [
      {
        name: 'Spinal nerve roots (thoracic / lumbar / sacral)',
        role: 'Exit between vertebrae to carry movement commands and skin sensation to torso and legs.',
      },
      {
        name: 'Sciatic nerve origin (L4–S3)',
        role: 'Major nerve bundle traveling down the back of the thigh toward the lower leg and foot.',
      },
    ],
    generalPossibleCauses: [
      'Paraspinal muscle strain or ligament sprain after bending, lifting, or prolonged sitting',
      'Postural stiffness or core fatigue during long standing/driving',
      'Temporary joint irritation or age-related disc wear',
      'Referred flank discomfort (sometimes linked to urinary/kidney conditions)',
    ],
    cannotConfirmList: [
      'Disc herniation, nerve root compression, or spinal stenosis (requires clinical exam/MRI)',
      'Vertebral compression fracture after trauma or osteoporosis',
      'Kidney, abdominal, or infectious causes without proper medical workup',
    ],
  },
  chest: {
    bonesAndFunctions: [
      {
        name: 'Sternum (breastbone)',
        role: 'Central shield protecting the heart and great vessels and anchoring anterior ribs.',
      },
      {
        name: 'Rib cage (12 pairs) & costal cartilage',
        role: 'Flexible protective enclosure expanding outward during every breath.',
      },
      {
        name: 'Clavicles & thoracic spine',
        role: 'Support upper-torso posture and rib attachment posteriorly.',
      },
    ],
    musclesAndSoftTissues: [
      {
        name: 'Pectoralis major & minor',
        role: 'Cover the front chest wall to push, hug, and move the arms forward.',
      },
      {
        name: 'Intercostal muscles & diaphragm',
        role: 'Primary breathing muscles raising the rib cage and drawing air into the lungs.',
      },
      {
        name: 'Costochondral joints & chest soft tissue',
        role: 'Cartilage bridges connecting ribs to sternum that can become tender after strain or coughing.',
      },
    ],
    nerves: [
      {
        name: 'Intercostal nerves (T1–T11)',
        role: 'Follow each rib groove to supply chest-wall muscle control and skin sensation.',
      },
      {
        name: 'Phrenic nerve (C3–C5)',
        role: 'Signals the diaphragm for automatic breathing rhythm.',
      },
      {
        name: 'Vagus & cardiac autonomic nerves',
        role: 'Regulate internal heart rate, lung airways, and visceral signaling.',
      },
    ],
    generalPossibleCauses: [
      'Chest-wall muscle strain after coughing, heavy lifting, or upper-body exercise',
      'Rib/cartilage tenderness from direct bump or postural load',
      'Heart, lung, digestive (reflux), or anxiety-related causes — important to assess promptly',
    ],
    cannotConfirmList: [
      'Heart attack, angina, blood clot in lungs, or pneumonia (requires urgent ECG/imaging/labs)',
      'Rib fracture or collapsed lung from external inspection',
      'Whether chest discomfort is harmless muscular soreness or an internal emergency',
    ],
  },
  abdomen: {
    bonesAndFunctions: [
      {
        name: 'Lower rib margin & xiphoid process',
        role: 'Overhang and shield the upper liver, stomach, and spleen.',
      },
      {
        name: 'Lumbar spine & pelvic iliac blades',
        role: 'Support abdominal cavity posture and anchor core wall muscles.',
      },
    ],
    musclesAndSoftTissues: [
      {
        name: 'Rectus abdominis, obliques & transversus',
        role: 'Layered muscular wall supporting breathing, trunk bending, posture, and organ protection.',
      },
      {
        name: 'Peritoneum & connective tissue layers',
        role: 'Thin protective lining surrounding abdominal digestive organs.',
      },
    ],
    nerves: [
      {
        name: 'Lower thoracic nerves (T7–T12)',
        role: 'Supply abdominal wall muscle tone and skin sensation.',
      },
      {
        name: 'Vagus & splanchnic autonomic nerves',
        role: 'Coordinate digestion, gut movement, and internal visceral sensation.',
      },
    ],
    generalPossibleCauses: [
      'Mild digestive upset, gas, acidity/gastritis, or dietary irritation',
      'Temporary viral stomach bug or mild dehydration',
      'Abdominal wall muscle strain after coughing, lifting, or exercise',
      'Underlying organ or urinary conditions (require medical examination)',
    ],
    cannotConfirmList: [
      'Appendicitis, gallstones, ulcers, kidney stones, or infection without clinical exam/tests',
      'Internal bruising or organ injury after blunt impact',
      'Exact cause of persistent, sharp, or worsening abdominal pain',
    ],
  },
};

export function getBodyRegionDetailProfile(regionId: string): BodyRegionDetailProfile {
  const id = regionId.toLowerCase();
  if (id.includes('knee')) return SPECIFIC_REGION_DETAILS.knee;
  if (id.startsWith('hand_') || id.startsWith('wrist_') || id.startsWith('finger_') || id.includes('palm') || id.includes('thumb')) {
    return SPECIFIC_REGION_DETAILS.hand;
  }
  if (id.startsWith('ankle_') || id.startsWith('foot_') || id.startsWith('toe_') || id.includes('heel') || id.includes('sole')) {
    return SPECIFIC_REGION_DETAILS.ankle_foot;
  }
  if (id === 'head' || id === 'face' || id === 'eyes' || id === 'ears' || id === 'nose' || id === 'mouth' || id === 'jaw') {
    return SPECIFIC_REGION_DETAILS.head;
  }
  if (id === 'neck') return SPECIFIC_REGION_DETAILS.neck;
  if (id.startsWith('shoulder')) return SPECIFIC_REGION_DETAILS.shoulder;
  if (id === 'back' || id === 'spine' || id.includes('lumbar') || id.includes('scapula') || id.includes('sacrum')) {
    return SPECIFIC_REGION_DETAILS.back_spine;
  }
  if (id === 'chest' || id === 'ribs') return SPECIFIC_REGION_DETAILS.chest;
  if (id === 'abdomen' || id.includes('pelvis') || id.includes('groin')) return SPECIFIC_REGION_DETAILS.abdomen;

  // Honest structured fallback built strictly from verified REGION_MAP data (no fabricated injuries!)
  const reg = REGION_MAP[regionId];
  if (!reg) {
    return {
      bonesAndFunctions: [],
      musclesAndSoftTissues: [],
      nerves: [],
      generalPossibleCauses: [
        'Mild soft-tissue strain, localized overuse, or surface irritation (general educational category only)',
      ],
      cannotConfirmList: [
        'Fractures, deep tissue tears, infection, or internal conditions without a clinician exam and appropriate testing',
      ],
    };
  }

  return {
    bonesAndFunctions: (reg.layers.bones ?? []).slice(0, 6).map((b) => ({
      name: b,
      role: `Structural skeletal element within the ${reg.shortLabel.toLowerCase()} region supporting alignment and tissue protection.`,
    })),
    musclesAndSoftTissues: (reg.layers.muscles ?? []).slice(0, 6).map((m) => ({
      name: m,
      role: `Generates movement and helps stabilize joints and soft tissues around the ${reg.shortLabel.toLowerCase()}.`,
    })),
    nerves: (reg.layers.nerves ?? []).slice(0, 6).map((n) => ({
      name: n,
      role: reg.innervation || `Carries sensory and/or motor signals serving the ${reg.shortLabel.toLowerCase()}.`,
    })),
    generalPossibleCauses: [
      `Temporary muscle, tendon, or joint strain around the ${reg.shortLabel.toLowerCase()}`,
      'Minor superficial bruise, scrape, or skin irritation',
      'Overuse discomfort or referred nerve sensation (requires clinical assessment if persistent)',
    ],
    cannotConfirmList: [
      'Whether a bone fracture, hairline crack, or deep ligament/tendon tear exists',
      'Whether internal infection, vascular issues, or nerve compression are present',
      'Any diagnosis based solely on selected body location or an external photograph',
    ],
  };
}
