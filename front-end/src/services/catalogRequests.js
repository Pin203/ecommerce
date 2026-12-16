import axios from 'axios';

const cache = new Map();
const pending = new Map();
let resumeAt = 0;

export function remainingWait() {
  return Math.max(0, resumeAt - Date.now());
}

export function recordLimit(error) {
  if (error.response?.status !== 429) return 0;
  const value = error.response.headers?.['retry-after'];
  const delay = Number(value) * 1000 || Date.parse(value) - Date.now();
  resumeAt = Math.max(resumeAt, Date.now() + (delay > 0 ? delay : 5000));
  return remainingWait();
}

// Only public catalog data belongs here. Never replay a write.
export async function catalogGet(path, params) {
  const key = JSON.stringify([path, params]);
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  if (pending.has(key)) return pending.get(key);
  if (remainingWait()) throw Object.assign(new Error('Rate limited'), { wait: remainingWait() });

  const request = axios.get(process.env.REACT_APP_LARAVEL_API_URL + '/api/' + path, {
    params, timeout: 12000,
  }).then(({ data }) => {
    const ttl = path === 'products' ? 30000 : 300000;
    cache.delete(key);
    cache.set(key, { value: data, expires: Date.now() + ttl });
    if (cache.size > 80) cache.delete(cache.keys().next().value);
    return data;
  }).catch(error => {
    const wait = recordLimit(error);
    if (wait) throw Object.assign(new Error('Rate limited'), { wait });
    throw error;
  }).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

// One delayed retry for mounted views only. A new filter cancels the old listener.
export function watchCatalog(path, params, onData, onError, debounce = 0) {
  let active = true;
  let timer;
  async function run(retried = false) {
    try {
      const data = await catalogGet(path, params);
      if (active) onData(data);
    } catch (error) {
      if (!active) return;
      if (error.wait && !retried && error.wait <= 60000) {
        timer = setTimeout(() => run(true), error.wait + 100);
      } else {
        onError(error);
      }
    }
  }
  timer = setTimeout(run, debounce);
  return () => { active = false; clearTimeout(timer); };
}
