'use strict';
const express = require('express');
const router  = express.Router();

// -------------------------------------------------------------------
// RSS feeds to aggregate
// -------------------------------------------------------------------
const FEEDS = [
  {
    label: 'Blog',
    url:   'https://blogs.cisco.com/feed',
  },
  {
    label: 'Security',
    url:   'https://blogs.cisco.com/security/feed',
  },
];

// Cache results for 15 minutes
let cache = { ts: 0, items: [] };
const CACHE_TTL = 15 * 60 * 1000;

// -------------------------------------------------------------------
// Minimal RSS/Atom XML parser (no external deps)
// -------------------------------------------------------------------
function extractText(xml, tag) {
  const re = new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`, 'i');
  const m = xml.match(re);
  return m ? m[1].trim() : '';
}

function extractAttr(xml, tag, attr) {
  const re = new RegExp(`<${tag}[^>]+${attr}="([^"]+)"`, 'i');
  const m = xml.match(re);
  return m ? m[1] : '';
}

function parseItems(xml, sourceLabel) {
  const items = [];
  // Support both <item> (RSS) and <entry> (Atom)
  const itemRe = /(<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>)/gi;
  let match;
  while ((match = itemRe.exec(xml)) !== null) {
    const chunk = match[1];

    const title = extractText(chunk, 'title') || '(ingen titel)';
    const link  = extractText(chunk, 'link') || extractAttr(chunk, 'link', 'href') || '';
    const desc  = extractText(chunk, 'description') ||
                  extractText(chunk, 'summary') ||
                  extractText(chunk, 'content:encoded') || '';
    const pubDate = extractText(chunk, 'pubDate') ||
                    extractText(chunk, 'published') ||
                    extractText(chunk, 'dc:date') ||
                    extractText(chunk, 'updated') || '';
    const category = extractText(chunk, 'category') || '';

    // Try to find a representative image
    let image = extractAttr(chunk, 'media:thumbnail', 'url') ||
                extractAttr(chunk, 'media:content', 'url') ||
                extractAttr(chunk, 'enclosure', 'url');

    // Fallback: first <img> in description HTML
    if (!image) {
      const imgMatch = desc.match(/<img[^>]+src="([^"]+)"/i);
      if (imgMatch) image = imgMatch[1];
    }

    // Strip HTML tags from description for the excerpt
    const excerpt = desc
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, 300);

    items.push({
      title:    title.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'),
      link:     link.trim(),
      excerpt:  excerpt ? excerpt + (desc.length > 300 ? '…' : '') : '',
      pubDate:  pubDate ? new Date(pubDate).toISOString() : null,
      category: category.replace(/&amp;/g, '&'),
      image,
      source:   sourceLabel,
    });
  }
  return items;
}

async function fetchFeed({ label, url }) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Atea-Microapps/1.0 RSS reader', 'Accept': 'application/rss+xml, application/xml, text/xml, */*' },
      signal:  AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    return parseItems(xml, label);
  } catch (err) {
    console.error(`[cisco-news] Failed to fetch ${url}: ${err.message}`);
    return [];
  }
}

async function getNews(forceRefresh = false) {
  if (!forceRefresh && Date.now() - cache.ts < CACHE_TTL && cache.items.length > 0) {
    return cache.items;
  }

  const results = await Promise.all(FEEDS.map(fetchFeed));
  const merged = results.flat();

  // Sort by date, newest first; items with no date go to the end
  merged.sort((a, b) => {
    if (!a.pubDate && !b.pubDate) return 0;
    if (!a.pubDate) return 1;
    if (!b.pubDate) return -1;
    return new Date(b.pubDate) - new Date(a.pubDate);
  });

  // Deduplicate by link
  const seen = new Set();
  const unique = merged.filter(item => {
    if (!item.link || seen.has(item.link)) return false;
    seen.add(item.link);
    return true;
  });

  cache = { ts: Date.now(), items: unique };
  return unique;
}

// -------------------------------------------------------------------
// API Endpoints
// -------------------------------------------------------------------
router.get('/cisco-news', async (req, res) => {
  try {
    const items = await getNews(req.query.refresh === '1');
    res.json({
      ok:        true,
      count:     items.length,
      cachedAt:  new Date(cache.ts).toISOString(),
      items,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/cisco-news/refresh', async (req, res) => {
  try {
    const items = await getNews(true);
    res.json({ ok: true, count: items.length, cachedAt: new Date(cache.ts).toISOString(), items });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
