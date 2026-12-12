// Supported chatbot languages. Keep in sync with summariser/app/languages.py.
const LANGUAGES = {
  en: { name: 'English', bcp47: 'en-IN' },
  hi: { name: 'Hindi', bcp47: 'hi-IN' },
  te: { name: 'Telugu', bcp47: 'te-IN' },
  ta: { name: 'Tamil', bcp47: 'ta-IN' },
  kn: { name: 'Kannada', bcp47: 'kn-IN' },
  ml: { name: 'Malayalam', bcp47: 'ml-IN' },
  mr: { name: 'Marathi', bcp47: 'mr-IN' },
  bn: { name: 'Bengali', bcp47: 'bn-IN' },
  gu: { name: 'Gujarati', bcp47: 'gu-IN' },
};

const CODES = Object.keys(LANGUAGES);

// Language name as typed by the user -> code ("change language to Telugu")
const NAME_TO_CODE = Object.fromEntries(
  Object.entries(LANGUAGES).flatMap(([code, l]) => [[l.name.toLowerCase(), code], [code, code]])
);

function isSupported(code) {
  return Object.prototype.hasOwnProperty.call(LANGUAGES, code);
}

module.exports = { LANGUAGES, CODES, NAME_TO_CODE, isSupported };
