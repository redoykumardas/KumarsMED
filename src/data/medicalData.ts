import type { Article, Doctor, Topic } from '../types/portal';

export const MEDICAL_TOPICS: Topic[] = [
  {
    slug: 'cardiology',
    name: 'Cardiology',
    description: 'Blood pressure, heart rhythm, coronary circulation, and preventive heart health.',
    icon: 'heart',
    totalGuides: 24,
    subTopics: [
      {
        slug: 'hypertension',
        name: 'Hypertension',
        description: 'Understanding arterial pressure, silent organ strain, and home monitoring.',
        articleCount: 9,
      },
      {
        slug: 'arrhythmia',
        name: 'Arrhythmia',
        description: 'Atrial fibrillation, palpitations, and electrical conduction pathways.',
        articleCount: 6,
      },
      {
        slug: 'heart-failure',
        name: 'Heart Failure',
        description: 'Fluid balance, ejection fraction, and daily symptom tracking.',
        articleCount: 5,
      },
      {
        slug: 'cholesterol',
        name: 'Cholesterol & Lipids',
        description: 'LDL plaque buildup, triglycerides, and arterial protection.',
        articleCount: 4,
      },
    ],
  },
  {
    slug: 'dermatology',
    name: 'Dermatology',
    description: 'Skin barrier biology, inflammatory rashes, sun protection, and wound healing.',
    icon: 'layers',
    totalGuides: 18,
    subTopics: [
      {
        slug: 'eczema',
        name: 'Eczema & Atopic Dermatitis',
        description: 'Epidermal barrier repair, flare triggers, and gentle daily skincare.',
        articleCount: 7,
      },
      {
        slug: 'psoriasis',
        name: 'Psoriasis',
        description: 'Immune-driven skin turnover, plaques, and targeted topical care.',
        articleCount: 5,
      },
      {
        slug: 'acne',
        name: 'Acne & Rosacea',
        description: 'Follicle inflammation, sebum regulation, and evidence-based topicals.',
        articleCount: 6,
      },
    ],
  },
  {
    slug: 'pediatrics',
    name: 'Pediatrics',
    description: 'Childhood infections, fevers, growth milestones, and safe home care.',
    icon: 'baby',
    totalGuides: 21,
    subTopics: [
      {
        slug: 'ear-infections',
        name: 'Ear Infections',
        description: 'Middle ear fluid pressure, eustachian tube drainage, and antibiotic guidance.',
        articleCount: 6,
      },
      {
        slug: 'childhood-fever',
        name: 'Childhood Fever',
        description: 'Measuring temperature accurately, hydration, and red-flag symptoms.',
        articleCount: 8,
      },
      {
        slug: 'pediatric-asthma',
        name: 'Childhood Wheezing',
        description: 'Spacer technique, viral triggers, and rescue action plans.',
        articleCount: 7,
      },
    ],
  },
  {
    slug: 'endocrinology',
    name: 'Endocrinology',
    description: 'Blood sugar regulation, thyroid hormones, and metabolic balance.',
    icon: 'droplet',
    totalGuides: 16,
    subTopics: [
      {
        slug: 'type-2-diabetes',
        name: 'Type 2 Diabetes',
        description: 'Insulin sensitivity, GLUT4 glucose transport, and A1C goals.',
        articleCount: 8,
      },
      {
        slug: 'thyroid-disorders',
        name: 'Thyroid Health',
        description: 'Hypothyroidism, hyperthyroidism, and interpreting TSH labs.',
        articleCount: 5,
      },
      {
        slug: 'prediabetes',
        name: 'Prediabetes & Insulin Resistance',
        description: 'Post-meal glucose spikes and reversible metabolic habits.',
        articleCount: 3,
      },
    ],
  },
  {
    slug: 'pulmonology',
    name: 'Pulmonology',
    description: 'Airway inflammation, breathing mechanics, and sleep-related lung care.',
    icon: 'wind',
    totalGuides: 14,
    subTopics: [
      {
        slug: 'asthma',
        name: 'Asthma',
        description: 'Bronchial constriction, controller inhalers, and peak flow checks.',
        articleCount: 7,
      },
      {
        slug: 'copd',
        name: 'COPD & Chronic Bronchitis',
        description: 'Alveolar airflow, pulmonary rehab, and flare prevention.',
        articleCount: 4,
      },
      {
        slug: 'sleep-apnea',
        name: 'Sleep Apnea',
        description: 'Upper airway collapse during sleep and CPAP benefits.',
        articleCount: 3,
      },
    ],
  },
  {
    slug: 'neurology',
    name: 'Neurology',
    description: 'Headache pathways, nerve signaling, dizziness, and stroke warning signs.',
    icon: 'brain',
    totalGuides: 15,
    subTopics: [
      {
        slug: 'migraine',
        name: 'Migraine & Headaches',
        description: 'Cortical spreading waves, aura symptoms, and preventive therapy.',
        articleCount: 7,
      },
      {
        slug: 'neuropathy',
        name: 'Peripheral Neuropathy',
        description: 'Nerve fiber signaling, numbness patterns, and foot protection.',
        articleCount: 4,
      },
      {
        slug: 'stroke-awareness',
        name: 'Stroke Warning Signs',
        description: 'Recognizing FAST symptoms and why minutes protect brain tissue.',
        articleCount: 4,
      },
    ],
  },
  {
    slug: 'gastroenterology',
    name: 'Gastroenterology',
    description: 'Digestive motility, acid reflux mechanics, and gut microbiome health.',
    icon: 'activity',
    totalGuides: 12,
    subTopics: [
      {
        slug: 'gerd-reflux',
        name: 'Acid Reflux & GERD',
        description: 'Esophageal sphincter tone, meal timing, and mucosal protection.',
        articleCount: 6,
      },
      {
        slug: 'ibs',
        name: 'Irritable Bowel Syndrome',
        description: 'Gut-brain signaling, FODMAP triggers, and stool patterns.',
        articleCount: 6,
      },
    ],
  },
  {
    slug: 'orthopedics',
    name: 'Orthopedics',
    description: 'Joint cartilage, tendon recovery, spine posture, and mobility care.',
    icon: 'bone',
    totalGuides: 11,
    subTopics: [
      {
        slug: 'knee-osteoarthritis',
        name: 'Knee Osteoarthritis',
        description: 'Cartilage cushioning, quadriceps support, and low-impact loading.',
        articleCount: 6,
      },
      {
        slug: 'lower-back-pain',
        name: 'Lower Back Strain',
        description: 'Lumbar disc mechanics, gentle movement, and nerve root red flags.',
        articleCount: 5,
      },
    ],
  },
];

export const MEDICAL_DOCTORS: Doctor[] = [
  {
    slug: 'dr-ananya-patel',
    name: 'Dr. Ananya Patel',
    credentials: 'MBBS, MD, FACC',
    specialty: 'Cardiology',
    affiliation: 'Mount Sinai Cardiovascular Prevention Clinic',
    bio: 'Dr. Ananya Patel is a board-certified cardiologist specializing in preventive hypertension care and clear patient communication. Over fourteen years of clinical practice, she has helped thousands of families interpret blood pressure trends and vascular imaging without medical jargon. She serves as Senior Cardiology Reviewer for Kumars MED.',
    portraitUrl: '/src/assets/images/doctor_portrait_patel_1796233441147.jpg',
    initials: 'AP',
    accentTone: '#9A3412',
    reviewedCount: 42,
    helpfulLikes: 1250,
  },
  {
    slug: 'dr-kenji-tanaka',
    name: 'Dr. Kenji Tanaka',
    credentials: 'MD, FACP',
    specialty: 'Internal Medicine & Endocrinology',
    affiliation: 'Pacific Northwest Metabolic Health Center',
    bio: 'Dr. Kenji Tanaka leads clinical education in insulin resistance, type 2 diabetes, and thyroid disorders. His work focuses on turning complex cellular metabolism into intuitive visual guides patients can use at home. He oversees metabolic and endocrine accuracy across our library.',
    portraitUrl: '/src/assets/images/doctor_portrait_chen_1796233440944.jpg',
    initials: 'KT',
    accentTone: '#064E3B',
    reviewedCount: 36,
    helpfulLikes: 980,
  },
  {
    slug: 'dr-elena-rostova',
    name: 'Dr. Elena Rostova',
    credentials: 'MD, FAAD',
    specialty: 'Dermatology',
    affiliation: 'Boston Skin Barrier Institute',
    bio: 'Dr. Elena Rostova is a clinical dermatologist focused on eczema, psoriasis, and sensitive skin barrier recovery. She collaborates with medical illustrators to show how microscopic skin layers respond to moisturizers and anti-inflammatory treatments. She reviews all dermatology guides on Kumars MED.',
    initials: 'ER',
    accentTone: '#7C2D12',
    reviewedCount: 28,
    helpfulLikes: 840,
  },
  {
    slug: 'dr-marcus-okafor',
    name: 'Dr. Marcus Okafor',
    credentials: 'MD, FAAP',
    specialty: 'Pediatrics',
    affiliation: 'Children’s Community Health Network',
    bio: 'Dr. Marcus Okafor has practiced general pediatrics for twelve years with a focus on acute respiratory illnesses and parent peace of mind. He writes and reviews visual guides that help parents distinguish routine childhood symptoms from urgent warning signs. He chairs the Kumars MED Pediatric Advisory Panel.',
    initials: 'MO',
    accentTone: '#1E3A8A',
    reviewedCount: 31,
    helpfulLikes: 1120,
  },
  {
    slug: 'dr-claire-dubois',
    name: 'Dr. Claire Dubois',
    credentials: 'MD, FCCP',
    specialty: 'Pulmonology',
    affiliation: 'University Respiratory Care Center',
    bio: 'Dr. Claire Dubois directs an outpatient asthma and airway clinic specializing in inhaler delivery mechanics and chronic lung care. Her visual explanations clarify how bronchial inflammation narrows airflow and why controller medicines protect alveoli long term.',
    initials: 'CD',
    accentTone: '#0369A1',
    reviewedCount: 24,
    helpfulLikes: 695,
  },
  {
    slug: 'dr-samir-haddad',
    name: 'Dr. Samir Haddad',
    credentials: 'MD, PhD',
    specialty: 'Neurology & Orthopedics',
    affiliation: 'Johns Hopkins Headache & Spine Program',
    bio: 'Dr. Samir Haddad is a neurologist researching migraine trigeminal signaling and musculoskeletal pain pathways. He translates neuroanatomy and spine mechanics into approachable visual guides for everyday readers.',
    initials: 'SH',
    accentTone: '#14532D',
    reviewedCount: 22,
    helpfulLikes: 610,
  },
];

export const MEDICAL_ARTICLES: Article[] = [
  {
    slug: 'understanding-hypertension',
    title: 'How High Blood Pressure Strains Your Arteries and Heart',
    summary:
      'See how elevated pressure inside your arteries forces the left ventricle to pump harder over time, and learn what home numbers actually mean.',
    topicSlug: 'cardiology',
    topicName: 'Cardiology',
    subTopicSlug: 'hypertension',
    subTopicName: 'Hypertension',
    authorName: 'Hannah Brooks, MS',
    reviewerSlug: 'dr-ananya-patel',
    reviewerName: 'Dr. Ananya Patel',
    reviewerCredentials: 'MBBS, MD',
    updatedAt: 'Nov 18, 2026',
    updatedIso: '2026-11-18',
    readMinutes: 6,
    hasInteractiveDiagram: true,
    diagramImageUrl: '/src/assets/images/diagram_heart_hypertension_1796233438400.jpg',
    diagramCaption: 'Fig 1. Cross-section of the human heart showing arterial outflow pressure zones.',
    pins: [
      {
        number: 1,
        xPercent: 47,
        yPercent: 25,
        label: 'Aortic Arch & Systemic Pressure',
        plainExplanation:
          'When blood pushes too forcefully against the elastic wall of the aorta, the vessel gradually stiffens, raising systolic pressure with every heartbeat.',
        clinicalNote: 'Normal resting systolic pressure is below 120 mmHg.',
      },
      {
        number: 2,
        xPercent: 61,
        yPercent: 58,
        label: 'Left Ventricle Muscle Wall',
        plainExplanation:
          'The heart’s main pumping chamber must work against higher resistance. Over months or years, this extra effort thickens the muscle wall, making it less flexible.',
        clinicalNote: 'Early blood pressure control helps prevent left ventricular hypertrophy.',
      },
      {
        number: 3,
        xPercent: 38,
        yPercent: 52,
        label: 'Right Atrium & Venous Return',
        plainExplanation:
          'Oxygen-poor blood returning from the body enters here at much lower pressure before traveling to the lungs for fresh oxygen.',
        clinicalNote: 'Venous return pressure remains low unless advanced heart strain develops.',
      },
      {
        number: 4,
        xPercent: 50,
        yPercent: 91,
        label: 'Descending Aorta & Organ Supply',
        plainExplanation:
          'High pressure continues downward to delicate kidney and abdominal vessels, which is why untreated hypertension silently affects kidney filtration.',
        clinicalNote: 'Annual urine albumin and kidney checks track downstream vessel health.',
      },
    ],
    featured: true,
    likes: 418,
    commentCount: 24,
    keyTakeaways: [
      'Hypertension rarely causes noticeable daily symptoms, even while gradually stiffening arterial walls.',
      'Consistent readings at or above 130/80 mmHg across multiple relaxed mornings warrant a clinical care plan.',
      'Reducing excess sodium, brisk walking, and first-line medications work together to relax vessel resistance.',
      'Checking blood pressure seated after 5 minutes of quiet rest gives the most reliable trend.',
    ],
    sections: {
      summary:
        'Blood pressure measures the force of circulating blood pushing against the inner walls of your arteries. Every reading contains two numbers: systolic pressure when the heart contracts, and diastolic pressure when the heart relaxes between beats. When that force remains elevated month after month, smooth arterial linings experience microscopic wear and the heart muscle adapts by thickening.',
      symptoms: [
        'Most people with stage 1 or stage 2 hypertension feel completely normal day to day.',
        'Occasional morning headaches, mild dizziness, or subtle exercise shortness of breath can appear if pressure rises sharply.',
        'Only a properly sized upper-arm cuff can confirm whether your blood pressure is in a healthy range.',
      ],
      treatment:
        'Treatment combines daily habits that ease vascular resistance—such as limiting sodium below 2,300 mg, prioritizing potassium-rich vegetables, and moving 150 minutes weekly—with targeted medicines when lifestyle adjustments alone are not enough. Common options include ACE inhibitors, ARBs, calcium channel blockers, and low-dose thiazide diuretics, each acting on a different part of the pressure loop.',
      whenToSeeDoctor:
        'Schedule a routine appointment if your home averages stay at or above 130/80 mmHg over two weeks. Bring a written or app log of morning and evening readings taken before caffeine or exercise.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Sit quietly for five minutes before measuring',
        description:
          'Keep both feet flat on the floor and support your cuffed arm at heart level. Measuring immediately after rushing or drinking coffee can artificially add 10–15 mmHg.',
        visualType: 'monitor',
      },
      {
        stepNumber: 2,
        title: 'Ease vessel tension through daily movement',
        description:
          'Thirty minutes of brisk walking signals arterial linings to release nitric oxide, naturally widening blood vessels for up to 24 hours.',
        visualType: 'pressure',
      },
      {
        stepNumber: 3,
        title: 'Track 7-day averages rather than single spikes',
        description:
          'Blood pressure fluctuates normally with stress and sleep. Doctors adjust treatment based on your multi-day resting average.',
        visualType: 'lifestyle',
      },
    ],
    redFlags: [
      'Blood pressure reading at or above 180/120 mmHg accompanied by chest tightness, shortness of breath, sudden severe headache, vision changes, or facial/arm weakness requires emergency care immediately.',
    ],
    references: [
      {
        id: 'ref-htn-1',
        citation: 'Whelton PK, Carey RM, et al. ACC/AHA Guideline for the Prevention, Detection, Evaluation, and Management of High Blood Pressure in Adults.',
        source: 'Journal of the American College of Cardiology',
        year: 2024,
      },
      {
        id: 'ref-htn-2',
        citation: 'World Health Organization. Global report on hypertension: the race against a silent killer.',
        source: 'WHO Clinical Guidelines',
        year: 2025,
      },
      {
        id: 'ref-htn-3',
        citation: 'Muntner P, Shimbo D, et al. Measurement of Blood Pressure in Humans: A Scientific Statement.',
        source: 'Hypertension (AHA)',
        year: 2023,
      },
    ],
    comments: [
      {
        id: 'c-htn-1',
        authorName: 'David M.',
        question: 'My morning reading is usually 124/78, but after work it reaches 138/86. Which number should I share with my doctor?',
        createdAt: '3 days ago',
        status: 'published',
        replies: [
          {
            id: 'r-htn-1',
            authorName: 'Dr. Ananya Patel',
            doctorSlug: 'dr-ananya-patel',
            credentials: 'MBBS, MD, FACC',
            body: 'Share both sets of readings! Afternoon stress or movement often bumps readings slightly higher, while morning resting readings reflect your baseline. Keeping a simple 7-day log with both times helps your doctor spot patterns accurately.',
            createdAt: '2 days ago',
          },
        ],
      },
    ],
  },
  {
    slug: 'skin-barrier-eczema-guide',
    title: 'Skin Barrier Repair in Eczema: Layers, Triggers, and Soothing Care',
    summary:
      'Explore a cross-section of the epidermis and dermis to understand why dry gaps invite itching and how ceramide creams seal moisture in.',
    topicSlug: 'dermatology',
    topicName: 'Dermatology',
    subTopicSlug: 'eczema',
    subTopicName: 'Eczema & Atopic Dermatitis',
    authorName: 'Dr. Elena Rostova',
    authorSlug: 'dr-elena-rostova',
    reviewerSlug: 'dr-elena-rostova',
    reviewerName: 'Dr. Elena Rostova',
    reviewerCredentials: 'MD, FAAD',
    updatedAt: 'Nov 12, 2026',
    updatedIso: '2026-11-12',
    readMinutes: 5,
    hasInteractiveDiagram: true,
    diagramImageUrl: '/src/assets/images/diagram_skin_eczema_1796233438978.jpg',
    diagramCaption: 'Fig 1. Anatomical cross-section of skin layers showing the outer barrier and dermal vessels.',
    pins: [
      {
        number: 1,
        xPercent: 38,
        yPercent: 24,
        label: 'Stratum Corneum (Outer Lipid Shield)',
        plainExplanation:
          'Think of these flat outer cells like bricks held together by lipid mortar. In eczema, missing natural fats create tiny gaps where water escapes and irritants sneak in.',
        clinicalNote: 'Thick fragrance-free ointments temporarily replace missing lipid mortar.',
      },
      {
        number: 2,
        xPercent: 68,
        yPercent: 31,
        label: 'Epidermal Immune Sensors',
        plainExplanation:
          'When irritants or dry air cross the surface, immune cells in the epidermis release itch signals that trigger redness and scratching.',
        clinicalNote: 'Topical anti-inflammatory creams calm overactive surface immune signals.',
      },
      {
        number: 3,
        xPercent: 34,
        yPercent: 58,
        label: 'Dermal Blood Vessels & Nerve Endings',
        plainExplanation:
          'Fine sensory nerves and capillaries in the dermis dilate during a flare, producing warmth, swelling, and persistent itching.',
        clinicalNote: 'Cool compresses reduce capillary dilation and soothe nerve itch.',
      },
      {
        number: 4,
        xPercent: 54,
        yPercent: 45,
        label: 'Hair Follicle & Sebaceous Opening',
        plainExplanation:
          'Oil glands normally lubricate the surface around follicles. Harsh soaps strip these protective oils away, worsening tightness after bathing.',
        clinicalNote: 'Use lukewarm 5-minute showers and syndet cleansers instead of bar soap.',
      },
    ],
    featured: true,
    likes: 342,
    commentCount: 19,
    keyTakeaways: [
      'Eczema begins with a leaky outer skin barrier rather than poor hygiene.',
      'Applying thick cream or ointment within 3 minutes after bathing traps vital hydration inside the stratum corneum.',
      'Gentle daily maintenance prevents flares better than treating redness only after itching starts.',
    ],
    sections: {
      summary:
        'Atopic dermatitis, commonly called eczema, makes skin dry, reactive, and prone to itchy patches. At a microscopic level, the outermost layer lacks enough protective lipids and filaggrin proteins, letting moisture evaporate quickly while allowing soaps, fragrances, and allergens to irritate underlying nerve endings.',
      symptoms: [
        'Dry, rough, or scaly patches that itch intensely, especially at night.',
        'Redness or darker-toned hyperpigmented patches inside elbow creases, behind knees, or on wrists and eyelids.',
        'Small weeping bumps or thickened skin in areas rubbed repeatedly.',
      ],
      treatment:
        'Daily barrier therapy relies on fragrance-free ointments or ceramide-rich creams applied twice daily. During active flares, short courses of doctor-prescribed topical corticosteroids or non-steroidal calcineurin/PDE4 creams quiet dermal inflammation safely so the outer barrier can rebuild.',
      whenToSeeDoctor:
        'See a clinician if over-the-counter moisturizers fail to calm itching after one week, if sleep is disrupted, or if patches look raw or painful.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Bathe briefly in lukewarm water',
        description:
          'Hot water dissolves protective surface oils. Keep baths or showers under 10 minutes using mild, soap-free cleansers.',
        visualType: 'barrier',
      },
      {
        stepNumber: 2,
        title: 'Seal damp skin within three minutes',
        description:
          'Pat skin gently with a towel so it stays slightly damp, then smooth on a thick cream or ointment from neck to ankles.',
        visualType: 'care',
      },
      {
        stepNumber: 3,
        title: 'Spot-treat flares early and gently',
        description:
          'Apply prescribed anti-inflammatory medicine only to rough, itchy zones until smooth, then maintain with daily moisturizer.',
        visualType: 'trigger',
      },
    ],
    redFlags: [
      'Seek prompt medical evaluation if eczema patches develop honey-colored crusts, pus, spreading warmth, sudden painful blisters, or fever—these may signal a secondary skin infection.',
    ],
    references: [
      {
        id: 'ref-ecz-1',
        citation: 'Sidbury R, Alikhan A, et al. Guidelines of care for the management of atopic dermatitis in adults.',
        source: 'Journal of the American Academy of Dermatology',
        year: 2024,
      },
      {
        id: 'ref-ecz-2',
        citation: 'National Eczema Association. Clinical Skin Barrier & Emollient Consensus Review.',
        source: 'NEA Clinical Monograph',
        year: 2025,
      },
    ],
    comments: [
      {
        id: 'c-ecz-1',
        authorName: 'Priya S.',
        question: 'Is petroleum jelly safe to layer over my prescribed steroid cream at night?',
        createdAt: '5 days ago',
        status: 'published',
        replies: [
          {
            id: 'r-ecz-1',
            authorName: 'Dr. Elena Rostova',
            doctorSlug: 'dr-elena-rostova',
            credentials: 'MD, FAAD',
            body: 'Yes—applying your prescribed cream first to active patches, waiting a few minutes, and sealing moisture with plain petroleum jelly on dry surrounding skin is a well-supported approach. Ask your clinician if you are treating thin skin areas like the face.',
            createdAt: '4 days ago',
          },
        ],
      },
    ],
  },
  {
    slug: 'asthma-airways-visual-guide',
    title: 'Inside an Asthma Flare: Airway Swelling, Mucus, and Bronchodilators',
    summary:
      'Visualize how bronchial tubes narrow during an asthma trigger and see the distinct roles of daily controllers versus quick-relief inhalers.',
    topicSlug: 'pulmonology',
    topicName: 'Pulmonology',
    subTopicSlug: 'asthma',
    subTopicName: 'Asthma',
    authorName: 'Liam Gallagher, RN',
    reviewerSlug: 'dr-claire-dubois',
    reviewerName: 'Dr. Claire Dubois',
    reviewerCredentials: 'MD, FCCP',
    updatedAt: 'Nov 09, 2026',
    updatedIso: '2026-11-09',
    readMinutes: 6,
    hasInteractiveDiagram: true,
    diagramImageUrl: '/src/assets/images/diagram_lungs_asthma_1796233439905.jpg',
    diagramCaption: 'Fig 1. Human lungs, bronchial branches, and alveolar gas-exchange clusters.',
    pins: [
      {
        number: 1,
        xPercent: 36,
        yPercent: 23,
        label: 'Trachea (Main Windpipe)',
        plainExplanation:
          'Cartilage rings keep your main windpipe open like a ribbed hose as air enters toward the left and right lungs.',
        clinicalNote: 'Inhaled medication travels down the trachea; a spacer helps droplets reach deeper airways.',
      },
      {
        number: 2,
        xPercent: 54,
        yPercent: 48,
        label: 'Bronchial Smooth Muscle & Lining',
        plainExplanation:
          'During a flare, bands of smooth muscle tighten around medium airways while the inner lining swells and makes thick mucus—making exhaling feel whistly or tight.',
        clinicalNote: 'Rescue bronchodilators relax smooth muscle within 5–10 minutes.',
      },
      {
        number: 3,
        xPercent: 83,
        yPercent: 58,
        label: 'Alveoli (Oxygen Exchange Sacs)',
        plainExplanation:
          'Tiny grape-like air sacs pass oxygen into capillaries. Keeping upper bronchioles calm ensures fresh oxygen reaches every alveolus effortlessly.',
        clinicalNote: 'Daily inhaled corticosteroids reduce chronic lining inflammation.',
      },
      {
        number: 4,
        xPercent: 36,
        yPercent: 81,
        label: 'Diaphragm Breathing Muscle',
        plainExplanation:
          'When airways narrow, the diaphragm works harder to pull air in and push stale air out, causing chest fatigue or rapid breathing.',
        clinicalNote: 'Pursed-lip breathing slows exhalation and reduces air trapping.',
      },
    ],
    featured: true,
    likes: 289,
    commentCount: 15,
    keyTakeaways: [
      'Asthma involves both sudden muscle tightening (bronchospasm) and slower inner lining swelling.',
      'Using a valved holding chamber (spacer) delivers up to twice as much inhaler medicine to deep airways.',
      'Needing a rescue inhaler more than twice a week signals poorly controlled underlying inflammation.',
    ],
    sections: {
      summary:
        'Asthma makes the bronchial tubes overly sensitive to everyday triggers like cold air, viral colds, pollen, or dust. When triggered, three things happen at once: muscles around the airways squeeze tighter, the inner lining swells, and extra mucus narrows the breathing channel.',
      symptoms: [
        'High-pitched wheezing sound, especially while breathing out.',
        'Persistent dry cough that worsens at night, early morning, or after exercise.',
        'Chest tightness or feeling unable to take a satisfying deep breath.',
      ],
      treatment:
        'Modern asthma care pairs a daily anti-inflammatory controller inhaler (often low-dose inhaled corticosteroid, sometimes combined with a long-acting bronchodilator) with a fast-acting reliever inhaler for sudden symptoms. Following a written Asthma Action Plan helps you adjust doses early during seasonal triggers.',
      whenToSeeDoctor:
        'Book a review if night waking from coughing occurs more than twice a month or if your rescue canister runs empty faster than expected.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Exhale fully before using your inhaler',
        description:
          'Emptying your lungs gently creates space for a slow, steady 3-to-5-second inhalation so mist travels past the throat.',
        visualType: 'airway',
      },
      {
        stepNumber: 2,
        title: 'Attach a spacer whenever possible',
        description:
          'A clear spacer holds the aerosol cloud for a moment so you do not have to time your press and breath perfectly.',
        visualType: 'care',
      },
      {
        stepNumber: 3,
        title: 'Rinse mouth after steroid inhalers',
        description:
          'Swishing water and spitting after daily controller puffs prevents throat irritation and oral thrush.',
        visualType: 'trigger',
      },
    ],
    redFlags: [
      'Call emergency services if lips or fingernails turn bluish-gray, speaking full sentences becomes difficult, nostrils flare while breathing, or a rescue inhaler provides no relief after 15 minutes.',
    ],
    references: [
      {
        id: 'ref-ast-1',
        citation: 'Global Initiative for Asthma (GINA). Global Strategy for Asthma Management and Prevention.',
        source: 'GINA Clinical Report',
        year: 2025,
      },
      {
        id: 'ref-ast-2',
        citation: 'National Heart, Lung, and Blood Institute. Focused Updates to the Asthma Management Guidelines.',
        source: 'JAMA Clinical Guidelines',
        year: 2024,
      },
    ],
    comments: [],
  },
  {
    slug: 'insulin-glucose-type-2-diabetes',
    title: 'How Insulin Unlocks Cells: Understanding Blood Sugar and Type 2 Diabetes',
    summary:
      'Follow glucose from your bloodstream into muscle cells using our pancreas and GLUT4 receptor diagram—plus practical ways to lower A1C.',
    topicSlug: 'endocrinology',
    topicName: 'Endocrinology',
    subTopicSlug: 'type-2-diabetes',
    subTopicName: 'Type 2 Diabetes',
    authorName: 'Dr. Kenji Tanaka',
    authorSlug: 'dr-kenji-tanaka',
    reviewerSlug: 'dr-kenji-tanaka',
    reviewerName: 'Dr. Kenji Tanaka',
    reviewerCredentials: 'MD, FACP',
    updatedAt: 'Nov 04, 2026',
    updatedIso: '2026-11-04',
    readMinutes: 7,
    hasInteractiveDiagram: true,
    diagramImageUrl: '/src/assets/images/diagram_pancreas_diabetes_1796233439766.jpg',
    diagramCaption: 'Fig 1. Pancreatic insulin secretion and cellular GLUT4 glucose gate activation.',
    pins: [
      {
        number: 1,
        xPercent: 37,
        yPercent: 55,
        label: 'Pancreatic Beta Cells',
        plainExplanation:
          'Clusters of beta cells inside the pancreas sense rising blood sugar after meals and release insulin into circulation to restore balance.',
        clinicalNote: 'Early lifestyle and medical care preserves beta-cell reserve.',
      },
      {
        number: 2,
        xPercent: 29,
        yPercent: 35,
        label: 'Hepatic Portal Circulation',
        plainExplanation:
          'Newly released insulin travels first to the liver, signaling it to pause releasing stored sugar while you digest food.',
        clinicalNote: 'In insulin resistance, the liver keeps releasing extra glucose overnight.',
      },
      {
        number: 3,
        xPercent: 69,
        yPercent: 34,
        label: 'Cell Membrane Insulin Receptor',
        plainExplanation:
          'Insulin docks onto this surface receptor like a key in a lock. In type 2 diabetes, the lock responds sluggishly, requiring more insulin.',
        clinicalNote: 'A 10-minute walk after meals boosts receptor sensitivity immediately.',
      },
      {
        number: 4,
        xPercent: 89,
        yPercent: 38,
        label: 'GLUT4 Glucose Entry Channel',
        plainExplanation:
          'Once unlocked, GLUT4 channels rise to the cell surface to let glucose fuel your muscles instead of lingering in the bloodstream.',
        clinicalNote: 'Muscle contraction activates GLUT4 even with less insulin present.',
      },
    ],
    featured: true,
    likes: 376,
    commentCount: 21,
    keyTakeaways: [
      'Type 2 diabetes develops primarily from sluggish insulin receptors on muscle and liver cells, not simply eating sugar.',
      'Even a brief 10-minute post-meal walk opens glucose channels in leg muscles without straining the pancreas.',
      'A1C reflects your average blood glucose over roughly 90 days.',
    ],
    sections: {
      summary:
        'Every time you eat carbohydrates, your digestive tract breaks them down into glucose—your body’s primary fuel. To move glucose out of blood vessels and inside muscle cells, the pancreas releases insulin. In type 2 diabetes, muscle, fat, and liver cells resist insulin’s signal, leaving more glucose circulating in the bloodstream.',
      symptoms: [
        'Increased thirst and more frequent urination, especially waking at night.',
        'Unexplained afternoon fatigue or sluggishness after carbohydrate-heavy meals.',
        'Slow-healing minor scrapes, blurred near vision, or tingling in toes.',
      ],
      treatment:
        'Foundational care focuses on balanced plates (pairing fiber and protein before starches), regular resistance and walking movement, restorative sleep, and proven medications such as metformin, SGLT2 inhibitors, or GLP-1 receptor agonists chosen around your heart and kidney goals.',
      whenToSeeDoctor:
        'Ask for a fasting glucose and HbA1c test if you experience persistent thirst, fatigue, or have a family history of diabetes.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Eat vegetables and protein before starches',
        description:
          'Starting meals with fiber and protein slows stomach emptying and flattens the post-meal blood sugar peak.',
        visualType: 'glucose',
      },
      {
        stepNumber: 2,
        title: 'Walk ten minutes after dinner',
        description:
          'Active calf and thigh muscles pull glucose straight from blood using contraction-activated GLUT4 doors.',
        visualType: 'lifestyle',
      },
      {
        stepNumber: 3,
        title: 'Review 3-month A1C and eye/foot screenings',
        description:
          'Routine labs and dilated eye checks catch subtle changes years before complications appear.',
        visualType: 'monitor',
      },
    ],
    redFlags: [
      'Seek urgent care if blood glucose exceeds 300 mg/dL alongside nausea, vomiting, fruity-smelling breath, extreme weakness, or confusion.',
    ],
    references: [
      {
        id: 'ref-dm-1',
        citation: 'American Diabetes Association. Standards of Care in Diabetes — Glycemic Goals and Pharmacologic Approaches.',
        source: 'Diabetes Care',
        year: 2026,
      },
      {
        id: 'ref-dm-2',
        citation: 'Davies MJ, Aroda VR, et al. Management of Hyperglycemia in Type 2 Diabetes: Consensus Report.',
        source: 'Diabetologia',
        year: 2024,
      },
    ],
    comments: [
      {
        id: 'c-dm-1',
        authorName: 'Robert L.',
        question: 'If my fasting glucose is 114 mg/dL, does that mean I already have diabetes?',
        createdAt: '6 days ago',
        status: 'published',
        replies: [
          {
            id: 'r-dm-1',
            authorName: 'Dr. Kenji Tanaka',
            doctorSlug: 'dr-kenji-tanaka',
            credentials: 'MD, FACP',
            body: 'A fasting level between 100 and 125 mg/dL falls in the prediabetes range rather than diabetes (126 mg/dL or higher). It is an encouraging early warning window where small shifts in walking and meal balance often normalize numbers.',
            createdAt: '5 days ago',
          },
        ],
      },
    ],
  },
  {
    slug: 'childhood-ear-infection-anatomy',
    title: 'Why Kids Get Ear Infections: Middle Ear Drainage and Gentle Relief',
    summary:
      'An interactive ear anatomy diagram showing how a short eustachian tube traps fluid after a cold—and when watchful waiting works best.',
    topicSlug: 'pediatrics',
    topicName: 'Pediatrics',
    subTopicSlug: 'ear-infections',
    subTopicName: 'Ear Infections',
    authorName: 'Dr. Marcus Okafor',
    authorSlug: 'dr-marcus-okafor',
    reviewerSlug: 'dr-marcus-okafor',
    reviewerName: 'Dr. Marcus Okafor',
    reviewerCredentials: 'MD, FAAP',
    updatedAt: 'Oct 29, 2026',
    updatedIso: '2026-10-29',
    readMinutes: 5,
    hasInteractiveDiagram: true,
    diagramSvgVariant: 'ear',
    diagramCaption: 'Fig 1. Pediatric outer, middle, and inner ear anatomy showing eustachian tube angle.',
    pins: [
      {
        number: 1,
        xPercent: 26,
        yPercent: 48,
        label: 'Outer Ear Canal',
        plainExplanation:
          'Channels sound waves inward toward the eardrum. Swimmer’s ear happens here in the outer canal, whereas classic ear infections occur behind the drum.',
        clinicalNote: 'Never insert cotton swabs into a child’s ear canal.',
      },
      {
        number: 2,
        xPercent: 45,
        yPercent: 47,
        label: 'Tympanic Membrane (Eardrum)',
        plainExplanation:
          'A thin translucent membrane that vibrates with sound. When fluid builds up behind it, the eardrum bulges outward and causes throbbing pain.',
        clinicalNote: 'Pediatricians examine drum color and mobility with an otoscope.',
      },
      {
        number: 3,
        xPercent: 60,
        yPercent: 46,
        label: 'Middle Ear Space & Ossicles',
        plainExplanation:
          'Normally filled with air around three tiny hearing bones. After a nasal cold, trapped mucus here gives bacteria or viruses a warm pocket to grow.',
        clinicalNote: 'Mild muffled hearing often clears slowly over 2–4 weeks after fluid drains.',
      },
      {
        number: 4,
        xPercent: 64,
        yPercent: 72,
        label: 'Pediatric Eustachian Tube',
        plainExplanation:
          'In young children, this drainage tube sits shorter and flatter than in adults, making it easy for nasal congestion to block fluid from draining.',
        clinicalNote: 'As children grow past age 5, the tube tilts downward and infections drop sharply.',
      },
    ],
    featured: true,
    likes: 312,
    commentCount: 14,
    keyTakeaways: [
      'Most childhood middle ear infections follow a routine viral cold that swells the eustachian tube.',
      'Controlling pain with weight-based acetaminophen or ibuprofen helps children rest comfortably.',
      'For mild infections in children over age 2, doctors often recommend 48 hours of watchful waiting before antibiotics.',
    ],
    sections: {
      summary:
        'Acute otitis media happens when fluid gets trapped behind the eardrum and becomes inflamed. Because children’s eustachian tubes are narrower and more horizontal than adult tubes, even mild sniffles can block normal middle ear drainage.',
      symptoms: [
        'Ear tugging, irritability, or crying when lying flat at bedtime.',
        'Fever, restless sleep, or temporary trouble hearing quiet speech.',
        'Loss of appetite because swallowing changes middle ear pressure.',
      ],
      treatment:
        'Comfort comes first: weight-appropriate ibuprofen (for ages 6 months+) or acetaminophen, plus a warm damp cloth held gently against the outer ear. Children under 2 years, or those with severe pain or high fever, generally receive targeted antibiotics; older children with mild symptoms may recover naturally within 2–3 days.',
      whenToSeeDoctor:
        'Contact your pediatrician if ear pain lasts longer than 24–48 hours, if fever reaches 102.2°F (39°C), or if your child is under 6 months old.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Measure pain relief by your child’s current weight',
        description:
          'Use the dosing syringe included with liquid children’s medicine rather than household spoons.',
        visualType: 'care',
      },
      {
        stepNumber: 2,
        title: 'Keep nasal passages clear with saline spray',
        description:
          'Gentle saline drops help reduce swelling around the back-of-nose opening of the eustachian tube.',
        visualType: 'airway',
      },
      {
        stepNumber: 3,
        title: 'Re-check comfort after 48 hours',
        description:
          'If your pediatrician advised watchful waiting and pain or fever worsens at day two, follow up for an antibiotic prescription.',
        visualType: 'monitor',
      },
    ],
    redFlags: [
      'Seek immediate medical care if you notice redness or swelling behind the ear bone (mastoid), ear pushing outward, fluid/blood draining suddenly from the canal, stiff neck, or extreme drowsiness.',
    ],
    references: [
      {
        id: 'ref-ear-1',
        citation: 'Lieberthal AS, Carroll AE, et al. The Diagnosis and Management of Acute Otitis Media.',
        source: 'American Academy of Pediatrics (Pediatrics)',
        year: 2023,
      },
    ],
    comments: [],
  },
  {
    slug: 'migraine-aura-brain-pathways',
    title: 'Migraine Pathways Explained: Aura Waves, Triggers, and Early Relief',
    summary:
      'Trace how trigeminal nerve signaling and cortical spreading waves produce throbbing pain, light sensitivity, and visual aura.',
    topicSlug: 'neurology',
    topicName: 'Neurology',
    subTopicSlug: 'migraine',
    subTopicName: 'Migraine & Headaches',
    authorName: 'Hannah Brooks, MS',
    reviewerSlug: 'dr-samir-haddad',
    reviewerName: 'Dr. Samir Haddad',
    reviewerCredentials: 'MD, PhD',
    updatedAt: 'Oct 21, 2026',
    updatedIso: '2026-10-21',
    readMinutes: 6,
    hasInteractiveDiagram: true,
    diagramSvgVariant: 'migraine',
    diagramCaption: 'Fig 1. Visual cortex wave propagation and trigeminal pain pathway during migraine.',
    pins: [
      {
        number: 1,
        xPercent: 73,
        yPercent: 45,
        label: 'Occipital Visual Cortex (Aura Zone)',
        plainExplanation:
          'A slow electrical wave across the back of the brain temporarily alters vision, creating shimmering zigzags or blind spots for 15–45 minutes before pain starts.',
        clinicalNote: 'Not every migraine includes visual aura.',
      },
      {
        number: 2,
        xPercent: 34,
        yPercent: 44,
        label: 'Trigeminal Nerve Branches',
        plainExplanation:
          'Once activated, this major facial and head nerve releases inflammatory peptides like CGRP around outer brain membranes, amplifying throbbing pain.',
        clinicalNote: 'Modern CGRP-blocking medicines target this exact chemical messenger.',
      },
      {
        number: 3,
        xPercent: 49,
        yPercent: 25,
        label: 'Meningeal Pain-Sensitive Vessels',
        plainExplanation:
          'Brain tissue itself cannot feel pain, but blood vessels in its protective covering become hypersensitive—explaining why bending over worsens throbbing.',
        clinicalNote: 'Early acute treatment works best before central pain pathways amplify.',
      },
      {
        number: 4,
        xPercent: 45,
        yPercent: 68,
        label: 'Brainstem Sensory Relay',
        plainExplanation:
          'Signals passing through the brainstem trigger nausea, neck stiffness, and heightened sensitivity to bright screens and everyday sounds.',
        clinicalNote: 'Resting in a cool, dark room reduces brainstem sensory overload.',
      },
    ],
    featured: true,
    likes: 264,
    commentCount: 11,
    keyTakeaways: [
      'Migraine is a distinct neurological sensory disorder—not simply a tension headache.',
      'Taking acute migraine medication at the first mild hint of aura or pressure dramatically improves relief.',
      'Consistent sleep and meal timing stabilize the migraine threshold better than strict food bans.',
    ],
    sections: {
      summary:
        'A migraine attack unfolds in phases over hours or days: early prodrome signals (yawning, neck tightness, cravings), optional aura, moderate-to-severe throbbing headache, and a drained postdrome phase. Understanding the nerve cascade helps you interrupt attacks early.',
      symptoms: [
        'One-sided or bilateral pulsating headache worsened by routine movement or stairs.',
        'Sensitivity to light (photophobia), sound (phonophobia), and nausea.',
        'Temporary shimmering arcs, tingling in one hand, or word-finding pauses during aura.',
      ],
      treatment:
        'Acute relief uses triptans, gepants (CGRP blockers), or targeted anti-inflammatories taken promptly at onset. If attacks happen four or more days per month, daily or monthly preventive therapies reduce baseline nerve excitability.',
      whenToSeeDoctor:
        'Consult a clinician if headaches disrupt work or family life, require painkillers more than twice weekly, or change pattern after age 50.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Treat at the earliest warning cue',
        description:
          'Take prescribed acute medication when pain is still mild rather than waiting to see if it passes.',
        visualType: 'trigger',
      },
      {
        stepNumber: 2,
        title: 'Keep wake times steady within 45 minutes',
        description:
          'Sleeping in late on weekends can trigger "let-down" migraines by shifting circadian brain chemistry.',
        visualType: 'lifestyle',
      },
    ],
    redFlags: [
      'Call emergency services immediately for a sudden "thunderclap" headache peaking within 60 seconds, headache with fever and stiff neck, new weakness, confusion, or slurred speech.',
    ],
    references: [
      {
        id: 'ref-mig-1',
        citation: 'American Headache Society. Consensus Statement on Integrating New Migraine Treatments into Clinical Practice.',
        source: 'Headache: The Journal of Head and Face Pain',
        year: 2024,
      },
    ],
    comments: [],
  },
  {
    slug: 'atrial-fibrillation-rhythm-guide',
    title: 'Atrial Fibrillation Explained: Irregular Heartbeats and Stroke Protection',
    summary:
      'Learn how chaotic electrical signals in the upper chambers alter blood flow and why anticoagulants protect against clots.',
    topicSlug: 'cardiology',
    topicName: 'Cardiology',
    subTopicSlug: 'arrhythmia',
    subTopicName: 'Arrhythmia',
    authorName: 'Dr. Ananya Patel',
    authorSlug: 'dr-ananya-patel',
    reviewerSlug: 'dr-ananya-patel',
    reviewerName: 'Dr. Ananya Patel',
    reviewerCredentials: 'MBBS, MD, FACC',
    updatedAt: 'Oct 14, 2026',
    updatedIso: '2026-10-14',
    readMinutes: 6,
    hasInteractiveDiagram: false,
    diagramImageUrl: '/src/assets/images/diagram_heart_hypertension_1796233438400.jpg',
    diagramCaption: 'Fig 1. Upper and lower cardiac chambers involved in atrial electrical conduction.',
    pins: [],
    featured: false,
    likes: 198,
    commentCount: 9,
    keyTakeaways: [
      'Atrial fibrillation (AFib) causes upper heart chambers to quiver rather than squeeze smoothly.',
      'Even brief AFib episodes can allow blood to pool slightly in the left atrial appendage.',
      'Stroke risk assessment guides whether daily blood thinners are recommended.',
    ],
    sections: {
      summary:
        'Normally, a single natural pacemaker node sets a crisp, steady heartbeat. In atrial fibrillation, rapid disorganized signals fire around the upper chambers (atria), making the pulse feel irregular or fluttery.',
      symptoms: [
        'Fluttering, racing, or skipped-beat sensation in the chest.',
        'Unusual fatigue when climbing stairs or briskly walking.',
        'Lightheadedness or shortness of breath—though some people feel no symptoms at all.',
      ],
      treatment:
        'Care focuses on three pillars: preventing blood clots with tailored anticoagulation when indicated, controlling heart rate or restoring normal rhythm, and treating contributing factors such as sleep apnea or high blood pressure.',
      whenToSeeDoctor:
        'Arrange an ECG if a smartwatch or home cuff repeatedly flags an irregular rhythm or if fluttering episodes recur.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Check your radial pulse for 30 seconds',
        description:
          'Notice whether beats arrive in an even march or an unpredictable, irregular pattern.',
        visualType: 'monitor',
      },
      {
        stepNumber: 2,
        title: 'Address blood pressure and sleep quality',
        description:
          'Treating hypertension and sleep apnea lowers atrial stretch and reduces AFib recurrences.',
        visualType: 'pressure',
      },
    ],
    redFlags: [
      'Seek emergency help immediately for chest pain, fainting, severe breathlessness, or sudden facial drooping, arm weakness, or speech difficulty.',
    ],
    references: [
      {
        id: 'ref-af-1',
        citation: 'Joglar JA, Chung MK, et al. ACC/AHA/ACCP/HRS Guideline for the Diagnosis and Management of Atrial Fibrillation.',
        source: 'Circulation',
        year: 2024,
      },
    ],
    comments: [],
  },
  {
    slug: 'gerd-acid-reflux-mechanics',
    title: 'Acid Reflux & GERD: How the Esophageal Valve Protects Your Throat',
    summary:
      'See how the lower esophageal sphincter opens and closes, why late meals trigger heartburn, and simple posture shifts that calm reflux.',
    topicSlug: 'gastroenterology',
    topicName: 'Gastroenterology',
    subTopicSlug: 'gerd-reflux',
    subTopicName: 'Acid Reflux & GERD',
    authorName: 'Dr. Kenji Tanaka',
    authorSlug: 'dr-kenji-tanaka',
    reviewerSlug: 'dr-kenji-tanaka',
    reviewerName: 'Dr. Kenji Tanaka',
    reviewerCredentials: 'MD, FACP',
    updatedAt: 'Oct 08, 2026',
    updatedIso: '2026-10-08',
    readMinutes: 5,
    hasInteractiveDiagram: true,
    diagramSvgVariant: 'gut',
    diagramCaption: 'Fig 1. Esophageal sphincter, diaphragm pinch, and gastric acid zone.',
    pins: [
      {
        number: 1,
        xPercent: 48,
        yPercent: 25,
        label: 'Esophageal Lining',
        plainExplanation:
          'Unlike the stomach, the food pipe lacks a thick protective mucus coat, so splashed acid irritates it quickly and creates burning heartburn.',
        clinicalNote: 'Chronic unbuffered acid exposure can inflame lower esophageal tissue.',
      },
      {
        number: 2,
        xPercent: 49,
        yPercent: 48,
        label: 'Lower Esophageal Sphincter (Valve)',
        plainExplanation:
          'A muscular ring that relaxes briefly to let food drop into the stomach, then squeezes shut to keep digestive acid below.',
        clinicalNote: 'Large high-fat meals and nicotine temporarily relax this muscular valve.',
      },
      {
        number: 3,
        xPercent: 60,
        yPercent: 68,
        label: 'Stomach Acid Pool',
        plainExplanation:
          'Lying flat right after dinner allows the acidic meal pool to press directly against the valve instead of resting lower in the stomach.',
        clinicalNote: 'Waiting 3 hours before bedtime reduces nighttime reflux episodes significantly.',
      },
    ],
    featured: false,
    likes: 215,
    commentCount: 8,
    keyTakeaways: [
      'Elevating the head of your bed and waiting 3 hours after dinner reduces nighttime reflux naturally.',
      'Left-side sleeping positions the stomach below the esophageal opening.',
      'Persistent reflux should be evaluated rather than masked indefinitely with antacids.',
    ],
    sections: {
      summary:
        'Gastroesophageal reflux disease (GERD) occurs when stomach acid repeatedly flows upward past a relaxed lower esophageal sphincter. Over time, frequent acid exposure irritates the food pipe lining and can cause heartburn, sour taste, or morning throat clearing.',
      symptoms: [
        'Burning warmth behind the breastbone after large meals or when bending forward.',
        'Sour or bitter liquid rising into the throat when lying down.',
        'Chronic dry cough or hoarse voice first thing in the morning.',
      ],
      treatment:
        'Mild symptoms respond to meal spacing, sleeping on the left side or on a wedge pillow, and occasional antacids or H2 blockers. Frequent reflux is commonly treated with a time-limited course of proton pump inhibitors (PPIs) guided by your doctor.',
      whenToSeeDoctor:
        'Consult your doctor if heartburn occurs more than twice weekly for several weeks or returns immediately after stopping over-the-counter acid reducers.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Finish dinner three hours before sleep',
        description:
          'Giving your stomach time to empty keeps acid levels low when you lie horizontal.',
        visualType: 'lifestyle',
      },
      {
        stepNumber: 2,
        title: 'Sleep on your left side',
        description:
          'Anatomy places the stomach pouch lower on the left, keeping acid pooled away from the esophageal valve.',
        visualType: 'care',
      },
    ],
    redFlags: [
      'Seek prompt evaluation for trouble swallowing, food feeling stuck in the chest, unexplained weight loss, black tarry stools, or any chest pressure resembling heart pain.',
    ],
    references: [
      {
        id: 'ref-gerd-1',
        citation: 'Katz PO, Dunbar KB, et al. ACG Clinical Guideline for the Diagnosis and Management of Gastroesophageal Reflux Disease.',
        source: 'American Journal of Gastroenterology',
        year: 2023,
      },
    ],
    comments: [],
  },
  {
    slug: 'knee-osteoarthritis-cartilage-care',
    title: 'Knee Osteoarthritis: Cartilage Cushioning and Joint-Safe Strength',
    summary:
      'Discover why gentle strength training nourishes joint cartilage like a sponge and reduces stiffness without worsening wear.',
    topicSlug: 'orthopedics',
    topicName: 'Orthopedics',
    subTopicSlug: 'knee-osteoarthritis',
    subTopicName: 'Knee Osteoarthritis',
    authorName: 'Dr. Samir Haddad',
    authorSlug: 'dr-samir-haddad',
    reviewerSlug: 'dr-samir-haddad',
    reviewerName: 'Dr. Samir Haddad',
    reviewerCredentials: 'MD, PhD',
    updatedAt: 'Oct 02, 2026',
    updatedIso: '2026-10-02',
    readMinutes: 5,
    hasInteractiveDiagram: true,
    diagramSvgVariant: 'joint',
    diagramCaption: 'Fig 1. Knee joint cartilage surfaces, meniscus cushion, and synovial fluid capsule.',
    pins: [
      {
        number: 1,
        xPercent: 50,
        yPercent: 34,
        label: 'Articular Cartilage Cap',
        plainExplanation:
          'Smooth, glistening tissue covering bone ends. Cartilage has no direct blood vessels—it absorbs nutrients when compressed and released during gentle movement.',
        clinicalNote: 'Complete bed rest actually starves joint cartilage of nutrient exchange.',
      },
      {
        number: 2,
        xPercent: 49,
        yPercent: 54,
        label: 'Meniscus Shock Absorber',
        plainExplanation:
          'C-shaped fibrocartilage pads spread body weight evenly across the shinbone so stress does not concentrate in one tender spot.',
        clinicalNote: 'Strong thigh muscles absorb shock before it reaches the meniscus.',
      },
      {
        number: 3,
        xPercent: 30,
        yPercent: 52,
        label: 'Synovial Joint Capsule',
        plainExplanation:
          'Produces lubricating synovial fluid. Mild inflammation inside this lining causes morning stiffness and occasional warm swelling.',
        clinicalNote: 'Topical NSAID gels target capsule inflammation locally.',
      },
    ],
    featured: false,
    likes: 187,
    commentCount: 7,
    keyTakeaways: [
      'Cartilage depends on rhythmic movement to circulate lubricating synovial fluid.',
      'Building quadriceps and hip strength acts like natural suspension around an arthritic knee.',
      'Even modest weight reduction lowers knee joint force fourfold with every step.',
    ],
    sections: {
      summary:
        'Osteoarthritis involves gradual thinning of smooth joint cartilage alongside mild inflammation in the surrounding joint lining. Contrary to old myths, protected movement strengthens supporting muscles and eases stiffness far better than resting all day.',
      symptoms: [
        'Brief stiffness lasting under 30 minutes upon waking or standing after sitting.',
        'Deep aching around the kneecap when climbing stairs or walking downhill.',
        'Subtle crunching sensation (crepitus) or mild swelling after heavy activity.',
      ],
      treatment:
        'First-line care centers on physical therapy, cycling or pool walking, topical anti-inflammatory gels, and supportive footwear. Targeted injections or surgical options are considered only if conservative care no longer maintains comfort.',
      whenToSeeDoctor:
        'See a clinician if knee pain interrupts walking basic distances or causes your knee to feel unstable.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Warm up gently before standing walks',
        description:
          'Ten seated knee extensions circulate joint fluid before putting full body weight on the knee.',
        visualType: 'care',
      },
      {
        stepNumber: 2,
        title: 'Strengthen thighs and glutes twice weekly',
        description:
          'Strong surrounding muscles offload cartilage surfaces during stair climbs.',
        visualType: 'lifestyle',
      },
    ],
    redFlags: [
      'Seek urgent medical care if a knee becomes suddenly hot, visibly red, severely swollen overnight, or accompanied by fever—or if you cannot bear any weight after a twist or fall.',
    ],
    references: [
      {
        id: 'ref-oa-1',
        citation: 'Kolasinski SL, Neogi T, et al. American College of Rheumatology Guideline for the Management of Osteoarthritis of the Hand, Hip, and Knee.',
        source: 'Arthritis & Rheumatology',
        year: 2023,
      },
    ],
    comments: [],
  },
  {
    slug: 'childhood-fever-home-care',
    title: 'Childhood Fever Guide: Accurate Readings, Hydration, and When to Call',
    summary:
      'Why fever is often a helpful immune response, which thermometers are reliable by age, and the clear red flags every parent should know.',
    topicSlug: 'pediatrics',
    topicName: 'Pediatrics',
    subTopicSlug: 'childhood-fever',
    subTopicName: 'Childhood Fever',
    authorName: 'Hannah Brooks, MS',
    reviewerSlug: 'dr-marcus-okafor',
    reviewerName: 'Dr. Marcus Okafor',
    reviewerCredentials: 'MD, FAAP',
    updatedAt: 'Sep 25, 2026',
    updatedIso: '2026-09-25',
    readMinutes: 4,
    hasInteractiveDiagram: false,
    diagramCaption: 'Fig 1. Core temperature measurement and hydration monitoring guidance.',
    pins: [],
    featured: false,
    likes: 231,
    commentCount: 12,
    keyTakeaways: [
      'Treat your child’s discomfort rather than chasing a specific number on the thermometer.',
      'A fever of 100.4°F (38°C) or higher in a baby under 3 months always warrants immediate evaluation.',
      'Small, frequent sips of fluids prevent dehydration during fever.',
    ],
    sections: {
      summary:
        'Fever itself is not an illness—it is a natural thermostat shift helping the immune system slow viral and bacterial growth. How a child acts, drinks, and breathes matters far more than whether a temperature reads 101°F or 102.5°F.',
      symptoms: [
        'Warm forehead, flushed cheeks, chills, or mild fussiness.',
        'Faster heart rate and breathing while temperature rises.',
        'Temporary dip in appetite while continuing to accept fluids.',
      ],
      treatment:
        'Dress your child in one light layer, offer cool sips or popsicles frequently, and use weight-based acetaminophen or ibuprofen if they seem uncomfortable or achy. Avoid cold baths or rubbing alcohol.',
      whenToSeeDoctor:
        'Call your pediatrician if fever lasts more than 3 days, returns after disappearing for 24 hours, or if your child seems unusually hard to wake.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Choose an age-appropriate thermometer',
        description:
          'Digital rectal thermometers remain most accurate under age 3; oral digital probes work reliably for cooperative older children.',
        visualType: 'monitor',
      },
      {
        stepNumber: 2,
        title: 'Track wet diapers and fluid intake',
        description:
          'Consistent urination every 6–8 hours shows hydration is on track.',
        visualType: 'care',
      },
    ],
    redFlags: [
      'Seek immediate medical care for any fever ≥100.4°F (38°C) in an infant under 3 months old, difficulty breathing, non-blanching purple rash spots, stiff neck, or extreme lethargy.',
    ],
    references: [
      {
        id: 'ref-fev-1',
        citation: 'Sullivan JE, Farrar HC. Fever and Antipyretic Use in Children.',
        source: 'American Academy of Pediatrics Clinical Report',
        year: 2024,
      },
    ],
    comments: [],
  },
  {
    slug: 'thyroid-tsh-hormone-loop',
    title: 'Understanding Your Thyroid Panel: TSH, Free T4, and Everyday Energy',
    summary:
      'Decode the feedback loop between your brain’s pituitary gland and your thyroid butterfly gland so lab results make clear sense.',
    topicSlug: 'endocrinology',
    topicName: 'Endocrinology',
    subTopicSlug: 'thyroid-disorders',
    subTopicName: 'Thyroid Health',
    authorName: 'Liam Gallagher, RN',
    reviewerSlug: 'dr-kenji-tanaka',
    reviewerName: 'Dr. Kenji Tanaka',
    reviewerCredentials: 'MD, FACP',
    updatedAt: 'Sep 17, 2026',
    updatedIso: '2026-09-17',
    readMinutes: 5,
    hasInteractiveDiagram: false,
    diagramCaption: 'Fig 1. Pituitary TSH and thyroid hormone feedback loop.',
    pins: [],
    featured: false,
    likes: 174,
    commentCount: 6,
    keyTakeaways: [
      'High TSH usually means an underactive thyroid (the brain is shouting louder to prompt hormone output).',
      'Low TSH usually points to an overactive thyroid (the brain dials back its signal).',
      'Take morning thyroid hormone pills with plain water 30–60 minutes before breakfast or coffee.',
    ],
    sections: {
      summary:
        'Your thyroid acts like the body’s metabolic thermostat. When thyroid hormone (T4) runs low, the pituitary gland increases Thyroid-Stimulating Hormone (TSH) to nudge the thyroid to work harder—which is why TSH and T4 move in opposite directions.',
      symptoms: [
        'Underactive thyroid (hypothyroidism): persistent fatigue, feeling cold, dry skin, constipation.',
        'Overactive thyroid (hyperthyroidism): racing pulse, warm sweating, tremor, unintended weight loss.',
      ],
      treatment:
        'Hypothyroidism is smoothly managed with daily levothyroxine matched to morning lab draws. Hyperthyroidism options include antithyroid medications, beta blockers for pulse comfort, or targeted specialist therapies.',
      whenToSeeDoctor:
        'Ask your clinician for a TSH check if fatigue, unexplained weight shifts, or neck fullness persist for several weeks.',
    },
    steps: [
      {
        stepNumber: 1,
        title: 'Take levothyroxine with plain water only',
        description:
          'Calcium, iron, and espresso bind thyroid tablets in the gut—space supplements four hours apart.',
        visualType: 'care',
      },
      {
        stepNumber: 2,
        title: 'Repeat labs 6–8 weeks after any dose change',
        description:
          'TSH takes several weeks to settle into a steady new equilibrium.',
        visualType: 'monitor',
      },
    ],
    redFlags: [
      'Seek urgent care for rapid irregular heartbeat with chest pain, high fever with confusion, or sudden trouble swallowing/breathing from rapid neck swelling.',
    ],
    references: [
      {
        id: 'ref-thy-1',
        citation: 'American Thyroid Association. Clinical Practice Guidelines for Hypothyroidism and Thyroid Testing.',
        source: 'Thyroid Journal',
        year: 2024,
      },
    ],
    comments: [],
  },
];

export const QUICK_TOPICS_HERO = [
  { label: 'Heart Health', topicSlug: 'cardiology' },
  { label: 'Skin', topicSlug: 'dermatology' },
  { label: 'Child Care', topicSlug: 'pediatrics' },
  { label: 'Diabetes', topicSlug: 'endocrinology' },
  { label: 'Breathing', topicSlug: 'pulmonology' },
];
