/* The local API is deliberately loopback-only. Tokens and keys stay in memory. */
const ReviewAPI = (() => {
  // Only a loopback port can be overridden for local development and tests.
  const base = (() => { try { const url = new URL(window.REVIEW_API_BASE_URL || 'http://127.0.0.1:8000'); if (url.protocol === 'http:' && url.hostname === '127.0.0.1' && !url.username && !url.password && (url.pathname === '/' || !url.pathname) && !url.search && !url.hash) return url.origin; } catch (_) {} return 'http://127.0.0.1:8000'; })();
  let scope = new AbortController();
  function abortAll() { scope.abort(); scope = new AbortController(); }
  async function request(path, options = {}, token) {
    const headers = { ...options.headers };
    if (token) headers.Authorization = 'Bearer ' + token;
    let response;
    try { const signal = options.signal ? AbortSignal.any([options.signal, scope.signal]) : scope.signal; response = await fetch(base + path, { ...options, headers, signal }); }
    catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new Error('Cannot reach the backend. Check that the local API is running.');
    }
    if (!response.ok) {
      let message = 'Backend request failed (' + response.status + ').';
      try { const body = await response.json(); if (typeof body.detail === 'string') message = body.detail; else if (Array.isArray(body.detail)) message = body.detail.map(item => (Array.isArray(item.loc) ? item.loc.filter(x => x !== 'body').join('.') + ': ' : '') + (item.msg || 'Invalid value')).join('; '); }
      catch (_) { /* Keep the generic message. */ }
      const error = new Error(message); error.status = response.status; throw error;
    }
    return response;
  }
  async function json(path, method, body, token, signal) {
    const response = await request(path, { method, signal,
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    }, token);
    return response.status === 204 ? null : response.json();
  }
  async function events(id, token, after, onEvent, signal) {
    const response = await request('/api/reviews/' + encodeURIComponent(id) + '/events?after=' + after,
      { signal }, token);
    if (!response.body) throw new Error('This browser does not support streamed responses.');
    const reader = response.body.getReader(), decoder = new TextDecoder();
    let buffer = '';
    const process = line => { if (line.trim()) onEvent(JSON.parse(line)); };
    for (;;) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      const lines = buffer.split('\n'); buffer = lines.pop(); lines.forEach(process);
      if (done) break;
    }
    process(buffer);
  }
  return {
    abortAll,
    base,
    health: signal => fetch(base + '/health', {method:'GET', cache:'no-store', signal}),
    register: (credentials, signal) => json('/api/accounts/register', 'POST', credentials, null, signal),
    login: (credentials, signal) => json('/api/accounts/login', 'POST', credentials, null, signal),
    logout: (token, signal) => json('/api/accounts/logout', 'POST', undefined, token, signal),
    createSession: (credentials, token, signal) => json('/api/sessions', 'POST', credentials, token, signal),
    session: (credentials, signal, token) => json('/api/sessions', 'POST', credentials, token, signal),
    getAccountReviews: (token, signal) => json('/api/accounts/reviews', 'GET', undefined, token, signal),
    getSavedReport: (id, token, signal) => json('/api/accounts/reviews/' + encodeURIComponent(id) + '/report', 'GET', undefined, token, signal),
    getSavedMarkdown: async (id, token, signal) => (await request('/api/accounts/reviews/' + encodeURIComponent(id) + '/report?format=markdown', {signal}, token)).text(),
    restoreReview: (id, credentials, token, signal) => json('/api/accounts/reviews/' + encodeURIComponent(id) + '/restore', 'POST', credentials, token, signal),
    upload: async (file, token, signal) => (await request('/api/datasets', {
      method: 'POST', headers: { 'Content-Type': 'text/csv' }, body: file, signal
    }, token)).json(),
    start: (body, token, signal) => json('/api/reviews', 'POST', body, token, signal),
    status: (id, token, signal) => json('/api/reviews/' + encodeURIComponent(id), 'GET', undefined, token, signal),
    action: (id, action, token, signal) => json('/api/reviews/' + encodeURIComponent(id) + '/' + action, 'POST', undefined, token, signal),
    report: (id, token, signal) => json('/api/reviews/' + encodeURIComponent(id) + '/report', 'GET', undefined, token, signal),
    markdown: async (id, token, signal) => (await request('/api/reviews/' + encodeURIComponent(id) + '/report?format=markdown', { signal }, token)).text(),
    close: token => json('/api/session', 'DELETE', undefined, token),
    events
  };
})();
