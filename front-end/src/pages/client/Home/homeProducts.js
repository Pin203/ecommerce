import axios from 'axios';

const FRESH_MS = 30000;
const FALLBACK_MS = 120000;

// Share only the public shelves, never cart or account data.
export function createHomeProductsLoader() {
  let pending;
  let cached;
  let savedAt;
  let retryAt = 0;
  const limited = () => Object.assign(new Error("Rate limited"), { retryAt });

  return function loadProducts() {
    const now = Date.now();
    if (cached && now - savedAt < FRESH_MS) return Promise.resolve(cached);
    if (pending) return pending;
    if (now < retryAt) return Promise.reject(limited());

    pending = axios.get(process.env.REACT_APP_LARAVEL_API_URL + '/api/home/products', { timeout: 12000 })
      .then(({ data }) => {
        if (data?.status !== 'success') throw new Error('Invalid product response');
        cached = data;
        savedAt = Date.now();
        retryAt = 0;
        return data;
      })
      .catch(error => {
        const status = error.response?.status;
        if (status === 429) {
          const seconds = Number(error.response.headers?.['retry-after']);
          retryAt = Date.now() + (seconds > 0 ? seconds : 5) * 1000;
        }
        if (cached && Date.now() - savedAt < FALLBACK_MS && (!status || status === 429 || status >= 500)) {
          return cached;
        }
        throw status === 429 ? limited() : error;
      })
      .finally(() => { pending = null; });
    return pending;
  };
}

export const loadHomeProducts = createHomeProductsLoader();
