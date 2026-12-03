import type { CategoryScore, ScanEvidence } from './scanner.ts';

export interface StrategyRecommendation {
  title: string;
  channel: string;
  difficulty: 'Low' | 'Medium' | 'High';
  businessImpact: string;
  rationale: string;
}

export interface RoadmapStep {
  phase: '30-Day Action Plan' | '60-Day Improvement Roadmap' | '90-Day Growth Strategy';
  priority: 'Critical' | 'High' | 'Strategic';
  action: string;
  owner: string;
  difficulty: 'Low' | 'Medium' | 'High';
  expectedImpact: string;
}

export interface ElaborateAuditReport {
  reportCode: string;
  generatedAt: string;
  businessOverview: {
    businessName: string;
    websiteUrl: string;
    finalUrl: string;
    industry: string;
    location: string;
    primaryObjective: string;
    targetAudience: string;
    declaredSocialPlatforms: string[];
    competitorWebsites: string[];
  };
  executiveSummary: string;
  overallScore: number;
  ratingLabel: string;
  coveragePercent: number;
  coverageDisclosure: string;
  categoryScores: CategoryScore[];
  categoryFindings: {
    category: string;
    score: number | null;
    status: string;
    findings: string[];
    unavailableMetrics: string[];
  }[];
  strengths: string[];
  weaknesses: string[];
  criticalIssues: string[];
  missedOpportunities: string[];
  analyses: {
    seoAnalysis: string;
    websitePerformanceAnalysis: string;
    brandPositioningAnalysis: string;
    socialMediaAnalysis: string;
    conversionOptimizationAnalysis: string;
    customerExperienceAnalysis: string;
    competitorAnalysis: string;
  };
  recommendedStrategies: StrategyRecommendation[];
  roadmap30Days: RoadmapStep[];
  roadmap60Days: RoadmapStep[];
  roadmap90Days: RoadmapStep[];
  finalRecommendations: string;
}

export function generateElaborateAuditReport(params: {
  reportCode: string;
  businessName: string;
  websiteUrl: string;
  industry: string;
  location: string;
  primaryObjective: string;
  targetAudience: string;
  socialPlatforms: string[];
  competitorWebsites: string[];
  evidence: ScanEvidence;
}): ElaborateAuditReport {
  const { evidence } = params;
  const categories = Object.values(evidence.categoryScores);

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const criticalIssues: string[] = [];
  const missedOpportunities: string[] = [];
  const recommendedStrategies: StrategyRecommendation[] = [];

  if (!evidence.reachable) {
    criticalIssues.push(
      `Target website (${params.websiteUrl}) could not be fetched (${evidence.fetchError || `HTTP ${evidence.httpStatus}`}). Public accessibility must be restored before running paid campaigns.`
    );
  } else {
    if (evidence.httpsEnabled) {
      strengths.push('SSL/HTTPS encryption is active, protecting visitor trust and search rankings.');
    } else {
      criticalIssues.push('Website is not enforcing HTTPS/SSL, triggering browser security warnings and hurting SEO.');
    }

    if (evidence.hasViewportMeta) {
      strengths.push('Mobile viewport meta tag is configured for responsive device scaling.');
    } else {
      criticalIssues.push('Missing responsive viewport meta tag, degrading mobile usability for smartphone visitors.');
    }

    if (evidence.responseTimeMs !== null) {
      if (evidence.responseTimeMs < 900) {
        strengths.push(`Fast initial server response measured at ${evidence.responseTimeMs}ms.`);
      } else {
        weaknesses.push(`Server response time (${evidence.responseTimeMs}ms) is slower than the recommended <800ms benchmark.`);
      }
    }

    if (evidence.pageTitle && evidence.metaDescription) {
      strengths.push(`Core on-page SEO tags present (title: ${evidence.pageTitle.length} chars, meta description: ${evidence.metaDescription.length} chars).`);
    } else {
      if (!evidence.pageTitle) criticalIssues.push('Missing <title> tag on homepage, severely limiting search engine click-through visibility.');
      if (!evidence.metaDescription) weaknesses.push('Missing meta description tag, reducing organic search snippet persuasiveness.');
    }

    if (evidence.h1Count === 1) {
      strengths.push(`Clear single H1 heading hierarchy detected ("${evidence.h1Texts[0]?.slice(0, 60)}").`);
    } else if (evidence.h1Count === 0) {
      criticalIssues.push('No H1 heading detected on homepage; visitors and search engines lack a clear primary value proposition.');
    } else {
      weaknesses.push(`Multiple H1 headings detected (${evidence.h1Count}); consolidate to a single primary H1 for cleaner semantic hierarchy.`);
    }

    if (evidence.imagesMissingAlt > 0) {
      weaknesses.push(`${evidence.imagesMissingAlt} of ${evidence.imageCount} homepage images are missing descriptive alt attributes.`);
    }

    if (!evidence.hasRobotsTxt || !evidence.hasSitemapXml) {
      missedOpportunities.push(
        `Missing crawl directives (${!evidence.hasRobotsTxt ? 'robots.txt ' : ''}${!evidence.hasSitemapXml ? 'sitemap.xml' : ''}). Adding these improves search indexing efficiency.`
      );
    } else {
      strengths.push('Both robots.txt and sitemap.xml are publicly accessible for search engine crawlers.');
    }

    if (evidence.brokenLinksFound > 0) {
      criticalIssues.push(`${evidence.brokenLinksFound} broken or unreachable internal links detected out of ${evidence.brokenLinksChecked} sampled links.`);
    }

    if (evidence.hasLeadForm && evidence.hasCtaSignals) {
      strengths.push('Active lead capture form and call-to-action elements detected on the homepage.');
    } else {
      if (!evidence.hasLeadForm) {
        criticalIssues.push('No on-page lead capture form detected, forcing prospects to leave the page before converting.');
      }
      if (!evidence.hasCtaSignals) {
        weaknesses.push('Weak or missing primary call-to-action buttons above the fold.');
      }
    }

    if (evidence.hasWhatsappLink || evidence.hasPhoneOrEmailLink) {
      strengths.push('Direct contact channels (WhatsApp, phone, or email links) are accessible on the site.');
    } else {
      missedOpportunities.push('Add instant WhatsApp and click-to-call inquiry buttons for immediate high-intent buyer conversations.');
    }

    if (evidence.detectedAnalytics.length > 0) {
      strengths.push(`Analytics instrumentation detected (${evidence.detectedAnalytics.join(', ')}).`);
    } else {
      criticalIssues.push('No Google Analytics or Tag Manager script detected in HTML; traffic and attribution are unmeasured.');
    }

    if (evidence.detectedPixels.length > 0) {
      strengths.push(`Advertising conversion pixels detected (${evidence.detectedPixels.join(', ')}).`);
    } else {
      missedOpportunities.push('No Meta, TikTok, LinkedIn, or Google Ads tracking pixel detected—warm visitor retargeting is currently impossible.');
    }

    if (!evidence.hasBlog) {
      missedOpportunities.push(`Launch an educational blog or resource hub targeting "${params.targetAudience}" to capture organic non-branded search demand.`);
    }

    if (!evidence.hasFaqSection) {
      missedOpportunities.push('Add an objection-handling FAQ section near conversion forms to reduce friction and qualify leads.');
    }

    if (!evidence.hasPrivacyPolicy) {
      weaknesses.push('No visible Privacy Policy link found; required for ad platform compliance and user trust.');
    }

    if (Object.keys(evidence.detectedSocialLinks).length === 0) {
      weaknesses.push('No social media profile links detected in the website header or footer.');
    }
  }

  // Ensure arrays are populated with grounded notes if very clean
  if (strengths.length === 0) {
    strengths.push(`Submitted digital business profile establishes a clear primary objective (${params.primaryObjective}) for ${params.industry}.`);
  }
  if (weaknesses.length === 0) {
    weaknesses.push('Advanced analytics attribution, backlink authority, and private conversion-rate benchmarks require manual account review.');
  }

  // Build 10-Category Detailed Findings (including Category 10: Growth Opportunities & Competitor Positioning)
  const categoryFindings: ElaborateAuditReport['categoryFindings'] = categories.map((cat) => ({
    category: cat.label,
    score: cat.score,
    status: cat.status,
    findings: [
      cat.evidenceSummary,
      ...cat.metrics
        .filter((m) => m.status !== 'info')
        .map((m) => `${m.label}: ${m.value}`),
    ],
    unavailableMetrics: cat.metrics
      .filter((m) => m.status === 'info')
      .map((m) => `${m.label}: ${m.value}`),
  }));

  const competitorFindings: string[] = [];
  if (evidence.competitorSnapshots.length > 0) {
    for (const comp of evidence.competitorSnapshots) {
      competitorFindings.push(
        `${comp.url}: ${comp.reachable ? `Reachable (${comp.note})` : `Unreachable (${comp.note})`}, HTTPS=${comp.httpsEnabled ? 'Yes' : 'No'}, Analytics/Pixels=${comp.hasAnalytics ? 'Detected' : 'Not Detected'}, Social links=${comp.socialCount}.`
      );
    }
  } else {
    competitorFindings.push('No competitor URLs were supplied or crawled; competitive share-of-voice benchmarking requires manual review.');
  }
  competitorFindings.push(
    `Primary growth objective ("${params.primaryObjective}") targeting "${params.targetAudience}" in ${params.location} creates expansion opportunities via high-intent search and retargeting funnels.`
  );

  categoryFindings.push({
    category: 'Growth Opportunities & Competitor Positioning',
    score: null,
    status: evidence.competitorSnapshots.length > 0 ? 'Partial' : 'Requires Manual Review',
    findings: competitorFindings,
    unavailableMetrics: [
      'Competitor ad spend & keyword share: Requires Manual Review (third-party market intelligence tool required)',
    ],
  });

  // Recommended Strategies with Difficulty & Business Impact
  if (!evidence.hasLeadForm || !evidence.hasCtaSignals) {
    recommendedStrategies.push({
      title: 'High-Converting Lead Capture & Funnel Architecture',
      channel: 'Conversion Rate Optimization',
      difficulty: 'Low',
      businessImpact: 'High — captures existing visitors who currently leave without inquiring.',
      rationale: 'Observed missing or weak lead capture forms and above-the-fold CTAs during homepage inspection.',
    });
  }
  if (evidence.detectedAnalytics.length === 0 || evidence.detectedPixels.length === 0) {
    recommendedStrategies.push({
      title: 'Full-Funnel Analytics & Retargeting Pixel Deployment',
      channel: 'Digital Infrastructure & Paid Media',
      difficulty: 'Low',
      businessImpact: 'High — unlocks measurable ROAS and warm-audience retargeting campaigns.',
      rationale: 'Missing analytics tags or ad pixels prevent accurate attribution and retargeting.',
    });
  }
  if ((evidence.categoryScores.seo?.score ?? 0) < 75) {
    recommendedStrategies.push({
      title: `Technical & Local SEO Foundation for ${params.industry}`,
      channel: 'Search Engine Optimization',
      difficulty: 'Medium',
      businessImpact: 'High — compounds organic inbound lead volume over 60–90 days.',
      rationale: 'Missing or under-optimized title, meta description, H1 structure, sitemap, or image alt attributes.',
    });
  }
  recommendedStrategies.push({
    title: `Targeted Paid Acquisition & Retargeting for ${params.location}`,
    channel: 'Paid Advertising',
    difficulty: 'Medium',
    businessImpact: 'High — generates immediate qualified leads aligned with your primary objective.',
    rationale: `Aligns campaign messaging directly with "${params.primaryObjective}" for ${params.targetAudience}.`,
  });
  if (!evidence.hasBlog) {
    recommendedStrategies.push({
      title: 'Authority Content & Problem-Aware Editorial Engine',
      channel: 'Content & Social Marketing',
      difficulty: 'Medium',
      businessImpact: 'Medium-High — builds trust, reduces sales friction, and fuels social distribution.',
      rationale: 'No active blog or educational resource hub was detected during site crawl.',
    });
  }

  // 30 / 60 / 90 Day Roadmaps
  const roadmap30Days: RoadmapStep[] = [
    {
      phase: '30-Day Action Plan',
      priority: 'Critical',
      action: evidence.detectedAnalytics.length === 0
        ? 'Install Google Tag Manager, GA4 conversion events, and Meta/Google Ads pixels.'
        : 'Audit GA4 conversion events and deploy missing retargeting pixels.',
      owner: 'Analytics & Tech',
      difficulty: 'Low',
      expectedImpact: '100% visibility into visitor actions and campaign ROI.',
    },
    {
      phase: '30-Day Action Plan',
      priority: 'Critical',
      action: !evidence.hasLeadForm
        ? 'Deploy high-contrast lead capture form, WhatsApp quick-chat button, and clear above-the-fold CTA.'
        : 'Streamline lead form fields and add instant WhatsApp/booking confirmation.',
      owner: 'CRO & Web Design',
      difficulty: 'Low',
      expectedImpact: 'Immediate 20–40% lift in visitor-to-inquiry conversion rate.',
    },
    {
      phase: '30-Day Action Plan',
      priority: 'High',
      action: 'Fix homepage title, meta description, single H1 hierarchy, missing image alt tags, robots.txt, and sitemap.xml.',
      owner: 'SEO Specialist',
      difficulty: 'Low',
      expectedImpact: 'Cleaner Google indexing and stronger organic snippet CTR.',
    },
  ];

  const roadmap60Days: RoadmapStep[] = [
    {
      phase: '60-Day Improvement Roadmap',
      priority: 'High',
      action: `Build dedicated service landing pages tailored to ${params.targetAudience} with objection-handling FAQs and social proof.`,
      owner: 'Web & Copy Team',
      difficulty: 'Medium',
      expectedImpact: 'Higher Quality Scores and lower cost-per-lead across paid campaigns.',
    },
    {
      phase: '60-Day Improvement Roadmap',
      priority: 'High',
      action: `Launch structured social content & short-form video cadence across ${params.socialPlatforms.length ? params.socialPlatforms.join(', ') : 'Instagram, LinkedIn, and TikTok'}.`,
      owner: 'Social & Content Team',
      difficulty: 'Medium',
      expectedImpact: 'Consistent brand recall and warm audience growth.',
    },
    {
      phase: '60-Day Improvement Roadmap',
      priority: 'Strategic',
      action: 'Connect CRM/email automation for automated 5-minute lead follow-up sequences.',
      owner: 'Marketing Automation',
      difficulty: 'Medium',
      expectedImpact: 'Prevents lead decay and increases booked sales calls.',
    },
  ];

  const roadmap90Days: RoadmapStep[] = [
    {
      phase: '90-Day Growth Strategy',
      priority: 'Strategic',
      action: `Scale winning paid acquisition and retargeting funnels targeting ${params.location} based on verified CPL/ROAS data.`,
      owner: 'Paid Media Lead',
      difficulty: 'High',
      expectedImpact: 'Predictable monthly pipeline expansion.',
    },
    {
      phase: '90-Day Growth Strategy',
      priority: 'Strategic',
      action: `Publish authoritative SEO pillar content and digital PR features in ${params.industry} publications.`,
      owner: 'SEO & PR Team',
      difficulty: 'High',
      expectedImpact: 'Long-term organic authority and lower customer acquisition cost.',
    },
  ];

  const coverageDisclosure = `This automated scan assessed ${evidence.coveragePercent}% of the weighted digital health framework using live HTTP inspection, HTML/metadata parsing, crawl-file checks, and public signal detection. Metrics requiring private account access (Google Search Console queries, GA4 traffic volume, paid ad ROAS, backlink index, and social engagement rate) are explicitly marked as "Not Available" or "Requires Manual Review" rather than estimated.`;

  const executiveSummary = evidence.reachable
    ? `${params.businessName} achieved an Overall Digital Health Score of ${evidence.overallScore}/100 (${evidence.ratingLabel}) across ${evidence.coveragePercent}% automated framework coverage. Live inspection of ${evidence.finalUrl} recorded ${evidence.httpStatus} HTTP status in ${evidence.responseTimeMs}ms with ${strengths.length} verified strengths, ${criticalIssues.length} critical issues, and ${missedOpportunities.length} high-leverage growth opportunities aligned with your goal (${params.primaryObjective}).`
    : `${params.businessName} scored ${evidence.overallScore}/100 (${evidence.ratingLabel}) with ${evidence.coveragePercent}% framework coverage because ${params.websiteUrl} could not be fetched during automated inspection (${evidence.fetchError || `HTTP ${evidence.httpStatus}`}). Restoring public HTTPS availability is the immediate first priority.`;

  return {
    reportCode: params.reportCode,
    generatedAt: new Date().toISOString(),
    businessOverview: {
      businessName: params.businessName,
      websiteUrl: params.websiteUrl,
      finalUrl: evidence.finalUrl,
      industry: params.industry,
      location: params.location,
      primaryObjective: params.primaryObjective,
      targetAudience: params.targetAudience,
      declaredSocialPlatforms: params.socialPlatforms,
      competitorWebsites: params.competitorWebsites,
    },
    executiveSummary,
    overallScore: evidence.overallScore,
    ratingLabel: evidence.ratingLabel,
    coveragePercent: evidence.coveragePercent,
    coverageDisclosure,
    categoryScores: categories,
    categoryFindings,
    strengths,
    weaknesses,
    criticalIssues,
    missedOpportunities,
    analyses: {
      seoAnalysis: evidence.reachable
        ? `Title tag (${evidence.pageTitle ? `"${evidence.pageTitle}"` : 'missing'}), meta description (${evidence.metaDescription ? `${evidence.metaDescription.length} characters` : 'missing'}), ${evidence.h1Count} H1 and ${evidence.h2Count} H2 headings, ${evidence.imagesMissingAlt} images missing alt text out of ${evidence.imageCount}, robots.txt ${evidence.hasRobotsTxt ? 'present' : 'missing'}, sitemap.xml ${evidence.hasSitemapXml ? 'present' : 'missing'}. External backlink authority requires manual review.`
        : 'Website unreachable for HTML SEO analysis.',
      websitePerformanceAnalysis: evidence.reachable
        ? `Measured ${evidence.responseTimeMs}ms initial server response (${evidence.httpsEnabled ? 'HTTPS active' : 'HTTPS missing'}), mobile viewport ${evidence.hasViewportMeta ? 'configured' : 'missing'}, ${evidence.brokenLinksFound} broken links across ${evidence.brokenLinksChecked} sampled internal URLs. Core Web Vitals: ${evidence.pageSpeedMetrics.available ? `Performance ${evidence.pageSpeedMetrics.performanceScore}/100, LCP ${evidence.pageSpeedMetrics.lcp}, CLS ${evidence.pageSpeedMetrics.cls}` : evidence.pageSpeedMetrics.note}`
        : `Website unreachable (${evidence.fetchError || `HTTP ${evidence.httpStatus}`}).`,
      brandPositioningAnalysis: evidence.reachable
        ? `Primary H1 value statement: ${evidence.h1Texts[0] ? `"${evidence.h1Texts[0]}"` : 'None detected'}. OpenGraph social brand tags: ${evidence.hasOgTags ? 'Configured' : 'Missing'}. Copy depth: ${evidence.wordCount} words. Creative differentiation requires manual strategist review.`
        : 'Website unreachable for brand positioning inspection.',
      socialMediaAnalysis: `Detected ${Object.keys(evidence.detectedSocialLinks).length} social links on website (${Object.keys(evidence.detectedSocialLinks).join(', ') || 'None'}). Declared platforms: ${params.socialPlatforms.join(', ') || 'None specified'}. Follower growth and engagement metrics are marked Not Available without platform authorization.`,
      conversionOptimizationAnalysis: evidence.reachable
        ? `Lead form detected: ${evidence.hasLeadForm ? 'Yes' : 'No'}. Actionable CTA buttons/copy: ${evidence.hasCtaSignals ? 'Yes' : 'No'}. Direct contact triggers: WhatsApp=${evidence.hasWhatsappLink ? 'Yes' : 'No'}, Tel/Mail=${evidence.hasPhoneOrEmailLink ? 'Yes' : 'No'}.`
        : 'Website unreachable for CRO inspection.',
      customerExperienceAnalysis: evidence.reachable
        ? `Inquiry accessibility: ${evidence.hasPhoneOrEmailLink || evidence.hasWhatsappLink ? 'Direct channels detected' : 'Limited direct contact links'}, FAQ/objection handling: ${evidence.hasFaqSection ? 'Detected' : 'Not detected'}, Privacy policy: ${evidence.hasPrivacyPolicy ? 'Present' : 'Missing'}, Cookie consent: ${evidence.hasCookieConsent ? 'Detected' : 'Not detected'}.`
        : 'Website unreachable for customer experience analysis.',
      competitorAnalysis: evidence.competitorSnapshots.length > 0
        ? evidence.competitorSnapshots
            .map((c) => `${c.url}: ${c.reachable ? `Online (${c.note})` : `Offline (${c.note})`}, HTTPS=${c.httpsEnabled ? 'Yes' : 'No'}, Tracking=${c.hasAnalytics ? 'Detected' : 'Not Detected'}, Social Links=${c.socialCount}`)
            .join(' | ')
        : 'No competitor websites were provided or crawled; competitor analysis requires manual review or competitor URLs.',
    },
    recommendedStrategies,
    roadmap30Days,
    roadmap60Days,
    roadmap90Days,
    finalRecommendations: `Focus the next 30 days on closing critical tracking and conversion leaks (${criticalIssues.length} identified) before scaling paid media spend. Once lead capture, analytics attribution, and technical SEO fundamentals are verified, execute the 60-day landing page and content engine followed by 90-day paid scaling for ${params.businessName}.`,
  };
}
