import type { GuidanceResult, RedFlagFlags, SymptomInput } from './types';

export const EMPTY_RED_FLAGS: RedFlagFlags = {
  chestPressureOrBreathing: false,
  strokeLikeSymptoms: false,
  lossOfConsciousness: false,
  uncontrolledBleeding: false,
  exposedBoneOrDeformity: false,
  coldLimbOrNewNumbnessAfterInjury: false,
};

export function createEmptySymptoms(regionId = 'knee_right'): SymptomInput {
  return {
    bodyRegionId: regionId,
    laterality: regionId.includes('left') ? 'left' : regionId.includes('right') ? 'right' : 'midline',
    viewSide: 'front',
    focusTissue: 'skin',
    visibleSurfaceChange: null,
    painFeelsDeeper: null,
    movementRelatedPain: null,
    recentInjury: null,
    swellingOrBruising: null,
    tinglingOrNumbness: null,
    feverSpreadingRednessOrPus: null,
    unableToUseOrWeightBear: null,
    severity: '',
    onset: '',
    isWorsening: null,
    redFlags: { ...EMPTY_RED_FLAGS },
  };
}

export function hasAnyRedFlag(flags: RedFlagFlags): boolean {
  return Object.values(flags).some(Boolean);
}

/**
 * Conservative educational symptom guidance rules.
 * IMPORTANT: Requires review and approval by qualified clinicians before real-world release.
 * Never diagnoses, excludes disease/fracture/infection, or returns fabricated confidence scores.
 */
export function evaluateSymptomGuidance(input: SymptomInput): GuidanceResult {
  const emergencyReminder =
    'If you have severe chest pressure, trouble breathing, stroke signs, fainting, uncontrolled bleeding, visible bone/deformity, or a cold/numb limb after injury, seek emergency care immediately (India: 112, or your local emergency number).';

  const baseLimitations = [
    'A photo cannot see inside the body, measure pain, or detect a fracture, ligament tear, nerve damage, or infection.',
    'Educational use only — not a medical diagnosis or treatment plan.',
  ];

  // 1. Emergency red flags ALWAYS override everything else
  if (hasAnyRedFlag(input.redFlags)) {
    const activeFlags: string[] = [];
    if (input.redFlags.chestPressureOrBreathing) activeFlags.push('severe chest pressure or trouble breathing');
    if (input.redFlags.strokeLikeSymptoms) activeFlags.push('stroke-like symptoms (face droop, arm weakness, speech change)');
    if (input.redFlags.lossOfConsciousness) activeFlags.push('loss of consciousness or fainting');
    if (input.redFlags.uncontrolledBleeding) activeFlags.push('uncontrolled bleeding');
    if (input.redFlags.exposedBoneOrDeformity) activeFlags.push('severe injury with exposed bone or visible deformity');
    if (input.redFlags.coldLimbOrNewNumbnessAfterInjury) activeFlags.push('cold/pale limb or new numbness after injury');

    return {
      level: 'emergency',
      headline: 'Seek emergency medical care now',
      tissueLabel: 'Emergency warning reported',
      tissueExplanation: `You reported: ${activeFlags.join('; ')}. These warning signs need immediate in-person emergency assessment regardless of how the surface looks in a photo.`,
      careActionTitle: 'Contact emergency services (India: 112)',
      careDetails: [
        'Call 112 (India) or your local emergency number immediately, or have someone take you to the nearest emergency department.',
        'Do not drive yourself if you feel faint, weak, short of breath, or severely injured.',
        'Avoid moving a severely deformed or injured limb unless moving out of immediate danger.',
      ],
      limitations: [
        'This app does not auto-dial emergency services or confirm an ambulance.',
        ...baseLimitations,
      ],
      emergencyReminder,
      sourceIds: ['india-112', 'nhs-chest-pain', 'nhs-broken-leg', 'medlineplus-numbness'],
      isComplete: true,
    };
  }

  // 2. Prompt medical assessment triggers
  const hasSeverePain = input.severity === 'severe';
  const hasDeepPain = input.painFeelsDeeper === true;
  const hasInfectionSigns = input.feverSpreadingRednessOrPus === true;
  const cannotUse = input.unableToUseOrWeightBear === true;
  const hasNumbness = input.tinglingOrNumbness === true;
  const hasMajorSwelling = input.swellingOrBruising === true && (input.recentInjury === true || input.isWorsening === true);
  const worseningWithConcern = input.isWorsening === true && (hasDeepPain || input.recentInjury === true || input.visibleSurfaceChange === true);

  if (
    hasSeverePain ||
    hasInfectionSigns ||
    cannotUse ||
    hasNumbness ||
    hasMajorSwelling ||
    (hasDeepPain && input.recentInjury === true) ||
    worseningWithConcern
  ) {
    const reasons: string[] = [];
    if (hasSeverePain) reasons.push('severe pain');
    if (hasDeepPain && input.recentInjury === true) reasons.push('deep pain after an injury');
    if (cannotUse) reasons.push('difficulty using the area or bearing weight');
    if (hasMajorSwelling) reasons.push('swelling or bruising with injury or worsening symptoms');
    if (hasNumbness) reasons.push('tingling or numbness');
    if (hasInfectionSigns) reasons.push('fever, spreading redness, or pus');
    if (worseningWithConcern && !reasons.includes('swelling or bruising with injury or worsening symptoms')) {
      reasons.push('symptoms reported as worsening');
    }

    return {
      level: 'prompt_assessment',
      headline: 'Seek prompt medical assessment',
      tissueLabel: hasDeepPain || cannotUse || hasNumbness
        ? 'Possible deeper concern (unconfirmed)'
        : 'Needs clinician evaluation',
      tissueExplanation: `Based on your symptom answers (${reasons.join(', ')}), a healthcare professional should examine the area in person. Deep tissue, joint, bone, or nerve issues cannot be ruled out by a photo.`,
      careActionTitle: 'Arrange prompt clinical evaluation',
      careDetails: [
        'Contact a doctor, urgent care clinic, or orthopedic clinician promptly for a physical exam.',
        'If an injury may involve bone or joint stability, avoid forcing weight or movement until assessed.',
        'Monitor for emergency warning signs such as new numbness, coldness, severe deformity, or rapid worsening.',
      ],
      limitations: [
        'This summary cannot diagnose a fracture, sprain, nerve injury, or infection.',
        ...baseLimitations,
      ],
      emergencyReminder,
      sourceIds: ['nhs-sprains', 'nhs-broken-leg', 'medlineplus-numbness', 'india-112'],
      isComplete: true,
    };
  }

  // 3. Check completeness — core symptom questions answered?
  const coreAnswered =
    input.visibleSurfaceChange !== null &&
    input.painFeelsDeeper !== null &&
    input.recentInjury !== null &&
    input.severity !== '';

  if (!coreAnswered) {
    return {
      level: 'incomplete',
      headline: 'Guidance not assessed yet',
      tissueLabel: 'Cannot assess (inputs incomplete)',
      tissueExplanation:
        'Please answer the core symptom questions below (surface change, deeper pain, recent injury, and severity) so conservative educational guidance can update.',
      careActionTitle: 'Complete symptom questions below',
      careDetails: [
        'Tapping the photo only marks the spot you chose — the app does not detect symptoms from the image.',
        'Select "Not sure" if you are uncertain about any symptom.',
      ],
      limitations: baseLimitations,
      emergencyReminder,
      sourceIds: ['nhs-cuts', 'nhs-sprains', 'india-112'],
      isComplete: false,
    };
  }

  // 4. Mild surface change reported without deeper/severe/red-flag symptoms
  if (
    input.visibleSurfaceChange === true &&
    input.painFeelsDeeper === false &&
    input.swellingOrBruising !== true &&
    input.movementRelatedPain !== true
  ) {
    return {
      level: 'surface_monitor',
      headline: 'Seek medical advice if symptoms worsen',
      tissueLabel: 'Surface change reported',
      tissueExplanation:
        'You reported a visible surface change without deeper pain, swelling, or warning signs. Even minor-looking skin changes cannot be confirmed harmless from a photo.',
      careActionTitle: 'Monitor closely & seek care if uncertain',
      careDetails: [
        'Keep a minor superficial scrape clean and watch for redness spreading, warmth, pus, fever, or increasing pain.',
        'Check with a clinician if the area does not improve, keeps returning, looks unusual, or if you have diabetes or reduced immunity.',
        'Consider whether a tetanus booster may be needed after cuts or scrapes contaminated with dirt.',
      ],
      limitations: [
        'Do not treat this as confirmation that an issue is harmless or solely on the skin.',
        ...baseLimitations,
      ],
      emergencyReminder,
      sourceIds: ['nhs-cuts', 'india-112'],
      isComplete: true,
    };
  }

  // 5. Fallback conservative path (e.g. mild deeper ache, movement pain, or "not sure")
  return {
    level: 'prompt_assessment',
    headline: 'Consider clinician advice if persistent or unsure',
    tissueLabel: input.painFeelsDeeper ? 'Possible deeper concern (unconfirmed)' : 'Cannot assess precisely',
    tissueExplanation:
      'Your answers include uncertainty, movement-related discomfort, or non-surface sensations. Because an app and photo cannot examine underlying tissues, a clinician can help evaluate this safely.',
    careActionTitle: 'Monitor carefully or consult a clinician',
    careDetails: [
      'Avoid straining the area while it is uncomfortable or swelling.',
      'Seek medical review if symptoms persist beyond a few days, worsen, disturb sleep, or limit normal use.',
      'Review the anatomy explorer for this region to learn which structures lie beneath the skin.',
    ],
    limitations: baseLimitations,
    emergencyReminder,
    sourceIds: ['nhs-sprains', 'nhs-cuts', 'india-112'],
    isComplete: true,
  };
}
