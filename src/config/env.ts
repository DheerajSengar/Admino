export const env = {
  appName: import.meta.env.VITE_APP_NAME ?? 'AdminFlow',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1',
  isDev: import.meta.env.DEV,
} as const;
