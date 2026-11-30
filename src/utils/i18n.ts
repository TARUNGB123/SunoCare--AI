import type { LanguageCode, RegistrationField, SpeechLocale, VoiceState } from '../types/consultation';

export interface LanguageOption {
  code: LanguageCode;
  nativeLabel: string;
  englishLabel: string;
  speechLocale: SpeechLocale;
  regionHint: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'kn',
    nativeLabel: 'ಕನ್ನಡ',
    englishLabel: 'Kannada',
    speechLocale: 'kn-IN',
    regionHint: 'Voice & text in Kannada (kn-IN)',
  },
  {
    code: 'hi',
    nativeLabel: 'हिन्दी',
    englishLabel: 'Hindi',
    speechLocale: 'hi-IN',
    regionHint: 'Voice & text in Hindi (hi-IN)',
  },
  {
    code: 'en',
    nativeLabel: 'English',
    englishLabel: 'English',
    speechLocale: 'en-IN',
    regionHint: 'Voice & text in Indian English (en-IN)',
  },
];

export const SPEECH_LOCALE_MAP: Record<LanguageCode, SpeechLocale> = {
  kn: 'kn-IN',
  hi: 'hi-IN',
  en: 'en-IN',
};

export interface LocalizedStrings {
  welcomeTitle: string;
  welcomeTagline: string;
  welcomeBody: string;
  startConsultation: string;
  chooseLanguageHeading: string;
  chooseLanguageSubheading: string;
  registrationChoiceHeading: string;
  registrationChoiceSubheading: string;
  aiVoiceRegistration: string;
  aiVoiceRegistrationDesc: string;
  manualRegistration: string;
  manualRegistrationDesc: string;
  back: string;
  next: string;
  skip: string;
  confirm: string;
  correct: string;
  repeatQuestion: string;
  stepOf: (step: number, total: number) => string;
  registrationQuestions: Record<RegistrationField, string>;
  fieldLabels: Record<RegistrationField, string>;
  genderOptions: string[];
  confirmRecognisedTemplate: (fieldLabel: string, value: string) => string;
  reviewRegistrationHeading: string;
  continueToMedicalIntake: string;
  editDetails: string;
  voiceUnavailableNotice: string;
  voiceStates: Record<VoiceState, string>;
  tapToSpeak: string;
  stopListening: string;
  medicalIntakePrompt: string;
  medicalIntakeHint: string;
  finishAndSummarize: string;
  typeResponsePlaceholder: string;
  sendResponse: string;
  emergencyHeading: string;
  emergencyActionText: string;
  emergencySubtext: string;
  disclaimer: string;
  summaryHeading: string;
  confirmInformation: string;
  editInformation: string;
  confirmationSuccessHeading: string;
  confirmationSuccessBody: string;
}

export const TRANSLATIONS: Record<LanguageCode, LocalizedStrings> = {
  kn: {
    welcomeTitle: 'SunoCare',
    welcomeTagline: 'Your Voice. Your Health. Better Conversations.',
    welcomeBody:
      'Tell us about your health in your own words. SunoCare helps organise your information for your healthcare professional.',
    startConsultation: 'Start Consultation',
    chooseLanguageHeading: 'ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ / Choose Your Language',
    chooseLanguageSubheading: 'ನೀವು ಆರಾಮವಾಗಿ ಮಾತನಾಡುವ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    registrationChoiceHeading: 'ನೋಂದಣಿ ವಿಧಾನವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    registrationChoiceSubheading: 'ಧ್ವನಿ ಮೂಲಕ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ ನಿಮ್ಮ ವಿವರಗಳನ್ನು ನೀಡಬಹುದು.',
    aiVoiceRegistration: 'AI ಧ್ವನಿ ನೋಂದಣಿ (AI Voice Registration)',
    aiVoiceRegistrationDesc: 'SunoCare ಒಂದೊಂದೇ ಪ್ರಶ್ನೆ ಕೇಳುತ್ತದೆ. ನೀವು ಸಹಜವಾಗಿ ಮಾತನಾಡಬಹುದು.',
    manualRegistration: 'ಕೈಯಾರೆ ನೋಂದಣಿ (Manual Registration)',
    manualRegistrationDesc: 'ಬಯಸಿದರೆ ವಿವರಗಳನ್ನು ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಆಯ್ಕೆಮಾಡಿ.',
    back: 'ಹಿಂದಕ್ಕೆ (Back)',
    next: 'ಮುಂದೆ (Continue)',
    skip: 'ಬಿಟ್ಟುಬಿಡಿ (Skip)',
    confirm: 'ದೃಢೀಕರಿಸಿ (Confirm)',
    correct: 'ತಿದ್ದುಪಡಿ ಮಾಡಿ (Correct)',
    repeatQuestion: 'ಮತ್ತೆ ಕೇಳಿ (Repeat Question)',
    stepOf: (step, total) => `ಹಂತ ${step} / ${total} (Step ${step} of ${total})`,
    registrationQuestions: {
      name: 'ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರೇನು?',
      age: 'ನಿಮ್ಮ ವಯಸ್ಸು ಎಷ್ಟು?',
      gender: 'ನಿಮ್ಮ ಲಿಂಗ ಯಾವುದು?',
      mobile: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ತಿಳಿಸಿ.',
    },
    fieldLabels: {
      name: 'ಪೂರ್ಣ ಹೆಸರು (Full Name)',
      age: 'ವಯಸ್ಸು (Age)',
      gender: 'ಲಿಂಗ (Gender)',
      mobile: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (Mobile Number)',
    },
    genderOptions: ['ಪುರುಷ (Male)', 'ಮಹಿಳೆ (Female)', 'ಇತರೆ (Other)'],
    confirmRecognisedTemplate: (fieldLabel, value) =>
      `ನಿಮ್ಮ ${fieldLabel} ${value} ಎಂದು ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದೇನೆ. ಇದು ಸರಿಯಾಗಿದೆಯೇ?`,
    reviewRegistrationHeading: 'ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ',
    continueToMedicalIntake: 'ಆರೋಗ್ಯ ವಿವರಗಳಿಗೆ ಮುಂದುವರಿಯಿರಿ (Continue to Health Intake)',
    editDetails: 'ವಿವರಗಳನ್ನು ಬದಲಿಸಿ',
    voiceUnavailableNotice:
      'Voice recognition is unavailable on this browser. You can continue with Manual Entry.',
    voiceStates: {
      idle: 'ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿರಿ (Ready)',
      speaking: 'ಸುನೋಕೇರ್ ಮಾತನಾಡುತ್ತಿದೆ... (Speaking)',
      listening: 'Listening... ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ...',
      processing: 'ಪರಿಶೀಲಿಸುತ್ತಿದೆ... (Processing)',
      recognised: 'ಉತ್ತರ ಗುರುತಿಸಲಾಗಿದೆ (Response recognised)',
      waiting_confirmation: 'ದೃಢೀಕರಣಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದೆ (Waiting for confirmation)',
      error: 'ದೋಷ ಕಂಡುಬಂದಿದೆ (Error)',
    },
    tapToSpeak: 'ಮಾತನಾಡಲು ಒತ್ತಿರಿ (Tap to Speak)',
    stopListening: 'ಮಾತು ನಿಲ್ಲಿಸಿ (Stop Listening)',
    medicalIntakePrompt:
      'ನಿಮಗೆ ಏನು ತೊಂದರೆ ಆಗುತ್ತಿದೆ ಎಂದು ಹೇಳಿ. ನಿಮ್ಮದೇ ಮಾತುಗಳಲ್ಲಿ ವಿವರಿಸಬಹುದು.',
    medicalIntakeHint: 'Tell me what is bothering you. You can explain it in your own words.',
    finishAndSummarize: 'ಸಾರಾಂಶವನ್ನು ತಯಾರಿಸಿ (Finish & Review Summary)',
    typeResponsePlaceholder: 'ಇಲ್ಲಿ ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...',
    sendResponse: 'ಕಳುಹಿಸಿ (Send)',
    emergencyHeading: 'ತುರ್ತು ವೈದ್ಯಕೀಯ ಗಮನ ಅಗತ್ಯವಿದೆ',
    emergencyActionText:
      'Please seek immediate medical attention or contact your local emergency service.',
    emergencySubtext:
      'ದಯವಿಟ್ಟು ತಕ್ಷಣವೇ ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗೆ ಭೇಟಿ ನೀಡಿ ಅಥವಾ ತುರ್ತು ಸೇವೆಯನ್ನು (108 / 112) ಸಂಪರ್ಕಿಸಿ.',
    disclaimer:
      'SunoCare organises patient-reported health information. It does not diagnose conditions or replace professional medical advice.',
    summaryHeading: 'ರೋಗಿಯ ಆರೋಗ್ಯ ಸಾರಾಂಶ (Patient Health Summary)',
    confirmInformation: 'ಮಾಹಿತಿಯನ್ನು ದೃಢೀಕರಿಸಿ (Confirm Information)',
    editInformation: 'ಮಾಹಿತಿ ತಿದ್ದಿ (Edit Information)',
    confirmationSuccessHeading: 'ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ಸಲ್ಲಿಸಲಾಗಿದೆ',
    confirmationSuccessBody: 'ನಿಮ್ಮ ಆರೋಗ್ಯ ವಿವರಗಳು ಈಗ ವೈದ್ಯರ ಪರಿಶೀಲನೆಗೆ ಕಾಯುತ್ತಿವೆ.',
  },
  hi: {
    welcomeTitle: 'SunoCare',
    welcomeTagline: 'Your Voice. Your Health. Better Conversations.',
    welcomeBody:
      'Tell us about your health in your own words. SunoCare helps organise your information for your healthcare professional.',
    startConsultation: 'Start Consultation',
    chooseLanguageHeading: 'अपनी भाषा चुनें / Choose Your Language',
    chooseLanguageSubheading: 'वह भाषा चुनें जिसमें आप सहजता से बात कर सकें।',
    registrationChoiceHeading: 'पंजीकरण का तरीका चुनें',
    registrationChoiceSubheading: 'आप बोलकर या टाइप करके अपनी जानकारी दे सकते हैं।',
    aiVoiceRegistration: 'AI वॉइस पंजीकरण (AI Voice Registration)',
    aiVoiceRegistrationDesc: 'SunoCare एक-एक करके प्रश्न पूछेगा। आप स्वाभाविक रूप से बोल सकते हैं।',
    manualRegistration: 'मैन्युअल पंजीकरण (Manual Registration)',
    manualRegistrationDesc: 'यदि चाहें तो अपनी जानकारी टाइप करें या चुनें।',
    back: 'पीछे (Back)',
    next: 'आगे बढ़ें (Continue)',
    skip: 'छोड़ें (Skip)',
    confirm: 'पुष्टि करें (Confirm)',
    correct: 'सुधारें (Correct)',
    repeatQuestion: 'प्रश्न दोहराएं (Repeat Question)',
    stepOf: (step, total) => `चरण ${step} / ${total} (Step ${step} of ${total})`,
    registrationQuestions: {
      name: 'आपका पूरा नाम क्या है?',
      age: 'आपकी उम्र कितनी है?',
      gender: 'आपका लिंग क्या है?',
      mobile: 'कृपया अपना मोबाइल नंबर बताइए।',
    },
    fieldLabels: {
      name: 'पूरा नाम (Full Name)',
      age: 'उम्र (Age)',
      gender: 'लिंग (Gender)',
      mobile: 'मोबाइल नंबर (Mobile Number)',
    },
    genderOptions: ['पुरुष (Male)', 'महिला (Female)', 'अन्य (Other)'],
    confirmRecognisedTemplate: (fieldLabel, value) =>
      `मैंने आपका ${fieldLabel} ${value} समझा है। क्या यह सही है?`,
    reviewRegistrationHeading: 'अपनी जानकारी की समीक्षा करें',
    continueToMedicalIntake: 'स्वास्थ्य विवरण पर जाएं (Continue to Health Intake)',
    editDetails: 'जानकारी बदलें',
    voiceUnavailableNotice:
      'Voice recognition is unavailable on this browser. You can continue with Manual Entry.',
    voiceStates: {
      idle: 'बोलने के लिए माइक दबाएं (Ready)',
      speaking: 'सुनोकेयर बोल रहा है... (Speaking)',
      listening: 'Listening... सुन रहा है...',
      processing: 'प्रोसेस हो रहा है... (Processing)',
      recognised: 'उत्तर पहचान लिया गया (Response recognised)',
      waiting_confirmation: 'पुष्टि की प्रतीक्षा (Waiting for confirmation)',
      error: 'त्रुटि हुई (Error)',
    },
    tapToSpeak: 'बोलने के लिए दबाएं (Tap to Speak)',
    stopListening: 'बोलना बंद करें (Stop Listening)',
    medicalIntakePrompt: 'बताइए आपको क्या परेशानी हो रही है। आप अपने शब्दों में समझा सकते हैं।',
    medicalIntakeHint: 'Tell me what is bothering you. You can explain it in your own words.',
    finishAndSummarize: 'सारांश बनाएं (Finish & Review Summary)',
    typeResponsePlaceholder: 'यहाँ हिंदी या अंग्रेज़ी में लिखें...',
    sendResponse: 'भेजें (Send)',
    emergencyHeading: 'तत्काल चिकित्सा सहायता आवश्यक है',
    emergencyActionText:
      'Please seek immediate medical attention or contact your local emergency service.',
    emergencySubtext:
      'कृपया तुरंत नज़दीकी अस्पताल जाएं या आपातकालीन सेवा (108 / 112) से संपर्क करें।',
    disclaimer:
      'SunoCare organises patient-reported health information. It does not diagnose conditions or replace professional medical advice.',
    summaryHeading: 'रोगी स्वास्थ्य सारांश (Patient Health Summary)',
    confirmInformation: 'जानकारी की पुष्टि करें (Confirm Information)',
    editInformation: 'जानकारी सुधारें (Edit Information)',
    confirmationSuccessHeading: 'आपकी जानकारी दर्ज हो गई है',
    confirmationSuccessBody: 'आपका स्वास्थ्य सारांश अब डॉक्टर की समीक्षा के लिए तैयार है।',
  },
  en: {
    welcomeTitle: 'SunoCare',
    welcomeTagline: 'Your Voice. Your Health. Better Conversations.',
    welcomeBody:
      'Tell us about your health in your own words. SunoCare helps organise your information for your healthcare professional.',
    startConsultation: 'Start Consultation',
    chooseLanguageHeading: 'Select Your Preferred Language',
    chooseLanguageSubheading: 'Choose the language you are most comfortable speaking.',
    registrationChoiceHeading: 'How would you like to register?',
    registrationChoiceSubheading: 'Speak naturally with AI Voice Registration or type your details.',
    aiVoiceRegistration: 'AI Voice Registration',
    aiVoiceRegistrationDesc: 'SunoCare asks one simple question at a time and confirms what it hears.',
    manualRegistration: 'Manual Registration',
    manualRegistrationDesc: 'Type or tap your basic details directly without using the microphone.',
    back: 'Back',
    next: 'Continue',
    skip: 'Skip',
    confirm: 'Confirm',
    correct: 'Correct',
    repeatQuestion: 'Repeat Question',
    stepOf: (step, total) => `Step ${step} of ${total}`,
    registrationQuestions: {
      name: 'What is your full name?',
      age: 'What is your age?',
      gender: 'What is your gender?',
      mobile: 'Please tell me your mobile number.',
    },
    fieldLabels: {
      name: 'Full Name',
      age: 'Age',
      gender: 'Gender',
      mobile: 'Mobile Number',
    },
    genderOptions: ['Male', 'Female', 'Other'],
    confirmRecognisedTemplate: (fieldLabel, value) => {
      const normalizedField = fieldLabel.toLowerCase() === 'full name' ? 'name' : fieldLabel.toLowerCase();
      return `I understood your ${normalizedField} as ${value}. Is that correct?`;
    },
    reviewRegistrationHeading: 'Review Your Basic Details',
    continueToMedicalIntake: 'Continue to Health Conversation',
    editDetails: 'Edit Details',
    voiceUnavailableNotice:
      'Voice recognition is unavailable on this browser. You can continue with Manual Entry.',
    voiceStates: {
      idle: 'Ready to listen',
      speaking: 'Speaking',
      listening: 'Listening...',
      processing: 'Processing',
      recognised: 'Response recognised',
      waiting_confirmation: 'Waiting for confirmation',
      error: 'Error',
    },
    tapToSpeak: 'Tap to Speak',
    stopListening: 'Stop Listening',
    medicalIntakePrompt: 'Tell me what is bothering you. You can explain it in your own words.',
    medicalIntakeHint: 'Speak naturally in English or mixed regional terms. No medical words needed.',
    finishAndSummarize: 'Finish & View Summary',
    typeResponsePlaceholder: 'Or type what is bothering you here...',
    sendResponse: 'Send',
    emergencyHeading: 'Immediate Medical Attention Recommended',
    emergencyActionText:
      'Please seek immediate medical attention or contact your local emergency service.',
    emergencySubtext:
      'If you or someone near you is experiencing these symptoms, call your local emergency number (108 / 112) or go to the nearest emergency department immediately.',
    disclaimer:
      'SunoCare organises patient-reported health information. It does not diagnose conditions or replace professional medical advice.',
    summaryHeading: 'Patient Health Summary',
    confirmInformation: 'Confirm Information',
    editInformation: 'Edit Information',
    confirmationSuccessHeading: 'Consultation Sent for Review',
    confirmationSuccessBody:
      'Your health summary has been confirmed and is now awaiting your consultant’s review.',
  },
};
