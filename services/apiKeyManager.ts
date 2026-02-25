// API Key Manager - Handles storage and retrieval of the Gemini API key

const API_KEY_STORAGE_KEY = 'dakota_gemini_api_key';

export const getApiKey = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(API_KEY_STORAGE_KEY);
};

export const setApiKey = (key: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(API_KEY_STORAGE_KEY, key);
};

export const removeApiKey = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(API_KEY_STORAGE_KEY);
};

export const hasApiKey = (): boolean => {
  const key = getApiKey();
  return key !== null && key.trim().length > 0;
};

// Validates the API key format (basic check)
export const isValidApiKeyFormat = (key: string): boolean => {
  // Gemini API keys typically start with 'AIza' and are 39 characters
  return key.trim().length >= 35 && key.trim().length <= 45;
};
