const APP = chrome.runtime.getURL('app.html');

// words shown outside the app page, in the language chosen in the app
const WORDS = {
  en: { open: 'Open E-Publisher', tabs: 'Send all tabs in this window', link: 'Send link to E-Publisher', page: 'Add this article to E-Publisher',
        saved: 'Saved to E-Publisher.', linkSaved: 'Link saved to E-Publisher.', tabSaved: n => n + (n > 1 ? ' tabs' : ' tab') + ' saved to E-Publisher.' },
  pt: { open: 'Abrir o E-Publisher', tabs: 'Enviar todas as abas desta janela', link: 'Enviar link ao E-Publisher', page: 'Adicionar este artigo ao E-Publisher',
        saved: 'Salvo no E-Publisher.', linkSaved: 'Link salvo no E-Publisher.', tabSaved: n => n + (n > 1 ? ' abas salvas' : ' aba salva') + ' no E-Publisher.' }
};
async function words() {
  const { lang } = await chrome.storage.local.get('lang');
  const l = lang || (/^pt/i.test(chrome.i18n.getUILanguage()) ? 'pt' : 'en');
  return WORDS[l] || WORDS.en;
}
async function makeMenus() {
  const w = await words();
  chrome.action.setTitle({ title: w.page });
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'ep-open', title: w.open, contexts: ['action'] });
    chrome.contextMenus.create({ id: 'ep-tabs', title: w.tabs, contexts: ['action'] });
    chrome.contextMenus.create({ id: 'ep-link', title: w.link, contexts: ['link'] });
    chrome.contextMenus.create({ id: 'ep-page', title: w.page, contexts: ['page'] });
  });
}

async function findApp() {
  const cs = await chrome.runtime.getContexts({ contextTypes: ['TAB'], documentUrls: [APP] });
  if (!cs.length) return null;
  try { return await chrome.tabs.get(cs[0].tabId); } catch (e) { return null; }
}
async function openApp(focus = true) {
  const t = await findApp();
  if (t) {
    if (focus) { await chrome.tabs.update(t.id, { active: true }); await chrome.windows.update(t.windowId, { focused: true }); }
    return t;
  }
  return chrome.tabs.create({ url: APP });
}
// one write at a time, so quick clicks do not overwrite each other
let writing = Promise.resolve();
function enqueue(items) {
  const job = writing.then(async () => {
    const { queue = [] } = await chrome.storage.local.get('queue');
    queue.push(...items);
    await chrome.storage.local.set({ queue });
  });
  writing = job.catch(() => {});
  return job;
}
async function grabPage(tabId) {
  const [r] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => ({ url: location.href, title: document.title, html: '<!DOCTYPE html>\n' + document.documentElement.outerHTML })
  });
  if (!r || !r.result || !/^https?:/i.test(r.result.url)) throw new Error('This kind of page cannot be sent.');
  return r.result;
}
// small confirmation shown on the page you are reading
function pageToast(tabId, text, bad) {
  chrome.scripting.executeScript({
    target: { tabId },
    args: [text, !!bad],
    func: (text, bad) => {
      const old = document.getElementById('__epub_toast'); if (old) old.remove();
      const d = document.createElement('div'); d.id = '__epub_toast'; d.setAttribute('role', 'status');
      d.textContent = (bad ? '✕ ' : '✓ ') + text;
      d.style.cssText = 'all:initial;position:fixed;z-index:2147483647;right:18px;bottom:18px;max-width:340px;padding:12px 18px;border:2px solid #2a1a3a;border-radius:10px;background:#ffd1ea;color:#2a1a3a;font:700 15px/1.35 system-ui,sans-serif;box-shadow:4px 4px 0 #2a1a3a';
      document.documentElement.appendChild(d); setTimeout(() => d.remove(), 3200);
    }
  }).catch(() => {});
}
// Saving never opens the app; only "Open E-Publisher" does.
async function addFromTab(tab) {
  try {
    await enqueue([await grabPage(tab.id)]);
    pageToast(tab.id, (await words()).saved);
  } catch (e) {
    warn(); // restricted page: nothing was saved
  }
}
chrome.action.onClicked.addListener(tab => addFromTab(tab));

chrome.runtime.onInstalled.addListener(() => {
  makeMenus();
  badge();
});
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  try {
    if (info.menuItemId === 'ep-link' && info.linkUrl) { await enqueue([{ url: info.linkUrl }]); if (tab) pageToast(tab.id, (await words()).linkSaved); }
    else if (info.menuItemId === 'ep-page' && tab) await addFromTab(tab);
    else if (info.menuItemId === 'ep-tabs') {
      const tabs = await chrome.tabs.query({ currentWindow: true });
      const items = tabs.filter(t => /^https?:/i.test(t.url || '')).map(t => ({ url: t.url, title: t.title || '' }));
      if (items.length) { await enqueue(items); if (tab) pageToast(tab.id, (await words()).tabSaved(items.length)); }
    }
    else if (info.menuItemId === 'ep-open') await openApp(true);
  } catch (e) { warn(); }
});
// same rule as normUrl in app.js, so one link is never counted twice
function normUrl(u) {
  try {
    const x = new URL(u); x.hash = '';
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid|mc_|ref$|source$)/i.test(k)) x.searchParams.delete(k);
    let s = x.href; if (x.pathname.length > 1) s = s.replace(/\/(\?|$)/, '$1');
    return s;
  } catch (e) { return u; }
}
// icon number: links in the app's list plus those saved since it was last open
async function badge() {
  const { queue = [], saved = [] } = await chrome.storage.local.get(['queue', 'saved']);
  const all = new Set(saved);
  for (const q of queue) if (q && q.url) all.add(normUrl(q.url));
  chrome.action.setBadgeText({ text: all.size ? String(all.size) : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#2a1a3a' });
}
function warn() {
  chrome.action.setBadgeText({ text: '!' });
  chrome.action.setBadgeBackgroundColor({ color: '#8a1030' });
  setTimeout(badge, 2500);
}
chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && (ch.queue || ch.saved)) badge(); if (area === 'local' && ch.lang) makeMenus(); });
chrome.runtime.onStartup.addListener(badge);
badge();
