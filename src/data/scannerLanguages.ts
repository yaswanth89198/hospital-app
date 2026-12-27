export interface ScannerLanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  bcp47: string;
  rtl?: boolean;
  isTransliteration?: boolean;
}

/**
 * 23 Indian languages (incl. English) + Telugu written in English letters (te-Latn).
 */
export const SCANNER_LANGUAGES: ScannerLanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', bcp47: 'en-IN' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', bcp47: 'te-IN' },
  {
    code: 'te-Latn',
    label: 'Telugu in English letters',
    nativeLabel: 'Telugu (English script)',
    bcp47: 'en-IN',
    isTransliteration: true,
  },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', bcp47: 'hi-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', bcp47: 'ta-IN' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', bcp47: 'kn-IN' },
  { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', bcp47: 'ml-IN' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', bcp47: 'bn-IN' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', bcp47: 'mr-IN' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', bcp47: 'gu-IN' },
  { code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', bcp47: 'pa-IN' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', bcp47: 'ur-PK', rtl: true },
  { code: 'as', label: 'Assamese', nativeLabel: 'অসমীয়া', bcp47: 'as-IN' },
  { code: 'or', label: 'Odia', nativeLabel: 'ଓଡ଼ିଆ', bcp47: 'or-IN' },
  { code: 'sa', label: 'Sanskrit', nativeLabel: 'संस्कृतम्', bcp47: 'sa-IN' },
  { code: 'kok', label: 'Konkani', nativeLabel: 'कोंकणी', bcp47: 'kok-IN' },
  { code: 'ks', label: 'Kashmiri', nativeLabel: 'कٲशुर / کٲشُر', bcp47: 'ks-IN', rtl: true },
  { code: 'ne', label: 'Nepali', nativeLabel: 'नेपाली', bcp47: 'ne-NP' },
  { code: 'sd', label: 'Sindhi', nativeLabel: 'سنڌي', bcp47: 'sd-PK', rtl: true },
  { code: 'mni', label: 'Manipuri', nativeLabel: 'ꯃꯩꯇꯩꯂꯣꯟ', bcp47: 'mni-IN' },
  { code: 'brx', label: 'Bodo', nativeLabel: 'बड़ो', bcp47: 'brx-IN' },
  { code: 'doi', label: 'Dogri', nativeLabel: 'डोगरी', bcp47: 'doi-IN' },
  { code: 'mai', label: 'Maithili', nativeLabel: 'मैथिली', bcp47: 'mai-IN' },
  { code: 'sat', label: 'Santali', nativeLabel: 'ᱥᱟᱱᱛᱟᱲᱤ', bcp47: 'sat-IN' },
];

export function getScannerLanguage(code: string): ScannerLanguageOption {
  return SCANNER_LANGUAGES.find((l) => l.code === code) ?? SCANNER_LANGUAGES[0];
}

export interface SpeechVoiceCheck {
  supported: boolean;
  voice: SpeechSynthesisVoice | null;
  reason?: string;
}

/**
 * Honestly checks whether the current browser actually has a speech voice
 * installed for the selected language. Never fakes voice availability.
 */
export function findMatchingSpeechVoice(
  lang: ScannerLanguageOption,
  voices: SpeechSynthesisVoice[]
): SpeechVoiceCheck {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      supported: false,
      voice: null,
      reason: 'Read Aloud is not supported in this browser.',
    };
  }
  if (voices.length === 0) {
    return {
      supported: false,
      voice: null,
      reason: `No speech voices are installed on this device for ${lang.label}.`,
    };
  }

  const targetExact = lang.bcp47.toLowerCase();
  const targetPrefix = targetExact.split('-')[0];

  const exact = voices.find((v) => v.lang.toLowerCase() === targetExact);
  if (exact) {
    return { supported: true, voice: exact };
  }

  const prefixMatch = voices.find((v) => v.lang.toLowerCase().startsWith(`${targetPrefix}-`) || v.lang.toLowerCase() === targetPrefix);
  if (prefixMatch) {
    return { supported: true, voice: prefixMatch };
  }

  // Telugu-in-English letters may use any English voice, with honest accent disclaimer
  if (lang.isTransliteration) {
    const enVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (enVoice) {
      return {
        supported: true,
        voice: enVoice,
        reason: `Reading Telugu-in-English letters with ${enVoice.name} (${enVoice.lang}); pronunciation may sound approximate.`,
      };
    }
  }

  return {
    supported: false,
    voice: null,
    reason: `No ${lang.label} voice is installed in this browser/device. Install a ${lang.label} TTS voice in your system settings to hear audio.`,
  };
}
