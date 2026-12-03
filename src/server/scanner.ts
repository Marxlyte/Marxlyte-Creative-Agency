import * as cheerio from 'cheerio';
import { assertSafePublicUrl } from './validation.ts';

export interface CategoryScore {
  key: string;
  label: string;
  weight: number;
  score: number | null; // null if unassessable (excluded from weighted total)
  assessed: boolean;
  status: 'Assessed' | 'Partial' | 'Not Available';
  evidenceSummary: string;
  metrics: { label: string; value: string; status: 'pass' | 'warn' | 'fail' | 'info' }[];
}

export interface CompetitorSnapshot {
  url: string;
  reachable: boolean;
  httpsEnabled: boolean;
  title: string;
  responseTimeMs: number | null;
  hasAnalytics: boolean;
  socialCount: number;
  note: string;
}

export interface ScanEvidence {
  targetUrl: string;
  finalUrl: string;
  reachable: boolean;
  fetchError: string;
  httpStatus: number | null;
  httpsEnabled: boolean;
  responseTimeMs: number | null;
  securityHeaders: {
    hsts: boolean;
    csp: boolean;
    xFrameOptions: boolean;
  };
  pageTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  hasOgTags: boolean;
  hasViewportMeta: boolean;
  h1Count: number;
  h1Texts: string[];
  h2Count: number;
  wordCount: number;
  imageCount: number;
  imagesMissingAlt: number;
  internalLinksCount: number;
  externalLinksCount: number;
  brokenLinksChecked: number;
  brokenLinksFound: number;
  brokenLinkUrls: string[];
  hasRobotsTxt: boolean;
  hasSitemapXml: boolean;
  hasPrivacyPolicy: boolean;
  hasCookieConsent: boolean;
  hasFaqSection: boolean;
  hasLeadForm: boolean;
  hasPhoneOrEmailLink: boolean;
  hasWhatsappLink: boolean;
  hasBlog: boolean;
  hasCtaSignals: boolean;
  detectedSocialLinks: Record<string, string>;
  detectedAnalytics: string[];
  detectedPixels: string[];
  pageSpeedMetrics: {
    available: boolean;
    source: string;
    performanceScore: number | null;
    seoScore: number | null;
    accessibilityScore: number | null;
    bestPracticesScore: number | null;
    lcp: string;
    cls: string;
    fcp: string;
    note: string;
  };
  competitorSnapshots: CompetitorSnapshot[];
  categoryScores: Record<string, CategoryScore>;
  coveragePercent: number;
  overallScore: number;
  ratingLabel: string;
}

const USER_AGENT = 'MarxlyteDigitalAuditBot/1.0 (+https://marxlyte.com)';

async function safeFetchWithRedirects(rawUrl: string, timeoutMs = 10000, method: 'GET' | 'HEAD' = 'GET') {
  let currentUrl = rawUrl;
  let redirects = 0;
  const maxRedirects = 5;

  while (redirects <= maxRedirects) {
    const safeUrl = await assertSafePublicUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const start = Date.now();
      const response = await fetch(safeUrl.toString(), {
        method,
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      });
      const elapsed = Date.now() - start;

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          return { response, finalUrl: safeUrl.toString(), elapsed };
        }
        currentUrl = new URL(location, safeUrl).toString();
        redirects++;
        continue;
      }

      return { response, finalUrl: safeUrl.toString(), elapsed };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Exceeded maximum redirect hops');
}

export function getRatingLabel(score: number): string {
  if (score >= 90) return 'Excellent digital foundation';
  if (score >= 75) return 'Strong digital presence';
  if (score >= 60) return 'Developing digital presence';
  if (score >= 40) return 'Significant improvement required';
  return 'Critical digital gaps';
}

async function fetchPageSpeedInsights(targetUrl: string): Promise<ScanEvidence['pageSpeedMetrics']> {
  const apiKey = process.env.PAGE_SPEED_API_KEY?.trim();
  if (!apiKey) {
    return {
      available: false,
      source: 'Google PageSpeed Insights',
      performanceScore: null,
      seoScore: null,
      accessibilityScore: null,
      bestPracticesScore: null,
      lcp: 'Not Available (PAGE_SPEED_API_KEY not configured)',
      cls: 'Not Available (PAGE_SPEED_API_KEY not configured)',
      fcp: 'Not Available (PAGE_SPEED_API_KEY not configured)',
      note: 'Core Web Vitals require PAGE_SPEED_API_KEY; direct server response timing was measured instead.',
    };
  }

  try {
    const endpoint = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
    endpoint.searchParams.set('url', targetUrl);
    endpoint.searchParams.set('strategy', 'mobile');
    endpoint.searchParams.set('category', 'performance');
    endpoint.searchParams.append('category', 'seo');
    endpoint.searchParams.append('category', 'accessibility');
    endpoint.searchParams.append('category', 'best-practices');
    endpoint.searchParams.set('key', apiKey);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(endpoint.toString(), { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`PageSpeed API returned HTTP ${res.status}`);
    }

    const data: any = await res.json();
    const cats = data?.lighthouseResult?.categories || {};
    const audits = data?.lighthouseResult?.audits || {};

    const toPct = (v: any) => (typeof v?.score === 'number' ? Math.round(v.score * 100) : null);

    return {
      available: true,
      source: 'Google PageSpeed Insights (Mobile)',
      performanceScore: toPct(cats.performance),
      seoScore: toPct(cats.seo),
      accessibilityScore: toPct(cats.accessibility),
      bestPracticesScore: toPct(cats['best-practices']),
      lcp: audits['largest-contentful-paint']?.displayValue || 'Not Available',
      cls: audits['cumulative-layout-shift']?.displayValue || 'Not Available',
      fcp: audits['first-contentful-paint']?.displayValue || 'Not Available',
      note: 'Measured live via Google PageSpeed Insights API (mobile profile).',
    };
  } catch (err: any) {
    return {
      available: false,
      source: 'Google PageSpeed Insights',
      performanceScore: null,
      seoScore: null,
      accessibilityScore: null,
      bestPracticesScore: null,
      lcp: 'Not Tested (API unavailable)',
      cls: 'Not Tested (API unavailable)',
      fcp: 'Not Tested (API unavailable)',
      note: err?.message || 'PageSpeed API request could not complete.',
    };
  }
}

async function inspectCompetitors(competitorUrls: string[]): Promise<CompetitorSnapshot[]> {
  const validUrls = competitorUrls
    .map((u) => u.trim())
    .filter(Boolean)
    .slice(0, 2);

  const results: CompetitorSnapshot[] = [];
  for (const url of validUrls) {
    try {
      const { response, finalUrl, elapsed } = await safeFetchWithRedirects(url, 6000, 'GET');
      const html = await response.text();
      const $ = cheerio.load(html);
      const title = $('title').first().text().trim() || 'No title detected';
      const lower = html.toLowerCase();
      const hasAnalytics =
        lower.includes('googletagmanager.com') ||
        lower.includes('gtag(') ||
        lower.includes('fbq(');

      let socialCount = 0;
      for (const domain of ['instagram.com', 'facebook.com', 'linkedin.com', 'twitter.com', 'x.com', 'tiktok.com', 'youtube.com']) {
        if (lower.includes(domain)) socialCount++;
      }

      results.push({
        url: finalUrl,
        reachable: response.ok,
        httpsEnabled: finalUrl.startsWith('https://'),
        title: title.slice(0, 100),
        responseTimeMs: elapsed,
        hasAnalytics,
        socialCount,
        note: `HTTP ${response.status} (${elapsed}ms)`,
      });
    } catch (err: any) {
      results.push({
        url,
        reachable: false,
        httpsEnabled: url.startsWith('https://'),
        title: 'Not Available',
        responseTimeMs: null,
        hasAnalytics: false,
        socialCount: 0,
        note: err?.message || 'Could not reach competitor website',
      });
    }
  }
  return results;
}

export async function runAutomatedBusinessScan(input: {
  websiteUrl: string;
  socialPlatforms: string[];
  competitorWebsites: string[];
}): Promise<ScanEvidence> {
  const safeInitial = await assertSafePublicUrl(input.websiteUrl);
  const targetUrl = safeInitial.toString();

  let reachable = false;
  let fetchError = '';
  let finalUrl = targetUrl;
  let httpStatus: number | null = null;
  let responseTimeMs: number | null = null;
  let html = '';
  let headersObj = new Headers();

  try {
    const res = await safeFetchWithRedirects(targetUrl, 12000, 'GET');
    finalUrl = res.finalUrl;
    httpStatus = res.response.status;
    responseTimeMs = res.elapsed;
    headersObj = res.response.headers;
    reachable = res.response.status >= 200 && res.response.status < 400;
    const contentType = res.response.headers.get('content-type') || '';
    if (contentType.includes('text/html') || contentType.includes('application/xhtml') || !contentType) {
      html = await res.response.text();
      if (html.length > 1_500_000) {
        html = html.slice(0, 1_500_000);
      }
    }
  } catch (err: any) {
    fetchError = err?.message || 'Failed to fetch target website';
  }

  const httpsEnabled = finalUrl.startsWith('https://');
  const securityHeaders = {
    hsts: Boolean(headersObj.get('strict-transport-security')),
    csp: Boolean(headersObj.get('content-security-policy')),
    xFrameOptions: Boolean(headersObj.get('x-frame-options')),
  };

  // Run PageSpeed + competitor snapshots in parallel when URL is valid
  const [pageSpeedMetrics, competitorSnapshots] = await Promise.all([
    reachable ? fetchPageSpeedInsights(finalUrl) : Promise.resolve({
      available: false,
      source: 'Google PageSpeed Insights',
      performanceScore: null,
      seoScore: null,
      accessibilityScore: null,
      bestPracticesScore: null,
      lcp: 'Not Tested (site unreachable)',
      cls: 'Not Tested (site unreachable)',
      fcp: 'Not Tested (site unreachable)',
      note: 'Target website was not reachable for PageSpeed testing.',
    }),
    inspectCompetitors(input.competitorWebsites || []),
  ]);

  let pageTitle = '';
  let metaDescription = '';
  let canonicalUrl = '';
  let hasOgTags = false;
  let hasViewportMeta = false;
  let h1Count = 0;
  let h1Texts: string[] = [];
  let h2Count = 0;
  let wordCount = 0;
  let imageCount = 0;
  let imagesMissingAlt = 0;
  let internalLinksCount = 0;
  let externalLinksCount = 0;
  let brokenLinksChecked = 0;
  let brokenLinksFound = 0;
  const brokenLinkUrls: string[] = [];
  let hasRobotsTxt = false;
  let hasSitemapXml = false;
  let hasPrivacyPolicy = false;
  let hasCookieConsent = false;
  let hasFaqSection = false;
  let hasLeadForm = false;
  let hasPhoneOrEmailLink = false;
  let hasWhatsappLink = false;
  let hasBlog = false;
  let hasCtaSignals = false;
  const detectedSocialLinks: Record<string, string> = {};
  const detectedAnalytics: string[] = [];
  const detectedPixels: string[] = [];

  if (reachable && html) {
    const $ = cheerio.load(html);
    pageTitle = $('title').first().text().trim();
    metaDescription = $('meta[name="description"]').attr('content')?.trim() || '';
    canonicalUrl = $('link[rel="canonical"]').attr('href')?.trim() || '';
    hasOgTags = $('meta[property^="og:"]').length > 0;
    hasViewportMeta = $('meta[name="viewport"]').length > 0;

    const h1Els = $('h1');
    h1Count = h1Els.length;
    h1Texts = h1Els
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(Boolean)
      .slice(0, 5);
    h2Count = $('h2').length;

    const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
    wordCount = bodyText ? bodyText.split(' ').length : 0;

    const imgs = $('img');
    imageCount = imgs.length;
    imgs.each((_, el) => {
      const alt = $(el).attr('alt');
      if (alt === undefined || alt.trim() === '') {
        imagesMissingAlt++;
      }
    });

    const parsedBase = new URL(finalUrl);
    const candidateLinksToCheck: string[] = [];

    $('a[href]').each((_, el) => {
      const href = ($(el).attr('href') || '').trim();
      const linkText = $(el).text().toLowerCase();
      if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;

      const lowerHref = href.toLowerCase();
      if (lowerHref.startsWith('mailto:') || lowerHref.startsWith('tel:')) {
        hasPhoneOrEmailLink = true;
      }
      if (lowerHref.includes('wa.me/') || lowerHref.includes('whatsapp.com') || linkText.includes('whatsapp')) {
        hasWhatsappLink = true;
      }
      if (lowerHref.includes('privacy') || linkText.includes('privacy policy')) {
        hasPrivacyPolicy = true;
      }
      if (lowerHref.includes('faq') || linkText.includes('faq') || linkText.includes('frequently asked')) {
        hasFaqSection = true;
      }
      if (
        lowerHref.includes('/blog') ||
        lowerHref.includes('/news') ||
        lowerHref.includes('/articles') ||
        lowerHref.includes('/insights') ||
        linkText.includes('blog')
      ) {
        hasBlog = true;
      }

      // Social detection
      if (lowerHref.includes('instagram.com/') && !detectedSocialLinks.Instagram) {
        detectedSocialLinks.Instagram = href;
      } else if (lowerHref.includes('facebook.com/') && !detectedSocialLinks.Facebook) {
        detectedSocialLinks.Facebook = href;
      } else if (lowerHref.includes('linkedin.com/') && !detectedSocialLinks.LinkedIn) {
        detectedSocialLinks.LinkedIn = href;
      } else if ((lowerHref.includes('twitter.com/') || lowerHref.includes('x.com/')) && !detectedSocialLinks['X / Twitter']) {
        detectedSocialLinks['X / Twitter'] = href;
      } else if (lowerHref.includes('tiktok.com/') && !detectedSocialLinks.TikTok) {
        detectedSocialLinks.TikTok = href;
      } else if (lowerHref.includes('youtube.com/') && !detectedSocialLinks.YouTube) {
        detectedSocialLinks.YouTube = href;
      }

      try {
        const resolved = new URL(href, parsedBase);
        if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
          if (resolved.hostname === parsedBase.hostname) {
            internalLinksCount++;
            if (candidateLinksToCheck.length < 6 && !candidateLinksToCheck.includes(resolved.toString())) {
              candidateLinksToCheck.push(resolved.toString());
            }
          } else {
            externalLinksCount++;
          }
        }
      } catch {
        // Ignore malformed relative hrefs
      }
    });

    hasLeadForm = $('form').length > 0 || $('input[type="email"]').length > 0;
    const lowerHtml = html.toLowerCase();

    if (lowerHtml.includes('cookie') && (lowerHtml.includes('consent') || lowerHtml.includes('accept'))) {
      hasCookieConsent = true;
    }
    if (!hasFaqSection && (lowerHtml.includes('frequently asked questions') || lowerHtml.includes('id="faq"'))) {
      hasFaqSection = true;
    }
    if (
      $('button, a[class*="btn"], a[class*="cta"]').length > 0 ||
      /get started|book a call|contact us|free audit|request quote|schedule|buy now|sign up/i.test(bodyText)
    ) {
      hasCtaSignals = true;
    }

    // Analytics & Pixels detection from scripts & HTML
    if (lowerHtml.includes('googletagmanager.com/gtag') || /gtag\s*\(/i.test(html) || /\bG-[A-Z0-9]{6,}\b/.test(html) || /\bUA-\d+-\d+\b/.test(html)) {
      detectedAnalytics.push('Google Analytics');
    }
    if (lowerHtml.includes('googletagmanager.com/gtm.js') || /\bGTM-[A-Z0-9]{5,}\b/.test(html)) {
      detectedAnalytics.push('Google Tag Manager');
    }
    if (lowerHtml.includes('static.hotjar.com')) {
      detectedAnalytics.push('Hotjar');
    }
    if (lowerHtml.includes('js.hs-scripts.com') || lowerHtml.includes('hubspot')) {
      detectedAnalytics.push('HubSpot Tracking');
    }

    if (lowerHtml.includes('connect.facebook.net') || /fbq\s*\(/i.test(html)) {
      detectedPixels.push('Meta (Facebook) Pixel');
    }
    if (lowerHtml.includes('analytics.tiktok.com') || /ttq\.load/i.test(html)) {
      detectedPixels.push('TikTok Pixel');
    }
    if (lowerHtml.includes('snap.licdn.com') || lowerHtml.includes('_linkedin_partner_id')) {
      detectedPixels.push('LinkedIn Insight Tag');
    }
    if (lowerHtml.includes('googleadservices.com') || /\bAW-\d+\b/.test(html)) {
      detectedPixels.push('Google Ads Conversion Tag');
    }

    // Check robots.txt, sitemap.xml, and sample internal links concurrently
    const origin = `${parsedBase.protocol}//${parsedBase.host}`;
    const [robotsRes, sitemapRes, ...linkResults] = await Promise.all([
      safeFetchWithRedirects(`${origin}/robots.txt`, 4000, 'GET').catch(() => null),
      safeFetchWithRedirects(`${origin}/sitemap.xml`, 4000, 'GET').catch(() => null),
      ...candidateLinksToCheck.map(async (u) => {
        try {
          const r = await safeFetchWithRedirects(u, 3500, 'HEAD');
          return { url: u, status: r.response.status };
        } catch {
          return { url: u, status: 0 };
        }
      }),
    ]);

    if (robotsRes && robotsRes.response.ok) {
      const txt = await robotsRes.response.text();
      hasRobotsTxt = txt.toLowerCase().includes('user-agent') || txt.toLowerCase().includes('sitemap');
    }
    if (sitemapRes && sitemapRes.response.ok) {
      const txt = await sitemapRes.response.text();
      hasSitemapXml = txt.toLowerCase().includes('<urlset') || txt.toLowerCase().includes('<sitemapindex');
    }

    brokenLinksChecked = linkResults.length;
    for (const lr of linkResults) {
      if (lr.status >= 400 || lr.status === 0) {
        brokenLinksFound++;
        brokenLinkUrls.push(lr.url);
      }
    }
  }

  // --- Calculate Transparent Weighted Scores ---
  const categoryScores: Record<string, CategoryScore> = {};

  if (!reachable) {
    categoryScores.websitePerformance = {
      key: 'websitePerformance',
      label: 'Website Performance & Technical Health',
      weight: 15,
      score: 15,
      assessed: true,
      status: 'Partial',
      evidenceSummary: `Website unreachable (${fetchError || `HTTP ${httpStatus}`}).`,
      metrics: [
        { label: 'Site Reachability', value: `Failed (${fetchError || httpStatus})`, status: 'fail' },
        { label: 'HTTPS / SSL', value: httpsEnabled ? 'HTTPS URL' : 'Not HTTPS', status: httpsEnabled ? 'pass' : 'fail' },
        { label: 'Core Web Vitals', value: pageSpeedMetrics.lcp, status: 'info' },
      ],
    };
  } else {
    let perfScore = 30;
    if (httpsEnabled) perfScore += 20;
    if (hasViewportMeta) perfScore += 15;
    if (responseTimeMs !== null) {
      if (responseTimeMs < 800) perfScore += 20;
      else if (responseTimeMs < 1800) perfScore += 12;
      else perfScore += 4;
    }
    if (brokenLinksFound === 0) perfScore += 10;
    if (securityHeaders.hsts || securityHeaders.xFrameOptions) perfScore += 5;
    if (pageSpeedMetrics.available && pageSpeedMetrics.performanceScore !== null) {
      perfScore = Math.round((perfScore * 0.5) + (pageSpeedMetrics.performanceScore * 0.5));
    }
    perfScore = Math.min(100, perfScore);

    categoryScores.websitePerformance = {
      key: 'websitePerformance',
      label: 'Website Performance & Technical Health',
      weight: 15,
      score: perfScore,
      assessed: true,
      status: pageSpeedMetrics.available ? 'Assessed' : 'Partial',
      evidenceSummary: `HTTP ${httpStatus}, TTFB ${responseTimeMs}ms, ${httpsEnabled ? 'HTTPS active' : 'No HTTPS'}, ${brokenLinksFound} broken links in ${brokenLinksChecked} sampled.`,
      metrics: [
        { label: 'HTTPS / SSL Security', value: httpsEnabled ? 'Enabled' : 'Missing', status: httpsEnabled ? 'pass' : 'fail' },
        { label: 'Server Response (TTFB)', value: responseTimeMs !== null ? `${responseTimeMs}ms` : 'Not Available', status: responseTimeMs !== null && responseTimeMs < 1000 ? 'pass' : 'warn' },
        { label: 'Mobile Viewport Meta', value: hasViewportMeta ? 'Configured' : 'Missing', status: hasViewportMeta ? 'pass' : 'fail' },
        { label: 'Sampled Link Health', value: `${brokenLinksChecked - brokenLinksFound}/${brokenLinksChecked} OK`, status: brokenLinksFound === 0 ? 'pass' : 'warn' },
        { label: 'Core Web Vitals (LCP)', value: pageSpeedMetrics.lcp, status: pageSpeedMetrics.available ? 'info' : 'info' },
      ],
    };
  }

  // 2. SEO (15%)
  if (!reachable) {
    categoryScores.seo = {
      key: 'seo',
      label: 'Search Engine Optimization (SEO)',
      weight: 15,
      score: null,
      assessed: false,
      status: 'Not Available',
      evidenceSummary: 'Website could not be fetched to evaluate HTML SEO metadata.',
      metrics: [{ label: 'SEO Metadata', value: 'Not Tested (site unreachable)', status: 'info' }],
    };
  } else {
    let seoScore = 10;
    if (pageTitle && pageTitle.length >= 15 && pageTitle.length <= 70) seoScore += 20;
    else if (pageTitle) seoScore += 10;
    if (metaDescription && metaDescription.length >= 50) seoScore += 20;
    else if (metaDescription) seoScore += 10;
    if (h1Count === 1) seoScore += 15;
    else if (h1Count > 1) seoScore += 8;
    if (hasRobotsTxt) seoScore += 10;
    if (hasSitemapXml) seoScore += 10;
    if (canonicalUrl) seoScore += 5;
    if (imageCount === 0 || imagesMissingAlt === 0) seoScore += 10;
    else if (imagesMissingAlt / Math.max(imageCount, 1) < 0.3) seoScore += 5;
    seoScore = Math.min(100, seoScore);

    categoryScores.seo = {
      key: 'seo',
      label: 'Search Engine Optimization (SEO)',
      weight: 15,
      score: seoScore,
      assessed: true,
      status: 'Assessed',
      evidenceSummary: `Title (${pageTitle.length} chars), Meta Desc (${metaDescription.length} chars), H1=${h1Count}, robots.txt=${hasRobotsTxt ? 'Yes' : 'No'}, sitemap.xml=${hasSitemapXml ? 'Yes' : 'No'}.`,
      metrics: [
        { label: 'Page Title', value: pageTitle ? `${pageTitle.length} chars` : 'Missing', status: pageTitle ? 'pass' : 'fail' },
        { label: 'Meta Description', value: metaDescription ? `${metaDescription.length} chars` : 'Missing', status: metaDescription ? 'pass' : 'fail' },
        { label: 'Heading Structure (H1)', value: `${h1Count} H1 / ${h2Count} H2`, status: h1Count === 1 ? 'pass' : 'warn' },
        { label: 'Image Alt Coverage', value: imageCount > 0 ? `${imageCount - imagesMissingAlt}/${imageCount} have alt` : 'No images', status: imagesMissingAlt === 0 ? 'pass' : 'warn' },
        { label: 'Robots.txt & Sitemap', value: `${hasRobotsTxt ? 'Robots OK' : 'No Robots'} · ${hasSitemapXml ? 'Sitemap OK' : 'No Sitemap'}`, status: hasRobotsTxt && hasSitemapXml ? 'pass' : 'warn' },
        { label: 'Backlink Authority', value: 'Requires Manual Review (no external backlink API)', status: 'info' },
      ],
    };
  }

  // 3. Brand Positioning (10%)
  if (!reachable) {
    categoryScores.brandPositioning = {
      key: 'brandPositioning',
      label: 'Brand Identity & Positioning',
      weight: 10,
      score: null,
      assessed: false,
      status: 'Not Available',
      evidenceSummary: 'Website unreachable for brand messaging evaluation.',
      metrics: [{ label: 'Brand Messaging', value: 'Not Tested', status: 'info' }],
    };
  } else {
    let brandScore = 25;
    if (h1Texts.length > 0 && h1Texts[0].length >= 8) brandScore += 20;
    if (hasOgTags) brandScore += 15;
    if (wordCount >= 200) brandScore += 15;
    if (hasPrivacyPolicy) brandScore += 10;
    if (Object.keys(detectedSocialLinks).length >= 2) brandScore += 15;
    brandScore = Math.min(100, brandScore);

    categoryScores.brandPositioning = {
      key: 'brandPositioning',
      label: 'Brand Identity & Positioning',
      weight: 10,
      score: brandScore,
      assessed: true,
      status: 'Assessed',
      evidenceSummary: `Evaluated hero H1 clarity, OpenGraph brand tags (${hasOgTags ? 'present' : 'missing'}), and trust signals.`,
      metrics: [
        { label: 'Primary Value Headline (H1)', value: h1Texts[0] ? h1Texts[0].slice(0, 60) : 'Missing H1', status: h1Texts[0] ? 'pass' : 'fail' },
        { label: 'OpenGraph Brand Metadata', value: hasOgTags ? 'Configured' : 'Missing', status: hasOgTags ? 'pass' : 'warn' },
        { label: 'On-Page Copy Depth', value: `${wordCount} words`, status: wordCount >= 250 ? 'pass' : 'warn' },
        { label: 'Visual Identity Consistency', value: 'Requires Manual Review (creative audit)', status: 'info' },
      ],
    };
  }

  // 4. Social Media (10%)
  const detectedSocialCount = Object.keys(detectedSocialLinks).length;
  const declaredSocialCount = input.socialPlatforms?.length || 0;
  if (!reachable && declaredSocialCount === 0) {
    categoryScores.socialMedia = {
      key: 'socialMedia',
      label: 'Social Media Presence',
      weight: 10,
      score: null,
      assessed: false,
      status: 'Not Available',
      evidenceSummary: 'No accessible website social links or declared platforms.',
      metrics: [{ label: 'Social Engagement Metrics', value: 'Not Available (no API connected)', status: 'info' }],
    };
  } else {
    let socialScore = 20;
    socialScore += Math.min(45, detectedSocialCount * 15);
    if (declaredSocialCount > 0) socialScore += Math.min(20, declaredSocialCount * 7);
    if (hasOgTags) socialScore += 15;
    socialScore = Math.min(100, socialScore);

    categoryScores.socialMedia = {
      key: 'socialMedia',
      label: 'Social Media Presence',
      weight: 10,
      score: socialScore,
      assessed: true,
      status: 'Partial',
      evidenceSummary: `Detected ${detectedSocialCount} linked social profiles on website; ${declaredSocialCount} platforms reported by applicant. Private engagement/reach requires manual review.`,
      metrics: [
        { label: 'Website Social Links', value: detectedSocialCount > 0 ? Object.keys(detectedSocialLinks).join(', ') : 'None detected on site', status: detectedSocialCount > 0 ? 'pass' : 'warn' },
        { label: 'Reported Active Channels', value: declaredSocialCount > 0 ? input.socialPlatforms.join(', ') : 'None listed', status: declaredSocialCount > 0 ? 'info' : 'warn' },
        { label: 'Social Share Previews (OG)', value: hasOgTags ? 'Enabled' : 'Missing', status: hasOgTags ? 'pass' : 'warn' },
        { label: 'Engagement & Posting Cadence', value: 'Not Available (private platform API required)', status: 'info' },
      ],
    };
  }

  // 5. Content Marketing (10%)
  if (!reachable) {
    categoryScores.contentMarketing = {
      key: 'contentMarketing',
      label: 'Content Marketing',
      weight: 10,
      score: null,
      assessed: false,
      status: 'Not Available',
      evidenceSummary: 'Website unreachable to inspect editorial and educational content.',
      metrics: [{ label: 'Content Inspection', value: 'Not Tested', status: 'info' }],
    };
  } else {
    let contentScore = 20;
    if (wordCount >= 400) contentScore += 25;
    else if (wordCount >= 180) contentScore += 15;
    if (hasBlog) contentScore += 30;
    if (h2Count >= 3) contentScore += 15;
    if (hasCtaSignals) contentScore += 10;
    contentScore = Math.min(100, contentScore);

    categoryScores.contentMarketing = {
      key: 'contentMarketing',
      label: 'Content Marketing',
      weight: 10,
      score: contentScore,
      assessed: true,
      status: 'Assessed',
      evidenceSummary: `${wordCount} homepage words, ${h2Count} section subheadings, ${hasBlog ? 'blog/resources link detected' : 'no blog/resources link detected'}.`,
      metrics: [
        { label: 'Blog / Editorial Hub', value: hasBlog ? 'Detected' : 'Not Detected', status: hasBlog ? 'pass' : 'warn' },
        { label: 'Homepage Word Depth', value: `${wordCount} words`, status: wordCount >= 300 ? 'pass' : 'warn' },
        { label: 'Structured Subheadings (H2)', value: `${h2Count} H2 tags`, status: h2Count >= 2 ? 'pass' : 'warn' },
        { label: 'Content Conversion CTAs', value: hasCtaSignals ? 'Present' : 'Weak / Missing', status: hasCtaSignals ? 'pass' : 'fail' },
      ],
    };
  }

  // 6. Conversion Rate Optimization (15%)
  if (!reachable) {
    categoryScores.cro = {
      key: 'cro',
      label: 'Conversion Rate Optimization (CRO)',
      weight: 15,
      score: null,
      assessed: false,
      status: 'Not Available',
      evidenceSummary: 'Website unreachable for CRO inspection.',
      metrics: [{ label: 'Conversion Funnel', value: 'Not Tested', status: 'info' }],
    };
  } else {
    let croScore = 15;
    if (hasLeadForm) croScore += 30;
    if (hasCtaSignals) croScore += 25;
    if (hasWhatsappLink || hasPhoneOrEmailLink) croScore += 20;
    if (hasPrivacyPolicy) croScore += 10;
    croScore = Math.min(100, croScore);

    categoryScores.cro = {
      key: 'cro',
      label: 'Conversion Rate Optimization (CRO)',
      weight: 15,
      score: croScore,
      assessed: true,
      status: 'Assessed',
      evidenceSummary: `Lead form: ${hasLeadForm ? 'Detected' : 'Missing'}, CTA signals: ${hasCtaSignals ? 'Yes' : 'No'}, Direct contact links: ${hasPhoneOrEmailLink || hasWhatsappLink ? 'Yes' : 'No'}.`,
      metrics: [
        { label: 'On-Page Lead Capture Form', value: hasLeadForm ? 'Detected' : 'Missing', status: hasLeadForm ? 'pass' : 'fail' },
        { label: 'Actionable CTA Elements', value: hasCtaSignals ? 'Detected' : 'Missing', status: hasCtaSignals ? 'pass' : 'fail' },
        { label: 'Direct Inquiry Links (Tel/Mail/WA)', value: hasPhoneOrEmailLink || hasWhatsappLink ? 'Present' : 'Missing', status: hasPhoneOrEmailLink || hasWhatsappLink ? 'pass' : 'warn' },
        { label: 'Live Funnel Conversion Rate', value: 'Not Available (requires GA4/CRM integration)', status: 'info' },
      ],
    };
  }

  // 7. Digital Advertising Readiness (10%)
  if (!reachable) {
    categoryScores.adReadiness = {
      key: 'adReadiness',
      label: 'Digital Advertising Readiness',
      weight: 10,
      score: null,
      assessed: false,
      status: 'Not Available',
      evidenceSummary: 'Website unreachable to scan for ad pixels and landing-page readiness.',
      metrics: [{ label: 'Ad Pixel Scan', value: 'Not Tested', status: 'info' }],
    };
  } else {
    let adScore = 15;
    if (detectedPixels.length > 0) adScore += 35;
    if (detectedAnalytics.length > 0) adScore += 20;
    if (hasLeadForm && hasCtaSignals) adScore += 20;
    if (hasViewportMeta && httpsEnabled) adScore += 10;
    adScore = Math.min(100, adScore);

    categoryScores.adReadiness = {
      key: 'adReadiness',
      label: 'Digital Advertising Readiness',
      weight: 10,
      score: adScore,
      assessed: true,
      status: 'Partial',
      evidenceSummary: `Detected tracking pixels: ${detectedPixels.length > 0 ? detectedPixels.join(', ') : 'None found in HTML'}. Ad account performance is not accessible without ad platform authorization.`,
      metrics: [
        { label: 'Detected Ad Pixels', value: detectedPixels.length > 0 ? detectedPixels.join(', ') : 'None detected', status: detectedPixels.length > 0 ? 'pass' : 'fail' },
        { label: 'Retargeting Tag Readiness', value: detectedPixels.length > 0 ? 'Ready' : 'Not Detected', status: detectedPixels.length > 0 ? 'pass' : 'warn' },
        { label: 'Landing Page Conversion Capture', value: hasLeadForm ? 'Form Present' : 'No Lead Form', status: hasLeadForm ? 'pass' : 'fail' },
        { label: 'Historical Ad Account ROAS', value: 'Not Available (requires Meta/Google Ads auth)', status: 'info' },
      ],
    };
  }

  // 8. Customer Experience (10%)
  if (!reachable) {
    categoryScores.customerExperience = {
      key: 'customerExperience',
      label: 'Customer Experience',
      weight: 10,
      score: null,
      assessed: false,
      status: 'Not Available',
      evidenceSummary: 'Website unreachable for customer experience audit.',
      metrics: [{ label: 'CX Inspection', value: 'Not Tested', status: 'info' }],
    };
  } else {
    let cxScore = 20;
    if (hasWhatsappLink) cxScore += 25;
    if (hasPhoneOrEmailLink) cxScore += 20;
    if (hasFaqSection) cxScore += 15;
    if (hasLeadForm) cxScore += 10;
    if (hasViewportMeta) cxScore += 10;
    cxScore = Math.min(100, cxScore);

    categoryScores.customerExperience = {
      key: 'customerExperience',
      label: 'Customer Experience',
      weight: 10,
      score: cxScore,
      assessed: true,
      status: 'Assessed',
      evidenceSummary: `WhatsApp integration: ${hasWhatsappLink ? 'Yes' : 'No'}, Direct mail/tel links: ${hasPhoneOrEmailLink ? 'Yes' : 'No'}, FAQ section: ${hasFaqSection ? 'Yes' : 'No'}.`,
      metrics: [
        { label: 'WhatsApp Integration', value: hasWhatsappLink ? 'Detected' : 'Not Detected', status: hasWhatsappLink ? 'pass' : 'warn' },
        { label: 'Direct Phone / Email Links', value: hasPhoneOrEmailLink ? 'Detected' : 'Missing', status: hasPhoneOrEmailLink ? 'pass' : 'warn' },
        { label: 'FAQ / Objection Handling', value: hasFaqSection ? 'Detected' : 'Not Detected', status: hasFaqSection ? 'pass' : 'warn' },
        { label: 'Mobile Usability Viewport', value: hasViewportMeta ? 'Configured' : 'Missing', status: hasViewportMeta ? 'pass' : 'fail' },
      ],
    };
  }

  // 9. Digital Infrastructure & Analytics (5%)
  if (!reachable) {
    categoryScores.digitalInfrastructure = {
      key: 'digitalInfrastructure',
      label: 'Digital Infrastructure & Analytics',
      weight: 5,
      score: null,
      assessed: false,
      status: 'Not Available',
      evidenceSummary: 'Website unreachable for analytics and compliance detection.',
      metrics: [{ label: 'Infrastructure Scan', value: 'Not Tested', status: 'info' }],
    };
  } else {
    let infraScore = 10;
    if (detectedAnalytics.includes('Google Analytics')) infraScore += 30;
    if (detectedAnalytics.includes('Google Tag Manager')) infraScore += 20;
    if (hasPrivacyPolicy) infraScore += 25;
    if (hasCookieConsent) infraScore += 15;
    infraScore = Math.min(100, infraScore);

    categoryScores.digitalInfrastructure = {
      key: 'digitalInfrastructure',
      label: 'Digital Infrastructure & Analytics',
      weight: 5,
      score: infraScore,
      assessed: true,
      status: 'Partial',
      evidenceSummary: `Analytics: ${detectedAnalytics.length > 0 ? detectedAnalytics.join(', ') : 'None detected'}, Privacy Policy: ${hasPrivacyPolicy ? 'Yes' : 'No'}, Cookie Consent: ${hasCookieConsent ? 'Yes' : 'No'}.`,
      metrics: [
        { label: 'Google Analytics / Tag Manager', value: detectedAnalytics.length > 0 ? detectedAnalytics.join(', ') : 'Not Detected', status: detectedAnalytics.length > 0 ? 'pass' : 'fail' },
        { label: 'Privacy Policy Link', value: hasPrivacyPolicy ? 'Detected' : 'Missing', status: hasPrivacyPolicy ? 'pass' : 'fail' },
        { label: 'Cookie Consent Banner', value: hasCookieConsent ? 'Detected' : 'Not Detected', status: hasCookieConsent ? 'pass' : 'warn' },
        { label: 'Search Console & Internal CRM', value: 'Not Available (requires authorized integration)', status: 'info' },
      ],
    };
  }

  // Calculate Weighted Score excluding unassessed categories
  let weightedSum = 0;
  let assessedWeight = 0;
  for (const cat of Object.values(categoryScores)) {
    if (cat.assessed && cat.score !== null) {
      weightedSum += cat.score * cat.weight;
      assessedWeight += cat.weight;
    }
  }

  const coveragePercent = assessedWeight;
  const overallScore = assessedWeight > 0 ? Math.round(weightedSum / assessedWeight) : 0;
  const ratingLabel = getRatingLabel(overallScore);

  return {
    targetUrl,
    finalUrl,
    reachable,
    fetchError,
    httpStatus,
    httpsEnabled,
    responseTimeMs,
    securityHeaders,
    pageTitle,
    metaDescription,
    canonicalUrl,
    hasOgTags,
    hasViewportMeta,
    h1Count,
    h1Texts,
    h2Count,
    wordCount,
    imageCount,
    imagesMissingAlt,
    internalLinksCount,
    externalLinksCount,
    brokenLinksChecked,
    brokenLinksFound,
    brokenLinkUrls,
    hasRobotsTxt,
    hasSitemapXml,
    hasPrivacyPolicy,
    hasCookieConsent,
    hasFaqSection,
    hasLeadForm,
    hasPhoneOrEmailLink,
    hasWhatsappLink,
    hasBlog,
    hasCtaSignals,
    detectedSocialLinks,
    detectedAnalytics,
    detectedPixels,
    pageSpeedMetrics,
    competitorSnapshots,
    categoryScores,
    coveragePercent,
    overallScore,
    ratingLabel,
  };
}
