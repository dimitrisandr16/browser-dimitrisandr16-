import 'dotenv/config';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import express, {type Request, type Response, type NextFunction} from 'express';
import {GoogleGenAI} from '@google/genai';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MB
const FETCH_TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;

function isPrivateIp(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    return isPrivateIp(lower.slice(7));
  }

  const family = net.isIP(ip);
  if (family === 4) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a === 127) return true; // loopback
    if (a === 169 && b === 254) return true; // link-local / metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 0) return true;
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (family === 6) {
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA fc00::/7
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true; // link-local fe80::/10
    }
    if (lower.startsWith('ff')) return true; // multicast
    return false;
  }

  return true;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS addresses are supported.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Embedded credentials in URLs are not allowed.');
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Private or local addresses cannot be accessed.');
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error('Private or local addresses cannot be accessed.');
    }
    return parsed;
  }

  const records = await dns.lookup(host, {all: true, verbatim: true});
  if (!records.length) {
    throw new Error('Could not resolve host.');
  }
  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error('Private or local addresses cannot be accessed.');
    }
  }

  return parsed;
}

async function fetchWithSafeRedirects(initialUrl: string): Promise<{finalUrl: string; body: string; contentType: string}> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const safeUrl = await assertSafeExternalUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const res = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'dimitrisandr16-browser/1.0 (+reader)',
          Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          throw new Error('Redirect without destination.');
        }
        currentUrl = new URL(location, safeUrl).toString();
        continue;
      }

      if (!res.ok) {
        throw new Error(`Site returned status ${res.status}.`);
      }

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (
        !contentType.includes('text/html') &&
        !contentType.includes('application/xhtml+xml') &&
        !contentType.includes('text/plain')
      ) {
        throw new Error('This resource is not a readable web page.');
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error('Empty response body.');
      }

      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > MAX_RESPONSE_BYTES) {
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }

      const combined = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        const copyLen = Math.min(chunk.byteLength, combined.byteLength - offset);
        combined.set(chunk.subarray(0, copyLen), offset);
        offset += copyLen;
      }

      const text = new TextDecoder('utf-8', {fatal: false}).decode(combined);
      return {finalUrl: safeUrl.toString(), body: text, contentType};
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects.');
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '…')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return n > 0 && n < 1114112 ? String.fromCodePoint(n) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const n = parseInt(hex, 16);
      return n > 0 && n < 1114112 ? String.fromCodePoint(n) : '';
    });
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMeta(html: string, key: string): string {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const r1 = new RegExp(`<meta[^>]+(?:name|property)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, 'i');
  const r2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${escaped}["']`, 'i');
  const m = html.match(r1) || html.match(r2);
  return m ? decodeHtmlEntities(m[1]).trim() : '';
}

function extractSafeHref(rawHref: string, baseUrl: string): string | null {
  try {
    const u = new URL(decodeHtmlEntities(rawHref).trim(), baseUrl);
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return u.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface ReaderBlock {
  type: 'heading' | 'paragraph' | 'quote' | 'list';
  level?: number;
  text: string;
}

interface ReaderLink {
  label: string;
  url: string;
}

function parseReadablePage(html: string, finalUrl: string, contentType: string) {
  const hostname = new URL(finalUrl).hostname.replace(/^www\./, '');

  if (contentType.includes('text/plain')) {
    const paragraphs = html
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)
      .slice(0, 60)
      .map((text) => ({type: 'paragraph' as const, text: text.slice(0, 2000)}));
    return {
      url: finalUrl,
      siteName: hostname,
      title: hostname,
      description: '',
      byline: '',
      blocks: paragraphs,
      links: [] as ReaderLink[],
    };
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const ogTitle = extractMeta(html, 'og:title');
  const title = stripTags(ogTitle || (titleMatch ? titleMatch[1] : hostname)) || hostname;
  const description = extractMeta(html, 'description') || extractMeta(html, 'og:description');
  const siteName = extractMeta(html, 'og:site_name') || hostname;
  const byline = extractMeta(html, 'author') || extractMeta(html, 'article:author');

  let cleaned = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|iframe|canvas|form|nav|header|footer|aside)[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  const articleMatch =
    cleaned.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
    cleaned.match(/<main[^>]*>([\s\S]*?)<\/main>/i) ||
    cleaned.match(/<body[^>]*>([\s\S]*?)<\/body>/i);

  const scope = articleMatch ? articleMatch[1] : cleaned;

  const blocks: ReaderBlock[] = [];
  const blockRegex = /<(h1|h2|h3|p|blockquote|li)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(scope)) !== null && blocks.length < 90) {
    const tag = match[1].toLowerCase();
    const text = stripTags(match[2]);
    if (!text || text.length < 18 && tag === 'p') continue;
    if (text.length < 3) continue;
    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      blocks.push({type: 'heading', level: Number(tag[1]), text: text.slice(0, 300)});
    } else if (tag === 'blockquote') {
      blocks.push({type: 'quote', text: text.slice(0, 1200)});
    } else if (tag === 'li') {
      blocks.push({type: 'list', text: text.slice(0, 600)});
    } else {
      blocks.push({type: 'paragraph', text: text.slice(0, 2000)});
    }
  }

  const seenUrls = new Set<string>();
  const links: ReaderLink[] = [];
  const linkRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  while ((match = linkRegex.exec(scope)) !== null && links.length < 16) {
    const label = stripTags(match[2]);
    if (!label || label.length < 4 || label.length > 90) continue;
    const href = extractSafeHref(match[1], finalUrl);
    if (!href || seenUrls.has(href)) continue;
    seenUrls.add(href);
    links.push({label, url: href});
  }

  return {
    url: finalUrl,
    siteName,
    title,
    description,
    byline,
    blocks,
    links,
  };
}

interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

async function runWikipediaSearch(query: string): Promise<SearchResultItem[]> {
  const endpoint = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=8&format=json&origin=*`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(endpoint, {
      signal: controller.signal,
      headers: {'User-Agent': 'dimitrisandr16-browser/1.0 (+search)'},
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: {search?: Array<{title: string; snippet: string; pageid: number}>};
    };
    const items = data.query?.search ?? [];
    return items.map((item) => ({
      title: item.title,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
      snippet: stripTags(item.snippet || ''),
      source: 'en.wikipedia.org',
    }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function runDuckDuckGoInstantSearch(query: string): Promise<SearchResultItem[]> {
  const endpoint = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(endpoint, {
      signal: controller.signal,
      headers: {'User-Agent': 'dimitrisandr16-browser/1.0 (+search)'},
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      Heading?: string;
      AbstractText?: string;
      AbstractURL?: string;
      AbstractSource?: string;
      RelatedTopics?: Array<{
        Text?: string;
        FirstURL?: string;
        Topics?: Array<{Text?: string; FirstURL?: string}>;
      }>;
    };

    const results: SearchResultItem[] = [];
    if (data.AbstractURL && data.AbstractText) {
      const safe = extractSafeHref(data.AbstractURL, 'https://duckduckgo.com');
      if (safe) {
        results.push({
          title: data.Heading || query,
          url: safe,
          snippet: data.AbstractText,
          source: data.AbstractSource || new URL(safe).hostname.replace(/^www\./, ''),
        });
      }
    }

    const flattenTopics = (list: typeof data.RelatedTopics) => {
      if (!list) return;
      for (const item of list) {
        if (item.Topics && Array.isArray(item.Topics)) {
          flattenTopics(item.Topics);
          continue;
        }
        if (item.FirstURL && item.Text) {
          const safe = extractSafeHref(item.FirstURL, 'https://duckduckgo.com');
          if (!safe) continue;
          const parts = item.Text.split(' - ');
          const title = parts[0]?.slice(0, 90) || item.Text.slice(0, 90);
          results.push({
            title,
            url: safe,
            snippet: item.Text,
            source: new URL(safe).hostname.replace(/^www\./, ''),
          });
        }
        if (results.length >= 10) break;
      }
    };
    flattenTopics(data.RelatedTopics);
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function runHackerNewsSearch(query: string): Promise<SearchResultItem[]> {
  const endpoint = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&hitsPerPage=6`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(endpoint, {signal: controller.signal});
    if (!res.ok) return [];
    const data = (await res.json()) as {
      hits?: Array<{title?: string; url?: string; story_text?: string; author?: string; objectID?: string}>;
    };
    const results: SearchResultItem[] = [];
    for (const hit of data.hits ?? []) {
      if (!hit.title) continue;
      const targetUrl = hit.url || (hit.objectID ? `https://news.ycombinator.com/item?id=${hit.objectID}` : '');
      const safe = extractSafeHref(targetUrl, 'https://news.ycombinator.com');
      if (!safe) continue;
      results.push({
        title: hit.title,
        url: safe,
        snippet: hit.story_text ? stripTags(hit.story_text).slice(0, 220) : `Shared on ${new URL(safe).hostname.replace(/^www\./, '')}`,
        source: new URL(safe).hostname.replace(/^www\./, ''),
      });
    }
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

interface GoogleSearchOutcome {
  summary: string;
  results: SearchResultItem[];
}

async function runGoogleGroundedSearch(query: string): Promise<GoogleSearchOutcome> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Google Search API key is not configured. Check Settings > Secrets.');
  }

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: query,
    system_instruction:
      'Provide a clear, concise, factual web search summary (3 to 5 sentences max) grounded in current Google Search results. Do not add conversational filler or preamble.',
    tools: [{type: 'google_search'}],
    store: false,
  });

  const summary = (interaction.output_text ?? '').trim();
  const seen = new Set<string>();
  const results: SearchResultItem[] = [];

  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url) {
              const safeUrl = extractSafeHref(ann.url, 'https://www.google.com');
              if (!safeUrl || seen.has(safeUrl)) continue;
              seen.add(safeUrl);
              let source = 'web';
              try {
                source = new URL(safeUrl).hostname.replace(/^www\./, '');
              } catch {
                source = 'web';
              }
              const title = ann.title?.trim() || source;
              results.push({
                title,
                url: safeUrl,
                snippet: `Cited Google Search result from ${source}`,
                source,
              });
            }
          }
        }
      }
    }
  }

  return {summary, results};
}

const ADMIN_USERNAME = 'dimitrisandr16';
const ADMIN_EMAIL = 'dimitris.andritsos16@hotmail.com';
const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 12;

function isAllowedAdminIdentifier(raw: string): boolean {
  const normalized = raw.trim().toLowerCase();
  return normalized === ADMIN_USERNAME || normalized === ADMIN_EMAIL;
}

function normalizeAccountIdentifier(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^mailto:/, '')
    .replace(/^@+/, '')
    .trim();
}

function isProtectedAdminBanTarget(raw: string): boolean {
  const normalized = normalizeAccountIdentifier(raw);
  return (
    normalized === ADMIN_USERNAME ||
    normalized === ADMIN_EMAIL ||
    normalized === 'profile-main'
  );
}

type SearchEngineId = 'duckduckgo' | 'wikipedia' | 'google' | 'bing';

type AnnouncementSeverity = 'info' | 'warning' | 'urgent';

interface AdminAnnouncement {
  id: string;
  title: string;
  message: string;
  severity: AnnouncementSeverity;
  active: boolean;
  createdAt: number;
}

interface BannedAccount {
  id: string;
  identifier: string;
  reason: string;
  bannedAt: number;
}

interface BrowserPolicy {
  announcement: string;
  allowExternalSites: boolean;
  allowReaderMode: boolean;
  allowGoogleHub: boolean;
  defaultSearchEngine: SearchEngineId;
  blockedDomains: string[];
  bannedAccounts: BannedAccount[];
  announcements: AdminAnnouncement[];
  updatedAt: number;
}

interface AdminSession {
  username: string;
  createdAt: number;
  expiresAt: number;
}

interface AdminAuditEntry {
  id: string;
  action: string;
  detail: string;
  timestamp: number;
  outcome: 'ok' | 'blocked';
}

const serverStartedAt = Date.now();
const requestCounters = {
  searches: 0,
  youtubeSearches: 0,
  newsLoads: 0,
  readerLoads: 0,
};

let claimedPasswordHash: string | null = null;
const adminSessions = new Map<string, AdminSession>();
const authAttempts = new Map<string, {count: number; resetAt: number}>();
const auditLog: AdminAuditEntry[] = [];

const browserPolicy: BrowserPolicy = {
  announcement: '',
  allowExternalSites: true,
  allowReaderMode: true,
  allowGoogleHub: true,
  defaultSearchEngine: 'google',
  blockedDomains: [],
  bannedAccounts: [],
  announcements: [],
  updatedAt: Date.now(),
};

function recordAudit(action: string, detail: string, outcome: 'ok' | 'blocked' = 'ok') {
  auditLog.unshift({
    id: crypto.randomUUID(),
    action: action.slice(0, 80),
    detail: detail.slice(0, 200),
    timestamp: Date.now(),
    outcome,
  });
  if (auditLog.length > 100) {
    auditLog.length = 100;
  }
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyHashedPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, expected.length);
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function isEnvPasscodeConfigured(): boolean {
  return getEnvAdminPasscode().length > 0;
}

function verifyAdminPassword(candidate: string): boolean {
  if (!candidate || typeof candidate !== 'string') return false;
  const envPass = getEnvAdminPasscode();
  if (envPass) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  if (claimedPasswordHash) {
    return verifyHashedPassword(candidate, claimedPasswordHash);
  }
  return false;
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(key, {count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS});
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT_MAX_ATTEMPTS;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 10 ? token : null;
}

function sweepExpiredSessions() {
  const now = Date.now();
  for (const [token, session] of adminSessions.entries()) {
    if (now >= session.expiresAt) {
      adminSessions.delete(token);
    }
  }
}

function getValidSession(req: Request): {token: string; session: AdminSession} | null {
  sweepExpiredSessions();
  const token = extractBearerToken(req);
  if (!token) return null;
  const session = adminSessions.get(token);
  if (!session || session.username !== ADMIN_USERNAME || Date.now() >= session.expiresAt) {
    return null;
  }
  return {token, session};
}

function createAdminSession(): {token: string; session: AdminSession} {
  sweepExpiredSessions();
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const session: AdminSession = {
    username: ADMIN_USERNAME,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  adminSessions.set(token, session);
  return {token, session};
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = getValidSession(req);
  if (!auth) {
    res.status(401).json({error: 'Admin authentication required for dimitrisandr16.'});
    return;
  }
  next();
}

function normalizeHostname(raw: string): string | null {
  const trimmed = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0]
    .replace(/^www\./, '');
  if (!trimmed || trimmed.length > 253) return null;
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '256kb'}));

  // Public read-only browser policy for all profiles
  app.get('/api/browser-policy', (_req: Request, res: Response) => {
    res.json({
      ...browserPolicy,
      bannedAccounts: browserPolicy.bannedAccounts.filter(
        (b) => !isProtectedAdminBanTarget(b.identifier),
      ),
    });
  });

  // Admin auth status check
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const envConfigured = isEnvPasscodeConfigured();
    const needsSetup = !envConfigured && !claimedPasswordHash;
    const auth = getValidSession(req);
    res.json({
      needsSetup,
      envConfigured,
      authenticated: Boolean(auth),
      username: auth ? auth.session.username : null,
      expiresAt: auth ? auth.session.expiresAt : null,
    });
  });

  // One-time first-run admin claim for dimitrisandr16 (only when ADMIN_PASSCODE is unset and unclaimed)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const clientKey = `setup:${req.ip || 'unknown'}`;
    if (isRateLimited(clientKey)) {
      res.status(429).json({error: 'Too many attempts. Please wait a few minutes and try again.'});
      return;
    }

    if (isEnvPasscodeConfigured() || claimedPasswordHash) {
      recordAudit('Setup rejected', 'Admin credentials are already configured', 'blocked');
      res.status(409).json({error: 'Admin password is already configured.'});
      return;
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isAllowedAdminIdentifier(rawUsername)) {
      recordAudit('Setup rejected', `Unauthorized account attempt: ${rawUsername || 'empty'}`, 'blocked');
      res.status(403).json({error: `Admin setup is strictly restricted to ${ADMIN_USERNAME} (${ADMIN_EMAIL}).`});
      return;
    }

    if (password.length < 8 || password.length > 128) {
      res.status(400).json({error: 'Admin password must be between 8 and 128 characters.'});
      return;
    }

    claimedPasswordHash = hashPassword(password);
    const {token, session} = createAdminSession();
    recordAudit('Admin claimed', `${ADMIN_USERNAME} set the first-run admin password`, 'ok');

    res.status(201).json({
      token,
      username: session.username,
      expiresAt: session.expiresAt,
      envConfigured: false,
    });
  });

  // Admin sign-in strictly for dimitrisandr16
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const clientKey = `login:${req.ip || 'unknown'}`;
    if (isRateLimited(clientKey)) {
      res.status(429).json({error: 'Too many sign-in attempts. Please wait and try again.'});
      return;
    }

    if (!isEnvPasscodeConfigured() && !claimedPasswordHash) {
      res.status(409).json({error: 'Admin password has not been set up yet.', needsSetup: true});
      return;
    }

    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isAllowedAdminIdentifier(rawUsername)) {
      recordAudit('Sign-in denied', `Non-admin account rejected: ${rawUsername || 'empty'}`, 'blocked');
      res.status(403).json({error: `Access denied. Only ${ADMIN_USERNAME} (${ADMIN_EMAIL}) may access the Admin Panel.`});
      return;
    }

    if (!verifyAdminPassword(password)) {
      recordAudit('Sign-in failed', `Invalid password attempt for ${ADMIN_USERNAME}`, 'blocked');
      res.status(401).json({error: 'Incorrect admin password.'});
      return;
    }

    const {token, session} = createAdminSession();
    recordAudit('Sign-in success', `${ADMIN_USERNAME} signed into the Admin Panel`, 'ok');

    res.json({
      token,
      username: session.username,
      expiresAt: session.expiresAt,
      envConfigured: isEnvPasscodeConfigured(),
    });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token && adminSessions.delete(token)) {
      recordAudit('Sign-out', `${ADMIN_USERNAME} signed out`, 'ok');
    }
    res.json({ok: true});
  });

  app.post('/api/admin/logout-all', requireAdmin, (_req: Request, res: Response) => {
    const count = adminSessions.size;
    adminSessions.clear();
    recordAudit('Sessions revoked', `Revoked ${count} active admin session${count === 1 ? '' : 's'}`, 'ok');
    res.json({ok: true, revoked: count});
  });

  app.post('/api/admin/change-password', requireAdmin, (req: Request, res: Response) => {
    if (isEnvPasscodeConfigured()) {
      res.status(400).json({error: 'Admin password is managed by the ADMIN_PASSCODE secret in Settings.'});
      return;
    }
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!verifyAdminPassword(currentPassword)) {
      recordAudit('Password change denied', 'Current password did not match', 'blocked');
      res.status(401).json({error: 'Current password is incorrect.'});
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({error: 'New password must be between 8 and 128 characters.'});
      return;
    }

    claimedPasswordHash = hashPassword(newPassword);
    const currentAuth = getValidSession(req);
    for (const token of adminSessions.keys()) {
      if (token !== currentAuth?.token) {
        adminSessions.delete(token);
      }
    }
    recordAudit('Password updated', `${ADMIN_USERNAME} updated the admin password`, 'ok');
    res.json({ok: true});
  });

  app.get('/api/admin/overview', requireAdmin, (req: Request, res: Response) => {
    const auth = getValidSession(req);
    res.json({
      username: ADMIN_USERNAME,
      adminEmail: ADMIN_EMAIL,
      envConfigured: isEnvPasscodeConfigured(),
      expiresAt: auth ? auth.session.expiresAt : null,
      uptimeSeconds: Math.floor((Date.now() - serverStartedAt) / 1000),
      activeSessions: adminSessions.size,
      services: {
        googleSearchConfigured: Boolean(process.env.GEMINI_API_KEY),
      },
      counters: {...requestCounters},
      policy: browserPolicy,
      auditLog,
    });
  });

  app.put('/api/admin/policy', requireAdmin, (req: Request, res: Response) => {
    const body = req.body ?? {};
    const ALLOWED_ENGINES: SearchEngineId[] = ['google', 'duckduckgo', 'wikipedia', 'bing'];

    if (typeof body.announcement === 'string') {
      browserPolicy.announcement = body.announcement.trim().slice(0, 240);
    }
    if (typeof body.allowExternalSites === 'boolean') {
      browserPolicy.allowExternalSites = body.allowExternalSites;
    }
    if (typeof body.allowReaderMode === 'boolean') {
      browserPolicy.allowReaderMode = body.allowReaderMode;
    }
    if (typeof body.allowGoogleHub === 'boolean') {
      browserPolicy.allowGoogleHub = body.allowGoogleHub;
    }
    if (typeof body.defaultSearchEngine === 'string' && ALLOWED_ENGINES.includes(body.defaultSearchEngine as SearchEngineId)) {
      browserPolicy.defaultSearchEngine = body.defaultSearchEngine as SearchEngineId;
    }
    if (Array.isArray(body.blockedDomains)) {
      const cleaned = new Set<string>();
      for (const raw of body.blockedDomains.slice(0, 100)) {
        if (typeof raw !== 'string') continue;
        const normalized = normalizeHostname(raw);
        if (normalized) cleaned.add(normalized);
      }
      browserPolicy.blockedDomains = Array.from(cleaned);
    }
    browserPolicy.updatedAt = Date.now();
    recordAudit(
      'Policy updated',
      `External: ${browserPolicy.allowExternalSites ? 'on' : 'off'}, Reader: ${browserPolicy.allowReaderMode ? 'on' : 'off'}, Blocked: ${browserPolicy.blockedDomains.length}`,
      'ok',
    );
    res.json(browserPolicy);
  });

  // Ban an account (username or email) — never allows banning the admin account
  app.post('/api/admin/bans', requireAdmin, (req: Request, res: Response) => {
    const rawInput = typeof req.body?.identifier === 'string' ? req.body.identifier : '';
    const rawId = normalizeAccountIdentifier(rawInput);
    const rawReason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

    if (!rawId || rawId.length > 160) {
      res.status(400).json({error: 'Enter a valid username or email address to ban.'});
      return;
    }

    if (isProtectedAdminBanTarget(rawId)) {
      recordAudit('Ban prevented', `Blocked attempt to ban protected admin account ${rawId}`, 'blocked');
      res.status(403).json({
        error: `${ADMIN_USERNAME} (${ADMIN_EMAIL}) is permanently protected and cannot be banned.`,
      });
      return;
    }

    const reason = rawReason.slice(0, 200) || 'Banned by administrator';
    const existing = browserPolicy.bannedAccounts.find((b) => b.identifier === rawId);
    if (existing) {
      existing.reason = reason;
      existing.bannedAt = Date.now();
    } else {
      browserPolicy.bannedAccounts.unshift({
        id: crypto.randomUUID(),
        identifier: rawId,
        reason,
        bannedAt: Date.now(),
      });
      if (browserPolicy.bannedAccounts.length > 200) {
        browserPolicy.bannedAccounts.length = 200;
      }
    }
    browserPolicy.updatedAt = Date.now();
    recordAudit('Account banned', `${rawId} — ${reason}`, 'ok');
    res.status(201).json(browserPolicy);
  });

  // Unban an account
  app.delete('/api/admin/bans/:id', requireAdmin, (req: Request, res: Response) => {
    const banId = typeof req.params.id === 'string' ? req.params.id : '';
    const target = browserPolicy.bannedAccounts.find((b) => b.id === banId);
    if (!target) {
      res.status(404).json({error: 'Ban entry not found.'});
      return;
    }
    browserPolicy.bannedAccounts = browserPolicy.bannedAccounts.filter((b) => b.id !== banId);
    browserPolicy.updatedAt = Date.now();
    recordAudit('Account unbanned', `Restored access for ${target.identifier}`, 'ok');
    res.json(browserPolicy);
  });

  // Publish an announcement
  app.post('/api/admin/announcements', requireAdmin, (req: Request, res: Response) => {
    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const rawSeverity = typeof req.body?.severity === 'string' ? req.body.severity : 'info';
    const ALLOWED_SEVERITIES: AnnouncementSeverity[] = ['info', 'warning', 'urgent'];
    const severity: AnnouncementSeverity = ALLOWED_SEVERITIES.includes(rawSeverity as AnnouncementSeverity)
      ? (rawSeverity as AnnouncementSeverity)
      : 'info';

    if (!rawMessage || rawMessage.length > 360) {
      res.status(400).json({error: 'Announcement message must be between 1 and 360 characters.'});
      return;
    }

    const title = rawTitle.slice(0, 90) || (severity === 'urgent' ? 'Urgent notice' : 'Announcement');
    const item: AdminAnnouncement = {
      id: crypto.randomUUID(),
      title,
      message: rawMessage,
      severity,
      active: true,
      createdAt: Date.now(),
    };

    browserPolicy.announcements.unshift(item);
    if (browserPolicy.announcements.length > 50) {
      browserPolicy.announcements.length = 50;
    }
    browserPolicy.announcement = `${item.title}: ${item.message}`.slice(0, 240);
    browserPolicy.updatedAt = Date.now();
    recordAudit('Announcement published', `[${severity}] ${title}`, 'ok');
    res.status(201).json(browserPolicy);
  });

  // Toggle announcement active state
  app.patch('/api/admin/announcements/:id', requireAdmin, (req: Request, res: Response) => {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const target = browserPolicy.announcements.find((a) => a.id === id);
    if (!target) {
      res.status(404).json({error: 'Announcement not found.'});
      return;
    }
    if (typeof req.body?.active === 'boolean') {
      target.active = req.body.active;
    }
    const latestActive = browserPolicy.announcements.find((a) => a.active);
    browserPolicy.announcement = latestActive
      ? `${latestActive.title}: ${latestActive.message}`.slice(0, 240)
      : '';
    browserPolicy.updatedAt = Date.now();
    recordAudit(
      target.active ? 'Announcement shown' : 'Announcement hidden',
      target.title,
      'ok',
    );
    res.json(browserPolicy);
  });

  // Delete an announcement
  app.delete('/api/admin/announcements/:id', requireAdmin, (req: Request, res: Response) => {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const target = browserPolicy.announcements.find((a) => a.id === id);
    if (!target) {
      res.status(404).json({error: 'Announcement not found.'});
      return;
    }
    browserPolicy.announcements = browserPolicy.announcements.filter((a) => a.id !== id);
    const latestActive = browserPolicy.announcements.find((a) => a.active);
    browserPolicy.announcement = latestActive
      ? `${latestActive.title}: ${latestActive.message}`.slice(0, 240)
      : '';
    browserPolicy.updatedAt = Date.now();
    recordAudit('Announcement deleted', target.title, 'ok');
    res.json(browserPolicy);
  });

  // Search endpoint using Google Search grounding (default), plus DuckDuckGo/Wikipedia/HN
  app.get('/api/search', async (req: Request, res: Response) => {
    requestCounters.searches += 1;
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const engine = typeof req.query.engine === 'string' ? req.query.engine : 'google';

    if (!rawQuery || rawQuery.length > 200) {
      res.status(400).json({error: 'Please enter a search query between 1 and 200 characters.'});
      return;
    }

    try {
      let results: SearchResultItem[] = [];
      let summary = '';

      if (engine === 'google') {
        const googleOutcome = await runGoogleGroundedSearch(rawQuery);
        summary = googleOutcome.summary;
        results = googleOutcome.results;
      } else if (engine === 'wikipedia') {
        results = await runWikipediaSearch(rawQuery);
      } else {
        const [ddg, wiki, hn] = await Promise.all([
          runDuckDuckGoInstantSearch(rawQuery),
          runWikipediaSearch(rawQuery),
          runHackerNewsSearch(rawQuery),
        ]);

        const seen = new Set<string>();
        for (const item of [...ddg, ...wiki, ...hn]) {
          if (seen.has(item.url)) continue;
          seen.add(item.url);
          results.push(item);
          if (results.length >= 16) break;
        }
      }

      res.json({
        query: rawQuery,
        engine,
        summary,
        results,
      });
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Search is temporarily unavailable. Try again shortly.';
      res.status(engine === 'google' ? 500 : 502).json({error: message});
    }
  });

  // Live YouTube search supporting Videos, Shorts, and Live streams
  app.get('/api/youtube-search', async (req: Request, res: Response) => {
    requestCounters.youtubeSearches += 1;
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const rawType = typeof req.query.type === 'string' ? req.query.type.toLowerCase() : 'videos';
    const mediaType: 'videos' | 'shorts' | 'live' =
      rawType === 'shorts' ? 'shorts' : rawType === 'live' ? 'live' : 'videos';

    const defaultQuery =
      mediaType === 'shorts'
        ? 'trending shorts'
        : mediaType === 'live'
          ? 'live stream news music gaming'
          : 'trending science technology music';
    const query = rawQuery || defaultQuery;
    if (query.length > 200) {
      res.status(400).json({error: 'Search query must be 200 characters or fewer.'});
      return;
    }

    type VideoItem = {
      videoId: string;
      title: string;
      channel: string;
      duration: string;
      views: string;
      published: string;
      thumbnail: string;
      url: string;
      kind: 'video' | 'short' | 'live';
      isLive: boolean;
    };

    const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
    const videos: VideoItem[] = [];
    const seen = new Set<string>();

    const extractIsLiveFromRenderer = (vr: Record<string, unknown>): boolean => {
      const badges = Array.isArray(vr.badges) ? vr.badges : [];
      for (const b of badges) {
        const mbr = (b as Record<string, unknown>)?.metadataBadgeRenderer as Record<string, unknown> | undefined;
        if (!mbr) continue;
        const label = typeof mbr.label === 'string' ? mbr.label.toUpperCase() : '';
        const style = typeof mbr.style === 'string' ? mbr.style.toUpperCase() : '';
        if (label === 'LIVE' || label === 'LIVE NOW' || style.includes('LIVE')) return true;
      }
      const overlays = Array.isArray(vr.thumbnailOverlays) ? vr.thumbnailOverlays : [];
      for (const o of overlays) {
        const ts = (o as Record<string, unknown>)?.thumbnailOverlayTimeStatusRenderer as Record<string, unknown> | undefined;
        if (!ts) continue;
        const style = typeof ts.style === 'string' ? ts.style.toUpperCase() : '';
        if (style === 'LIVE') return true;
      }
      const viewText = vr.viewCountText as {runs?: Array<{text?: string}>} | undefined;
      if (viewText?.runs?.some((r) => (r.text ?? '').toLowerCase().includes('watching'))) {
        return true;
      }
      return false;
    };

    const fetchYouTubeHtml = async (searchUrl: string): Promise<string | null> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7500);
      try {
        const ytRes = await fetch(searchUrl, {
          signal: controller.signal,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept-Language': 'en-US,en;q=0.9',
            Cookie: 'CONSENT=YES+cb.20210328-17-p0.en+FX+999',
          },
        });
        if (!ytRes.ok) return null;
        return await ytRes.text();
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    };

    const parseInitialData = (html: string): Record<string, unknown> | null => {
      const marker = 'var ytInitialData = ';
      const startIdx = html.indexOf(marker);
      if (startIdx === -1) return null;
      const jsonStart = startIdx + marker.length;
      const endIdx = html.indexOf(';</script>', jsonStart);
      if (endIdx === -1 || endIdx - jsonStart >= 3.5 * 1024 * 1024) return null;
      try {
        return JSON.parse(html.slice(jsonStart, endIdx)) as Record<string, unknown>;
      } catch {
        return null;
      }
    };

    const collectItems = (data: Record<string, unknown>) => {
      const maxItems = mediaType === 'shorts' ? 18 : 16;

      const walk = (node: unknown) => {
        if (!node || typeof node !== 'object' || videos.length >= maxItems) return;
        if (Array.isArray(node)) {
          for (const item of node) walk(item);
          return;
        }
        const obj = node as Record<string, unknown>;

        // Shorts: modern shortsLockupViewModel renderer
        if (mediaType === 'shorts' && obj.shortsLockupViewModel && typeof obj.shortsLockupViewModel === 'object') {
          const svm = obj.shortsLockupViewModel as Record<string, unknown>;
          const entityId = typeof svm.entityId === 'string' ? svm.entityId : '';
          const onTap = svm.onTap as {innertubeCommand?: {reelWatchEndpoint?: {videoId?: string}}} | undefined;
          let videoId = onTap?.innertubeCommand?.reelWatchEndpoint?.videoId || '';
          if (!videoId && entityId.startsWith('shorts-shelf-item-')) {
            videoId = entityId.replace('shorts-shelf-item-', '').trim();
          }
          if (VIDEO_ID_RE.test(videoId) && !seen.has(videoId)) {
            seen.add(videoId);
            const overlayMeta = svm.overlayMetadata as {
              primaryText?: {content?: string};
              secondaryText?: {content?: string};
            } | undefined;
            const title =
              overlayMeta?.primaryText?.content ||
              (typeof svm.accessibilityText === 'string' ? svm.accessibilityText : '') ||
              'YouTube Short';
            const views = overlayMeta?.secondaryText?.content || '';
            videos.push({
              videoId,
              title: title.slice(0, 140),
              channel: 'YouTube Shorts',
              duration: 'Short',
              views: views.slice(0, 40),
              published: '',
              thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              url: `https://www.youtube.com/shorts/${videoId}`,
              kind: 'short',
              isLive: false,
            });
          }
          return;
        }

        // Shorts: reelItemRenderer
        if (mediaType === 'shorts' && obj.reelItemRenderer && typeof obj.reelItemRenderer === 'object') {
          const rr = obj.reelItemRenderer as Record<string, unknown>;
          const videoId = typeof rr.videoId === 'string' ? rr.videoId : '';
          if (VIDEO_ID_RE.test(videoId) && !seen.has(videoId)) {
            seen.add(videoId);
            const headline = rr.headline as {simpleText?: string; runs?: Array<{text?: string}>} | undefined;
            const title =
              headline?.simpleText ||
              headline?.runs?.map((r) => r.text ?? '').join('') ||
              'YouTube Short';
            const viewObj = rr.viewCountText as {simpleText?: string} | undefined;
            videos.push({
              videoId,
              title: title.slice(0, 140),
              channel: 'YouTube Shorts',
              duration: 'Short',
              views: (viewObj?.simpleText || '').slice(0, 40),
              published: '',
              thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              url: `https://www.youtube.com/shorts/${videoId}`,
              kind: 'short',
              isLive: false,
            });
          }
          return;
        }

        // Standard video / live / shorts-in-videoRenderer
        if (obj.videoRenderer && typeof obj.videoRenderer === 'object') {
          const vr = obj.videoRenderer as Record<string, unknown>;
          const videoId = typeof vr.videoId === 'string' ? vr.videoId : '';
          if (VIDEO_ID_RE.test(videoId) && !seen.has(videoId)) {
            const navUrl = (vr.navigationEndpoint as {
              commandMetadata?: {webCommandMetadata?: {url?: string}};
            } | undefined)?.commandMetadata?.webCommandMetadata?.url || '';
            const isShortUrl = navUrl.startsWith('/shorts/');
            const isLive = extractIsLiveFromRenderer(vr);

            if (mediaType === 'live' && !isLive) {
              // Skip non-live items when specifically on Live tab
              return;
            }
            if (mediaType === 'shorts' && !isShortUrl) {
              const lenObj = vr.lengthText as {simpleText?: string} | undefined;
              const dur = lenObj?.simpleText || '';
              // Only include short-duration (< 65s) fallback videos if explicitly searching shorts
              const parts = dur.split(':').map(Number);
              const isUnderOneMin =
                parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1]) && parts[0] * 60 + parts[1] <= 65;
              if (!isUnderOneMin && !dur.toLowerCase().includes('short')) {
                return;
              }
            }

            seen.add(videoId);
            const titleObj = vr.title as {runs?: Array<{text?: string}>; simpleText?: string} | undefined;
            const title =
              titleObj?.runs?.map((r) => r.text ?? '').join('') ||
              titleObj?.simpleText ||
              'YouTube Video';
            const ownerObj = vr.ownerText as {runs?: Array<{text?: string}>} | undefined;
            const channel = ownerObj?.runs?.[0]?.text || 'YouTube';
            const lenObj = vr.lengthText as {simpleText?: string} | undefined;
            const duration = isLive ? 'LIVE' : mediaType === 'shorts' ? 'Short' : lenObj?.simpleText || '';
            const viewObj = vr.shortViewCountText as {
              simpleText?: string;
              runs?: Array<{text?: string}>;
            } | undefined;
            const viewCountObj = vr.viewCountText as {
              simpleText?: string;
              runs?: Array<{text?: string}>;
            } | undefined;
            const views =
              viewObj?.simpleText ||
              viewObj?.runs?.map((r) => r.text ?? '').join('') ||
              viewCountObj?.simpleText ||
              viewCountObj?.runs?.map((r) => r.text ?? '').join('') ||
              '';
            const pubObj = vr.publishedTimeText as {simpleText?: string} | undefined;
            const published = pubObj?.simpleText || '';

            videos.push({
              videoId,
              title: title.slice(0, 160),
              channel: channel.slice(0, 80),
              duration: duration.slice(0, 20),
              views: views.slice(0, 40),
              published: published.slice(0, 40),
              thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              url:
                mediaType === 'shorts' || isShortUrl
                  ? `https://www.youtube.com/shorts/${videoId}`
                  : `https://www.youtube.com/watch?v=${videoId}`,
              kind: isLive ? 'live' : mediaType === 'shorts' || isShortUrl ? 'short' : 'video',
              isLive,
            });
          }
          return;
        }

        for (const val of Object.values(obj)) {
          walk(val);
        }
      };

      walk(data);
    };

    try {
      const searchQuery =
        mediaType === 'shorts'
          ? (query.toLowerCase().includes('short') ? query : `${query} #shorts`)
          : query;
      const spParam = mediaType === 'live' ? '&sp=EgJAAQ%3D%3D' : '';
      const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}${spParam}&hl=en&gl=US`;
      const html = await fetchYouTubeHtml(ytUrl);
      if (html) {
        const data = parseInitialData(html);
        if (data) collectItems(data);
      }
    } catch {
      // Fall through to grounding fallback
    }

    // Secondary: Google Search grounding fallback if direct fetch returned none
    if (videos.length === 0 && process.env.GEMINI_API_KEY) {
      try {
        const promptLabel =
          mediaType === 'shorts'
            ? `Find popular YouTube Shorts URLs (youtube.com/shorts/...) for: ${query}`
            : mediaType === 'live'
              ? `Find currently live YouTube streams (youtube.com/watch?v=...) for: ${query}`
              : `Find popular YouTube videos for: ${query}`;
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: promptLabel,
          system_instruction: 'Return real YouTube URLs relevant to the query.',
          tools: [{type: 'google_search'}],
          store: false,
        });
        for (const step of interaction.steps ?? []) {
          if (step.type === 'model_output') {
            for (const block of step.content ?? []) {
              if (block.type === 'text') {
                for (const ann of block.annotations ?? []) {
                  if (ann.type === 'url_citation' && ann.url) {
                    const match = ann.url.match(
                      /(?:youtube\.com\/watch\?v=|youtube\.com\/shorts\/|youtube\.com\/live\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
                    );
                    if (match && !seen.has(match[1])) {
                      seen.add(match[1]);
                      const vid = match[1];
                      const isShort = mediaType === 'shorts' || ann.url.includes('/shorts/');
                      const isLive = mediaType === 'live';
                      videos.push({
                        videoId: vid,
                        title: ann.title?.trim() || (isShort ? 'YouTube Short' : isLive ? 'YouTube Live' : 'YouTube Video'),
                        channel: isShort ? 'YouTube Shorts' : 'YouTube',
                        duration: isLive ? 'LIVE' : isShort ? 'Short' : '',
                        views: isLive ? 'Live stream' : '',
                        published: '',
                        thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
                        url: isShort
                          ? `https://www.youtube.com/shorts/${vid}`
                          : `https://www.youtube.com/watch?v=${vid}`,
                        kind: isLive ? 'live' : isShort ? 'short' : 'video',
                        isLive,
                      });
                    }
                  }
                }
              }
            }
          }
        }
      } catch {
        // Handled cleanly below
      }
    }

    res.json({query, type: mediaType, videos});
  });

  // Live Google News headlines via official Google News RSS
  app.get('/api/google-news', async (req: Request, res: Response) => {
    requestCounters.newsLoads += 1;
    const rawTopic = typeof req.query.topic === 'string' ? req.query.topic.toUpperCase() : 'TOP';
    const ALLOWED_TOPICS: Record<string, string> = {
      TOP: 'https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en',
      WORLD: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en',
      TECHNOLOGY: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en',
      SCIENCE: 'https://news.google.com/rss/headlines/section/topic/SCIENCE?hl=en-US&gl=US&ceid=US:en',
      BUSINESS: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en',
      SPORTS: 'https://news.google.com/rss/headlines/section/topic/SPORTS?hl=en-US&gl=US&ceid=US:en',
      ENTERTAINMENT: 'https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=en-US&gl=US&ceid=US:en',
    };

    const feedUrl = ALLOWED_TOPICS[rawTopic] ?? ALLOWED_TOPICS.TOP;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);

    try {
      const rssRes = await fetch(feedUrl, {
        signal: controller.signal,
        headers: {'User-Agent': 'dimitrisandr16-browser/1.0 (+news)'},
      });
      if (!rssRes.ok) {
        throw new Error(`Google News returned status ${rssRes.status}.`);
      }
      const xml = await rssRes.text();
      const items: Array<{title: string; url: string; source: string; pubDate: string}> = [];
      const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
      let match: RegExpExecArray | null;
      while ((match = itemRegex.exec(xml)) !== null && items.length < 24) {
        const chunk = match[1];
        const titleRaw = chunk.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '';
        const linkRaw = chunk.match(/<link>([\s\S]*?)<\/link>/i)?.[1] ?? '';
        const pubRaw = chunk.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] ?? '';
        const srcRaw = chunk.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] ?? '';

        const cleanTitle = decodeHtmlEntities(titleRaw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).trim();
        const cleanLink = extractSafeHref(linkRaw.trim(), 'https://news.google.com');
        const cleanSource = decodeHtmlEntities(srcRaw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).trim() || 'Google News';
        if (!cleanTitle || !cleanLink) continue;

        items.push({
          title: cleanTitle,
          url: cleanLink,
          source: cleanSource,
          pubDate: pubRaw.trim(),
        });
      }

      res.json({topic: rawTopic, items});
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load Google News right now.';
      res.status(502).json({error: message});
    } finally {
      clearTimeout(timer);
    }
  });

  // Safe Reader View endpoint (strict URL validation, DNS/IP private range blocking, safe text extraction)
  app.get('/api/reader', async (req: Request, res: Response) => {
    if (!browserPolicy.allowReaderMode) {
      res.status(403).json({error: 'Reader View has been disabled by the administrator.'});
      return;
    }
    requestCounters.readerLoads += 1;
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || rawUrl.length > 2048) {
      res.status(400).json({error: 'Please provide a valid http:// or https:// web address.'});
      return;
    }

    try {
      const {finalUrl, body, contentType} = await fetchWithSafeRedirects(rawUrl);
      const parsed = parseReadablePage(body, finalUrl, contentType);
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load this page in Reader View.';
      const status =
        message.includes('Private') || message.includes('Only HTTP') || message.includes('Invalid URL') || message.includes('credentials')
          ? 400
          : 502;
      res.status(status).json({error: message});
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    const srcAssets = path.resolve(__dirname, 'src/assets');
    if (fs.existsSync(path.join(distDir, 'src/assets'))) {
      app.use('/src/assets', express.static(path.join(distDir, 'src/assets')));
    } else if (fs.existsSync(srcAssets)) {
      app.use('/src/assets', express.static(srcAssets));
    }
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    // Serve a clean no-WebSocket Vite client shim in dev since HMR is disabled in this environment.
    // This preserves CSS style injection (updateStyle/removeStyle) while preventing Vite 8's
    // client script from opening a failing WebSocket connection through the preview proxy.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const data = {};
  return {
    data,
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url.startsWith('.') && !url.startsWith('/')) return url;
  const [pathname, search] = url.split('?');
  return pathname + '?' + queryToInject + (search ? '&' + search : '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`dimitrisandr16 browser listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
