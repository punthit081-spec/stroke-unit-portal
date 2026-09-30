import type { StrokeTerritory } from "@/types/stroke";

export const strokeTerritories: StrokeTerritory[] = [
  {
    id: "left-mca",
    titleThai: "หลอดเลือดสมองส่วนกลางซ้าย",
    titleEnglish: "Left Middle Cerebral Artery",
    shortLabel: "Left MCA",
    territory: "Anterior circulation",
    summary:
      "Typical findings may include right face/arm-predominant weakness, sensory change, visual field deficit, and aphasia when the left hemisphere is dominant. Presentation depends on lesion size, cortical involvement, collateral circulation, and timing.",
    commonFindings: [
      {
        category: "motor",
        labelThai: "อ่อนแรงใบหน้า/แขนขวาเด่นกว่าขา",
        labelEnglish: "Right face/arm weakness greater than leg",
        description:
          "Often associated with lateral frontal motor cortex or corticospinal pathway involvement."
      },
      {
        category: "speech",
        labelThai: "ความผิดปกติด้านภาษา",
        labelEnglish: "Aphasia",
        description:
          "May occur when the dominant hemisphere language network is affected; type varies by lesion location."
      },
      {
        category: "vision",
        labelThai: "ลานสายตาผิดปกติ",
        labelEnglish: "Visual field defect",
        description:
          "Contralateral homonymous field loss can occur with optic radiation involvement."
      },
      {
        category: "swallowing",
        labelThai: "กลืนลำบาก",
        labelEnglish: "Dysphagia",
        description:
          "Screening is important because cortical and subcortical strokes may impair safe swallowing."
      }
    ],
    nursingConcerns: [
      "Perform dysphagia screening according to local protocol before oral intake.",
      "Monitor communication barriers; aphasia does not equal impaired cognition.",
      "Watch for neurological deterioration, headache, vomiting, or reduced consciousness.",
      "Support neglect-safe positioning and limb protection if sensory loss is present."
    ],
    localizationPearls: [
      "Face/arm greater than leg pattern favors MCA over ACA territory.",
      "Aphasia points toward dominant hemisphere network involvement.",
      "Gaze preference can occur in larger hemispheric strokes, but it is not specific alone."
    ],
    cautionNotes: [
      "Dominant language hemisphere is usually left-sided but should not be assumed in every learner-facing scenario.",
      "Treatment eligibility must follow local stroke protocol and physician decision-making."
    ],
    reviewRequired: true,
    color: "#37d7ff",
    accentColor: "#ff6b5f"
  },
  {
    id: "right-mca",
    titleThai: "หลอดเลือดสมองส่วนกลางขวา",
    titleEnglish: "Right Middle Cerebral Artery",
    shortLabel: "Right MCA",
    territory: "Anterior circulation",
    summary:
      "Typical findings may include left face/arm-predominant weakness, sensory change, visuospatial impairment, and neglect. Clinical presentation varies with exact cortical and subcortical involvement.",
    commonFindings: [
      {
        category: "motor",
        labelThai: "อ่อนแรงใบหน้า/แขนซ้ายเด่นกว่าขา",
        labelEnglish: "Left face/arm weakness greater than leg",
        description:
          "Often reflects lateral motor cortex or descending pathway involvement."
      },
      {
        category: "neglect",
        labelThai: "ภาวะละเลยครึ่งซีก",
        labelEnglish: "Neglect",
        description:
          "Right parietal network injury may cause reduced attention to the left side of space or body."
      },
      {
        category: "cognition",
        labelThai: "การรับรู้มิติสัมพันธ์ผิดปกติ",
        labelEnglish: "Visuospatial impairment",
        description:
          "May affect scanning, body awareness, and safety during transfers or feeding."
      },
      {
        category: "vision",
        labelThai: "ลานสายตาผิดปกติ",
        labelEnglish: "Visual field defect",
        description:
          "Contralateral field loss may coexist with neglect and can be missed without careful testing."
      }
    ],
    nursingConcerns: [
      "Use structured observation for neglect, unsafe transfers, and unrecognized limb position.",
      "Place essential items within the attended visual field while still cueing safe scanning.",
      "Assess swallowing and aspiration risk before oral intake.",
      "Reinforce fall prevention because anosognosia or neglect can reduce safety awareness."
    ],
    localizationPearls: [
      "Neglect is a strong clue for right hemisphere cortical network involvement.",
      "Face/arm greater than leg pattern still favors MCA distribution.",
      "Severe right MCA stroke can present with deceptively fluent speech but poor awareness."
    ],
    cautionNotes: [
      "Neglect and visual field loss are different phenomena and can coexist.",
      "Use cautious educational wording; bedside localization needs full neurological examination."
    ],
    reviewRequired: true,
    color: "#4e8cff",
    accentColor: "#ff8a95"
  },
  {
    id: "aca",
    titleThai: "หลอดเลือดสมองส่วนหน้า",
    titleEnglish: "Anterior Cerebral Artery",
    shortLabel: "ACA",
    territory: "Anterior circulation",
    summary:
      "ACA territory involvement often produces contralateral leg-predominant weakness or sensory change. Frontal network findings such as abulia, executive dysfunction, or urinary symptoms may appear depending on lesion extent.",
    commonFindings: [
      {
        category: "motor",
        labelThai: "ขาอ่อนแรงเด่นกว่าแขน",
        labelEnglish: "Leg weakness greater than arm",
        description:
          "Medial frontal motor areas represent the lower limb and are commonly emphasized in ACA localization teaching."
      },
      {
        category: "cognition",
        labelThai: "เฉื่อยชา/เริ่มกิจกรรมลดลง",
        labelEnglish: "Abulia",
        description:
          "May occur with medial frontal or cingulate involvement."
      },
      {
        category: "cognition",
        labelThai: "การบริหารจัดการลดลง",
        labelEnglish: "Executive dysfunction",
        description:
          "Planning, initiation, attention, and judgment may be affected."
      },
      {
        category: "sensory",
        labelThai: "ความรู้สึกขาผิดปกติ",
        labelEnglish: "Contralateral leg sensory change",
        description:
          "Sensory findings depend on medial parietal involvement."
      }
    ],
    nursingConcerns: [
      "Screen transfer safety because leg weakness can be underestimated when arm function looks preserved.",
      "Monitor urinary urgency or incontinence as part of functional care planning.",
      "Use cueing and structured routines when initiation is reduced.",
      "Prevent falls during early mobilization and toileting."
    ],
    localizationPearls: [
      "Leg greater than arm weakness suggests ACA more than MCA.",
      "Apathy or abulia can be neurological, not simply low motivation.",
      "Bilateral ACA involvement can be much more severe than a small unilateral lesion."
    ],
    cautionNotes: [
      "Urinary symptoms are not specific and require broader clinical interpretation.",
      "Behavioral findings should be interpreted with medication, delirium, and metabolic causes in mind."
    ],
    reviewRequired: true,
    color: "#64f0c8",
    accentColor: "#ffc15a"
  },
  {
    id: "pca",
    titleThai: "หลอดเลือดสมองส่วนหลัง",
    titleEnglish: "Posterior Cerebral Artery",
    shortLabel: "PCA",
    territory: "Posterior circulation",
    summary:
      "PCA territory strokes commonly affect visual pathways and occipital cortex. Depending on thalamic, temporal, or splenial involvement, sensory symptoms, memory disturbance, or higher visual processing problems may occur.",
    commonFindings: [
      {
        category: "vision",
        labelThai: "ลานสายตาครึ่งซีกผิดปกติ",
        labelEnglish: "Homonymous hemianopia",
        description:
          "Contralateral visual field loss is a classic PCA-associated teaching feature."
      },
      {
        category: "cognition",
        labelThai: "การจำหรือการรับรู้ภาพผิดปกติ",
        labelEnglish: "Memory or visual recognition difficulty",
        description:
          "Temporal or occipitotemporal involvement may affect memory or visual recognition."
      },
      {
        category: "sensory",
        labelThai: "อาการรับความรู้สึกผิดปกติจากธาลามัส",
        labelEnglish: "Thalamic sensory symptoms",
        description:
          "Thalamic involvement can produce sensory loss, pain, or altered perception."
      },
      {
        category: "coordination",
        labelThai: "เวียนศีรษะหรือทรงตัวผิดปกติในบางราย",
        labelEnglish: "Dizziness or imbalance in some posterior circulation cases",
        description:
          "Symptoms overlap with broader posterior circulation syndromes and need careful assessment."
      }
    ],
    nursingConcerns: [
      "Assess visual field safety during mobility, reading, meals, and call-bell use.",
      "Provide environmental scanning cues and reduce clutter.",
      "Monitor for posterior circulation warning signs such as worsening consciousness, diplopia, severe vertigo, or new dysphagia.",
      "Document visual deficits clearly for rehabilitation planning."
    ],
    localizationPearls: [
      "Prominent visual field deficit with minimal weakness can suggest PCA territory.",
      "Thalamic involvement can make PCA presentations less purely visual.",
      "Posterior circulation symptoms can be subtle and are sometimes underrecognized."
    ],
    cautionNotes: [
      "Vertigo and dizziness have many non-stroke causes; context and examination are essential.",
      "Posterior circulation treatment pathways must follow local protocol."
    ],
    reviewRequired: true,
    color: "#b08cff",
    accentColor: "#37d7ff"
  },
  {
    id: "vertebrobasilar",
    titleThai: "ระบบหลอดเลือดเวอร์ทีโบรเบซิลาร์",
    titleEnglish: "Vertebrobasilar System",
    shortLabel: "VB",
    territory: "Posterior circulation",
    summary:
      "Vertebrobasilar ischemia may involve brainstem, cerebellum, thalamus, or occipital territories. Presentations can include diplopia, dysphagia, ataxia, vertigo, crossed findings, or reduced consciousness in severe cases.",
    commonFindings: [
      {
        category: "cranialNerve",
        labelThai: "เส้นประสาทสมองผิดปกติ",
        labelEnglish: "Cranial nerve findings",
        description:
          "Diplopia, dysarthria, facial weakness, or altered eye movements may suggest brainstem involvement."
      },
      {
        category: "coordination",
        labelThai: "เสียการทรงตัว/เดินเซ",
        labelEnglish: "Ataxia",
        description:
          "Cerebellar or brainstem pathways may be affected."
      },
      {
        category: "swallowing",
        labelThai: "กลืนลำบาก",
        labelEnglish: "Dysphagia",
        description:
          "Bulbar pathway involvement can increase aspiration risk."
      },
      {
        category: "cognition",
        labelThai: "ระดับความรู้สึกตัวลดลงในรายรุนแรง",
        labelEnglish: "Reduced consciousness in severe cases",
        description:
          "Basilar artery involvement can be life-threatening and requires urgent escalation."
      }
    ],
    nursingConcerns: [
      "Treat new dysphagia, wet voice, or weak cough as high-risk findings until assessed.",
      "Escalate reduced consciousness, respiratory pattern change, or sudden severe neurological worsening.",
      "Use fall precautions because vertigo and ataxia can be profound.",
      "Monitor airway and aspiration risk closely in suspected bulbar involvement."
    ],
    localizationPearls: [
      "Crossed findings suggest brainstem localization.",
      "Diplopia, dysphagia, dysarthria, ataxia, and vertigo cluster around posterior circulation teaching.",
      "Severe basilar syndromes can worsen quickly and may not present with typical cortical signs."
    ],
    cautionNotes: [
      "Posterior circulation symptoms can mimic vestibular and metabolic disorders.",
      "Urgency and treatment decisions must follow local stroke pathway and specialist assessment."
    ],
    reviewRequired: true,
    color: "#ffc15a",
    accentColor: "#64f0c8"
  },
  {
    id: "brainstem",
    titleThai: "ก้านสมอง",
    titleEnglish: "Brainstem",
    shortLabel: "Stem",
    territory: "Posterior circulation",
    summary:
      "Brainstem localization often uses crossed motor-sensory or cranial nerve findings. Dysphagia, diplopia, dysarthria, ataxia, respiratory concern, and altered consciousness can appear depending on level and severity.",
    commonFindings: [
      {
        category: "cranialNerve",
        labelThai: "อาการจากเส้นประสาทสมอง",
        labelEnglish: "Cranial nerve deficits",
        description:
          "Eye movement abnormality, facial weakness, dysarthria, or swallowing problems may occur."
      },
      {
        category: "motor",
        labelThai: "อาการไขว้ข้าง",
        labelEnglish: "Crossed findings",
        description:
          "Ipsilateral cranial nerve signs with contralateral limb findings are a classic brainstem clue."
      },
      {
        category: "swallowing",
        labelThai: "กลืนลำบากและสำลักง่าย",
        labelEnglish: "Dysphagia and aspiration risk",
        description:
          "Bulbar dysfunction can compromise airway safety."
      },
      {
        category: "coordination",
        labelThai: "เดินเซ/แขนขาไม่ประสาน",
        labelEnglish: "Ataxia",
        description:
          "Cerebellar pathway involvement can produce prominent coordination deficits."
      }
    ],
    nursingConcerns: [
      "Prioritize airway observation, swallow safety, and escalation for reduced consciousness.",
      "Monitor respiratory effort, voice quality, cough strength, and secretion handling.",
      "Use assisted mobility until ataxia and diplopia are assessed.",
      "Document cranial nerve-related findings precisely for handoff."
    ],
    localizationPearls: [
      "Cranial nerve signs plus long-tract limb signs strongly suggest brainstem involvement.",
      "Small brainstem lesions can produce disproportionate swallowing or eye movement problems.",
      "Worsening consciousness is a high-risk sign in posterior circulation stroke education."
    ],
    cautionNotes: [
      "Brainstem syndromes are complex and require expert review in educational material.",
      "Do not infer exact arterial branch from simplified findings alone."
    ],
    reviewRequired: true,
    color: "#ff9d5a",
    accentColor: "#37d7ff"
  },
  {
    id: "cerebellum",
    titleThai: "สมองน้อย",
    titleEnglish: "Cerebellum",
    shortLabel: "Cerebellum",
    territory: "Posterior circulation",
    summary:
      "Cerebellar infarction may present with ataxia, vertigo, nausea, vomiting, dysmetria, nystagmus, or headache. Large infarcts can cause edema and brainstem compression, so deterioration monitoring is important.",
    commonFindings: [
      {
        category: "coordination",
        labelThai: "เสียการประสานงาน",
        labelEnglish: "Dysmetria or limb ataxia",
        description:
          "Finger-nose or heel-shin testing may reveal ipsilateral coordination difficulty."
      },
      {
        category: "coordination",
        labelThai: "เวียนศีรษะ คลื่นไส้ อาเจียน",
        labelEnglish: "Vertigo, nausea, vomiting",
        description:
          "Cerebellar presentations can overlap with vestibular syndromes."
      },
      {
        category: "vision",
        labelThai: "ตากระตุก",
        labelEnglish: "Nystagmus",
        description:
          "May be present but is not specific without the broader exam."
      },
      {
        category: "cognition",
        labelThai: "ซึมลงในรายที่มีบวมมาก",
        labelEnglish: "Reduced consciousness with mass effect",
        description:
          "Large cerebellar infarcts can threaten the brainstem and fourth ventricle."
      }
    ],
    nursingConcerns: [
      "Escalate headache, vomiting, worsening drowsiness, or new cranial nerve findings.",
      "Use strict fall precautions and assisted ambulation.",
      "Monitor hydration and aspiration risk when vomiting is present.",
      "Watch for delayed edema in larger posterior fossa infarcts according to local practice."
    ],
    localizationPearls: [
      "Severe gait ataxia with relatively preserved strength can suggest cerebellar involvement.",
      "Posterior fossa space is limited, so swelling can be clinically important.",
      "Vertigo alone is not enough for stroke localization."
    ],
    cautionNotes: [
      "Differentiate peripheral vestibular syndromes through appropriate clinical assessment.",
      "Edema monitoring recommendations must be aligned with local stroke unit protocol."
    ],
    reviewRequired: true,
    color: "#64f0c8",
    accentColor: "#ff6b5f"
  },
  {
    id: "internal-capsule",
    titleThai: "แคปซูลภายใน / ลาคูนาร์",
    titleEnglish: "Internal Capsule / Lacunar Region",
    shortLabel: "Lacunar",
    territory: "Deep perforator circulation",
    summary:
      "Deep perforator strokes may produce lacunar syndromes such as pure motor, pure sensory, sensorimotor stroke, ataxic hemiparesis, or dysarthria-clumsy hand syndrome. Cortical signs such as aphasia or neglect are usually absent in classic lacunar teaching.",
    commonFindings: [
      {
        category: "motor",
        labelThai: "อ่อนแรงครึ่งซีกแบบค่อนข้างสม่ำเสมอ",
        labelEnglish: "Pure motor pattern",
        description:
          "Internal capsule involvement can produce dense face-arm-leg weakness."
      },
      {
        category: "sensory",
        labelThai: "ชาหรือรับความรู้สึกผิดปกติครึ่งซีก",
        labelEnglish: "Pure sensory pattern",
        description:
          "Thalamic or related deep sensory pathway involvement may produce sensory symptoms."
      },
      {
        category: "coordination",
        labelThai: "อ่อนแรงร่วมกับเดินเซ",
        labelEnglish: "Ataxic hemiparesis",
        description:
          "Deep pathway involvement may combine weakness and coordination difficulty."
      },
      {
        category: "speech",
        labelThai: "พูดไม่ชัดร่วมกับมือไม่คล่อง",
        labelEnglish: "Dysarthria-clumsy hand",
        description:
          "A recognized lacunar syndrome in educational stroke localization."
      }
    ],
    nursingConcerns: [
      "Do not underestimate functional impact when cognition and language appear preserved.",
      "Assess safe transfers because compact pathway lesions may cause substantial weakness.",
      "Continue dysphagia screening when dysarthria or facial weakness is present.",
      "Reinforce blood pressure, glucose, and secondary prevention education per local protocol."
    ],
    localizationPearls: [
      "Absence of cortical signs supports but does not prove lacunar localization.",
      "Face-arm-leg weakness without aphasia, neglect, or visual field deficit can fit internal capsule teaching.",
      "Small lesion size can still create major disability due to dense fiber packing."
    ],
    cautionNotes: [
      "Clinical syndromes do not replace imaging and specialist assessment.",
      "Deep perforator territory naming can vary across curricula."
    ],
    reviewRequired: true,
    color: "#ff6b5f",
    accentColor: "#ffc15a"
  },
  {
    id: "basal-ganglia",
    titleThai: "เบซัลแกงเกลีย",
    titleEnglish: "Basal Ganglia",
    shortLabel: "Basal ganglia",
    territory: "Deep perforator circulation",
    summary:
      "Basal ganglia strokes may produce motor pathway signs, movement or tone changes, cognitive-behavioral effects, or lacunar-like presentations depending on adjacent internal capsule and thalamic involvement.",
    commonFindings: [
      {
        category: "motor",
        labelThai: "อ่อนแรงจากทางเดินมอเตอร์ใกล้เคียง",
        labelEnglish: "Motor pathway involvement",
        description:
          "Weakness may reflect adjacent internal capsule or corona radiata involvement."
      },
      {
        category: "cognition",
        labelThai: "สมาธิหรือพฤติกรรมเปลี่ยนแปลง",
        labelEnglish: "Attention or behavioral change",
        description:
          "Frontal-subcortical circuit involvement may affect initiation and behavior."
      },
      {
        category: "speech",
        labelThai: "พูดไม่ชัด",
        labelEnglish: "Dysarthria",
        description:
          "May appear with subcortical motor pathway involvement."
      },
      {
        category: "sensory",
        labelThai: "รับความรู้สึกผิดปกติในบางราย",
        labelEnglish: "Sensory symptoms in some cases",
        description:
          "Symptoms depend on extension toward thalamic or internal capsule pathways."
      }
    ],
    nursingConcerns: [
      "Track motor changes carefully because small deep lesions can evolve clinically.",
      "Use clear cueing and structured routines if initiation is reduced.",
      "Assess swallowing when dysarthria, facial weakness, or reduced alertness is present.",
      "Plan rehabilitation support around tone, balance, and motor control."
    ],
    localizationPearls: [
      "Basal ganglia findings often overlap with internal capsule and deep perforator syndromes.",
      "Subcortical lesions may lack classic cortical signs.",
      "Behavioral change can reflect frontal-subcortical network disruption."
    ],
    cautionNotes: [
      "Basal ganglia stroke education should be reviewed for local terminology and imaging correlation.",
      "Movement disorder timing can vary and should not be oversimplified."
    ],
    reviewRequired: true,
    color: "#7edcff",
    accentColor: "#b08cff"
  }
];

export const getTerritoryById = (id: StrokeTerritory["id"]) =>
  strokeTerritories.find((territory) => territory.id === id) ?? strokeTerritories[0];
