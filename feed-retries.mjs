import { setTimeout as sleep } from 'node:timers/promises';

const transient = error => ['TimeoutError','AbortError'].includes(error?.name)
  || ['ETIMEDOUT','ECONNRESET','ECONNREFUSED','EAI_AGAIN','ENOTFOUND','EPIPE','UND_ERR_CONNECT_TIMEOUT',
    'UND_ERR_SOCKET','UND_ERR_HEADERS_TIMEOUT','UND_ERR_BODY_TIMEOUT'].includes(error?.code ?? error?.cause?.code)
  || (error instanceof TypeError && ['fetch failed','terminated'].includes(error.message)
    && !/redirect/i.test(error.cause?.message ?? ''));

function retryAfter(response) {
  const value = response.headers?.get('retry-after');
  if (!value) return 0;
  return /^\d+$/.test(value) ? Number(value)*1000 : Math.max(0,Date.parse(value)-Date.now()) || 0;
}

// Wrap one logical GET (including validated redirects and bounded body reads).
// Every attempt builds fresh timeout signals. Validation failures pass through.
export async function retryRequest(fetchImpl, read, wait = sleep) {
  const delays = [1000,2000,4000];
  for (let attempt=0;;attempt++) {
    let delay = delays[attempt];
    let retryableResponse = false;
    async function request(url, options) {
      const response = await fetchImpl(url, options);
      const status = response?.status;
      if (delay && (status===408 || status===429 || status>=500)) {
        const after = retryAfter(response);
        // Long provider delays belong to the scheduled refresh, not an open request.
        if (after <= 30000) {
          delay = Math.max(delay,after);
          await response.body?.cancel().catch(()=>{});
          retryableResponse = true;
          throw new Error(`Temporary feed error (HTTP ${status})`);
        }
      }
      return response;
    }
    try { return await read(request); }
    catch (error) {
      if (!delay || (!retryableResponse && !transient(error))) throw error;
      await wait(delay);
    }
  }
}

const offsets = [5,15,30].map(minutes=>minutes*60000);

// One pending retry per refresh, independent of Telegram delivery and daily timers.
// A successful manual refresh also cancels the outstanding retry.
export function createFeedRetries({now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout,onSchedule=()=>{}}={}) {
  const jobs = new Map();
  let stopped = false;
  function clear(job) {
    const state = jobs.get(job);
    if (state?.timer != null) clearTimer(state.timer);
    jobs.delete(job);
  }
  function failed(job, run) {
    if (stopped) return;
    let state = jobs.get(job);
    if (!state) {
      state = {start:now(),index:0,timer:null};
      jobs.set(job,state);
    }
    if (state.timer != null) return;
    if (state.index===offsets.length) return clear(job);
    const due = Math.max(now(),state.start+offsets[state.index++]);
    state.timer = setTimer(()=>{
      if (jobs.get(job)!==state) return;
      state.timer = null;
      return run();
    },Math.max(0,due-now()));
    state.timer?.unref?.();
    onSchedule(job,state.index,due);
  }
  return {failed,clear,stop(){stopped=true; for(const job of jobs.keys()) clear(job);}};
}
