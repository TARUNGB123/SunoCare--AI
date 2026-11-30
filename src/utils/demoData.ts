import type { ConsultationRecord, LanguageCode, StructuredSummary, TranscriptTurn } from '../types/consultation';

export interface DemoScriptScenario {
  id: string;
  label: string;
  language: LanguageCode;
  patientName: string;
  age: string;
  gender: string;
  mobile: string;
  sampleUtterances: string[];
  followUpReplies: Array<{
    question: string;
    englishQuestion: string;
    patientReply: string;
    englishReply: string;
  }>;
  summary: StructuredSummary;
}

export const DEMO_SCRIPT_SCENARIOS: DemoScriptScenario[] = [
  {
    id: 'demo-kn-ramesh',
    label: 'Ramesh Kumar (Kannada · Stomach Pain & Nausea)',
    language: 'kn',
    patientName: 'ರಮೇಶ್ ಕುಮಾರ್ (Ramesh Kumar)',
    age: '64',
    gender: 'ಪುರುಷ (Male)',
    mobile: '98450 11223',
    sampleUtterances: [
      'ನನಗೆ ನಿನ್ನೆ ಸಂಜೆ ಇಂದ ಹೊಟ್ಟೆ ನೋವು ಇದೆ ಮತ್ತು ವಾಕರಿಕೆ ಆಗುತ್ತಿದೆ.',
      'ಹೊಟ್ಟೆಯ ಮೇಲ್ಭಾಗದಲ್ಲಿ ನೋವು ಬಂದು ಹೋಗುತ್ತದೆ, ರಾತ್ರಿ ಊಟದ ನಂತರ ಹೆಚ್ಚಾಯಿತು.',
      'ವಾಂತಿ ಅಥವಾ ಜ್ವರ ಇಲ್ಲ. ನಾನು ಬಿಪಿ ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ, ಅಲರ್ಜಿ ಏನೂ ಇಲ್ಲ.',
    ],
    followUpReplies: [
      {
        question: 'ಹೊಟ್ಟೆಯ ಯಾವ ಭಾಗದಲ್ಲಿ ನೋವು ಇದೆ ಮತ್ತು ಏನಾದರೂ ತಿಂದ ನಂತರ ಹೆಚ್ಚಾಗುತ್ತದೆಯೇ?',
        englishQuestion: 'Which part of your stomach hurts, and does anything make it better or worse?',
        patientReply: 'ಹೊಟ್ಟೆಯ ಮೇಲ್ಭಾಗದಲ್ಲಿ ನೋವು ಬಂದು ಹೋಗುತ್ತದೆ, ರಾತ್ರಿ ಊಟದ ನಂತರ ಹೆಚ್ಚಾಯಿತು.',
        englishReply: 'Pain is in the upper stomach, comes and goes, and increased after dinner.',
      },
      {
        question: 'ನಿಮಗೆ ವಾಂತಿ ಅಥವಾ ಜ್ವರ ಏನಾದರೂ ಕಾಣಿಸಿಕೊಂಡಿದೆಯೇ? ನೀವು ಈಗಾಗಲೇ ಯಾವುದಾದರೂ ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದೀರಾ?',
        englishQuestion: 'Have you had vomiting or fever? Are you currently taking any medicines or have allergies?',
        patientReply: 'ವಾಂತಿ ಅಥವಾ ಜ್ವರ ಇಲ್ಲ. ನಾನು ಬಿಪಿ ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ, ಅಲರ್ಜಿ ಏನೂ ಇಲ್ಲ.',
        englishReply: 'No vomiting or fever. I take a daily blood pressure tablet, and I have no known allergies.',
      },
    ],
    summary: {
      chiefComplaint: {
        value: 'ನಿನ್ನೆ ಸಂಜೆಯಿಂದ ಹೊಟ್ಟೆ ನೋವು ಮತ್ತು ವಾಕರಿಕೆ (Stomach pain and nausea since yesterday evening)',
        verificationStatus: 'Patient Reported',
      },
      chiefComplaintEnglish: 'Stomach pain and nausea since yesterday evening',
      symptoms: [
        {
          symptom: 'Upper abdominal pain (ಹೊಟ್ಟೆ ನೋವು)',
          location: 'Upper stomach / epigastric region',
          duration: 'Since yesterday evening (~18 hours)',
          onset: 'Gradual onset in the evening',
          progression: 'Intermittent (comes and goes), worsened after dinner',
          verificationStatus: 'Patient Reported',
        },
        {
          symptom: 'Nausea (ವಾಕರಿಕೆ)',
          location: 'Upper gastrointestinal',
          duration: 'Since yesterday evening',
          onset: 'Co-occurring with stomach pain',
          progression: 'Persistent mild nausea without vomiting',
          verificationStatus: 'Patient Reported',
        },
      ],
      medicalHistory: {
        value: 'Hypertension (patient mentioned taking BP tablet)',
        verificationStatus: 'Patient Reported',
      },
      currentMedications: {
        value: 'Blood pressure tablet (specific medication name not stated by patient)',
        verificationStatus: 'Needs Clarification',
      },
      allergies: {
        status: 'None reported',
        details: 'Patient stated no known allergies.',
        verificationStatus: 'Patient Reported',
      },
      additionalInformation: {
        value: 'Denied vomiting and fever.',
        verificationStatus: 'Patient Reported',
      },
      needsClarification: [
        {
          id: 'clar-kn-1',
          question: 'Verify exact name and dosage of blood pressure medication.',
          reason: 'Patient referred to "BP tablet" without stating the drug name.',
          verificationStatus: 'Needs Clarification',
        },
      ],
    },
  },
  {
    id: 'demo-hi-sunita',
    label: 'Sunita Devi (Hindi · Joint Pain & Morning Stiffness)',
    language: 'hi',
    patientName: 'सुनीता देवी (Sunita Devi)',
    age: '58',
    gender: 'महिला (Female)',
    mobile: '98112 33445',
    sampleUtterances: [
      'मुझे पिछले दो हफ्ते से दोनों घुटनों में दर्द और सुबह अकड़न रहती है।',
      'सुबह उठने पर लगभग आधे घंटे तक चलने में दिक्कत होती है, सीढ़ियां चढ़ने में दर्द बढ़ता है।',
      'कभी-कभी दर्द की गोली ले लेती हूं। शुगर की दवा चल रही है, कोई एलर्जी नहीं है।',
    ],
    followUpReplies: [
      {
        question: 'क्या घुटनों में सूजन भी है, और किस समय दर्द ज्यादा महसूस होता है?',
        englishQuestion: 'Do you notice any swelling in your knees, and when is the pain worst?',
        patientReply: 'सुबह उठने पर लगभग आधे घंटे तक चलने में दिक्कत होती है, सीढ़ियां चढ़ने में दर्द बढ़ता है।',
        englishReply: 'Difficulty walking for about 30 minutes after waking up; pain increases when climbing stairs.',
      },
      {
        question: 'क्या आप पहले से किसी बीमारी की दवा ले रही हैं या कोई एलर्जी है?',
        englishQuestion: 'Are you taking regular medications for any condition or have any allergies?',
        patientReply: 'कभी-कभी दर्द की गोली ले लेती हूं। शुगर की दवा चल रही है, कोई एलर्जी नहीं है।',
        englishReply: 'Occasionally take a pain tablet. On diabetes medication, no known allergies.',
      },
    ],
    summary: {
      chiefComplaint: {
        value: 'पिछले दो हफ्ते से दोनों घुटनों में दर्द और सुबह अकड़न (Bilateral knee pain and morning stiffness for 2 weeks)',
        verificationStatus: 'Patient Reported',
      },
      chiefComplaintEnglish: 'Bilateral knee pain and morning stiffness for two weeks',
      symptoms: [
        {
          symptom: 'Bilateral knee pain (दोनों घुटनों में दर्द)',
          location: 'Both knees',
          duration: '2 weeks',
          onset: 'Gradual',
          progression: 'Worse while climbing stairs',
          verificationStatus: 'Patient Reported',
        },
        {
          symptom: 'Morning joint stiffness (सुबह अकड़न)',
          location: 'Both knees',
          duration: 'Lasts ~30 minutes after waking',
          onset: 'Daily morning',
          progression: 'Eases with movement',
          verificationStatus: 'Patient Reported',
        },
      ],
      medicalHistory: {
        value: 'Diabetes (patient mentioned taking sugar medication)',
        verificationStatus: 'Patient Reported',
      },
      currentMedications: {
        value: 'Regular diabetes medication + occasional over-the-counter pain tablet (names not specified)',
        verificationStatus: 'Needs Clarification',
      },
      allergies: {
        status: 'None reported',
        details: 'No known allergies reported.',
        verificationStatus: 'Patient Reported',
      },
      additionalInformation: {
        value: 'Swelling status not explicitly confirmed.',
        verificationStatus: 'Needs Clarification',
      },
      needsClarification: [
        {
          id: 'clar-hi-1',
          question: 'Confirm exact diabetes medication and occasional painkiller taken.',
          reason: 'Patient did not specify medication names or frequency of painkiller use.',
          verificationStatus: 'Needs Clarification',
        },
      ],
    },
  },
  {
    id: 'demo-en-arthur',
    label: 'Arthur Fernandes (English · Persistent Dry Cough & Fatigue)',
    language: 'en',
    patientName: 'Arthur Fernandes',
    age: '68',
    gender: 'Male',
    mobile: '98201 77889',
    sampleUtterances: [
      'I have had a dry cough for the last five days and I feel quite tired by evening.',
      'The cough gets worse when I lie down at night. No high fever, just mild throat irritation.',
      'I take metformin for diabetes. I am allergic to penicillin.',
    ],
    followUpReplies: [
      {
        question: 'Does the cough get worse at any particular time, and have you noticed fever or phlegm?',
        englishQuestion: 'Does the cough get worse at any particular time, and have you noticed fever or phlegm?',
        patientReply: 'The cough gets worse when I lie down at night. No high fever, just mild throat irritation.',
        englishReply: 'The cough gets worse when I lie down at night. No high fever, just mild throat irritation.',
      },
      {
        question: 'Are you currently taking any regular medicines, and do you have any medication allergies?',
        englishQuestion: 'Are you currently taking any regular medicines, and do you have any medication allergies?',
        patientReply: 'I take metformin for diabetes. I am allergic to penicillin.',
        englishReply: 'I take metformin for diabetes. I am allergic to penicillin.',
      },
    ],
    summary: {
      chiefComplaint: {
        value: 'Dry cough for 5 days with evening fatigue',
        verificationStatus: 'Patient Reported',
      },
      chiefComplaintEnglish: 'Dry cough for 5 days with evening fatigue',
      symptoms: [
        {
          symptom: 'Dry cough',
          location: 'Throat / upper airway',
          duration: '5 days',
          onset: 'Gradual',
          progression: 'Worse when lying down at night',
          verificationStatus: 'Patient Reported',
        },
        {
          symptom: 'Evening fatigue',
          location: 'Generalized',
          duration: '5 days',
          onset: 'Gradual',
          progression: 'More noticeable in the evenings',
          verificationStatus: 'Patient Reported',
        },
      ],
      medicalHistory: {
        value: 'Type 2 Diabetes (reported taking metformin)',
        verificationStatus: 'Patient Reported',
      },
      currentMedications: {
        value: 'Metformin',
        verificationStatus: 'Patient Reported',
      },
      allergies: {
        status: 'Known',
        details: 'Penicillin allergy reported by patient.',
        verificationStatus: 'Patient Reported',
      },
      additionalInformation: {
        value: 'Mild throat irritation; denied high fever.',
        verificationStatus: 'Patient Reported',
      },
      needsClarification: [],
    },
  },
];

function buildTranscriptFromScenario(s: DemoScriptScenario, baseTime: number): TranscriptTurn[] {
  const turns: TranscriptTurn[] = [
    {
      id: `${s.id}-t1`,
      speaker: 'assistant',
      text:
        s.language === 'kn'
          ? 'ನಿಮಗೆ ಏನು ತೊಂದರೆ ಆಗುತ್ತಿದೆ ಎಂದು ಹೇಳಿ. ನಿಮ್ಮದೇ ಮಾತುಗಳಲ್ಲಿ ವಿವರಿಸಬಹುದು.'
          : s.language === 'hi'
          ? 'बताइए आपको क्या परेशानी हो रही है। आप अपने शब्दों में समझा सकते हैं।'
          : 'Tell me what is bothering you. You can explain it in your own words.',
      englishTranslation: 'Tell me what is bothering you. You can explain it in your own words.',
      timestamp: new Date(baseTime).toISOString(),
    },
    {
      id: `${s.id}-t2`,
      speaker: 'patient',
      text: s.sampleUtterances[0],
      englishTranslation:
        s.language === 'kn'
          ? 'I have had stomach pain since yesterday evening and I am feeling nauseous.'
          : s.language === 'hi'
          ? 'I have had pain in both knees and morning stiffness for the past two weeks.'
          : s.sampleUtterances[0],
      timestamp: new Date(baseTime + 30_000).toISOString(),
    },
  ];

  s.followUpReplies.forEach((step, idx) => {
    turns.push({
      id: `${s.id}-q-${idx}`,
      speaker: 'assistant',
      text: step.question,
      englishTranslation: step.englishQuestion,
      timestamp: new Date(baseTime + (idx + 1) * 60_000).toISOString(),
    });
    turns.push({
      id: `${s.id}-a-${idx}`,
      speaker: 'patient',
      text: step.patientReply,
      englishTranslation: step.englishReply,
      timestamp: new Date(baseTime + (idx + 1) * 60_000 + 25_000).toISOString(),
    });
  });

  return turns;
}

export function createSeedConsultations(): ConsultationRecord[] {
  const now = Date.now();

  const rameshScenario = DEMO_SCRIPT_SCENARIOS[0];
  const sunitaScenario = DEMO_SCRIPT_SCENARIOS[1];
  const arthurScenario = DEMO_SCRIPT_SCENARIOS[2];

  return [
    {
      consultationId: 'SC-CN-41820',
      patient: {
        patientId: 'SC-PT-1042',
        fullName: rameshScenario.patientName,
        age: rameshScenario.age,
        gender: rameshScenario.gender,
        mobileNumber: rameshScenario.mobile,
        language: 'kn',
      },
      createdAt: new Date(now - 35 * 60_000).toISOString(),
      updatedAt: new Date(now - 30 * 60_000).toISOString(),
      status: 'Awaiting Consultant Review',
      transcript: buildTranscriptFromScenario(rameshScenario, now - 40 * 60_000),
      summary: {
        ...rameshScenario.summary,
        chiefComplaint: {
          ...rameshScenario.summary.chiefComplaint,
          verificationStatus: 'Patient Confirmed',
        },
      },
      consultantNotes: '',
      isDemoRecord: true,
      aiModeUsed: 'demo',
    },
    {
      consultationId: 'SC-CN-39214',
      patient: {
        patientId: 'SC-PT-1038',
        fullName: sunitaScenario.patientName,
        age: sunitaScenario.age,
        gender: sunitaScenario.gender,
        mobileNumber: sunitaScenario.mobile,
        language: 'hi',
      },
      createdAt: new Date(now - 140 * 60_000).toISOString(),
      updatedAt: new Date(now - 135 * 60_000).toISOString(),
      status: 'Awaiting Consultant Review',
      transcript: buildTranscriptFromScenario(sunitaScenario, now - 145 * 60_000),
      summary: {
        ...sunitaScenario.summary,
        chiefComplaint: {
          ...sunitaScenario.summary.chiefComplaint,
          verificationStatus: 'Patient Confirmed',
        },
      },
      consultantNotes: '',
      isDemoRecord: true,
      aiModeUsed: 'demo',
    },
    {
      consultationId: 'SC-CN-38105',
      patient: {
        patientId: 'SC-PT-1029',
        fullName: arthurScenario.patientName,
        age: arthurScenario.age,
        gender: arthurScenario.gender,
        mobileNumber: arthurScenario.mobile,
        language: 'en',
      },
      createdAt: new Date(now - 24 * 3600_000).toISOString(),
      updatedAt: new Date(now - 20 * 3600_000).toISOString(),
      status: 'Reviewed',
      transcript: buildTranscriptFromScenario(arthurScenario, now - 24 * 3600_000 - 300_000),
      summary: {
        ...arthurScenario.summary,
        chiefComplaint: {
          ...arthurScenario.summary.chiefComplaint,
          verificationStatus: 'Consultant Verified',
        },
        allergies: {
          ...arthurScenario.summary.allergies,
          verificationStatus: 'Consultant Verified',
        },
      },
      consultantNotes:
        'Verified penicillin allergy and metformin regimen directly with patient before OPD consultation.',
      isDemoRecord: true,
      aiModeUsed: 'demo',
    },
  ];
}
