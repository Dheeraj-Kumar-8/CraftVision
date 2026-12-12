// Calls to /api/chatbot. Uses the shared axios client, so the JWT is sent automatically.
import api from '../api';

export const chatApi = {
  conversation: () => api.get('/chatbot/conversation').then(r => r.data),
  send: (message, language, chip = false) =>
    api.post('/chatbot/message', { message, language, chip }).then(r => r.data),
  setLanguage: language => api.put('/chatbot/language', { language }).then(r => r.data),
  // Server audio, used only when the device has no voice for the language.
  tts: (text, language) =>
    api.post('/chatbot/tts', { text, language }, { responseType: 'blob' }).then(r => r.data),
};

// Readable message for an axios error. Used in visible notices, never swallowed.
export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const status = err && err.response && err.response.status;
  if (status === 401 || status === 403) return 'Your session has expired. Please sign in again.';
  if (status === 503) return 'The support service is unavailable right now. Please try again shortly.';
  const data = err && err.response && err.response.data;
  if (data && typeof data.message === 'string') return data.message;
  return fallback;
}
