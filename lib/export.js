import path from 'node:path';
import PDFDocument from 'pdfkit';
import JSZip from 'jszip';

const CSV_HEADERS = [
  'Incident ID',
  'Hotel Branch',
  'Edge Node',
  'Edge ID',
  'Camera ID',
  'Camera Name',
  'Violation Type',
  'Category',
  'Timestamp',
  'Confidence Score',
  'AMFV Ratio',
  'Reviewed',
  'Reviewed By',
  'Snapshot Filename',
  'Snapshot URL',
];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function isSupportedImageBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 8) return false;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng =
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47;
  return isJpeg || isPng;
}

function safeSnapshotFilename(violation, index) {
  const rawName = violation?.snapshot_filename || '';
  let base = rawName ? path.basename(rawName) : '';
  if (!base && violation?.snapshot_url) {
    try {
      base = path.basename(new URL(violation.snapshot_url).pathname);
    } catch {
      base = '';
    }
  }
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_') || `incident_${violation?.id ?? index}.jpg`;
  const idPrefix = violation?.id != null ? `${violation.id}_` : `${index + 1}_`;
  return cleaned.startsWith(idPrefix) ? cleaned : `${idPrefix}${cleaned}`;
}

function formatScore(val) {
  const num = Number(val);
  return Number.isFinite(num) ? num.toFixed(3) : '';
}

export function buildFleetCsv(violations = [], { includeBundleCol = false, bundledPathsById = new Map() } = {}) {
  const headers = includeBundleCol ? [...CSV_HEADERS, 'Bundled Image File'] : CSV_HEADERS;
  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const v of violations) {
    const row = [
      v.id ?? '',
      v.hotel_name || '',
      v.edge_name || '',
      v.edge_id || '',
      v.camera_id || '',
      v.camera_name || '',
      v.label || '',
      v.category || '',
      v.timestamp || '',
      formatScore(v.confidence),
      formatScore(v.amfv_ratio),
      v.acknowledged ? 'Yes' : 'No',
      v.reviewed_by || '',
      v.snapshot_filename || '',
      v.snapshot_url || '',
    ];
    if (includeBundleCol) {
      row.push(bundledPathsById.get(v.id) || '');
    }
    lines.push(row.map(escapeCsvCell).join(','));
  }

  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export async function fetchSnapshotBuffers(violations = [], maxImages = 24) {
  const candidates = violations
    .filter((v) => typeof v?.snapshot_url === 'string' && /^https?:\/\//i.test(v.snapshot_url))
    .slice(0, maxImages);

  const results = await Promise.allSettled(
    candidates.map(async (v, index) => {
      const res = await fetch(v.snapshot_url, {
        signal: AbortSignal.timeout(2500),
      });
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const buffer = Buffer.from(arr);
      if (!isSupportedImageBuffer(buffer)) return null;
      const filename = safeSnapshotFilename(v, index);
      return { id: v.id, buffer, filename, url: v.snapshot_url };
    })
  );

  const map = new Map();
  for (const item of results) {
    if (item.status === 'fulfilled' && item.value) {
      map.set(item.value.id, item.value);
    }
  }
  return map;
}

function drawSectionHeading(doc, title) {
  doc.moveDown(0.5);
  doc
    .font('Helvetica-Bold')
    .fontSize(12)
    .fillColor('#0f172a')
    .text(title);
  const y = doc.y + 2;
  doc
    .moveTo(doc.page.margins.left, y)
    .lineTo(doc.page.width - doc.page.margins.right, y)
    .lineWidth(0.75)
    .strokeColor('#cbd5e1')
    .stroke();
  doc.y = y + 8;
}

function summarizeBranches(violations = [], fallbackRanking = []) {
  if (Array.isArray(fallbackRanking) && fallbackRanking.length > 0) {
    return fallbackRanking.map((b) => ({
      hotel_name: b.hotel_name || 'Unassigned',
      nodes: b.node_count ?? '-',
      pests: b.pests ?? 0,
      hygiene: b.hygiene ?? 0,
      total: b.total_violations ?? b.total ?? 0,
    }));
  }

  const byBranch = new Map();
  for (const v of violations) {
    const key = v.hotel_name || v.edge_name || 'Unassigned';
    if (!byBranch.has(key)) {
      byBranch.set(key, {
        hotel_name: key,
        nodeIds: new Set(),
        pests: 0,
        hygiene: 0,
        total: 0,
      });
    }
    const entry = byBranch.get(key);
    if (v.edge_id) entry.nodeIds.add(v.edge_id);
    const cat = String(v.category || '').toUpperCase();
    if (cat.includes('PEST') || cat === 'CRITICAL') entry.pests += 1;
    else entry.hygiene += 1;
    entry.total += 1;
  }

  return Array.from(byBranch.values())
    .sort((a, b) => b.total - a.total)
    .map((b) => ({
      hotel_name: b.hotel_name,
      nodes: b.nodeIds.size || 1,
      pests: b.pests,
      hygiene: b.hygiene,
      total: b.total,
    }));
}

export function buildFleetPdfBuffer({
  hotelTitle = 'Smart Hotel Fleet',
  analytics = {},
  violations = [],
  imagesById = new Map(),
} = {}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 40,
      bufferPages: true,
      info: {
        Title: `${hotelTitle} - Hygiene & Compliance Fleet Audit`,
        Author: 'Smart Hotel Monitoring System',
      },
    });

    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const leftX = doc.page.margins.left;

    // Header banner
    doc.rect(leftX, 36, pageWidth, 64).fill('#0f172a');
    doc
      .font('Helvetica-Bold')
      .fontSize(16)
      .fillColor('#ffffff')
      .text('HYGIENE & COMPLIANCE FLEET AUDIT CERTIFICATE', leftX + 14, 48, {
        width: pageWidth - 28,
      });
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#94a3b8')
      .text(
        `Organization: ${hotelTitle}   |   Generated: ${new Date().toISOString().replace('T', ' ').slice(0, 19)} UTC`,
        leftX + 14,
        74,
        { width: pageWidth - 28 }
      );

    doc.y = 114;

    // KPI Summary Row
    const criticalCount = violations.filter((v) => {
      const cat = String(v.category || '').toUpperCase();
      return cat === 'CRITICAL' || cat.includes('PEST');
    }).length;
    const reviewedCount = violations.filter((v) => Boolean(v.acknowledged)).length;
    const complianceScore =
      analytics?.compliance_score != null ? `${analytics.compliance_score}%` : 'N/A';
    const branches = summarizeBranches(violations, analytics?.branch_ranking);

    const kpis = [
      { label: 'Compliance Score', value: complianceScore },
      { label: 'Exported Incidents', value: String(violations.length) },
      { label: 'Pest / Critical', value: String(criticalCount) },
      { label: 'Reviewed / Closed', value: String(reviewedCount) },
    ];
    const cardGap = 10;
    const cardWidth = (pageWidth - cardGap * 3) / 4;
    const cardY = doc.y;
    kpis.forEach((kpi, idx) => {
      const x = leftX + idx * (cardWidth + cardGap);
      doc.roundedRect(x, cardY, cardWidth, 48, 4).fillAndStroke('#f8fafc', '#e2e8f0');
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#64748b')
        .text(kpi.label, x + 8, cardY + 8, { width: cardWidth - 16 });
      doc
        .font('Helvetica-Bold')
        .fontSize(15)
        .fillColor('#0f172a')
        .text(kpi.value, x + 8, cardY + 23, { width: cardWidth - 16 });
    });
    doc.y = cardY + 62;

    // Branch Ranking Table
    if (branches.length > 0) {
      drawSectionHeading(doc, 'Branch Compliance Summary');
      const colWidths = [190, 75, 85, 85, pageWidth - 435];
      const headers = ['Branch / Hotel', 'Edge Nodes', 'Pest / Critical', 'Hygiene', 'Total'];
      let rowY = doc.y;

      doc.rect(leftX, rowY, pageWidth, 18).fill('#e2e8f0');
      let cx = leftX + 6;
      headers.forEach((h, i) => {
        doc.font('Helvetica-Bold').fontSize(8).fillColor('#1e293b').text(h, cx, rowY + 5, {
          width: colWidths[i] - 8,
          ellipsis: true,
        });
        cx += colWidths[i];
      });
      rowY += 18;

      for (const b of branches.slice(0, 12)) {
        if (rowY > doc.page.height - 80) {
          doc.addPage();
          rowY = doc.page.margins.top;
        }
        doc.rect(leftX, rowY, pageWidth, 17).stroke('#e2e8f0');
        const cells = [
          b.hotel_name,
          String(b.nodes),
          String(b.pests),
          String(b.hygiene),
          String(b.total),
        ];
        cx = leftX + 6;
        cells.forEach((val, i) => {
          doc.font('Helvetica').fontSize(8).fillColor('#334155').text(val, cx, rowY + 5, {
            width: colWidths[i] - 8,
            ellipsis: true,
          });
          cx += colWidths[i];
        });
        rowY += 17;
      }
      doc.y = rowY + 8;
    }

    // Incidents Log Table
    drawSectionHeading(doc, `Incident Log (${Math.min(violations.length, 40)} of ${violations.length})`);
    const logCols = [52, 95, 110, 58, 120, pageWidth - 435];
    const logHeaders = ['ID', 'Branch', 'Violation', 'Severity', 'Timestamp', 'Snapshot'];
    let logY = doc.y;

    const drawLogHeader = () => {
      doc.rect(leftX, logY, pageWidth, 18).fill('#0f172a');
      let x = leftX + 4;
      logHeaders.forEach((h, i) => {
        doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#ffffff').text(h, x, logY + 5, {
          width: logCols[i] - 6,
          ellipsis: true,
        });
        x += logCols[i];
      });
      logY += 18;
    };

    drawLogHeader();
    for (const v of violations.slice(0, 40)) {
      if (logY > doc.page.height - 68) {
        doc.addPage();
        logY = doc.page.margins.top;
        drawLogHeader();
      }
      doc.rect(leftX, logY, pageWidth, 17).stroke('#e2e8f0');
      const cells = [
        `#${v.id ?? ''}`,
        v.hotel_name || v.edge_name || '-',
        v.label || '-',
        v.category || '-',
        String(v.timestamp || '').slice(0, 19),
      ];
      let x = leftX + 4;
      cells.forEach((val, i) => {
        doc.font('Helvetica').fontSize(7.5).fillColor('#334155').text(val, x, logY + 5, {
          width: logCols[i] - 6,
          ellipsis: true,
        });
        x += logCols[i];
      });
      if (v.snapshot_url) {
        doc
          .font('Helvetica')
          .fontSize(7.5)
          .fillColor('#2563eb')
          .text('Open URL', x, logY + 5, {
            width: logCols[5] - 6,
            link: v.snapshot_url,
            underline: true,
          });
      } else {
        doc.font('Helvetica').fontSize(7.5).fillColor('#94a3b8').text('None', x, logY + 5, {
          width: logCols[5] - 6,
        });
      }
      logY += 17;
    }

    // Photographic Evidence Section
    const evidenceItems = violations.filter((v) => imagesById.has(v.id));
    if (evidenceItems.length > 0) {
      doc.addPage();
      drawSectionHeading(doc, `Photographic Evidence (${evidenceItems.length} Embedded Snapshots)`);
      const boxGap = 14;
      const boxW = (pageWidth - boxGap) / 2;
      const boxH = 195;
      let gridY = doc.y;

      evidenceItems.forEach((v, idx) => {
        const col = idx % 2;
        if (col === 0 && idx > 0) {
          gridY += boxH + 12;
        }
        if (gridY + boxH > doc.page.height - 50) {
          doc.addPage();
          gridY = doc.page.margins.top;
        }
        const bx = leftX + col * (boxW + boxGap);
        doc.roundedRect(bx, gridY, boxW, boxH, 4).stroke('#cbd5e1');

        const imgEntry = imagesById.get(v.id);
        try {
          doc.image(imgEntry.buffer, bx + 6, gridY + 6, {
            fit: [boxW - 12, 132],
            align: 'center',
            valign: 'center',
          });
        } catch {
          doc
            .font('Helvetica')
            .fontSize(8)
            .fillColor('#94a3b8')
            .text('Image decode error', bx + 10, gridY + 66, { width: boxW - 20, align: 'center' });
        }

        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor('#0f172a')
          .text(`#${v.id} - ${v.label || 'Violation'} (${v.category || 'INFO'})`, bx + 8, gridY + 144, {
            width: boxW - 16,
            ellipsis: true,
          });
        doc
          .font('Helvetica')
          .fontSize(7.5)
          .fillColor('#475569')
          .text(
            `${v.hotel_name || v.edge_name || 'Edge'} / ${v.camera_name || v.camera_id || 'Cam'}`,
            bx + 8,
            gridY + 157,
            { width: boxW - 16, ellipsis: true }
          );
        doc
          .font('Helvetica')
          .fontSize(7.5)
          .fillColor('#2563eb')
          .text(String(v.timestamp || '').slice(0, 19), bx + 8, gridY + 171, {
            width: boxW - 16,
            link: imgEntry.url,
            underline: true,
          });
      });
    }

    // Page numbers
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#94a3b8')
        .text(
          `Smart Hotel Monitoring System   |   Page ${i + 1} of ${range.count}`,
          leftX,
          doc.page.height - 28,
          { width: pageWidth, align: 'center' }
        );
    }

    doc.end();
  });
}

export async function buildFleetBundleZip({ violations = [], imagesById = new Map() } = {}) {
  const zip = new JSZip();
  const bundledPathsById = new Map();

  for (const [id, entry] of imagesById.entries()) {
    const zipPath = `snapshots/${entry.filename}`;
    bundledPathsById.set(id, zipPath);
    zip.file(zipPath, entry.buffer);
  }

  const csvContent = buildFleetCsv(violations, {
    includeBundleCol: true,
    bundledPathsById,
  });
  zip.file('fleet_violations.csv', csvContent);

  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
