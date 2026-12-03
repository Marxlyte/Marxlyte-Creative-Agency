import PDFDocument from 'pdfkit';
import type { ElaborateAuditReport } from './reportGenerator.ts';

export function buildAuditReportPdfBuffer(report: ElaborateAuditReport): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const NAVY = '#0A1D3B';
    const GOLD = '#B8860B';
    const DARK = '#111827';
    const MUTED = '#475569';

    // Header Banner
    doc.rect(0, 0, doc.page.width, 96).fill(NAVY);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(22).text('MARXLYTE DIGITAL', 48, 28);
    doc.fillColor('#E2B84B').font('Helvetica-Bold').fontSize(11).text('COMPREHENSIVE DIGITAL BUSINESS AUDIT REPORT', 48, 56);
    doc.fillColor('#cbd5e1').font('Helvetica').fontSize(9).text(`Report ID: ${report.reportCode}   |   Generated: ${new Date(report.generatedAt).toUTCString()}`, 48, 74);

    doc.y = 116;

    // Business Overview & Score Box
    doc.fillColor(DARK).font('Helvetica-Bold').fontSize(16).text(report.businessOverview.businessName);
    doc.fillColor(MUTED).font('Helvetica').fontSize(10)
      .text(`Website: ${report.businessOverview.finalUrl || report.businessOverview.websiteUrl}`)
      .text(`Industry: ${report.businessOverview.industry}   |   Location: ${report.businessOverview.location}`)
      .text(`Primary Objective: ${report.businessOverview.primaryObjective}`);

    doc.moveDown(0.8);

    // Score Highlight Bar
    const boxY = doc.y;
    doc.roundedRect(48, boxY, doc.page.width - 96, 68, 8).fillAndStroke('#FAF7F2', GOLD);
    doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(28).text(`${report.overallScore}/100`, 64, boxY + 14);
    doc.fillColor(DARK).font('Helvetica-Bold').fontSize(13).text(report.ratingLabel, 170, boxY + 16);
    doc.fillColor(MUTED).font('Helvetica').fontSize(9).text(`Automated Evidence Coverage: ${report.coveragePercent}% (missing/private metrics excluded, never fabricated)`, 170, boxY + 36, { width: 350 });

    doc.y = boxY + 84;

    const addSectionTitle = (title: string) => {
      if (doc.y > 700) doc.addPage();
      doc.moveDown(0.6);
      doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(13).text(title.toUpperCase());
      doc.moveTo(48, doc.y + 2).lineTo(doc.page.width - 48, doc.y + 2).strokeColor(GOLD).lineWidth(1).stroke();
      doc.moveDown(0.5);
    };

    const addBulletList = (items: string[], color = DARK) => {
      doc.fillColor(color).font('Helvetica').fontSize(10);
      for (const item of items) {
        if (doc.y > 740) doc.addPage();
        doc.text(`•  ${item}`, { indent: 6, lineGap: 3 });
      }
    };

    addSectionTitle('1. Executive Summary');
    doc.fillColor(DARK).font('Helvetica').fontSize(10).text(report.executiveSummary, { lineGap: 4 });
    doc.moveDown(0.3);
    doc.fillColor(MUTED).font('Helvetica-Oblique').fontSize(9).text(report.coverageDisclosure, { lineGap: 3 });

    addSectionTitle('2. Weighted Category Scorecard');
    for (const cat of report.categoryScores) {
      if (doc.y > 730) doc.addPage();
      const scoreText = cat.score !== null ? `${cat.score}/100` : 'Not Available';
      doc.fillColor(DARK).font('Helvetica-Bold').fontSize(10)
        .text(`${cat.label} (${cat.weight}% weight): `, { continued: true })
        .fillColor(GOLD).text(`${scoreText} [${cat.status}]`);
      doc.fillColor(MUTED).font('Helvetica').fontSize(9).text(cat.evidenceSummary, { indent: 10, lineGap: 2 });
      doc.moveDown(0.3);
    }

    addSectionTitle('3. Key Strengths');
    addBulletList(report.strengths);

    addSectionTitle('4. Weaknesses & Critical Issues');
    if (report.criticalIssues.length > 0) {
      doc.fillColor('#b91c1c').font('Helvetica-Bold').fontSize(10).text('Critical Issues Requiring Immediate Attention:');
      addBulletList(report.criticalIssues, '#7f1d1d');
      doc.moveDown(0.3);
    }
    doc.fillColor(DARK).font('Helvetica-Bold').fontSize(10).text('Identified Weaknesses:');
    addBulletList(report.weaknesses);

    addSectionTitle('5. Missed Digital Marketing Opportunities');
    addBulletList(report.missedOpportunities);

    addSectionTitle('6. Detailed Domain Analyses');
    const domainBlocks: [string, string][] = [
      ['SEO Analysis', report.analyses.seoAnalysis],
      ['Website Performance Analysis', report.analyses.websitePerformanceAnalysis],
      ['Brand Positioning Analysis', report.analyses.brandPositioningAnalysis],
      ['Social Media Analysis', report.analyses.socialMediaAnalysis],
      ['Conversion Optimization Analysis', report.analyses.conversionOptimizationAnalysis],
      ['Customer Experience Analysis', report.analyses.customerExperienceAnalysis],
      ['Competitor Analysis', report.analyses.competitorAnalysis],
    ];
    for (const [label, body] of domainBlocks) {
      if (doc.y > 710) doc.addPage();
      doc.fillColor(DARK).font('Helvetica-Bold').fontSize(10).text(label);
      doc.fillColor(MUTED).font('Helvetica').fontSize(9.5).text(body, { lineGap: 3 });
      doc.moveDown(0.4);
    }

    addSectionTitle('7. Recommended Strategies & Implementation Difficulty');
    for (const strat of report.recommendedStrategies) {
      if (doc.y > 700) doc.addPage();
      doc.fillColor(DARK).font('Helvetica-Bold').fontSize(10).text(`${strat.title} [${strat.channel} | Difficulty: ${strat.difficulty}]`);
      doc.fillColor(NAVY).font('Helvetica').fontSize(9.5).text(`Potential Impact: ${strat.businessImpact}`);
      doc.fillColor(MUTED).font('Helvetica').fontSize(9.5).text(strat.rationale, { lineGap: 2 });
      doc.moveDown(0.4);
    }

    addSectionTitle('8. 30 / 60 / 90-Day Growth Roadmap');
    const allRoadmap = [...report.roadmap30Days, ...report.roadmap60Days, ...report.roadmap90Days];
    for (const step of allRoadmap) {
      if (doc.y > 710) doc.addPage();
      doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(9.5).text(`${step.phase} (${step.priority} Priority · Difficulty: ${step.difficulty})`);
      doc.fillColor(DARK).font('Helvetica').fontSize(10).text(step.action);
      doc.fillColor(MUTED).font('Helvetica').fontSize(9).text(`Owner: ${step.owner} | Expected Impact: ${step.expectedImpact}`);
      doc.moveDown(0.35);
    }

    addSectionTitle('9. Final Professional Recommendations');
    doc.fillColor(DARK).font('Helvetica').fontSize(10).text(report.finalRecommendations, { lineGap: 4 });

    doc.end();
  });
}
