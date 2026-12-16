// Laravel host for storage and routes. Keep the legacy API override for existing deployments.
export const serverUrl = (process.env.REACT_APP_LARAVEL_API_URL || 'http://localhost:8000')
  .replace(/\/+$/, '').replace(/\/api$/, '');
export const apiUrl = (process.env.REACT_APP_API_URL || `${serverUrl}/api`).replace(/\/+$/, '');
