import type { OrganData } from '../types';

const REVIEW_DATE = '2026-01-15';

export const ORGANS_DATA: OrganData[] = [
  {
    id: 'brain',
    name: 'Brain',
    latinName: 'Encephalon',
    system: 'nervous',
    regionId: 'head',
    summary:
      'Control center of the central nervous system organizing thought, memory, sensation, movement, and vital autonomic rhythms.',
    keyFacts: [
      'Divided into the cerebrum (left and right hemispheres), cerebellum, and brainstem.',
      '12 cranial nerve pairs emerge primarily from the brainstem and forebrain.',
      'Internal fluid-filled ventricles continuously produce and circulate cerebrospinal fluid (CSF).',
    ],
    nerveSupply:
      'Composed of central neural tissue itself; surrounded by pain-sensitive meninges innervated largely by the trigeminal nerve (CN V) and upper cervical nerves.',
    bloodSupply:
      'Paired internal carotid and vertebral arteries forming the Circle of Willis; drained via dural venous sinuses into the internal jugular veins.',
    functions: [
      'Executive function, language, reasoning, and memory',
      'Sensory perception and voluntary motor control',
      'Balance, posture, and fine motor coordination',
      'Automatic regulation of breathing, heart rate, and blood pressure',
    ],
    pins: [
      {
        id: 'frontal_lobe',
        label: 'Frontal lobe',
        view: 'primary',
        x: 28,
        y: 38,
        location: 'Anterior cerebrum directly behind the forehead and frontal bone.',
        summary: 'Largest cerebral lobe directing voluntary action and higher cognition.',
        functionText:
          'Planning, decision-making, personality, voluntary movement (primary motor cortex), and expressive speech (Broca area in the dominant hemisphere).',
        innervation: 'Integrates pyramidal motor pathways descending through the brainstem and spinal cord.',
        bloodSupply: 'Anterior and middle cerebral arteries.',
        explanation:
          'The frontal lobe sits anterior to the central sulcus and superior to the lateral fissure. Its folded ridges (gyri) expand cortical surface area to coordinate movement, judgment, and goal-directed behavior.',
      },
      {
        id: 'parietal_lobe',
        label: 'Parietal lobe',
        view: 'primary',
        x: 54,
        y: 24,
        location: 'Superior-middle cerebral hemisphere behind the central sulcus.',
        summary: 'Primary hub for touch, temperature, pain, and spatial awareness.',
        functionText:
          'Processes somatosensory input (primary somatosensory cortex), body position (proprioception), reading, and spatial navigation.',
        innervation: 'Receives ascending sensory projections via the thalamus.',
        bloodSupply: 'Middle and anterior cerebral arteries.',
        explanation:
          'Running immediately behind the frontal lobe, the parietal cortex maps sensation from every skin region so you can recognize shape, texture, and limb position without looking.',
      },
      {
        id: 'temporal_lobe',
        label: 'Temporal lobe',
        view: 'primary',
        x: 51,
        y: 54,
        location: 'Lower lateral cerebrum sitting beneath the lateral sulcus near the temples.',
        summary: 'Lateral lobe critical for hearing, language comprehension, and memory.',
        functionText:
          'Auditory processing, understanding spoken words (Wernicke area), visual object recognition, and long-term memory encoding via the deep hippocampus.',
        innervation: 'Receives auditory projections from the cochlear pathway (CN VIII) via the medial geniculate nucleus.',
        bloodSupply: 'Middle cerebral artery branches and posterior cerebral artery.',
        explanation:
          'Separated from the frontal and parietal lobes by the deep lateral fissure, the temporal lobe interprets sound patterns and anchors newly formed memories.',
      },
      {
        id: 'occipital_lobe',
        label: 'Occipital lobe',
        view: 'primary',
        x: 78,
        y: 42,
        location: 'Posterior pole of the cerebral hemisphere at the back of the skull.',
        summary: 'Dedicated visual processing center of the cerebral cortex.',
        functionText:
          'Interprets visual signals — edges, shapes, color, motion, depth, and spatial orientation — from both eyes.',
        innervation: 'Receives optic radiation fibers originating from the optic nerve (CN II) via the lateral geniculate body.',
        bloodSupply: 'Posterior cerebral artery.',
        explanation:
          'Although it is the smallest of the four surface lobes, the occipital cortex houses the primary visual cortex, turning retinal electrical signals into coherent visual perception.',
      },
      {
        id: 'cerebellum',
        label: 'Cerebellum',
        view: 'primary',
        x: 68,
        y: 72,
        location: 'Posterior cranial fossa tucked beneath the occipital lobe behind the brainstem.',
        summary: 'Densely folded hindbrain structure refining movement and equilibrium.',
        functionText:
          'Fine-tunes posture, balance, timing, eye tracking, and smooth coordinated voluntary movement.',
        innervation: 'Connects to the brainstem via three paired cerebellar peduncles; receives vestibular (CN VIII) and proprioceptive inputs.',
        bloodSupply: 'Superior, anterior inferior, and posterior inferior cerebellar arteries.',
        explanation:
          'Its parallel narrow folds (folia) give the cerebellum a ribbed appearance. Rather than starting movement directly, it compares intended motion with sensory feedback to prevent clumsiness.',
      },
      {
        id: 'brainstem',
        label: 'Brainstem (Pons & Medulla)',
        view: 'primary',
        x: 58,
        y: 80,
        location: 'Central stalk emerging beneath the cerebrum, continuous with the spinal cord.',
        summary: 'Midbrain, pons, and medulla relay for vital life-sustaining rhythms.',
        functionText:
          'Regulates breathing rhythm, heart rate, blood pressure, swallowing, and sleep-wake cycles while routing every major ascending and descending nerve tract.',
        innervation: 'Cranial nerves CN III–XII emerge along the brainstem surface.',
        bloodSupply: 'Basilar and vertebral arteries with penetrating pontine branches.',
        explanation:
          'Seen here exiting below the cerebrum and in front of the cerebellum, the brainstem bridges higher thought centers with the spinal cord and houses autonomic survival nuclei.',
      },
      {
        id: 'corpus_callosum',
        label: 'Corpus callosum',
        view: 'secondary',
        x: 42,
        y: 31,
        location: 'Broad C-shaped white matter arch deep inside the midline above the lateral ventricles.',
        summary: 'Thickest commissural nerve bundle linking the left and right hemispheres.',
        functionText:
          'Transfers sensory, motor, language, and cognitive information rapidly between both cerebral hemispheres so they operate as one unified mind.',
        innervation: 'Contains myelinated interhemispheric axons (commissural fibers).',
        bloodSupply: 'Anterior cerebral (pericallosal) and posterior pericallosal arteries.',
        explanation:
          'In this mid-sagittal internal cutaway, the pale arched band forms the roof of the lateral ventricle, illustrating why myelin gives white matter tracts a lighter sheen than cortical gray matter.',
      },
      {
        id: 'lateral_ventricle',
        label: 'Lateral ventricle (CSF)',
        view: 'secondary',
        x: 39,
        y: 38,
        location: 'Paired C-shaped cavities deep within each cerebral hemisphere beneath the corpus callosum.',
        summary: 'Largest fluid-filled ventricles containing cerebrospinal fluid (CSF).',
        functionText:
          'Choroid plexus lining produces CSF that cushions the brain against mechanical shock, buoys brain weight, and clears metabolic waste.',
        innervation: 'Non-neural ependymal cavity; choroid epithelium responds to autonomic vascular tone.',
        bloodSupply: 'Anterior and posterior choroidal arteries.',
        explanation:
          'Hidden from the outer lateral surface, the ventricles are clearly revealed only in internal cutaway views. CSF drains from each lateral ventricle into the third ventricle via the interventricular foramen.',
      },
      {
        id: 'thalamus',
        label: 'Thalamus',
        view: 'secondary',
        x: 45,
        y: 44,
        location: 'Paired egg-shaped gray matter nuclei flanking the midline third ventricle.',
        summary: 'Central sensory and motor relay station beneath the cerebral cortex.',
        functionText:
          'Filters and routes nearly all incoming sensory signals (touch, pain, vision, hearing) plus motor feedback from cerebellum and basal ganglia to the cortex.',
        innervation: 'Reciprocal thalamocortical projection loops across every cortical lobe.',
        bloodSupply: 'Perforating branches of the posterior communicating and posterior cerebral arteries.',
        explanation:
          'Sitting directly at the heart of the diencephalon, the thalamus decides which sensory signals deserve conscious cortical attention.',
      },
      {
        id: 'third_ventricle',
        label: 'Third ventricle & pituitary',
        view: 'secondary',
        x: 39,
        y: 52,
        location: 'Narrow midline cleft below the thalamus leading down to the hypothalamus and pituitary stalk.',
        summary: 'Central CSF channel beside the brain’s endocrine control hub.',
        functionText:
          'Channels CSF downward through the cerebral aqueduct toward the fourth ventricle while bordering the hypothalamus regulating temperature, hunger, and hormones.',
        innervation: 'Hypothalamic nuclei link directly to the autonomic nervous system and pituitary gland.',
        bloodSupply: 'Circle of Willis perforators and superior hypophyseal arteries.',
        explanation:
          'This internal view shows the delicate downward funnel of the hypothalamus and pituitary gland suspended right under the anterior floor of the third ventricle.',
      },
      {
        id: 'fourth_ventricle',
        label: 'Fourth ventricle',
        view: 'secondary',
        x: 60,
        y: 69,
        location: 'Diamond-shaped midline cavity tucked between the pons anteriorly and cerebellum posteriorly.',
        summary: 'Lower hindbrain CSF chamber opening into the subarachnoid space.',
        functionText:
          'Collects CSF from the cerebral aqueduct and releases it through median and lateral apertures to bathe the outer brain and spinal cord.',
        innervation: 'Walls contain vital brainstem centers controlling respiration and balance.',
        bloodSupply: 'Posterior inferior cerebellar artery (PICA) branches to choroid plexus.',
        explanation:
          'Notice the pale blue-tinted triangular pocket between the rounded pons and the branched cerebellum—its continuity downward feeds the central canal of the spinal cord.',
      },
      {
        id: 'cerebellum_arbor',
        label: 'Cerebellum (Arbor vitae)',
        view: 'secondary',
        x: 68,
        y: 66,
        location: 'Interior midline cross-section of the cerebellum behind the fourth ventricle.',
        summary: 'Tree-like branching white matter core inside the cerebellar cortex.',
        functionText:
          'Distributes incoming sensory cues and outgoing motor coordination signals smoothly across every cerebellar lobe.',
        innervation: 'White matter axons linking deep cerebellar nuclei with Purkinje neurons.',
        bloodSupply: 'Superior and inferior cerebellar arteries.',
        explanation:
          'Named “tree of life” for its fern-like branching pattern, the arbor vitae shows how compactly white matter wiring sits inside the thin outer gray matter folia.',
      },
      {
        id: 'pons_cut',
        label: 'Pons',
        view: 'secondary',
        x: 52,
        y: 68,
        location: 'Rounded bulging middle segment of the brainstem between midbrain and medulla.',
        summary: 'Signal bridge connecting cerebral hemispheres, cerebellum, and spinal cord.',
        functionText:
          'Coordinates smooth breathing transitions (pneumotaxic center), facial sensation/movement, hearing, and eye alignment.',
        innervation: 'Origin of trigeminal (CN V), abducens (CN VI), facial (CN VII), and vestibulocochlear (CN VIII) nerves.',
        bloodSupply: 'Pontine branches of the basilar artery.',
        explanation:
          'Its distinct forward bulge contains dense crossing nerve fibers that relay motor instructions from the cerebrum into the opposite half of the cerebellum.',
      },
      {
        id: 'medulla_cut',
        label: 'Medulla oblongata',
        view: 'secondary',
        x: 57,
        y: 85,
        location: 'Lowest tapering brainstem segment merging directly into the spinal cord.',
        summary: 'Autonomic control hub for heartbeat, breathing, and reflexes.',
        functionText:
          'Maintains basic breathing drive, vascular tone, heart rate, coughing, sneezing, vomiting, and swallowing reflexes.',
        innervation: 'Origin of glossopharyngeal (CN IX), vagus (CN X), accessory (CN XI), and hypoglossal (CN XII) nerves.',
        bloodSupply: 'Vertebral and posterior inferior cerebellar arteries; anterior spinal artery.',
        explanation:
          'Most motor fibers cross from left to right inside the medulla, explaining why each cerebral hemisphere controls the opposite side of the body.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia', 'grays-summary'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'heart',
    name: 'Heart',
    latinName: 'Cor',
    system: 'cardiovascular',
    regionId: 'chest',
    summary:
      'Four-chambered muscular pump driving deoxygenated blood to the lungs and oxygen-rich blood throughout the entire body.',
    keyFacts: [
      'Four chambers: right atrium, right ventricle, left atrium, and thick-walled left ventricle.',
      'Four one-way valves: tricuspid, pulmonary, mitral (bicuspid), and aortic.',
      'Coronary arteries branch off the ascending aorta to nourish the myocardium itself.',
    ],
    nerveSupply:
      'Dual autonomic innervation: parasympathetic vagus nerve (CN X) slows heart rate; sympathetic cardiac nerves increase rate and pumping force.',
    bloodSupply:
      'Right and left coronary arteries arising directly above the aortic valve; venous drainage collects into the coronary sinus emptying into the right atrium.',
    functions: [
      'Pumps venous blood through the pulmonary circuit for oxygenation',
      'Delivers oxygen-rich blood through the systemic arterial tree',
      'Generates rhythmic electrical pacing via the sinoatrial (SA) node',
      'Maintains arterial blood pressure and tissue perfusion',
    ],
    pins: [
      {
        id: 'aorta_cut',
        label: 'Aorta & aortic arch',
        view: 'primary',
        x: 51,
        y: 22,
        location: 'Superior center emerging from the left ventricle and arching backward.',
        summary: 'Largest elastic artery carrying oxygenated blood out of the heart.',
        functionText:
          'Expands with each heartbeat to smooth blood flow and branches into arteries supplying the head, arms, torso, and legs.',
        innervation: 'Aortic arch baroreceptors send pressure feedback via the vagus nerve (CN X).',
        bloodSupply: 'Thick elastic wall nourished by microscopic vasa vasorum vessels.',
        explanation:
          'The three upper branches visible along the top of the arch are the brachiocephalic trunk, left common carotid artery, and left subclavian artery.',
      },
      {
        id: 'svc_cut',
        label: 'Superior vena cava',
        view: 'primary',
        x: 37,
        y: 25,
        location: 'Upper right side of the heart descending straight into the right atrium.',
        summary: 'Large blue venous trunk returning deoxygenated blood from the upper body.',
        functionText:
          'Collects venous drainage from the head, neck, arms, and upper chest wall and delivers it passively to the right atrium.',
        innervation: 'Minimal intrinsic innervation; flow responds to breathing and right atrial pressure.',
        bloodSupply: 'Nourished by tiny vasa vasorum in its outer wall.',
        explanation:
          'Because venous pressure is low, the superior vena cava relies on wide diameter and negative chest pressure during inhalation to refill the heart smoothly.',
      },
      {
        id: 'pulmonary_trunk_cut',
        label: 'Pulmonary trunk',
        view: 'primary',
        x: 54,
        y: 33,
        location: 'Rising obliquely in front of the aorta before splitting left and right.',
        summary: 'Great artery transporting oxygen-poor blood from the right ventricle to the lungs.',
        functionText:
          'Splits into left and right pulmonary arteries so deoxygenated blood can pick up oxygen and release carbon dioxide inside the lungs.',
        innervation: 'Autonomic fibers modulate pulmonary vascular tone.',
        bloodSupply: 'Vasa vasorum supply the outer vessel wall.',
        explanation:
          'Although drawn in blue to reflect oxygen-poor blood, the pulmonary trunk is technically an artery because it carries blood away from the heart.',
      },
      {
        id: 'right_atrium_cut',
        label: 'Right atrium',
        view: 'primary',
        x: 34,
        y: 48,
        location: 'Upper right chamber (viewer’s left) receiving the venae cavae.',
        summary: 'Receiving chamber housing the heart’s natural SA pacemaker node.',
        functionText:
          'Collects venous return from the entire body and contracts gently to top off the right ventricle before each beat.',
        innervation: 'Richly regulated by vagus (CN X) and sympathetic fibers at the SA and AV nodes.',
        bloodSupply: 'Right coronary artery.',
        explanation:
          'The relatively thin muscular wall of the right atrium reflects the low filling pressure required to move blood across the open tricuspid valve into the right ventricle.',
      },
      {
        id: 'tricuspid_valve',
        label: 'Tricuspid valve',
        view: 'primary',
        x: 40,
        y: 62,
        location: 'Right atrioventricular opening between right atrium and right ventricle.',
        summary: 'Three-cusp fibrous valve anchored by fine white chordae tendineae.',
        functionText:
          'Opens during filling and snaps shut during ventricular contraction to prevent blood from flowing backward into the right atrium.',
        innervation: 'Passive mechanical valve; papillary muscle tension tracks ventricular contraction.',
        bloodSupply: 'Thin fibrous leaflets nourished mostly by diffusion from passing blood.',
        explanation:
          'Notice the delicate white cord-like chordae tendineae anchoring the valve flaps down to muscular papillary mounds, keeping them from everting under pressure.',
      },
      {
        id: 'right_ventricle_cut',
        label: 'Right ventricle',
        view: 'primary',
        x: 46,
        y: 74,
        location: 'Lower anterior chamber on the anatomical right side of the heart.',
        summary: 'Pumping chamber driving venous blood to the nearby lungs.',
        functionText:
          'Ejects deoxygenated blood upward through the pulmonary valve into the pulmonary trunk at moderate pressure.',
        innervation: 'Sympathetic fibers increase contractility; electrical signal arrives via right bundle branch.',
        bloodSupply: 'Right coronary artery and left anterior descending branches.',
        explanation:
          'Its muscular wall is sturdy yet noticeably thinner than the left ventricle because pumping to the adjacent lungs encounters far less resistance than pumping to the whole body.',
      },
      {
        id: 'pulmonary_valve',
        label: 'Pulmonary valve',
        view: 'primary',
        x: 47,
        y: 46,
        location: 'Exit of the right ventricle opening into the pulmonary trunk.',
        summary: 'Three-cusp semilunar valve shaped like delicate half-moon pockets.',
        functionText:
          'Opens when the right ventricle contracts and closes tightly during relaxation to prevent backward leakage from the pulmonary artery.',
        innervation: 'Passive pressure-driven leaflet valve.',
        bloodSupply: 'Thin avascular leaflets nourished by direct contact with blood.',
        explanation:
          'Working alongside the aortic valve, closure of both semilunar valves produces the sharp second heart sound (“dub”).',
      },
      {
        id: 'left_atrium_cut',
        label: 'Left atrium',
        view: 'primary',
        x: 65,
        y: 46,
        location: 'Upper left chamber (viewer’s right) receiving four pulmonary veins.',
        summary: 'Collecting chamber for freshly oxygenated blood returning from both lungs.',
        functionText:
          'Receives bright red oxygen-rich pulmonary venous return and transfers it smoothly across the mitral valve into the left ventricle.',
        innervation: 'Autonomic fibers modulate atrial stretch reflexes and volume sensing.',
        bloodSupply: 'Left circumflex coronary artery.',
        explanation:
          'In the anatomical anterior cutaway, the paired red pulmonary veins enter laterally into the smooth posterior wall of the left atrium.',
      },
      {
        id: 'mitral_valve',
        label: 'Mitral (bicuspid) valve',
        view: 'primary',
        x: 61,
        y: 58,
        location: 'Left atrioventricular junction between left atrium and left ventricle.',
        summary: 'Two-leaflet high-pressure inlet valve braced by thick chordae tendineae.',
        functionText:
          'Permits oxygenated blood into the left ventricle and seals tightly against high systemic pumping pressure to protect the lungs.',
        innervation: 'Passive fibrous leaflets anchored to muscular papillary pillars.',
        bloodSupply: 'Primarily diffusion from chamber blood; base fed by circumflex artery.',
        explanation:
          'Its sturdy dual-cusp design withstands the highest closing forces of the atrioventricular valves during every single heartbeat.',
      },
      {
        id: 'aortic_valve',
        label: 'Aortic valve',
        view: 'primary',
        x: 54,
        y: 50,
        location: 'Outflow tract between the left ventricle and ascending aorta.',
        summary: 'Three-pocket semilunar valve guarding systemic arterial outflow.',
        functionText:
          'Opens wide during systole to propel oxygenated blood into the aorta, then snaps shut during diastole to keep aortic blood from draining back.',
        innervation: 'Passive mechanical valve.',
        bloodSupply: 'Direct blood diffusion; coronary artery openings lie immediately above its cusps.',
        explanation:
          'When the aortic valve closes at the start of relaxation, elastic recoil of the aorta forces oxygen-rich blood directly into the coronary arteries feeding the heart muscle.',
      },
      {
        id: 'left_ventricle_cut',
        label: 'Left ventricle',
        view: 'primary',
        x: 64,
        y: 72,
        location: 'Thick-walled lower left chamber forming the pointed apex of the heart.',
        summary: 'Main high-pressure systemic pump of the human body.',
        functionText:
          'Generates peak systolic pressure to circulate oxygen-rich blood through the aorta to every organ, muscle, and digit.',
        innervation: 'Left bundle branch and Purkinje fibers synchronize rapid apex-to-base contraction.',
        bloodSupply: 'Left anterior descending (LAD) and left circumflex coronary arteries.',
        explanation:
          'Notice how dramatically thicker the left ventricular myocardium is compared to the right—this extra muscle mass handles roughly five times higher systemic resistance.',
      },
      {
        id: 'iv_septum',
        label: 'Interventricular septum',
        view: 'primary',
        x: 54,
        y: 76,
        location: 'Thick oblique muscular wall dividing the right and left ventricles.',
        summary: 'Partition keeping oxygen-poor and oxygen-rich blood strictly separate.',
        functionText:
          'Provides structural bracing for contraction and houses the insulated bundle branches conducting electrical impulses to both ventricles.',
        innervation: 'Right and left bundle branches of the His-Purkinje system run inside its subendocardium.',
        bloodSupply: 'Septal perforating branches mainly from the left anterior descending artery.',
        explanation:
          'By completely sealing the pulmonary and systemic halves of the heart, the septum guarantees full oxygenation before blood returns to the body.',
      },
      {
        id: 'ext_aorta',
        label: 'Aortic arch (external)',
        view: 'secondary',
        x: 51,
        y: 24,
        location: 'Top center of the outer heart curving posteriorly.',
        summary: 'Main systemic outlet vessel rising behind the pulmonary trunk.',
        functionText:
          'Routes freshly oxygenated blood into carotid, subclavian, and descending aortic branches.',
        innervation: 'Aortic baroreceptors regulate beat-to-beat blood pressure via vagus nerve.',
        bloodSupply: 'Vasa vasorum nourish outer elastic fibers.',
        explanation:
          'Seen intact from the exterior, the aorta cradles the pulmonary trunk just before splitting upward toward the head and arms.',
      },
      {
        id: 'ext_svc',
        label: 'Superior vena cava (external)',
        view: 'secondary',
        x: 39,
        y: 27,
        location: 'Upper right border of the exterior heart.',
        summary: 'Primary upper-body venous collector joining the right atrium.',
        functionText:
          'Returns deoxygenated venous blood from the upper limbs, neck, and brain.',
        innervation: 'Autonomic control of venous return tone.',
        bloodSupply: 'Vasa vasorum.',
        explanation:
          'Its smooth vertical course beside the ascending aorta makes it a major surgical landmark on the anterior chest.',
      },
      {
        id: 'ext_pulmonary',
        label: 'Pulmonary trunk (external)',
        view: 'secondary',
        x: 56,
        y: 36,
        location: 'Upper central anterior face curving beneath the aortic arch.',
        summary: 'Blue great vessel arching toward the left and right lungs.',
        functionText:
          'Carries venous blood pumped from the right ventricle straight into lung capillaries.',
        innervation: 'Pulmonary arterial autonomic fibers.',
        bloodSupply: 'Vasa vasorum.',
        explanation:
          'Externally, the pulmonary trunk emerges directly in front of the aorta from the cone-shaped outflow ridge of the right ventricle.',
      },
      {
        id: 'ext_ra',
        label: 'Right atrium & auricle',
        view: 'secondary',
        x: 36,
        y: 48,
        location: 'Upper lateral right border flanking the ascending aorta.',
        summary: 'Pouch-like upper right chamber visible beside the fat-filled groove.',
        functionText:
          'Collects venous return and slightly expands capacity via its wrinkled flap (auricle).',
        innervation: 'Contains the SA pacemaker node near the SVC junction.',
        bloodSupply: 'Right coronary artery.',
        explanation:
          'The ruffled muscular ear-like flap (auricle) overlaps the root of the ascending aorta and shelters the proximal right coronary artery.',
      },
      {
        id: 'rca_ext',
        label: 'Right coronary artery',
        view: 'secondary',
        x: 39,
        y: 68,
        location: 'Running along the right atrioventricular groove over the epicardial fat.',
        summary: 'Major surface artery feeding the right side and pacemaker nodes.',
        functionText:
          'Supplies continuous oxygen to the right atrium, right ventricle, SA node, and (in most people) the underside of the left ventricle.',
        innervation: 'Sympathetic vasodilator and alpha-adrenergic fibers line its wall.',
        bloodSupply: 'Originates directly from the right aortic sinus above the aortic valve.',
        explanation:
          'Coronary arteries travel embedded in yellow epicardial fat cushioning them against constant rhythmic twisting of the heart.',
      },
      {
        id: 'lad_ext',
        label: 'Left anterior descending (LAD) artery',
        view: 'secondary',
        x: 58,
        y: 64,
        location: 'Descending vertically down the anterior interventricular groove toward the apex.',
        summary: 'Principal arterial branch supplying the front wall of the left ventricle.',
        functionText:
          'Delivers high-flow oxygenated blood to the anterior left ventricle and the front two-thirds of the interventricular septum.',
        innervation: 'Autonomic control matching myocardial oxygen demand during exercise.',
        bloodSupply: 'Branch of the left main coronary artery.',
        explanation:
          'Because it nourishes the largest volume of working left ventricular muscle, the LAD is the most clinically vital surface vessel on the front of the heart.',
      },
      {
        id: 'cardiac_veins',
        label: 'Great cardiac vein',
        view: 'secondary',
        x: 53,
        y: 72,
        location: 'Running parallel to the LAD artery in the anterior groove.',
        summary: 'Blue epicardial vein draining spent blood from heart muscle.',
        functionText:
          'Collects deoxygenated blood from the left and right ventricular walls and returns it around the back into the coronary sinus.',
        innervation: 'Passive low-pressure venous drainage driven by heartbeat squeezing.',
        bloodSupply: 'Drains capillary beds fed by the coronary arteries.',
        explanation:
          'Notice how red arteries and blue veins travel side-by-side over the curved muscular surface before entering the coronary sinus behind the heart.',
      },
      {
        id: 'apex_ext',
        label: 'Apex (left ventricle)',
        view: 'secondary',
        x: 58,
        y: 84,
        location: 'Pointed lower-left tip resting slightly left of the breastbone.',
        summary: 'Muscular tip formed predominantly by the left ventricle.',
        functionText:
          'Initiates the twisting upward wringing contraction that empties blood efficiently into the great arteries.',
        innervation: 'Terminal Purkinje fibers activate the apex milliseconds before the upper wall.',
        bloodSupply: 'Distal LAD coronary artery.',
        explanation:
          'Clinicians feel the apical heartbeat (“point of maximal impulse”) against the left fifth intercostal space in the chest wall.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia', 'nhs-chest-pain'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'lungs',
    name: 'Lungs',
    latinName: 'Pulmones',
    system: 'respiratory',
    regionId: 'chest',
    summary:
      'Paired spongy thoracic organs exchanging inhaled oxygen for exhaled carbon dioxide across hundreds of millions of microscopic alveoli.',
    keyFacts: [
      'The anatomical right lung (viewer’s left) has 3 lobes: superior, middle, and inferior.',
      'The anatomical left lung (viewer’s right) has 2 lobes plus the concave cardiac notch accommodating the heart.',
      'Wrapped in a double-layered pleural membrane containing a thin film of lubricating fluid.',
    ],
    nerveSupply:
      'Pulmonary plexus carrying vagus (CN X) parasympathetic fibers (bronchoconstriction) and sympathetic fibers (bronchodilation); the phrenic nerve (C3–C5) drives the diaphragm.',
    bloodSupply:
      'Dual circulation: pulmonary arteries/veins handle gas exchange, while small bronchial arteries nourish the airways and lung tissue itself.',
    functions: [
      'Oxygenates venous blood returning from the heart',
      'Eliminates carbon dioxide to regulate blood pH (acid-base balance)',
      'Filters tiny micro-clots and airborne dust via mucociliary clearance',
      'Provides airflow powering vocal fold vibration and speech',
    ],
    pins: [
      {
        id: 'lung_trachea',
        label: 'Trachea (windpipe)',
        view: 'primary',
        x: 50,
        y: 17,
        location: 'Central upper airway descending straight from the neck into the chest.',
        summary: 'Cartilage-ringed conduit directing air into both lungs.',
        functionText:
          'Stays open against breathing pressure shifts thanks to ivory C-shaped hyaline cartilage rings while trapping dust in sticky mucus swept upward by cilia.',
        innervation: 'Vagus nerve (CN X) branches regulate smooth muscle tone and cough reflexes.',
        bloodSupply: 'Inferior thyroid and bronchial arteries.',
        explanation:
          'The trachea warms, humidifies, and conducts every inhaled breath straight down to the carina fork where airflow divides equally between right and left lungs.',
      },
      {
        id: 'lung_carina',
        label: 'Carina',
        view: 'primary',
        x: 50,
        y: 37,
        location: 'Lower midline keel where the trachea splits into left and right main bronchi.',
        summary: 'Internal dividing ridge richly packed with sensitive cough receptors.',
        functionText:
          'Directs airflow symmetrically into each lung and triggers an immediate forceful cough if any food or droplet touches it.',
        innervation: 'Dense vagal sensory afferent fibers making it the most cough-sensitive zone of the airway.',
        bloodSupply: 'Bronchial arterial branches.',
        explanation:
          'Located roughly behind the sternal angle of the chest, the carina marks the anatomical transition from the single upper windpipe to the paired lower airways.',
      },
      {
        id: 'lung_right_bronchus',
        label: 'Right main bronchus',
        view: 'primary',
        x: 46,
        y: 43,
        location: 'Right branch (viewer’s left) exiting the carina into the right lung hilum.',
        summary: 'Primary airway entering the three-lobed right lung.',
        functionText:
          'Channels inhaled air into the superior, middle, and inferior lobar bronchi of the right lung.',
        innervation: 'Pulmonary plexus autonomic fibers.',
        bloodSupply: 'Right bronchial artery.',
        explanation:
          'Anatomically, the right main bronchus is slightly wider, shorter, and more vertical than the left, which is why inhaled foreign objects lodge more frequently on the right side.',
      },
      {
        id: 'right_superior_lobe',
        label: 'Right superior lobe',
        view: 'primary',
        x: 34,
        y: 38,
        location: 'Upper dome (apex) of the right lung on the viewer’s left side.',
        summary: 'Top third of the right lung sitting above the horizontal fissure.',
        functionText:
          'Participates in oxygen uptake and CO2 removal while filling smoothly under the upper ribs during deep breaths.',
        innervation: 'Pulmonary plexus; outer visceral pleura lacks sharp pain fibers.',
        bloodSupply: 'Right superior lobar pulmonary artery and vein.',
        explanation:
          'Remember anatomical viewing convention: when facing a patient from the front, the patient’s right lung appears on the viewer’s left.',
      },
      {
        id: 'right_middle_lobe',
        label: 'Right middle lobe',
        view: 'primary',
        x: 34,
        y: 60,
        location: 'Anterior wedge of the right lung between the horizontal and oblique fissures.',
        summary: 'Distinct middle subdivision unique to the right lung.',
        functionText:
          'Contributes mid-thoracic ventilation and gas exchange right beneath the breast line.',
        innervation: 'Pulmonary autonomic plexus.',
        bloodSupply: 'Middle lobar branches of the right pulmonary vessels.',
        explanation:
          'Unlike the left lung—which trades a middle lobe for space accommodating the heart—the right lung maintains three separate lobes separated by pleural fissures.',
      },
      {
        id: 'right_inferior_lobe',
        label: 'Right inferior lobe',
        view: 'primary',
        x: 30,
        y: 79,
        location: 'Lower broad base of the right lung resting above the right diaphragm and liver.',
        summary: 'Largest lobe of the right lung handling substantial resting gas exchange.',
        functionText:
          'Receives robust gravity-assisted blood flow and ventilates strongly with diaphragmatic breathing.',
        innervation: 'Pulmonary plexus; lower parietal pleura supplied by phrenic and intercostal nerves.',
        bloodSupply: 'Right inferior lobar pulmonary artery and vein.',
        explanation:
          'Because the dome of the liver pushes upward underneath it, the right lung is slightly shorter yet broader than the left lung.',
      },
      {
        id: 'left_bronchial_tree',
        label: 'Left bronchial tree (cutaway)',
        view: 'primary',
        x: 68,
        y: 54,
        location: 'Exposed coronal interior of the left lung (viewer’s right).',
        summary: 'Branching hierarchy of primary, lobar, segmental bronchi, and bronchioles.',
        functionText:
          'Distributes incoming air cleanly across thousands of smaller airways down to microscopic alveolar sacs.',
        innervation: 'Vagus parasympathetic fibers constrict airways; beta-2 sympathetic signals relax them.',
        bloodSupply: 'Left bronchial arteries supply the airway walls themselves.',
        explanation:
          'As airways branch deeper (over 20 generations), stiff cartilage plates gradually fade into flexible smooth muscle walls regulating airflow resistance.',
      },
      {
        id: 'cardiac_notch',
        label: 'Cardiac notch (left lung)',
        view: 'primary',
        x: 56,
        y: 68,
        location: 'Curved inward indentation along the lower inner border of the left lung.',
        summary: 'Protective concave space sculpted around the left-leaning heart.',
        functionText:
          'Allows the heart’s left ventricle and pericardium to sit snugly between the two lungs without restricting lung expansion.',
        innervation: 'Adjacent mediastinal pleura innervated by the phrenic nerve.',
        bloodSupply: 'Pericardiacophrenic and bronchial vessels nearby.',
        explanation:
          'Because the heart tilts slightly leftward inside the chest cavity, the left lung has two lobes (superior and inferior) and a slightly smaller overall volume.',
      },
      {
        id: 'left_outer_lobes',
        label: 'Left lung parenchyma',
        view: 'primary',
        x: 77,
        y: 72,
        location: 'Spongy pink outer tissue rim visible around the cutaway left lung.',
        summary: 'Elastic air-filled respiratory tissue making up the left superior and inferior lobes.',
        functionText:
          'Recoils elastically during passive exhalation and expands freely when the diaphragm flattens and ribcage lifts.',
        innervation: 'Pulmonary plexus stretch receptors help prevent over-inflation.',
        bloodSupply: 'Left pulmonary capillary bed.',
        explanation:
          'Healthy lung tissue feels light, porous, and spongy—its millions of tiny air chambers allow the entire organ pair to weigh far less than the solid liver.',
      },
      {
        id: 'terminal_bronchiole',
        label: 'Terminal bronchiole',
        view: 'secondary',
        x: 35,
        y: 27,
        location: 'Narrow smooth-muscle airway tube feeding into each alveolar cluster.',
        summary: 'Final conducting branch lacking cartilage rings before gas exchange begins.',
        functionText:
          'Steers air evenly into microscopic alveolar ducts and adjusts diameter rapidly to match blood flow.',
        innervation: 'Autonomic smooth muscle responding to sympathetic and parasympathetic signals.',
        bloodSupply: 'Bronchial arterial micro-branches.',
        explanation:
          'This magnified microscopic cutaway transitions directly from the pink branching bronchiole tube into delicate clustered alveolar air sacs.',
      },
      {
        id: 'alveolar_sac_ext',
        label: 'Alveolar sac (exterior)',
        view: 'secondary',
        x: 69,
        y: 32,
        location: 'Grape-like rounded cluster attached to the upper-right bronchiole branch.',
        summary: 'Cluster of thin-walled hollow air pockets forming the lung’s surface area.',
        functionText:
          'Maximizes respiratory surface area (roughly the size of a tennis court across both lungs) for instantaneous passive gas diffusion.',
        innervation: 'Minimal direct nerve endings; stretch monitored by nearby airway receptors.',
        bloodSupply: 'Tightly embraced by pulmonary capillary loops.',
        explanation:
          'Internally coated with soapy pulmonary surfactant, alveoli resist collapsing completely at the end of every exhalation.',
      },
      {
        id: 'alveolar_chambers_cut',
        label: 'Alveolar air chambers',
        view: 'secondary',
        x: 60,
        y: 61,
        location: 'Open cross-section of the lower-right alveolar sac.',
        summary: 'Thin honeycomb air spaces where inhaled oxygen enters the blood.',
        functionText:
          'Oxygen dissolves across an ultra-thin membrane (~0.5 micrometers) into red blood cells while CO2 diffuses out to be exhaled.',
        innervation: 'Non-innervated single-cell epithelial barrier (Type I & Type II pneumocytes).',
        bloodSupply: 'Direct contact with adjacent red-blue capillary bed.',
        explanation:
          'Type I alveolar cells form the paper-thin diffusion wall, Type II cells secrete surfactant, and roaming alveolar macrophages engulf inhaled dust.',
      },
      {
        id: 'pulm_arteriole',
        label: 'Pulmonary arteriole (O2-poor)',
        view: 'secondary',
        x: 46,
        y: 30,
        location: 'Blue vessel descending alongside the bronchiole toward the capillary mesh.',
        summary: 'Delivers deoxygenated venous blood directly onto the alveolar surface.',
        functionText:
          'Carries carbon-dioxide-rich blood pumped from the heart’s right ventricle so it can drop off CO2 and bind fresh oxygen.',
        innervation: 'Local low-oxygen reflex constricts arterioles to redirect blood toward better-ventilated alveoli.',
        bloodSupply: 'Pulmonary circulation (low-pressure system).',
        explanation:
          'Notice the reversed color rule of the lungs: blue pulmonary arterioles bring blood in from the heart to get oxygenated, turning red as oxygen binds hemoglobin.',
      },
      {
        id: 'pulm_venule',
        label: 'Pulmonary venule (O2-rich)',
        view: 'secondary',
        x: 31,
        y: 38,
        location: 'Crimson vessel running along the opposite edge of the bronchiole.',
        summary: 'Carries freshly oxygenated bright red blood back toward the left atrium.',
        functionText:
          'Gathers oxygen-saturated blood leaving alveolar capillaries and feeds into larger pulmonary veins.',
        innervation: 'Passive low-pressure venous return.',
        bloodSupply: 'Pulmonary venous circuit.',
        explanation:
          'Within less than one second of transit across the alveolar meshwork, hemoglobin reaches near-full oxygen saturation before returning to the heart.',
      },
      {
        id: 'capillary_mesh',
        label: 'Capillary gas-exchange mesh',
        view: 'secondary',
        x: 31,
        y: 67,
        location: 'Dense red-blue net hugging the exterior of the lower-left alveolar cluster.',
        summary: 'Single-file microscopic blood vessel network enveloping every alveolus.',
        functionText:
          'Positions red blood cells immediately beside alveolar air to enable rapid passive diffusion of O2 in and CO2 out.',
        innervation: 'Driven by pressure gradients and ventilation-perfusion matching.',
        bloodSupply: 'Transition bridge between pulmonary arterioles and venules.',
        explanation:
          'Without this ultra-dense capillary lacework around every pocket, blood could never absorb enough oxygen fast enough during exercise.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'liver',
    name: 'Liver',
    latinName: 'Hepar',
    system: 'digestive',
    regionId: 'abdomen',
    summary:
      'Largest internal gland seated beneath the right diaphragm, performing metabolic processing, detoxification, plasma protein synthesis, and bile production.',
    keyFacts: [
      'Receives a unique dual blood supply: nutrient-rich portal vein + oxygen-rich hepatic artery.',
      'Produces bile stored in the gallbladder to emulsify dietary fats.',
      'Stores glycogen, iron, and fat-soluble vitamins (A, D, E, K, and B12).',
    ],
    nerveSupply: 'Hepatic plexus carrying vagus (CN X) parasympathetic and celiac sympathetic fibers.',
    bloodSupply:
      'Hepatic artery proper (oxygen-rich blood, ~25%) plus hepatic portal vein (nutrient-rich blood from gut, ~75%); drained via hepatic veins into the inferior vena cava.',
    functions: [
      'Synthesizes bile salts to aid intestinal fat digestion',
      'Filters blood and detoxifies medications and metabolic byproducts',
      'Produces clotting factors and plasma proteins including albumin',
      'Balances blood glucose by storing and releasing glycogen',
    ],
    pins: [
      {
        id: 'liver_ivc',
        label: 'Inferior vena cava',
        view: 'primary',
        x: 45,
        y: 17,
        location: 'Large blue venous trunk emerging at the top posterior groove of the liver.',
        summary: 'Main central vein returning filtered hepatic blood straight to the heart.',
        functionText:
          'Receives short hepatic veins draining every metabolic lobule inside the liver and transports venous blood upward into the right atrium.',
        innervation: 'Minimal intrinsic innervation; flow responds to chest breathing pressure.',
        bloodSupply: 'Collects combined outflow from hepatic artery and portal vein circuits.',
        explanation:
          'Because the liver sits directly below the diaphragm, its short hepatic veins anchor the upper edge of the gland snugly against the inferior vena cava.',
      },
      {
        id: 'liver_right_lobe',
        label: 'Right hepatic lobe',
        view: 'primary',
        x: 31,
        y: 44,
        location: 'Broad right upper quadrant lobe (viewer’s left) protected by the lower right ribcage.',
        summary: 'Larger dome-shaped lobe containing the majority of functional liver mass.',
        functionText:
          'Houses millions of hexagonal lobules performing bile synthesis, detoxification, glycogen regulation, and protein manufacturing.',
        innervation: 'Hepatic plexus; capsule stretch triggers dull right-upper-quadrant discomfort.',
        bloodSupply: 'Right branch of hepatic artery and right portal vein.',
        explanation:
          'Notice how smoothly contoured its upper surface is to fit tightly under the curved dome of the right diaphragm.',
      },
      {
        id: 'falciform_ligament',
        label: 'Falciform ligament',
        view: 'primary',
        x: 54,
        y: 39,
        location: 'Pale vertical fibrous fold dividing the anterior right and left lobes.',
        summary: 'Peritoneal fold suspending the front face of the liver to the abdominal wall.',
        functionText:
          'Stabilizes the liver beneath the diaphragm and marks the visible anterior boundary between anatomical right and left lobes.',
        innervation: 'Derived from parietal peritoneum along the inner abdominal wall.',
        bloodSupply: 'Contains tiny remnant vessels alongside the lower round ligament.',
        explanation:
          'Its lower thickened edge carries the round ligament (ligamentum teres), the fibrous remnant of the fetal umbilical vein.',
      },
      {
        id: 'liver_left_lobe',
        label: 'Left hepatic lobe',
        view: 'primary',
        x: 68,
        y: 38,
        location: 'Smaller wedge-shaped lobe tapering leftward across the midline above the stomach.',
        summary: 'Thinner anterior lobe performing identical metabolic and bile-producing roles.',
        functionText:
          'Shares full detoxifying, synthetic, and nutrient-processing responsibilities with the right lobe.',
        innervation: 'Hepatic autonomic plexus.',
        bloodSupply: 'Left branch of hepatic artery and left portal vein.',
        explanation:
          'Although visually smaller from the front, functional surgical segmentation divides the liver by blood vessel supply rather than just the falciform crease.',
      },
      {
        id: 'gallbladder_pin',
        label: 'Gallbladder',
        view: 'primary',
        x: 34,
        y: 73,
        location: 'Olive-green pear-shaped sac nestled under the anterior-inferior edge of the right lobe.',
        summary: 'Bile storage and concentration reservoir between meals.',
        functionText:
          'Concentrates liver-made bile by absorbing water and contracts smoothly after fatty meals to release bile into the small intestine.',
        innervation: 'Stimulated hormonally by CCK and vagal fibers; sympathetic fibers relax it.',
        bloodSupply: 'Cystic artery (usually branching from right hepatic artery).',
        explanation:
          'The gallbladder stores rather than manufactures bile—if surgically removed, bile drips steadily from the liver straight into the duodenum.',
      },
      {
        id: 'bile_ducts_pin',
        label: 'Cystic & common bile ducts',
        view: 'primary',
        x: 45,
        y: 68,
        location: 'Green branching duct system linking the liver and gallbladder down toward the duodenum.',
        summary: 'Transport tree channeling bile from liver lobules to the intestine.',
        functionText:
          'Drains bile continuously from right and left hepatic ducts into the gallbladder for storage or downward via the common bile duct during digestion.',
        innervation: 'Smooth muscle sphincters regulated by vagus nerve and gut hormones.',
        bloodSupply: 'Small peribiliary branches from hepatic and gastroduodenal arteries.',
        explanation:
          'The Y-junction where the green cystic duct from the gallbladder merges with the common hepatic duct creates the common bile duct descending beside the pancreas.',
      },
      {
        id: 'portal_vein_pin',
        label: 'Hepatic portal vein',
        view: 'primary',
        x: 51,
        y: 72,
        location: 'Wide purple-blue vein entering upward at the central lower hilum (porta hepatis).',
        summary: 'Nutrient highway carrying absorbed food and toxins straight from the gut.',
        functionText:
          'Delivers roughly 75% of total liver blood flow carrying amino acids, sugars, medications, and microbes absorbed from the stomach and intestines for first-pass processing.',
        innervation: 'Autonomic vascular fibers regulate portal pressure.',
        bloodSupply: 'Formed behind the pancreas by the superior mesenteric and splenic veins.',
        explanation:
          'Unlike ordinary veins going directly back to the heart, the portal vein routes intestinal blood through a second capillary bed inside the liver so nutrients are screened safely first.',
      },
      {
        id: 'hepatic_artery_pin',
        label: 'Hepatic artery proper',
        view: 'primary',
        x: 57,
        y: 68,
        location: 'Crimson artery entering beside the portal vein and bile duct at the porta hepatis.',
        summary: 'Oxygen-rich arterial branch nourishing active liver cells and bile ducts.',
        functionText:
          'Supplies roughly 25% of liver blood flow—yet about half of its oxygen—fueling intense metabolic reactions inside hepatocytes.',
        innervation: 'Sympathetic fibers from the celiac plexus.',
        bloodSupply: 'Branches off the celiac trunk arising from the abdominal aorta.',
        explanation:
          'Together, the portal vein, hepatic artery, and common bile duct form the classic “portal triad” entering the underside of the liver.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'kidneys',
    name: 'Kidneys',
    latinName: 'Renes',
    system: 'urinary',
    regionId: 'back',
    summary:
      'Paired bean-shaped retroperitoneal organs filtering blood plasma through roughly one million nephrons each to produce urine and balance fluids, electrolytes, and blood pressure.',
    keyFacts: [
      'Positioned behind the abdominal lining along the lower ribs; the left sits slightly higher than the right because of the liver.',
      'Receive about 20–25% of resting cardiac output directly from the abdominal aorta.',
      'Outer cortex filters blood; inner medullary pyramids concentrate urine into calyces and the renal pelvis.',
    ],
    nerveSupply: 'Renal plexus carrying autonomic sympathetic (T10–L1) and vagus parasympathetic fibers.',
    bloodSupply:
      'Paired renal arteries branching directly off the abdominal aorta; drained by renal veins into the inferior vena cava.',
    functions: [
      'Removes nitrogenous wastes (urea, creatinine) and excess medications',
      'Regulates body water volume, sodium, potassium, calcium, and pH',
      'Releases renin to help control systemic blood pressure',
      'Produces erythropoietin (EPO) stimulating red blood cell production and activates vitamin D',
    ],
    pins: [
      {
        id: 'kidney_capsule',
        label: 'Fibrous capsule',
        view: 'primary',
        x: 16,
        y: 45,
        location: 'Smooth glistening outer covering wrapping the left kidney silhouette.',
        summary: 'Tough thin connective tissue coat shielding delicate kidney parenchyma.',
        functionText:
          'Protects against minor trauma, resists swelling pressure, and anchors the kidney inside protective perirenal fat.',
        innervation: 'Capsular stretch receptors trigger deep flank ache during swelling.',
        bloodSupply: 'Tiny perforating capsular arterioles from renal and perirenal vessels.',
        explanation:
          'The translucent fibrous capsule peels away easily during dissection, keeping the bean-shaped outline firm beneath surrounding fat pads.',
      },
      {
        id: 'renal_cortex',
        label: 'Renal cortex',
        view: 'primary',
        x: 23,
        y: 27,
        location: 'Pale reddish-tan outer granular band beneath the capsule extending inward between pyramids.',
        summary: 'Outer filtering zone densely packed with microscopic glomeruli.',
        functionText:
          'Performs initial filtration of blood plasma and reabsorbs glucose, amino acids, water, and essential electrolytes.',
        innervation: 'Sympathetic fibers regulate glomerular blood flow and renin release.',
        bloodSupply: 'Interlobular arteries branching off arcuate vessels.',
        explanation:
          'Columns of cortical tissue dip inward between each triangular pyramid to route arteries and veins safely toward the surface.',
      },
      {
        id: 'renal_medulla',
        label: 'Renal medulla (pyramids)',
        view: 'primary',
        x: 31,
        y: 62,
        location: 'Cone-shaped striped dark reddish-brown triangles arranged radially inside the kidney.',
        summary: 'Parallel loop-of-Henle and collecting-duct zone that concentrates urine.',
        functionText:
          'Builds a salty concentration gradient allowing water to be reclaimed carefully so urine can range from very dilute to concentrated.',
        innervation: 'Autonomic control adjusts tubular sodium handling.',
        bloodSupply: 'Straight hairpin-shaped vasa recta capillary loops.',
        explanation:
          'The fine radial stripes visible inside each cone are bundled microscopic urine tubes converging toward a single pale tip (renal papilla).',
      },
      {
        id: 'renal_calyces',
        label: 'Minor & major calyces',
        view: 'primary',
        x: 36,
        y: 45,
        location: 'Pale yellow-ivory cup-shaped branches cradling the tip of each pyramid.',
        summary: 'Collecting funnels gathering newly formed urine before it reaches the pelvis.',
        functionText:
          'Catch continuous drops of urine exiting each pyramid tip and merge smoothly into 2–3 major calyces feeding the central pelvis.',
        innervation: 'Smooth muscle waves (peristalsis) propel urine gently inward.',
        bloodSupply: 'Renal sinus arterial branches.',
        explanation:
          'Notice how the pale branching cups nestle directly between crimson arterial and blue venous forks inside the hollow renal sinus.',
      },
      {
        id: 'renal_artery',
        label: 'Renal artery',
        view: 'primary',
        x: 43,
        y: 44,
        location: 'Crimson central artery entering the indented medial hilum.',
        summary: 'High-flow branch directly off the abdominal aorta delivering blood for filtration.',
        functionText:
          'Brings oxygenated waste-laden blood rapidly into segmental, interlobar, and arcuate branches supplying every nephron.',
        innervation: 'Sympathetic vasoconstrictor fibers fine-tune filtration pressure.',
        bloodSupply: 'Direct lateral branch of the abdominal aorta.',
        explanation:
          'Even though both kidneys account for under 1% of body weight, they accept nearly a quarter of the heart’s entire resting output to keep plasma clean.',
      },
      {
        id: 'renal_vein',
        label: 'Renal vein',
        view: 'primary',
        x: 43,
        y: 54,
        location: 'Blue wide vein exiting directly below and slightly in front of the renal artery.',
        summary: 'Returns freshly filtered blood from the kidney back into systemic circulation.',
        functionText:
          'Carries purified venous blood (minus urea and excess water) back into the inferior vena cava.',
        innervation: 'Minimal intrinsic innervation.',
        bloodSupply: 'Collects drainage from cortical and medullary capillary networks.',
        explanation:
          'Because the inferior vena cava sits slightly to the right of the aorta, the left renal vein is longer than the right to cross the midline safely.',
      },
      {
        id: 'renal_pelvis',
        label: 'Renal pelvis',
        view: 'primary',
        x: 64,
        y: 52,
        location: 'Broad funnel-shaped pale reservoir at the hilum of the right-side cutaway.',
        summary: 'Central collecting basin pooling urine from every major calyx.',
        functionText:
          'Gathers urine continuously and tapers downward into the muscular ureter without blocking backpressure.',
        innervation: 'Pacemaker smooth muscle cells initiate gentle peristaltic squeezing waves.',
        bloodSupply: 'Small arterial twigs entering along the renal hilum.',
        explanation:
          'This smooth cream-colored basin is the most frequent site where larger kidney stones can lodge and obstruct outward urine flow.',
      },
      {
        id: 'ureter_pin',
        label: 'Ureter',
        view: 'primary',
        x: 55,
        y: 79,
        location: 'Slender cream muscular tube descending downward from the bottom of the renal pelvis.',
        summary: 'Active muscular conduit transporting urine from kidney to bladder.',
        functionText:
          'Uses rhythmic involuntary peristaltic waves—not just gravity—to squeeze urine downward into the pelvic bladder.',
        innervation: 'Autonomic plexus; stretching or stone spasm causes sharp radiating flank pain.',
        bloodSupply: 'Segmental twigs from renal, gonadal, and iliac arteries.',
        explanation:
          'Running retroperitoneally down the back wall of the abdomen, each ureter enters the bladder base at an oblique angle acting as a natural one-way anti-reflux flap.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'stomach',
    name: 'Stomach',
    latinName: 'Gaster',
    system: 'digestive',
    regionId: 'abdomen',
    summary:
      'Expandable J-shaped muscular organ churning swallowed food with hydrochloric acid and enzymes before metering semi-liquid chyme into the duodenum.',
    keyFacts: [
      'Contains three smooth muscle layers (longitudinal, circular, oblique) for thorough mechanical mixing.',
      'Inner mucosal folds (rugae) flatten out smoothly as the stomach stretches to hold a meal.',
      'Protected from self-digestion by a thick bicarbonate-rich mucus lining.',
    ],
    nerveSupply: 'Vagus nerve (CN X) stimulates acid and motility; celiac sympathetic plexus slows emptying.',
    bloodSupply: 'Branches of the celiac trunk including left/right gastric and gastroepiploic arteries.',
    functions: [
      'Acts as a temporary expandable reservoir for meals',
      'Secretes hydrochloric acid (pH ~1.5–2) and pepsin for protein digestion',
      'Produces intrinsic factor essential for vitamin B12 absorption',
      'Meters regulated bursts of mixed chyme into the small intestine',
    ],
    pins: [
      {
        id: 'stomach_esophagus',
        label: 'Esophagus',
        view: 'primary',
        x: 48,
        y: 14,
        location: 'Vertical muscular tube descending from the chest into the top of the stomach.',
        summary: 'Peristaltic food conduit entering through the diaphragm.',
        functionText:
          'Moves chewed food and liquids smoothly downward and prevents acid reflux via the lower esophageal sphincter.',
        innervation: 'Vagus nerve (CN X) and enteric myenteric plexus.',
        bloodSupply: 'Left gastric and inferior phrenic arterial branches.',
        explanation:
          'Passing through the diaphragmatic hiatus, the esophagus transitions sharply from pale protective squamous lining to acid-tolerant gastric mucosa.',
      },
      {
        id: 'stomach_cardia',
        label: 'Cardia',
        view: 'primary',
        x: 54,
        y: 25,
        location: 'Narrow junction zone right beneath where the esophagus enters.',
        summary: 'Entry collar named for its proximity to the overlying heart.',
        functionText:
          'Houses mucus-producing glands shielding the delicate lower esophageal junction from harsh stomach acid.',
        innervation: 'Vagal branches controlling lower sphincter relaxation during swallowing.',
        bloodSupply: 'Left gastric artery.',
        explanation:
          'Even though it sits below the ribcage, irritation or acid reflux at this upper inlet can feel like burning sensation behind the breastbone.',
      },
      {
        id: 'stomach_fundus',
        label: 'Fundus',
        view: 'primary',
        x: 70,
        y: 23,
        location: 'Rounded upper dome bulging upward and leftward under the left diaphragm.',
        summary: 'Expandable top storage dome that accommodates swallowed air and food.',
        functionText:
          'Relaxes reflexively during eating to expand stomach capacity without sharply raising internal pressure.',
        innervation: 'Vagus nerve mediates receptive relaxation.',
        bloodSupply: 'Short gastric arteries branching from the splenic artery.',
        explanation:
          'Because air rises to the highest pocket, the fundus typically appears as a dark rounded gas bubble on upright chest X-rays.',
      },
      {
        id: 'stomach_muscle',
        label: 'Muscular wall (3 layers)',
        view: 'primary',
        x: 70,
        y: 32,
        location: 'Exposed layered cut edge arching above the open inner cavity.',
        summary: 'Longitudinal, circular, and inner oblique smooth muscle coats.',
        functionText:
          'Contracts in multi-directional waves to knead, shred, and blend swallowed meals into smooth liquid chyme.',
        innervation: 'Enteric nervous system coordinated by vagal parasympathetic cues.',
        bloodSupply: 'Rich submucosal arterial plexus derived from the celiac trunk.',
        explanation:
          'Unlike most digestive tubes that have only two muscle layers, the stomach adds a third inner oblique sheet dedicated to vigorous churning.',
      },
      {
        id: 'stomach_rugae',
        label: 'Body & mucosal rugae',
        view: 'primary',
        x: 58,
        y: 54,
        location: 'Large central interior cavity covered in glistening wavy ridges.',
        summary: 'Acid-secreting central chamber lined with expandable mucosal folds.',
        functionText:
          'Contains millions of microscopic gastric pits releasing hydrochloric acid, pepsinogen, intrinsic factor, and protective bicarbonate mucus.',
        innervation: 'Enteric plexus and vagus nerve stimulate parietal and chief cell secretion.',
        bloodSupply: 'Gastric and gastroepiploic arterial arcades.',
        explanation:
          'When empty, the stomach lining puckers into thick wavy folds called rugae; after a meal, they flatten outward smoothly so volume can expand more than tenfold.',
      },
      {
        id: 'greater_curvature',
        label: 'Greater curvature',
        view: 'primary',
        x: 58,
        y: 80,
        location: 'Long convex sweeping lower-left outer border.',
        summary: 'Outer curved margin anchoring the fatty greater omentum apron.',
        functionText:
          'Provides generous stretch capacity and carries major blood vessel arcades along the lower stomach border.',
        innervation: 'Vagal and celiac sympathetic fibers travel alongside the vessels.',
        bloodSupply: 'Right and left gastroepiploic arteries.',
        explanation:
          'Its sweeping curve balances the shorter concave lesser curvature tucked opposite on the right side toward the liver.',
      },
      {
        id: 'pyloric_antrum',
        label: 'Pyloric antrum',
        view: 'primary',
        x: 40,
        y: 66,
        location: 'Funneling lower-right grinding chamber leading to the exit valve.',
        summary: 'Thickly muscular distal mixing zone crushing solid particles down.',
        functionText:
          'Pulses waves against the narrowed outlet to grind food below ~2 mm and secretes gastrin hormone regulating acid production.',
        innervation: 'Enteric nervous system drives high-pressure antral grinding contractions.',
        bloodSupply: 'Right gastric and right gastroepiploic arteries.',
        explanation:
          'By repeatedly sloshing food particles backward until liquefied, the antrum guarantees smooth enzymatic digestion downstream.',
      },
      {
        id: 'pyloric_sphincter',
        label: 'Pyloric sphincter',
        view: 'primary',
        x: 31,
        y: 63,
        location: 'Narrow thickened muscular ring pinching between the stomach and duodenum.',
        summary: 'Precision exit gate metering stomach emptying.',
        functionText:
          'Releases small calibrated squirts of acidic chyme into the duodenum while preventing bile from washing back into the stomach.',
        innervation: 'Controlled by duodenal chemical feedback, CCK/secretin hormones, and vagus nerve.',
        bloodSupply: 'Right gastric and gastroduodenal arteries.',
        explanation:
          'You can feel its firm smooth muscle thickness clearly in the cutaway cross-section guarding the doorway into the small intestine.',
      },
      {
        id: 'stomach_duodenum',
        label: 'Duodenum (initial curve)',
        view: 'primary',
        x: 24,
        y: 77,
        location: 'Curved pale-pink first segment of the small intestine exiting at lower left.',
        summary: 'Neutralizing reception zone immediately beyond the pyloric valve.',
        functionText:
          'Receives acidic chyme and mixes it immediately with alkaline bicarbonate, pancreatic enzymes, and liver bile.',
        innervation: 'Autonomic enteric reflexes slow stomach emptying when duodenum is full or acidic.',
        bloodSupply: 'Gastroduodenal and pancreaticoduodenal arteries.',
        explanation:
          'This short C-shaped segment also wraps snugly around the head of the pancreas where both digestive ducts discharge.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'small_intestine',
    name: 'Small Intestine',
    latinName: 'Intestinum tenue',
    system: 'digestive',
    regionId: 'abdomen',
    summary:
      'Coiled ~6-meter digestive tract divided into duodenum, jejunum, and ileum where nearly all chemical digestion and nutrient absorption occur.',
    keyFacts: [
      'Three subdivisions in order: duodenum (C-loop), jejunum (middle coils), and ileum (final coils).',
      'Circular folds (plicae circulares), finger-like villi, and microscopic microvilli multiply absorptive surface area enormously.',
      'Suspended inside the abdomen by the fan-shaped mesentery carrying blood vessels, nerves, and lymphatics.',
    ],
    nerveSupply:
      'Intrinsic enteric nervous system modulated by vagus nerve (CN X, rest-and-digest) and superior mesenteric sympathetic fibers.',
    bloodSupply:
      'Celiac trunk (proximal duodenum) and superior mesenteric artery (remaining duodenum, jejunum, ileum); venous return flows directly into the hepatic portal vein.',
    functions: [
      'Completes chemical breakdown of carbohydrates, proteins, and fats',
      'Absorbs over 90% of dietary nutrients, vitamins, and minerals',
      'Reabsorbs the majority of water secreted during digestion',
      'Houses immune Peyer patches defending against gut pathogens',
    ],
    pins: [
      {
        id: 'si_duodenum',
        label: 'Duodenum',
        view: 'primary',
        x: 43,
        y: 20,
        location: 'Short pale-coral C-shaped curve at the very top of the small intestine.',
        summary: 'First ~25 cm mixing segment directly beyond the stomach.',
        functionText:
          'Neutralizes stomach acid with bicarbonate mucus and blends chyme with incoming liver bile and pancreatic digestive enzymes.',
        innervation: 'Enteric reflexes regulated by vagal and splanchnic fibers.',
        bloodSupply: 'Superior and inferior pancreaticoduodenal arteries.',
        explanation:
          'Mostly tucked behind the abdominal peritoneum, the duodenum receives the highest acidity and initiates rapid fat, sugar, and peptide digestion.',
      },
      {
        id: 'si_jejunum',
        label: 'Jejunum',
        view: 'primary',
        x: 37,
        y: 43,
        location: 'Thicker richly vascularized reddish-pink coils across the upper-middle region.',
        summary: 'Primary nutrient absorption powerhouse of the middle small intestine.',
        functionText:
          'Absorbs most sugars, amino acids, water-soluble vitamins, and digested fatty acids rapidly across tall lush villi.',
        innervation: 'Enteric nervous system coordinated by vagus nerve.',
        bloodSupply: 'Long straight arterial arcades branching from the superior mesenteric artery.',
        explanation:
          'Compared to the paler ileum below, the jejunum carries heavier blood flow and thicker muscular walls giving it a deeper rosy-red color.',
      },
      {
        id: 'si_plicae',
        label: 'Circular folds (plicae circulares)',
        view: 'primary',
        x: 60,
        y: 45,
        location: 'Exposed inner lumen cutaway inside the right-middle jejunal coil.',
        summary: 'Permanent crescent-shaped ridges lining the inside of the intestinal wall.',
        functionText:
          'Slow chyme gently into a spiraling motion while tripling mucosal surface area so nutrients spend ample time contacting absorptive villi.',
        innervation: 'Submucosal (Meissner) plexus regulates local mucus and absorptive secretion.',
        bloodSupply: 'Dense submucosal capillary and lacteal lymphatic network.',
        explanation:
          'Unlike stomach rugae that flatten out when stretched, these deep ribbed folds remain permanently raised to maximize digestive contact.',
      },
      {
        id: 'si_mesentery',
        label: 'Mesentery & mesenteric vessels',
        view: 'primary',
        x: 55,
        y: 32,
        location: 'Yellow-cream fan-like sheet supporting red arteries and blue veins behind the coils.',
        summary: 'Protective tissue anchor routing blood, nerves, and lymphatics to every coil.',
        functionText:
          'Prevents intestinal loops from tangling during movement while transporting absorbed fats (via lacteals) and nutrients straight toward the liver.',
        innervation: 'Superior mesenteric autonomic plexus travels along arterial branches.',
        bloodSupply: 'Superior mesenteric artery and vein.',
        explanation:
          'Every glowing crimson and blue twig visible in the pale fat pad branches repeatedly so no single coil ever loses nutrient-carrying perfusion.',
      },
      {
        id: 'si_ileum',
        label: 'Ileum',
        view: 'primary',
        x: 64,
        y: 72,
        location: 'Narrower paler peach-pink tightly packed coils in the lower right region.',
        summary: 'Final ~3-meter segment specializing in vitamin B12 and bile salt recovery.',
        functionText:
          'Absorbs remaining nutrients, explicitly reclaims vitamin B12 and recycled bile salts, and monitors gut microbes via immune Peyer patches.',
        innervation: 'Enteric nervous system driving slow sweeping peristaltic waves.',
        bloodSupply: 'Ileal branches of the superior mesenteric artery forming short dense arcades.',
        explanation:
          'With thinner walls and less dramatic circular folds than the jejunum, the ileum gradually transitions from digestion to immune surveillance and water recovery.',
      },
      {
        id: 'si_ileocecal',
        label: 'Ileocecal junction',
        view: 'primary',
        x: 34,
        y: 72,
        location: 'Entry gate at lower left where the pale terminal ileum meets the pouch-like cecum.',
        summary: 'Muscular one-way valve regulating flow into the large intestine.',
        functionText:
          'Opens intermittently to pass remaining unabsorbed chyme into the cecum while blocking bacteria-rich colonic contents from backing up.',
        innervation: 'Gastroileal reflex opens the valve after meals to make room ahead.',
        bloodSupply: 'Ileocolic artery (branch of superior mesenteric artery).',
        explanation:
          'Shown clearly connecting into the start of the large intestine (with the small appendix below it), this junction marks the exact end of the small bowel.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'large_intestine',
    name: 'Large Intestine',
    latinName: 'Intestinum crassum',
    system: 'digestive',
    regionId: 'abdomen',
    summary:
      'Shorter, wider ~1.5-meter muscular frame surrounding the small intestine that reclaims water and electrolytes, hosts beneficial gut microbes, and forms stool.',
    keyFacts: [
      'Subdivisions in sequence: cecum (with appendix), ascending, transverse, descending, and sigmoid colon, plus rectum.',
      'Easily recognized by segmented pouches (haustra) and longitudinal muscle ribbons (taeniae coli).',
      'Trillions of resident bacteria ferment indigestible fiber and synthesize vitamin K and selected B vitamins.',
    ],
    nerveSupply:
      'Vagus nerve (CN X) supplies cecum through mid-transverse colon; pelvic splanchnic nerves supply descending colon through rectum.',
    bloodSupply:
      'Superior mesenteric artery (cecum to mid-transverse) and inferior mesenteric artery (distal colon to upper rectum).',
    functions: [
      'Reabsorbs water and electrolytes to solidify stool',
      'Ferments dietary fiber producing short-chain fatty acids fueling colon cells',
      'Synthesizes vitamin K via resident gut microbiome',
      'Stores and coordinates voluntary elimination via the rectum',
    ],
    pins: [
      {
        id: 'li_cecum',
        label: 'Cecum',
        view: 'primary',
        x: 24,
        y: 64,
        location: 'Rounded blind pouch in the lower right abdomen (viewer’s left).',
        summary: 'Starting chamber of the large intestine receiving fluid chyme from the ileum.',
        functionText:
          'Accepts unabsorbed residue across the ileocecal valve and begins bacterial fermentation and water extraction.',
        innervation: 'Enteric nervous system plus vagal parasympathetic input.',
        bloodSupply: 'Ileocolic artery.',
        explanation:
          'Sitting lowest on the right side of the abdomen, the cecum expands into the wide starting pocket before rising upward as the ascending colon.',
      },
      {
        id: 'li_appendix',
        label: 'Appendix',
        view: 'primary',
        x: 29,
        y: 74,
        location: 'Slender finger-like pouch hanging downward from the medial base of the cecum.',
        summary: 'Small lymphoid-rich tubular projection serving as a microbial safe harbor.',
        functionText:
          'Contains dense immune tissue and may preserve beneficial gut bacteria capable of repopulating the colon after diarrheal illness.',
        innervation: 'Visceral T10 fibers (early appendicitis ache often starts near the navel before shifting right).',
        bloodSupply: 'Appendicular artery (end branch of the ileocolic artery).',
        explanation:
          'Although compact, its narrow opening means blockage can trap mucus and bacteria, leading to acute appendicitis requiring prompt medical evaluation.',
      },
      {
        id: 'li_ascending',
        label: 'Ascending colon',
        view: 'primary',
        x: 22,
        y: 39,
        location: 'Vertical right-side column rising upward toward the underside of the liver.',
        summary: 'First upright colon segment extracting water from liquid residue.',
        functionText:
          'Moves contents upward against gravity through slow segmented contractions while pulling water and salt back into the bloodstream.',
        innervation: 'Vagus nerve (CN X) and superior mesenteric sympathetic fibers.',
        bloodSupply: 'Right colic and ileocolic arteries.',
        explanation:
          'As it reaches the lower edge of the liver, the ascending colon turns sharply leftward at the hepatic flexure to become the transverse colon.',
      },
      {
        id: 'li_haustra',
        label: 'Haustra & taenia coli',
        view: 'primary',
        x: 39,
        y: 17,
        location: 'Scalloped segmented pouches and pale flat ribbon running visibly along the outer wall.',
        summary: 'Distinctive muscular bands creating the colon’s puckered appearance.',
        functionText:
          'Slight tonic shortening of the three pale taeniae coli bands gathers the wall into individual haustral pouches that churn slowly for maximum water recovery.',
        innervation: 'Myenteric nerve plexus coordinates rhythmic pouch-to-pouch mixing.',
        bloodSupply: 'Marginal artery of Drummond supplying vasa recta to each pouch.',
        explanation:
          'This clear external ribbon-and-pouch geometry makes it effortless to distinguish large intestine from the smooth unsegmented small intestine.',
      },
      {
        id: 'li_transverse',
        label: 'Transverse colon',
        view: 'primary',
        x: 54,
        y: 20,
        location: 'Wide horizontal bridge draping across the upper abdomen beneath the stomach.',
        summary: 'Longest movable arch of the large intestine linking right to left flexures.',
        functionText:
          'Continues electrolyte/water absorption and slow microbial fermentation as contents travel leftward beneath the spleen.',
        innervation: 'Transition zone from vagus nerve (proximal) to pelvic splanchnic nerves (distal).',
        bloodSupply: 'Middle colic artery (SMA) anastomosing with left colic artery (IMA).',
        explanation:
          'Supported by a flexible peritoneal fold, the transverse colon curves upward to a high sharp bend beside the spleen (splenic flexure).',
      },
      {
        id: 'li_descending',
        label: 'Descending colon',
        view: 'primary',
        x: 78,
        y: 41,
        location: 'Straight downward segment along the left abdominal flank (viewer’s right).',
        summary: 'Storage-and-compaction column moving increasingly solid stool downward.',
        functionText:
          'Completes primary dehydration of fecal matter and conducts sweeping mass movements toward the pelvic sigmoid loop.',
        innervation: 'Pelvic splanchnic parasympathetic fibers (S2–S4) and lumbar sympathetic nerves.',
        bloodSupply: 'Left colic artery (inferior mesenteric artery).',
        explanation:
          'By the time material descends past this left-sided vertical wall, most dietary water has already been reclaimed back into circulation.',
      },
      {
        id: 'li_sigmoid',
        label: 'Sigmoid colon',
        view: 'primary',
        x: 62,
        y: 70,
        location: 'Distinct S-shaped curving segment in the lower left pelvis.',
        summary: 'Flexible muscular holding curve guiding stool into the midline rectum.',
        functionText:
          'Holds formed stool cleanly off the pelvic floor and contracts forcefully during scheduled mass movements.',
        innervation: 'Pelvic splanchnic and inferior hypogastric autonomic plexus.',
        bloodSupply: 'Sigmoid branches of the inferior mesenteric artery.',
        explanation:
          'Named for the Greek letter sigma (“S”), its thick muscular wall manages the highest resting pressure inside the large intestine.',
      },
      {
        id: 'li_rectum',
        label: 'Rectum',
        view: 'primary',
        x: 49,
        y: 84,
        location: 'Straight vertical terminal segment centered inside the pelvis.',
        summary: 'Smooth expandable reservoir governing awareness and bowel control.',
        functionText:
          'Senses gentle filling via stretch receptors, distinguishing gas from solid content, and coordinates controlled elimination with the anal sphincters.',
        innervation: 'Pelvic splanchnic nerves; voluntary external sphincter driven by pudendal nerve (S2–S4).',
        bloodSupply: 'Superior, middle, and inferior rectal arteries.',
        explanation:
          'Notice how the pale taeniae coli ribbon disappears smoothly here, giving the rectum a continuous strong outer muscle coat ideal for controlled emptying.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'pancreas',
    name: 'Pancreas',
    latinName: 'Pancreas',
    system: 'endocrine',
    regionId: 'abdomen',
    summary:
      'Dual-function lobulated gland tucked behind the stomach combining exocrine digestive enzyme production with endocrine blood-glucose hormone regulation.',
    keyFacts: [
      'Exocrine acinar cells release digestive enzymes and bicarbonate into the duodenum through the main pancreatic duct.',
      'Microscopic endocrine clusters (Islets of Langerhans) release insulin and glucagon directly into the bloodstream.',
      'Divided anatomically into head, neck, body, and tail stretching horizontally toward the spleen.',
    ],
    nerveSupply: 'Vagus nerve (CN X) stimulates enzyme/insulin release; celiac sympathetic plexus inhibits secretion.',
    bloodSupply:
      'Pancreaticoduodenal arcades (head) and multiple branches of the splenic artery (body and tail).',
    functions: [
      'Regulates blood glucose via insulin (lowers) and glucagon (raises)',
      'Neutralizes acidic stomach chyme with bicarbonate-rich pancreatic juice',
      'Releases amylase, lipase, and proteases digesting carbs, fats, and proteins',
    ],
    pins: [
      {
        id: 'panc_gallbladder',
        label: 'Gallbladder',
        view: 'primary',
        x: 21,
        y: 22,
        location: 'Green pear-shaped sac above the upper curvature of the duodenum.',
        summary: 'Adjacent bile reservoir sharing a common exit pathway with the pancreas.',
        functionText:
          'Concentrates and releases stored bile down the cystic and common bile ducts to join pancreatic enzymes entering the small intestine.',
        innervation: 'Vagus nerve and hormonal CCK stimulation.',
        bloodSupply: 'Cystic artery.',
        explanation:
          'Included in this cutaway to illustrate why gallstones dropping down the bile duct can briefly block the shared pancreatic outlet.',
      },
      {
        id: 'panc_cbd',
        label: 'Common bile duct',
        view: 'primary',
        x: 33,
        y: 34,
        location: 'Green vertical duct passing downward toward and behind the pancreatic head.',
        summary: 'Shared biliary conduit converging smoothly with the main pancreatic duct.',
        functionText:
          'Transports bile from the liver and gallbladder straight down to the hepatopancreatic ampulla inside the duodenum.',
        innervation: 'Smooth muscle controlled by CCK and vagal fibers.',
        bloodSupply: 'Gastroduodenal and hepatic arterial branches.',
        explanation:
          'Notice its intimate path piercing through the posterior substance of the pancreatic head before merging with the pale pancreatic duct.',
      },
      {
        id: 'panc_duodenum',
        label: 'Duodenum (C-loop cutaway)',
        view: 'primary',
        x: 19,
        y: 68,
        location: 'Pink C-shaped cutaway cradling the rounded left side of the pancreas.',
        summary: 'Initial small intestinal loop receiving both bile and pancreatic juice.',
        functionText:
          'Mixes incoming acidic chyme with neutralizing bicarbonate and digestive enzymes immediately past the stomach.',
        innervation: 'Enteric nervous system releasing secretin and CCK hormones.',
        bloodSupply: 'Pancreaticoduodenal arterial arcades.',
        explanation:
          'The ridged circular inner lining visible inside the cutaway protects the bowel wall while maximizing enzymatic contact.',
      },
      {
        id: 'panc_head',
        label: 'Pancreatic head',
        view: 'primary',
        x: 35,
        y: 58,
        location: 'Broad rounded yellowish-peach lobe nestled snugly inside the duodenal curve.',
        summary: 'Widest right-side portion anchored directly beside the common bile duct.',
        functionText:
          'Dense with exocrine lobules producing digestive enzymes and channels uniting both bile and pancreatic ducts.',
        innervation: 'Celiac and vagal autonomic fibers.',
        bloodSupply: 'Superior and inferior pancreaticoduodenal arteries.',
        explanation:
          'The soft lobular surface texture comes from millions of tiny grape-like acinar gland clusters wrapped in thin connective capsules.',
      },
      {
        id: 'panc_ampulla',
        label: 'Hepatopancreatic ampulla',
        view: 'primary',
        x: 24,
        y: 58,
        location: 'Narrow meeting point opening directly inside the inner duodenal cutaway wall.',
        summary: 'Shared terminal gateway discharging bile and pancreatic juice together.',
        functionText:
          'Guarded by the circular sphincter of Oddi to open smoothly after meals and prevent intestinal fluid from backing up into the ducts.',
        innervation: 'Relaxed hormonally by CCK and vagal stimulation during digestion.',
        bloodSupply: 'Pancreaticoduodenal branches.',
        explanation:
          'Here the green common bile duct and white main pancreatic duct join cleanly into a single regulated spout opening into the duodenal lumen.',
      },
      {
        id: 'panc_duct',
        label: 'Main pancreatic duct',
        view: 'primary',
        x: 52,
        y: 46,
        location: 'Pale translucent central branching canal exposed longitudinally along the pancreas.',
        summary: 'Collecting highway draining enzyme-rich pancreatic juice from tail to head.',
        functionText:
          'Gathers secretions from fine side tributaries along the entire gland and delivers them to the duodenum.',
        innervation: 'Secretory flow responds to vagus nerve and gut hormone secretin.',
        bloodSupply: 'Adjacent pancreatic parenchymal arterial twigs.',
        explanation:
          'This central cutaway exposes its classic herringbone side-duct pattern channeling bicarbonate and inactive enzyme precursors safely.',
      },
      {
        id: 'panc_body',
        label: 'Pancreatic body',
        view: 'primary',
        x: 55,
        y: 35,
        location: 'Long horizontal central span stretching across the midline behind the stomach.',
        summary: 'Central mixed exocrine-endocrine segment crossing over the abdominal aorta.',
        functionText:
          'Combines digestive enzyme synthesis with scattered hormone-secreting Islets of Langerhans balancing blood glucose.',
        innervation: 'Celiac plexus and vagus nerve.',
        bloodSupply: 'Numerous short branches descending from the splenic artery.',
        explanation:
          'Because it sits deeply retroperitoneal against the spine, deep mid-abdominal pain radiating straight to the back is a classic clue for pancreatic irritation.',
      },
      {
        id: 'panc_tail',
        label: 'Pancreatic tail',
        view: 'primary',
        x: 82,
        y: 35,
        location: 'Narrow tapered tip extending upward and leftward toward the spleen.',
        summary: 'Distal segment richest in insulin-producing islet clusters.',
        functionText:
          'Contains the highest concentration of endocrine Islets of Langerhans releasing insulin and glucagon straight into tiny capillaries.',
        innervation: 'Autonomic fibers travelling with splenic vessels.',
        bloodSupply: 'Splenic artery terminal twigs.',
        explanation:
          'Unlike the retroperitoneal head and body, the tip of the tail reaches inside a short peritoneal ligament right up to the splenic hilum.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'spleen',
    name: 'Spleen',
    latinName: 'Splen / Lien',
    system: 'lymphatic',
    regionId: 'abdomen',
    summary:
      'Soft fist-sized purple-red immune and blood-filtering organ tucked safely under the left lower rib cage beside the stomach.',
    keyFacts: [
      'Largest single lymphoid organ in the human body.',
      'Contains two distinct microscopic zones: red pulp (blood filtering) and white pulp (immune defense).',
      'Highly vascular and fragile — protected by the 9th through 11th left ribs.',
    ],
    nerveSupply: 'Celiac plexus sympathetic fibers travelling along the splenic artery.',
    bloodSupply: 'Tortuous splenic artery branching off the celiac trunk; drained by the splenic vein into the hepatic portal vein.',
    functions: [
      'Filters worn-out red blood cells and recycles iron to the liver',
      'Mounts rapid immune antibody responses to blood-borne bacteria',
      'Stores reserve platelets and monocytes for emergency release',
    ],
    pins: [
      {
        id: 'spleen_capsule',
        label: 'Fibrous capsule',
        view: 'primary',
        x: 25,
        y: 42,
        location: 'Smooth glossy purplish-maroon outer coat covering the convex spleen surface.',
        summary: 'Thin elastic connective-tissue covering enclosing soft splenic pulp.',
        functionText:
          'Supports the delicate vascular interior while allowing slight expansion during blood storage.',
        innervation: 'Capsular stretch signals dull left-upper-quadrant fullness if enlarged.',
        bloodSupply: 'Perfused from underlying trabecular branches.',
        explanation:
          'Because the capsule is relatively thin compared to the firm sponge inside, blunt left lower rib trauma can injure or rupture the spleen.',
      },
      {
        id: 'spleen_trabeculae',
        label: 'Trabeculae (septa)',
        view: 'primary',
        x: 37,
        y: 34,
        location: 'Pale ivory branching walls dipping inward inside the cutaway wedge.',
        summary: 'Internal fibrous scaffolding supporting vessels and lobules.',
        functionText:
          'Divide the soft interior into structural compartments while carrying small splenic arteries, veins, and nerves deeper into the tissue.',
        innervation: 'Sympathetic fibers line smooth muscle twigs inside trabeculae.',
        bloodSupply: 'Encase branching trabecular arteries and veins.',
        explanation:
          'Without these branching pale collagen strands, the blood-soaked splenic tissue would lack mechanical shape and vessel routing.',
      },
      {
        id: 'spleen_white_pulp',
        label: 'White pulp (immune nodules)',
        view: 'primary',
        x: 46,
        y: 32,
        location: 'Scattered tiny pale ivory-white circular specks dotted across the crimson cutaway.',
        summary: 'Lymphoid immune hubs inspecting blood for foreign antigens.',
        functionText:
          'Packs B-lymphocytes, T-lymphocytes, and antigen-presenting cells around central arterioles to fight blood-borne encapsulated bacteria.',
        innervation: 'Sympathetic fibers subtly influence immune cell mobilization.',
        bloodSupply: 'Central arterioles wrapping straight through each lymphoid cuff.',
        explanation:
          'Accounting for roughly a quarter of splenic volume, these pale nodules act like specialized lymph nodes dedicated strictly to blood rather than lymph.',
      },
      {
        id: 'spleen_red_pulp',
        label: 'Red pulp (blood filter)',
        view: 'primary',
        x: 43,
        y: 54,
        location: 'Deep crimson porous sponge tissue filling most of the interior wedge.',
        summary: 'Vascular meshwork inspecting and recycling aged red blood cells.',
        functionText:
          'Forces red blood cells through narrow slit-like sinusoids so rigid aged cells are captured by macrophages while iron is recycled.',
        innervation: 'Minor smooth muscle tone responds to sympathetic surge.',
        bloodSupply: 'Open sinusoidal cords fed directly by splenic arterioles.',
        explanation:
          'Making up around 75% of the spleen, the deep red color reflects its high volume of moving blood cells plus stored reserve platelets.',
      },
      {
        id: 'spleen_hilum',
        label: 'Splenic hilum',
        view: 'primary',
        x: 56,
        y: 63,
        location: 'Indented medial groove where major blood vessels enter and exit.',
        summary: 'Protected gateway connecting the spleen to the abdominal circulation.',
        functionText:
          'Routes incoming splenic artery branches, outgoing splenic veins, lymphatics, and sympathetic nerves while touching the pancreatic tail.',
        innervation: 'Entry point for celiac sympathetic nerve fibers.',
        bloodSupply: 'Primary junction of splenic artery and vein.',
        explanation:
          'Positioned securely on the inner side facing the stomach, the hilum keeps the main vascular pedicle shielded from outer rib impacts.',
      },
      {
        id: 'spleen_artery',
        label: 'Splenic artery',
        view: 'primary',
        x: 72,
        y: 61,
        location: 'Wavy bright crimson artery approaching the indented hilum.',
        summary: 'Characteristically coiled artery delivering high-flow arterial blood.',
        functionText:
          'Supplies rich blood volume to the spleen for continuous immune surveillance and filtration, with minor branches feeding the pancreas and stomach.',
        innervation: 'Celiac sympathetic plexus.',
        bloodSupply: 'Largest branch of the celiac trunk off the abdominal aorta.',
        explanation:
          'Its winding corkscrew shape allows length flexibility as the spleen expands, contracts, or moves softly with each breath.',
      },
      {
        id: 'spleen_vein',
        label: 'Splenic vein',
        view: 'primary',
        x: 63,
        y: 67,
        location: 'Deep blue vein exiting below and entwining beside the splenic artery.',
        summary: 'Returns filtered blood and recycled hemoglobin byproducts straight toward the liver.',
        functionText:
          'Unites behind the pancreatic neck with the superior mesenteric vein to form the hepatic portal vein.',
        innervation: 'Passive low-pressure portal venous drainage.',
        bloodSupply: 'Drains red pulp venous sinusoids.',
        explanation:
          'Because iron and bilirubin from broken-down red blood cells exit via this vein, the liver immediately converts them into useful bile pigments.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'bladder',
    name: 'Urinary Bladder',
    latinName: 'Vesica urinaria',
    system: 'urinary',
    regionId: 'pelvis_right',
    summary:
      'Hollow muscular pelvic reservoir that stretches smoothly under low pressure to store urine produced by the kidneys before voluntarily controlled emptying.',
    keyFacts: [
      'Lined internally by stretchy transitional epithelium (urothelium) shielding tissue from urine acidity.',
      'Smooth muscle wall (detrusor) relaxes during filling and contracts firmly during urination.',
      'Smooth triangular trigone floor anchors both ureteral openings and the urethral outlet.',
    ],
    nerveSupply:
      'Pelvic splanchnic parasympathetic nerves (trigger voiding), hypogastric sympathetic nerves (aid storage), and pudendal somatic nerve (voluntary external sphincter control).',
    bloodSupply: 'Superior and inferior vesical arteries branching from the internal iliac arteries.',
    functions: [
      'Low-pressure storage of urine (typically 300–500 mL comfortable capacity)',
      'Prevents backward urine reflux toward the kidneys via oblique ureteral entry',
      'Coordinates voluntary, complete emptying through dual sphincters',
    ],
    pins: [
      {
        id: 'bl_ureters',
        label: 'Ureters',
        view: 'primary',
        x: 25,
        y: 18,
        location: 'Paired slender pale tubes entering symmetrically from above.',
        summary: 'Muscular urine conduits descending continuously from both kidneys.',
        functionText:
          'Deliver steady peristaltic pulses of urine downward into the posterior corners of the bladder.',
        innervation: 'Autonomic ureteral plexus.',
        bloodSupply: 'Segmental branches of renal, iliac, and vesical arteries.',
        explanation:
          'Each ureter passes obliquely through the thick detrusor wall before opening inside, creating a natural pressure-sealed flap against backflow.',
      },
      {
        id: 'bl_detrusor',
        label: 'Detrusor muscle wall',
        view: 'primary',
        x: 24,
        y: 42,
        location: 'Thick reddish-pink cross-sectioned smooth muscle rim surrounding the cavity.',
        summary: 'Interlacing three-layer muscular bag driving bladder emptying.',
        functionText:
          'Relaxes flexibly to store urine without high pressure spikes, then squeezes inward symmetrically to empty the bladder completely.',
        innervation: 'Parasympathetic pelvic splanchnic nerves contract it; sympathetic fibers relax it.',
        bloodSupply: 'Superior and inferior vesical arteries.',
        explanation:
          'Its criss-crossing interwoven bundles ensure uniform pressure from every side when the brain signals it is an appropriate time to urinate.',
      },
      {
        id: 'bl_rugae',
        label: 'Mucosal rugae',
        view: 'primary',
        x: 50,
        y: 34,
        location: 'Wrinkled peach folded lining covering the upper and side interior walls.',
        summary: 'Elastic folded lining letting an empty bladder expand cleanly.',
        functionText:
          'Smooths outward as the bladder fills while impervious transitional epithelial cells block urine toxins from entering deeper tissues.',
        innervation: 'Submucosal stretch receptors signal progressive fullness to the spinal cord and brain.',
        bloodSupply: 'Dense submucosal capillary plexus.',
        explanation:
          'Contrast these soft wrinkled storage folds with the taut, completely flat triangular trigone floor resting directly beneath them.',
      },
      {
        id: 'bl_orifices',
        label: 'Ureteral openings',
        view: 'primary',
        x: 60,
        y: 52,
        location: 'Paired tiny dark slit-like holes at the upper corners of the pale trigone.',
        summary: 'One-way valve slits releasing kidney urine into the bladder cavity.',
        functionText:
          'Squeeze gently shut as bladder pressure rises during voiding, safeguarding the kidneys against reflux and infection.',
        innervation: 'Passive pressure-sealed wall geometry supported by fine trigone muscle.',
        bloodSupply: 'Inferior vesical branches.',
        explanation:
          'Clinicians inspect these twin slit openings during cystoscopy to verify healthy, balanced urine drainage from both kidneys.',
      },
      {
        id: 'bl_trigone',
        label: 'Trigone',
        view: 'primary',
        x: 48,
        y: 58,
        location: 'Smooth flat pale-pink inverted triangle spanning the bladder floor.',
        summary: 'Taut non-wrinkled landmark funneling urine cleanly to the urethra.',
        functionText:
          'Remains smooth whether full or empty to preserve exact alignment between both ureteral openings and the urethral exit.',
        innervation: 'Richly innervated with sensory fibers explaining heightened urgency sensations.',
        bloodSupply: 'Inferior vesical arteries.',
        explanation:
          'Its three corners are always formed by the left ureteral orifice, right ureteral orifice, and internal urethral opening at the bottom tip.',
      },
      {
        id: 'bl_internal_sphincter',
        label: 'Internal urethral sphincter',
        view: 'primary',
        x: 50,
        y: 68,
        location: 'Thickened involuntary collar pinching gently at the bladder neck.',
        summary: 'Smooth muscle ring maintaining automatic tone between voids.',
        functionText:
          'Stays closed involuntarily during urine filling and relaxes automatically when voiding reflexes trigger.',
        innervation: 'Sympathetic hypogastric fibers keep it contracted; parasympathetic inhibits it.',
        bloodSupply: 'Inferior vesical and middle rectal twigs.',
        explanation:
          'Because it consists of involuntary smooth muscle, you cannot consciously tighten or open this upper collar on command.',
      },
      {
        id: 'bl_external_sphincter',
        label: 'External urethral sphincter',
        view: 'primary',
        x: 56,
        y: 78,
        location: 'Striated muscular band visible below the bladder neck inside the pelvic floor.',
        summary: 'Voluntary skeletal muscle ring allowing conscious bladder control.',
        functionText:
          'Permits you to pause or postpone urination voluntarily until choosing an appropriate time and place.',
        innervation: 'Somatic motor control via the pudendal nerve (S2–S4).',
        bloodSupply: 'Internal pudendal artery.',
        explanation:
          'Pelvic floor strengthening exercises directly train this voluntary skeletal muscle collar to support healthy continence.',
      },
      {
        id: 'bl_urethra',
        label: 'Urethra',
        view: 'primary',
        x: 50,
        y: 90,
        location: 'Central vertical tubular outlet descending beneath both sphincters.',
        summary: 'Final exit channel conducting urine outside the body.',
        functionText:
          'Provides low-resistance passage during voiding and collapses gently closed afterward.',
        innervation: 'Pudendal nerve sensory and autonomic fibers.',
        bloodSupply: 'Branches of the internal pudendal artery.',
        explanation:
          'Lined near the bladder by transitional epithelium that shifts to protective stratified epithelium toward the outer exit.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'trachea',
    name: 'Trachea',
    latinName: 'Trachea',
    system: 'respiratory',
    regionId: 'neck',
    summary:
      'Flexible ~11 cm windpipe reinforced by 16–20 C-shaped hyaline cartilage rings connecting the larynx down to the carina and primary bronchi.',
    keyFacts: [
      'C-shaped cartilage rings open posteriorly so the adjacent esophagus can expand freely while swallowing.',
      'Lined internally by ciliated pseudostratified epithelium sweeping mucus and dust upward.',
      'Divides at the carina into a shorter, steeper right bronchus and longer left bronchus.',
    ],
    nerveSupply: 'Vagus nerve (CN X, recurrent laryngeal branches) plus sympathetic bronchodilator fibers.',
    bloodSupply: 'Inferior thyroid arteries (upper trachea) and bronchial arteries (lower trachea).',
    functions: [
      'Maintains a patent collapse-resistant central airway during breathing',
      'Warms, humidifies, and filters inhaled air via the mucociliary escalator',
      'Triggers explosive coughing reflexes to clear inhaled particles',
    ],
    pins: [
      {
        id: 'tr_rings',
        label: 'C-shaped hyaline cartilage rings',
        view: 'primary',
        x: 50,
        y: 19,
        location: 'Stacked pale ivory curved hoops wrapping the front and sides of the windpipe.',
        summary: 'Semi-rigid structural rings keeping the airway open at all times.',
        functionText:
          'Resist collapsing inward under strong negative pressure during deep inhalation or coughing.',
        innervation: 'Perichondrial sensory supply from vagus branches.',
        bloodSupply: 'Diffusion from adjacent inferior thyroid and bronchial arterial twigs.',
        explanation:
          'Each ring is intentionally incomplete in the back (shaped like a letter “C”) so swallowed food passing down the esophagus can bulge slightly forward.',
      },
      {
        id: 'tr_ligaments',
        label: 'Annular ligaments',
        view: 'primary',
        x: 50,
        y: 28,
        location: 'Soft pink elastic bands spanning vertically between every cartilage ring.',
        summary: 'Flexible fibroelastic joints linking adjacent tracheal rings.',
        functionText:
          'Allow the neck and airway to tilt, extend, twist, and lengthen slightly during breathing and head motion without kinking.',
        innervation: 'Vagal sensory fibers.',
        bloodSupply: 'Rich transverse tracheal arterial anastomoses.',
        explanation:
          'This alternating hard-ring/soft-ligament architecture works just like a flexible vacuum hose—impossible to crush yet effortless to bend.',
      },
      {
        id: 'tr_lumen',
        label: 'Inner mucosal lumen & trachealis',
        view: 'primary',
        x: 49,
        y: 47,
        location: 'Open anterior cutaway window revealing the glistening ribbed inner airway.',
        summary: 'Ciliated mucus-coated air tube backed by the smooth trachealis muscle.',
        functionText:
          'Traps inhaled dust, pollen, and microbes in sticky mucus swept continuously upward toward the throat by microscopic beating cilia.',
        innervation: 'Vagus parasympathetic fibers govern mucus secretion and trachealis constriction.',
        bloodSupply: 'Fine submucosal capillary network warming inhaled air.',
        explanation:
          'During a cough, the flexible rear trachealis muscle tightens briefly to narrow the lumen and accelerate rushing airflow dramatically.',
      },
      {
        id: 'tr_carina',
        label: 'Carina',
        view: 'primary',
        x: 49,
        y: 64,
        location: 'Sharp inverted-V ridge directly at the lower fork inside the cutaway.',
        summary: 'Bifurcation keel separating right and left main airways.',
        functionText:
          'Splits inhaled air cleanly toward each lung and acts as the airway’s ultra-sensitive cough trigger.',
        innervation: 'High-density vagus nerve sensory receptors.',
        bloodSupply: 'Bronchial arterial branches.',
        explanation:
          'Surgeons and pulmonologists use this prominent white-pink fork as the primary midline landmark during bronchoscopy.',
      },
      {
        id: 'tr_right_bronchus',
        label: 'Right primary bronchus',
        view: 'primary',
        x: 39,
        y: 75,
        location: 'Shorter, wider, steeper angled branch on the viewer’s left side.',
        summary: 'Main airway entering the right lung hilum and dividing into three lobar bronchi.',
        functionText:
          'Conducts air efficiently straight into the right superior, middle, and inferior lung lobes.',
        innervation: 'Pulmonary autonomic plexus.',
        bloodSupply: 'Right bronchial artery.',
        explanation:
          'Because its angle is straighter and wider than the left bronchus, aspirated food or small objects most often descend here.',
      },
      {
        id: 'tr_left_bronchus',
        label: 'Left primary bronchus',
        view: 'primary',
        x: 61,
        y: 76,
        location: 'Longer, slightly narrower, more angled branch on the viewer’s right side.',
        summary: 'Main airway traveling beneath the aortic arch into the two-lobed left lung.',
        functionText:
          'Carries air smoothly into the left superior and inferior lobar bronchi while accommodating the neighboring heart.',
        innervation: 'Pulmonary autonomic plexus.',
        bloodSupply: 'Left bronchial arteries.',
        explanation:
          'Its gentler horizontal slope clears the central heart and aortic arch cleanly before splitting inside the left lung.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'larynx',
    name: 'Larynx',
    latinName: 'Larynx',
    system: 'respiratory',
    regionId: 'neck',
    summary:
      'Cartilaginous voice box suspended in the front of the neck between the throat and trachea, protecting the airway during swallowing and producing human speech.',
    keyFacts: [
      'Constructed from 3 large unpaired cartilages (epiglottis, thyroid, cricoid) plus 3 smaller paired cartilages.',
      'True vocal folds vibrate under exhaled airflow; pitch changes with fold tension and length.',
      'The epiglottis tips gently backward during swallowing to steer food safely down the esophagus.',
    ],
    nerveSupply:
      'Vagus nerve (CN X) via superior laryngeal nerve (sensory above folds + cricothyroid pitch muscle) and recurrent laryngeal nerve (all other intrinsic vocal muscles).',
    bloodSupply: 'Superior and inferior laryngeal arteries branching from the thyroid arteries.',
    functions: [
      'Seals the windpipe reflexively during swallowing to prevent choking',
      'Produces fundamental vocal pitch and speech sound through fold vibration',
      'Builds pressure behind closed folds supporting coughing and heavy lifting',
    ],
    pins: [
      {
        id: 'lx_hyoid',
        label: 'Hyoid bone',
        view: 'primary',
        x: 48,
        y: 24,
        location: 'U-shaped pale curved bone arching horizontally at the top of the larynx.',
        summary: 'Unique floating neck bone anchoring the tongue and larynx.',
        functionText:
          'Suspends the entire voice box via flexible membranes and lifts it upward-forward during swallowing.',
        innervation: 'Attached strap muscles supplied by hypoglossal (CN XII) and cervical nerves.',
        bloodSupply: 'Lingual and superior thyroid artery branches.',
        explanation:
          'The hyoid is the only bone in the human body that does not articulate directly with any other bone—it hangs purely from muscles and ligaments.',
      },
      {
        id: 'lx_epiglottis',
        label: 'Epiglottis',
        view: 'primary',
        x: 52,
        y: 16,
        location: 'Leaf-shaped elastic yellow-pink flap rising behind the hyoid bone.',
        summary: 'Flexible lid protecting the vocal folds and windpipe during swallowing.',
        functionText:
          'Stands upright for effortless breathing, then folds down backward over the glottic airway to deflect food and liquids into the esophagus.',
        innervation: 'Superior laryngeal nerve (CN X) detects touch immediately to prevent aspiration.',
        bloodSupply: 'Superior laryngeal arterial branches.',
        explanation:
          'Made of springy elastic cartilage rather than stiff bone, the epiglottis snaps right back upright the moment swallowing finishes.',
      },
      {
        id: 'lx_thyroid_cart',
        label: 'Thyroid cartilage',
        view: 'primary',
        x: 36,
        y: 44,
        location: 'Broad shield-shaped pale blue-ivory outer cartilage cut open on the front walls.',
        summary: 'Largest protective cartilage plate forming the “Adam’s apple.”',
        functionText:
          'Shields the delicate interior vocal folds from front neck impact and serves as their forward attachment anchor.',
        innervation: 'Outer laryngeal muscles adjust its forward tilt to stretch the folds for higher notes.',
        bloodSupply: 'Superior and inferior laryngeal vessels.',
        explanation:
          'Pubertal hormones typically enlarge and angle this cartilage more sharply in males, elongating the vocal folds and lowering speaking voice pitch.',
      },
      {
        id: 'lx_vestibular',
        label: 'Vestibular (false) folds',
        view: 'primary',
        x: 51,
        y: 42,
        location: 'Paired rounded pink mucosal ridges arching just above the pearly true vocal cords.',
        summary: 'Protective upper mucosal shelves guarding the true vocal folds.',
        functionText:
          'Seal closed to trap air inside the chest when coughing or straining, and keep the delicate vibrating folds moist underneath.',
        innervation: 'Sensory supply via internal branch of superior laryngeal nerve.',
        bloodSupply: 'Superior laryngeal artery.',
        explanation:
          'Even though they rarely participate in normal speech, these soft pink upper folds can close tightly during breath-holding or heavy lifting.',
      },
      {
        id: 'lx_vocal_folds',
        label: 'True vocal folds (glottis)',
        view: 'primary',
        x: 48,
        y: 52,
        location: 'Pearly white twin horizontal bands framing the dark central glottic opening.',
        summary: 'Sound-producing elastic ligaments vibrating during exhalation.',
        functionText:
          'Open wide during quiet breathing and pull gently together to vibrate rapidly under exhaled airflow, producing voice pitch and tone.',
        innervation: 'Motor control via recurrent laryngeal nerve (CN X).',
        bloodSupply: 'Relatively low surface blood flow gives them their glistening pearly-white appearance.',
        explanation:
          'High tension thins and stretches these ligaments for high-pitched notes; relaxed shorter folds vibrate more slowly for deeper voice resonance.',
      },
      {
        id: 'lx_cricoid',
        label: 'Cricoid cartilage',
        view: 'primary',
        x: 49,
        y: 64,
        location: 'Smooth complete ring encircling the base right underneath the vocal folds.',
        summary: 'Only completely closed 360° cartilage ring in the entire airway.',
        functionText:
          'Forms the solid circular foundation supporting the thyroid cartilage above and keeping the lower voice box continuously patent.',
        innervation: 'External branch of superior laryngeal nerve drives cricothyroid muscle spanning to thyroid cartilage.',
        bloodSupply: 'Inferior laryngeal and cricothyroid arteries.',
        explanation:
          'Shaped like a signet ring (narrow in front, taller flat plate in back), the cricoid protects the airway base even under external neck pressure.',
      },
      {
        id: 'lx_tracheal_rings',
        label: 'Upper tracheal rings',
        view: 'primary',
        x: 42,
        y: 80,
        location: 'Top three ivory C-shaped cartilage cross-sections descending below the cricoid.',
        summary: 'Immediate transition marking the start of the lower windpipe.',
        functionText:
          'Carry humidified air seamlessly out of the larynx straight down the trachea toward both lungs.',
        innervation: 'Recurrent laryngeal nerve branches travel closely along the sides here.',
        bloodSupply: 'Inferior thyroid arteries.',
        explanation:
          'Notice how the cut walls clearly contrast the C-shaped open-backed tracheal rings against the continuous solid cricoid ring sitting above them.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
  {
    id: 'thyroid',
    name: 'Thyroid Gland',
    latinName: 'Glandula thyroidea',
    system: 'endocrine',
    regionId: 'neck',
    summary:
      'Butterfly-shaped endocrine gland wrapping smoothly across the front of the upper trachea below the larynx, setting resting metabolic rate and calcium balance.',
    keyFacts: [
      'Two lateral lobes (right and left) bridged across the front midline by the narrow isthmus.',
      'Secretes iodine-containing hormones T3 and T4 plus calcitonin.',
      'Four tiny parathyroid glands sit on the BACK (posterior) surface regulating blood calcium.',
    ],
    nerveSupply:
      'Autonomic fibers travelling along thyroid arteries; closely borders the recurrent laryngeal nerves supplying the voice box.',
    bloodSupply:
      'Superior thyroid arteries (external carotid) and inferior thyroid arteries (thyrocervical trunk) — one of the richest blood supplies per gram in the body.',
    functions: [
      'Controls basal metabolic rate, heat generation, and energy usage (T3 & T4)',
      'Supports healthy heart rate, digestion, brain development, and growth',
      'Helps lower excess blood calcium levels via calcitonin',
    ],
    pins: [
      {
        id: 'th_cartilage',
        label: 'Thyroid cartilage',
        view: 'primary',
        x: 50,
        y: 22,
        location: 'Pale shield-shaped cartilage framing the upper larynx above the gland.',
        summary: 'Structural neck landmark protecting the vocal folds directly above the thyroid.',
        functionText:
          'Provides rigid front protection and a clear landmark clinicians palpate when checking thyroid size during a neck exam.',
        innervation: 'External laryngeal nerve runs beside its lower margin.',
        bloodSupply: 'Superior laryngeal arterial branches.',
        explanation:
          'The thyroid gland gets its name from the Greek word for “shield” because it hugs just beneath this prominent shield-shaped laryngeal cartilage.',
      },
      {
        id: 'th_sup_artery',
        label: 'Superior thyroid artery',
        view: 'primary',
        x: 34,
        y: 25,
        location: 'Crimson artery descending onto the upper pole of each thyroid lobe.',
        summary: 'Primary upper arterial trunk feeding the highly vascular gland.',
        functionText:
          'Supplies rich oxygenated blood enabling continuous iodine uptake and hormone export straight into circulation.',
        innervation: 'Perivascular sympathetic fibers.',
        bloodSupply: 'First anterior branch of the external carotid artery.',
        explanation:
          'Notice how prominent both arteries and dark blue veins appear—endocrine glands release hormones purely into the bloodstream, requiring dense vascularity.',
      },
      {
        id: 'th_right_lobe',
        label: 'Right thyroid lobe',
        view: 'primary',
        x: 34,
        y: 52,
        location: 'Lobulated reddish-brown wing on the viewer’s left side hugging the trachea.',
        summary: 'Paired lateral endocrine lobe packed with hormone-storing follicles.',
        functionText:
          'Synthesizes, stores, and secretes T3 and T4 thyroid hormones regulating cellular metabolism across the whole body.',
        innervation: 'Autonomic fibers; closely overlies the right recurrent laryngeal nerve behind.',
        bloodSupply: 'Superior and inferior thyroid arteries.',
        explanation:
          'Inside these lobules lie microscopic fluid-filled follicles lined with cuboidal cells storing weeks of ready-made thyroid hormone.',
      },
      {
        id: 'th_isthmus',
        label: 'Isthmus',
        view: 'primary',
        x: 50,
        y: 56,
        location: 'Narrow horizontal bridge crossing directly across the anterior midline.',
        summary: 'Central tissue band joining right and left lobes over tracheal rings 2–4.',
        functionText:
          'Connects both lateral lobes cleanly and sometimes displays a tiny upward conical projection (pyramidal lobe, visible right above it).',
        innervation: 'Autonomic perivascular twigs.',
        bloodSupply: 'Anastomosing right and left superior/inferior thyroid branches.',
        explanation:
          'During gentle swallowing, clinicians feel the soft isthmus glide smoothly upward beneath the skin because it is tethered firmly to the tracheal rings.',
      },
      {
        id: 'th_left_lobe',
        label: 'Left thyroid lobe',
        view: 'primary',
        x: 66,
        y: 52,
        location: 'Symmetrical reddish-brown lateral wing on the viewer’s right side.',
        summary: 'Paired hormone-synthesizing wing balancing metabolic hormone output.',
        functionText:
          'Contains thyroid follicles producing T3/T4 plus specialized C-cells secreting calcium-lowering calcitonin.',
        innervation: 'Autonomic plexus; close to the left recurrent laryngeal nerve behind.',
        bloodSupply: 'Superior and inferior thyroid arteries.',
        explanation:
          'Working together, both lobes deliver steady hormonal pacing matched to daily energy demand, temperature, and growth.',
      },
      {
        id: 'th_inf_artery',
        label: 'Inferior thyroid artery',
        view: 'primary',
        x: 39,
        y: 74,
        location: 'Crimson vessel curving upward into the lower base of each thyroid lobe.',
        summary: 'Lower arterial supply feeding both thyroid and posterior parathyroid glands.',
        functionText:
          'Delivers oxygenated blood to the lower thyroid pole and provides the main survival blood supply to all four parathyroid glands.',
        innervation: 'Cervical sympathetic fibers.',
        bloodSupply: 'Branches from the thyrocervical trunk of the subclavian artery.',
        explanation:
          'Preserving this delicate lower arterial tree is a central priority during thyroid surgery to protect parathyroid hormone function.',
      },
      {
        id: 'th_trachea',
        label: 'Trachea (underlying rings)',
        view: 'primary',
        x: 50,
        y: 78,
        location: 'Stacked ivory C-shaped cartilage rings emerging beneath the isthmus.',
        summary: 'Central windpipe embraced tightly by both thyroid lobes.',
        functionText:
          'Conducts air straight down to the lungs while anchoring the soft thyroid gland anteriorly.',
        innervation: 'Vagus nerve branches.',
        bloodSupply: 'Inferior thyroid arterial twigs.',
        explanation:
          'Significant thyroid enlargement (goiter) can occasionally press inward against these adjacent rings, causing a sensation of throat tightness.',
      },
      {
        id: 'th_post_trachea',
        label: 'Posterior trachealis wall',
        view: 'secondary',
        x: 50,
        y: 42,
        location: 'Smooth flat pink vertical back wall visible between both thyroid lobes.',
        summary: 'Soft muscular rear wall of the trachea viewed from behind.',
        functionText:
          'Flattens cleanly behind the C-shaped cartilage rings to accommodate the neighboring food-carrying esophagus.',
        innervation: 'Vagus nerve branches.',
        bloodSupply: 'Inferior thyroid and esophageal twigs.',
        explanation:
          'Viewing the gland from behind reveals why parathyroid glands and laryngeal nerves are hidden in an anterior view.',
      },
      {
        id: 'parathyroid_sup',
        label: 'Superior parathyroid glands',
        view: 'secondary',
        x: 30,
        y: 37,
        location: 'Small oval mustard-tan glands embedded on the upper rear face of each lobe.',
        summary: 'Upper pair of tiny calcium-regulating endocrine glands.',
        functionText:
          'Secrete parathyroid hormone (PTH) to raise low blood calcium by acting on bones, kidneys, and vitamin D activation.',
        innervation: 'Minimal intrinsic innervation; driven directly by blood calcium sensors.',
        bloodSupply: 'Branches of the superior and inferior thyroid arteries.',
        explanation:
          'Although resting right on the back of the thyroid, parathyroids perform a completely independent job controlling nerve, muscle, and bone calcium.',
      },
      {
        id: 'parathyroid_inf',
        label: 'Inferior parathyroid glands',
        view: 'secondary',
        x: 70,
        y: 67,
        location: 'Small oval mustard-tan glands resting along the lower posterior pole.',
        summary: 'Lower pair of essential calcium-sensing endocrine glands.',
        functionText:
          'Work alongside the superior pair to fine-tune plasma calcium within a remarkably tight safe window.',
        innervation: 'Direct feedback sensing of serum ionized calcium.',
        bloodSupply: 'Inferior thyroid artery.',
        explanation:
          'Each grain-of-rice-sized gland monitors calcium continuously—essential for steady heartbeat rhythm and smooth muscle function.',
      },
      {
        id: 'th_rln',
        label: 'Recurrent laryngeal nerve',
        view: 'secondary',
        x: 62,
        y: 54,
        location: 'Delicate pale yellow vertical nerve fiber running snugly in the tracheoesophageal groove.',
        summary: 'Vital vagus nerve branch controlling vocal fold movement.',
        functionText:
          'Supplies motor control to nearly all intrinsic laryngeal muscles allowing speech, pitch modulation, and safe airway opening.',
        innervation: 'Branch of vagus nerve (CN X).',
        bloodSupply: 'Fine vasa nervorum from inferior thyroid vessels.',
        explanation:
          'Running immediately behind the thyroid lobes, surgeons trace this pale filament carefully during neck operations to protect the patient’s voice.',
      },
      {
        id: 'th_post_inf_art',
        label: 'Inferior thyroid artery (posterior)',
        view: 'secondary',
        x: 38,
        y: 50,
        location: 'Branching crimson vessels crossing right next to the groove and yellow nerve.',
        summary: 'Main posterior feeding network nourishing thyroid lobes and parathyroids.',
        functionText:
          'Supplies oxygen-rich blood cleanly to both the back surface of the thyroid and each small embedded parathyroid gland.',
        innervation: 'Autonomic perivascular fibers.',
        bloodSupply: 'Thyrocervical trunk.',
        explanation:
          'Seeing the red artery weave closely around the yellow nerve highlights the compact surgical precision of the lower neck.',
      },
    ],
    sourceIds: ['openstax-ap2', 'terminologia'],
    reviewDate: REVIEW_DATE,
  },
];
