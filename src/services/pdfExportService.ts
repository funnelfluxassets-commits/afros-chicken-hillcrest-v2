import { jsPDF } from 'jspdf';
import { LiveOrder, ReviewDrawEntry, DriverProfile } from '../types';
import { TrafficDailyDoc } from './analyticsService';
import { getOrderDateString } from './orderService';

/**
 * Cleanly format currency in ZAR
 */
function formatZAR(val: number): string {
  return `R${(Number(val) || 0).toFixed(2)}`;
}

/**
 * Format timestamp into human readable South African format
 */
function getNowFormatted(): string {
  const d = new Date();
  return d.toLocaleString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * ============================================================================
 * EXPORT CUSTOMER ORDERS & SALES REPORT TO PDF
 * ============================================================================
 */
export function exportOrdersToPdf(
  orders: LiveOrder[],
  dateLabel: string,
  metrics?: {
    totalRevenue: number;
    subtotal: number;
    deliveryFees: number;
    driverTips?: number;
    totalTips?: number;
    deliveriesCount: number;
    collectionsCount: number;
    totalItemsCount: number;
    avgOrderValue: number;
    [key: string]: any;
  }
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 18;

  // Header Banner
  doc.setFillColor(19, 19, 26); // Dark Charcoal/Navy
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Accent Line
  doc.setFillColor(255, 209, 0); // Afro's Yellow #FFD100
  doc.rect(0, 28, pageWidth, 1.5, 'F');

  // Brand Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text("AFRO'S CHICKEN (HILLCREST)", margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 212, 216);
  doc.text('Official Orders & Daily Sales Shift Report', margin, 18);

  // Meta on Right
  doc.setFontSize(8);
  doc.setTextColor(255, 209, 0); // Afro's Yellow #FFD100
  doc.text(`Period: ${dateLabel}`, pageWidth - margin, 12, { align: 'right' });
  doc.setTextColor(161, 161, 170);
  doc.text(`Generated: ${getNowFormatted()}`, pageWidth - margin, 18, { align: 'right' });

  y = 38;

  // Compute Metrics if not provided
  let rev = metrics?.totalRevenue ?? 0;
  let count = orders.length;
  let delCount = metrics?.deliveriesCount ?? 0;
  let colCount = metrics?.collectionsCount ?? 0;
  let avgVal = metrics?.avgOrderValue ?? (count > 0 ? rev / count : 0);

  if (!metrics) {
    rev = orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
    delCount = orders.filter((o) => o.orderMode === 'delivery').length;
    colCount = orders.filter((o) => o.orderMode === 'collection').length;
    avgVal = count > 0 ? rev / count : 0;
  }

  // Single brand result color: vibrant blue matching Total Page Views
  const RESULT_BLUE: [number, number, number] = [59, 130, 246];

  // KPI Summary Boxes
  doc.setTextColor(24, 24, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Executive Sales & Operations Summary', margin, y);
  y += 5;

  const cardWidth = (pageWidth - margin * 2 - 9) / 4;
  const cardHeight = 18;

  const kpis = [
    { label: 'TOTAL ORDERS', val: String(count), color: RESULT_BLUE },
    { label: 'GROSS SALES', val: formatZAR(rev), color: RESULT_BLUE },
    { label: 'DELIVERIES / COLLECTIONS', val: `${delCount} / ${colCount}`, color: RESULT_BLUE },
    { label: 'AVG TICKET', val: formatZAR(avgVal), color: RESULT_BLUE },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardWidth + 3);
    doc.setFillColor(244, 244, 245);
    doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(228, 228, 231);
    doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(113, 113, 122);
    doc.text(kpi.label, x + 3, y + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
    doc.text(kpi.val, x + cardWidth / 2, y + 13, { align: 'center' });
  });

  y += cardHeight + 8;

  // Orders Table Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(24, 24, 27);
  doc.text(`Customer Order Tickets (${orders.length})`, margin, y);
  y += 5;

  if (orders.length === 0) {
    doc.setFillColor(250, 250, 250);
    doc.roundedRect(margin, y, pageWidth - margin * 2, 20, 2, 2, 'F');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(113, 113, 122);
    doc.text(`No customer orders recorded for ${dateLabel}.`, pageWidth / 2, y + 11, { align: 'center' });
    y += 26;
  } else {
    // Table Columns Configuration
    const colX = [
      margin,             // Order ID
      margin + 22,        // Customer
      margin + 58,        // Phone
      margin + 88,        // Mode / Suburb
      margin + 128,       // Items Summary
      margin + 162,       // Total (Right aligned)
    ];

    // Table Header Row
    doc.setFillColor(244, 244, 245);
    doc.rect(margin, y, pageWidth - margin * 2, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(113, 113, 122);

    doc.text('TICKET', colX[0] + 2, y + 4.5);
    doc.text('CUSTOMER', colX[1], y + 4.5);
    doc.text('PHONE', colX[2], y + 4.5);
    doc.text('MODE / AREA', colX[3], y + 4.5);
    doc.text('MEAL ITEMS', colX[4], y + 4.5);
    doc.text('TOTAL', pageWidth - margin - 4, y + 4.5, { align: 'right' });

    y += 7.5;

    // Table Rows
    orders.forEach((o, index) => {
      // Check for page break
      if (y > pageHeight - 20) {
        doc.addPage();
        y = 16;
        // Repeat table header on new page
        doc.setFillColor(244, 244, 245);
        doc.rect(margin, y, pageWidth - margin * 2, 6.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(113, 113, 122);
        doc.text('TICKET', colX[0] + 2, y + 4.5);
        doc.text('CUSTOMER', colX[1], y + 4.5);
        doc.text('PHONE', colX[2], y + 4.5);
        doc.text('MODE / AREA', colX[3], y + 4.5);
        doc.text('MEAL ITEMS', colX[4], y + 4.5);
        doc.text('TOTAL', pageWidth - margin - 4, y + 4.5, { align: 'right' });
        y += 7.5;
      }

      // Zebra striping
      if (index % 2 === 0) {
        doc.setFillColor(249, 250, 251);
        doc.rect(margin, y - 1, pageWidth - margin * 2, 7.5, 'F');
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(24, 24, 27);
      doc.text(String(o.orderId || '-'), colX[0] + 2, y + 4);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      const name = (o.customer?.customerName || 'Walk-in Diner').slice(0, 18);
      doc.text(name, colX[1], y + 4);

      const phone = o.customer?.phone || '-';
      doc.text(phone.slice(0, 14), colX[2], y + 4);

      const modeStr = `${o.orderMode === 'delivery' ? 'Del' : 'Pick'} • ${(o.customer?.suburb || 'Hillcrest').slice(0, 14)}`;
      doc.text(modeStr, colX[3], y + 4);

      // Meal Items summary
      const itemsText = (o.items || [])
        .map((it) => `${it.quantity}x ${it.menuItem?.name || 'Meal'}`)
        .join(', ')
        .slice(0, 24);
      doc.setTextColor(82, 82, 91);
      doc.text(itemsText || '1x Order Item', colX[4], y + 4);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(RESULT_BLUE[0], RESULT_BLUE[1], RESULT_BLUE[2]);
      doc.text(formatZAR(o.grandTotal || 0), pageWidth - margin - 4, y + 4, { align: 'right' });

      y += 7.5;
    });
  }

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(228, 228, 231);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(113, 113, 122);
    doc.text('Afro’s Chicken Shop • Shop 5, The Junction, Hillcrest • Official Audit Report', margin, pageHeight - 6);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 6, { align: 'right' });
  }

  // Download File: "Daily Orders Report - date"
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  const dateFormatted = `${day}-${month}-${year}`;

  doc.setProperties({ title: `Daily Orders Report - ${dateFormatted}` });
  doc.save(`Daily Orders Report - ${dateFormatted}.pdf`);
}

/**
 * ============================================================================
 * EXPORT CUSTOMER TRAFFIC & WEBSITE INTELLIGENCE TO PDF
 * ============================================================================
 */
export function exportTrafficToPdf(
  trafficSummary: TrafficDailyDoc,
  rangeLabel: string,
  ordersData: {
    ordersCount: number;
    revenue: number;
    itemsMap: Record<string, number>;
    totalItemsCount: number;
    flavourCounts?: Record<string, number>;
  }
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 18;

  // Single brand result color: vibrant blue matching Total Page Views
  const RESULT_BLUE: [number, number, number] = [59, 130, 246];

  // Header Banner
  doc.setFillColor(19, 19, 26);
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Accent Line
  doc.setFillColor(255, 209, 0); // Afro's Yellow #FFD100
  doc.rect(0, 28, pageWidth, 1.5, 'F');

  // Brand Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text("AFRO'S CHICKEN (HILLCREST)", margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 212, 216);
  doc.text('Customer Traffic & Website Intelligence Report', margin, 18);

  // Meta on Right
  doc.setFontSize(8);
  doc.setTextColor(255, 209, 0); // Afro's Yellow #FFD100
  doc.text(`Period: ${rangeLabel}`, pageWidth - margin, 12, { align: 'right' });
  doc.setTextColor(161, 161, 170);
  doc.text(`Generated: ${getNowFormatted()}`, pageWidth - margin, 18, { align: 'right' });

  y = 35;

  // Calculate Totals & Rankings
  const itemsMap: Record<string, number> = { ...(ordersData.itemsMap || {}) };

  const sortedOrdered = Object.entries(itemsMap)
    .filter(([_, qty]) => qty > 0)
    .sort((a, b) => b[1] - a[1]);

  const totalOrderedUnits =
    ordersData.totalItemsCount ||
    sortedOrdered.reduce((s, [_, q]) => s + q, 0) ||
    0;

  const sortedCraved = Object.entries(trafficSummary.popularItems || {})
    .filter(([_, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  const totalCravedViews = sortedCraved.reduce((sum, [_, c]) => sum + c, 0);

  // ── AUDIENCE & DEMAND OVERVIEW KPI HERO CARDS ──
  doc.setTextColor(24, 24, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Audience & Demand Overview', margin, y);
  y += 5;

  const cardWidth = (pageWidth - margin * 2 - 6) / 3;
  const cardHeight = 15;

  // All results recorded use the single blue color from Total Page Views
  const kpis = [
    { label: 'TOTAL PAGE VIEWS', val: String(trafficSummary.totalPageViews || 0), color: RESULT_BLUE },
    { label: 'UNIQUE DINERS', val: String(trafficSummary.uniqueVisitorIds?.length || 0), color: RESULT_BLUE },
    { label: 'ONLINE RIGHT NOW', val: '1', color: RESULT_BLUE },
    { label: 'ITEMS ORDERED', val: String(totalOrderedUnits), color: RESULT_BLUE },
    { label: 'MOST CRAVED ITEMS VIEWED', val: String(totalCravedViews), color: RESULT_BLUE },
    { label: 'RECORDED SALES', val: formatZAR(ordersData.revenue || 0), color: RESULT_BLUE },
  ];

  kpis.forEach((kpi, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const cx = margin + col * (cardWidth + 3);
    const cy = y + row * (cardHeight + 2);

    doc.setFillColor(244, 244, 245);
    doc.roundedRect(cx, cy, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(228, 228, 231);
    doc.roundedRect(cx, cy, cardWidth, cardHeight, 2, 2, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(113, 113, 122);
    doc.text(kpi.label, cx + 3, cy + 4.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
    doc.text(kpi.val, cx + cardWidth / 2, cy + 11.5, { align: 'center' });
  });

  y += cardHeight * 2 + 2 + 6;

  // ── Two columns: Traffic Channels & Customer Devices ──
  const colWidth = (pageWidth - margin * 2 - 6) / 2;

  // Left Column: Where Diners Found You
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 27);
  doc.text('Where Diners Found You (Traffic Channels)', margin, y);

  // Right Column: Customer Devices
  doc.text('Customer Devices & Platform', margin + colWidth + 6, y);
  y += 4.5;

  const sourcesTotal =
    (trafficSummary.sources?.google_gmb || 0) +
    (trafficSummary.sources?.qr || 0) +
    (trafficSummary.sources?.whatsapp || 0) +
    (trafficSummary.sources?.social || 0) +
    (trafficSummary.sources?.direct || 0) || 1;

  const sources = [
    { name: 'Google Search & Maps', count: trafficSummary.sources?.google_gmb || 0 },
    { name: 'QR Code Scans (Flyers & In-Store)', count: trafficSummary.sources?.qr || 0 },
    { name: 'WhatsApp Broadcasts & Chat', count: trafficSummary.sources?.whatsapp || 0 },
    { name: 'Social Media (Instagram/TikTok)', count: trafficSummary.sources?.social || 0 },
    { name: 'Direct Website / Bookmark', count: trafficSummary.sources?.direct || 0 },
  ];

  // Draw Sources Table
  doc.setFillColor(244, 244, 245);
  doc.roundedRect(margin, y, colWidth, 36, 2, 2, 'F');
  let sy = y + 5;
  sources.forEach((src) => {
    const pct = Math.round((src.count / sourcesTotal) * 100);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(55, 65, 81);
    doc.text(src.name, margin + 4, sy);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(RESULT_BLUE[0], RESULT_BLUE[1], RESULT_BLUE[2]);
    doc.text(`${src.count} (${pct}%)`, margin + colWidth - 4, sy, { align: 'right' });
    sy += 6.2;
  });

  // Draw Devices & App Downloads Table
  const devicesTotal =
    (trafficSummary.devices?.ios || 0) +
    (trafficSummary.devices?.android || 0) +
    (trafficSummary.devices?.desktop || 0) || 1;

  const devices = [
    { name: 'Apple iPhone (iOS)', count: trafficSummary.devices?.ios || 0, isPct: true },
    { name: 'Android Smartphones', count: trafficSummary.devices?.android || 0, isPct: true },
    { name: 'Desktop & Laptops', count: trafficSummary.devices?.desktop || 0, isPct: true },
    { name: 'App Download Button Taps', count: trafficSummary.directActions?.appDownloadClicks || 0, isPct: false },
    { name: 'Confirmed App Installs', count: trafficSummary.directActions?.appInstalls || 0, isPct: false },
  ];

  doc.setFillColor(244, 244, 245);
  doc.roundedRect(margin + colWidth + 6, y, colWidth, 36, 2, 2, 'F');
  let dy = y + 5;
  devices.forEach((dev) => {
    const pct = Math.round((dev.count / devicesTotal) * 100);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(55, 65, 81);
    doc.text(dev.name, margin + colWidth + 10, dy);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(RESULT_BLUE[0], RESULT_BLUE[1], RESULT_BLUE[2]);
    doc.text(dev.isPct ? `${dev.count} (${pct}%)` : `${dev.count}`, margin + colWidth * 2 + 2, dy, { align: 'right' });
    dy += 6.2;
  });

  y += 41;

  // ── Direct High-Intent Customer Actions ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 27);
  doc.text('High-Intent Customer Actions (1-Tap Engagements)', margin, y);
  y += 4.5;

  const actionCardWidth = (pageWidth - margin * 2 - 9) / 4;
  const actions = [
    { label: 'WHATSAPP CLICKS', val: String(trafficSummary.directActions?.whatsappChat || 0) },
    { label: 'PHONE CALLS', val: String(trafficSummary.directActions?.phoneCall || 0) },
    { label: 'MAPS / WAZE TAPS', val: String(trafficSummary.directActions?.directions || 0) },
    { label: 'COMPETITION ENTRIES', val: String(trafficSummary.directActions?.reviewDraw || 0) },
  ];

  actions.forEach((act, idx) => {
    const x = margin + idx * (actionCardWidth + 3);
    doc.setFillColor(244, 244, 245);
    doc.roundedRect(x, y, actionCardWidth, 13, 2, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(113, 113, 122);
    doc.text(act.label, x + 3, y + 4);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(RESULT_BLUE[0], RESULT_BLUE[1], RESULT_BLUE[2]);
    doc.text(act.val, x + actionCardWidth / 2, y + 9.5, { align: 'center' });
  });

  y += 18;

  // ── Two Tables: Items Ordered vs Most Craved Menu Items ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 27);
  doc.text(`Items Actually Ordered (${totalOrderedUnits} Units)`, margin, y);
  doc.text(`Most Craved Menu Items (${totalCravedViews} Views)`, margin + colWidth + 6, y);
  y += 4.5;

  // Table Headers
  doc.setFillColor(244, 244, 245);
  doc.rect(margin, y, colWidth, 5.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(113, 113, 122);
  doc.text('#', margin + 2.5, y + 3.8);
  doc.text('MEAL ITEM', margin + 8, y + 3.8);
  doc.text('QTY', margin + colWidth - 4, y + 3.8, { align: 'right' });

  const rx = margin + colWidth + 6;
  doc.setFillColor(244, 244, 245);
  doc.rect(rx, y, colWidth, 5.5, 'F');
  doc.text('#', rx + 2.5, y + 3.8);
  doc.text('CRAVED MENU ITEM', rx + 8, y + 3.8);
  doc.text('VIEWS', rx + colWidth - 4, y + 3.8, { align: 'right' });

  y += 6;

  const maxRows = Math.max(sortedOrdered.length, sortedCraved.length, 1);
  const rowsToDisplay = Math.min(maxRows, 7);

  for (let idx = 0; idx < rowsToDisplay; idx++) {
    const ord = sortedOrdered[idx];
    const crv = sortedCraved[idx];

    // Left Cell: Ordered Item
    if (ord) {
      if (idx % 2 === 0) {
        doc.setFillColor(249, 250, 251);
        doc.rect(margin, y - 0.5, colWidth, 5, 'F');
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(113, 113, 122);
      doc.text(String(idx + 1), margin + 2.5, y + 3.2);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(24, 24, 27);
      const name = ord[0].length > 25 ? ord[0].slice(0, 24) + '…' : ord[0];
      doc.text(name, margin + 8, y + 3.2);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(RESULT_BLUE[0], RESULT_BLUE[1], RESULT_BLUE[2]);
      doc.text(String(ord[1]), margin + colWidth - 4, y + 3.2, { align: 'right' });
    } else if (idx === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7);
      doc.setTextColor(161, 161, 170);
      doc.text('No food items ordered yet.', margin + 8, y + 3.2);
    }

    // Right Cell: Craved Item
    if (crv) {
      if (idx % 2 === 0) {
        doc.setFillColor(249, 250, 251);
        doc.rect(rx, y - 0.5, colWidth, 5, 'F');
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(113, 113, 122);
      doc.text(String(idx + 1), rx + 2.5, y + 3.2);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(24, 24, 27);
      const name = crv[0].length > 25 ? crv[0].slice(0, 24) + '…' : crv[0];
      doc.text(name, rx + 8, y + 3.2);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(RESULT_BLUE[0], RESULT_BLUE[1], RESULT_BLUE[2]);
      doc.text(String(crv[1]), rx + colWidth - 4, y + 3.2, { align: 'right' });
    } else if (idx === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7);
      doc.setTextColor(161, 161, 170);
      doc.text('No menu items craved yet.', rx + 8, y + 3.2);
    }

    y += 5.2;
  }

  y += 5;

  // ── Flavours Battle & Ordering Funnel Overview ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(24, 24, 27);
  doc.text('Signature Sauce Flavour Battle', margin, y);
  doc.text('Customer Ordering Funnel', margin + colWidth + 6, y);
  y += 4.5;

  // Left: Flavours Box (combines live traffic choices and actual order choices)
  doc.setFillColor(244, 244, 245);
  doc.roundedRect(margin, y, colWidth, 32, 2, 2, 'F');
  let fy = y + 4.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(113, 113, 122);
  doc.text('SAUCE FLAVOUR', margin + 4, fy);
  doc.text('CHOICES', margin + colWidth - 4, fy, { align: 'right' });
  fy += 4.5;

  const flavoursList = [
    { name: 'Lemony Basting', count: Math.max(trafficSummary.flavourPreferences?.lemony || 0, ordersData?.flavourCounts?.lemony || 0) },
    { name: 'Mild Basting', count: Math.max(trafficSummary.flavourPreferences?.mild || 0, ordersData?.flavourCounts?.mild || 0) },
    { name: 'Barbeque Basting', count: Math.max(trafficSummary.flavourPreferences?.bbq || 0, ordersData?.flavourCounts?.bbq || 0) },
    { name: 'Sweet Chilli Basting', count: Math.max(trafficSummary.flavourPreferences?.sweet_chilli || 0, ordersData?.flavourCounts?.sweet_chilli || 0) },
    { name: 'Hot Basting', count: Math.max(trafficSummary.flavourPreferences?.hot || 0, ordersData?.flavourCounts?.hot || 0) },
  ];
  flavoursList.forEach((flv) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(55, 65, 81);
    doc.text(flv.name, margin + 4, fy);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(RESULT_BLUE[0], RESULT_BLUE[1], RESULT_BLUE[2]);
    doc.text(String(flv.count), margin + colWidth - 4, fy, { align: 'right' });
    fy += 4.8;
  });

  // Right: Funnel Box (accurately captures completed orders, checkout starts, cart adds, and page views)
  doc.setFillColor(244, 244, 245);
  doc.roundedRect(rx, y, colWidth, 32, 2, 2, 'F');
  let fuy = y + 4.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(113, 113, 122);
  doc.text('ORDERING STAGE', rx + 4, fuy);
  doc.text('SESSIONS', rx + colWidth - 4, fuy, { align: 'right' });
  fuy += 5.5;

  const completedOrdersCount = Math.max(
    trafficSummary.funnel?.ordersCompleted || 0,
    ordersData?.ordersCount || 0
  );
  const checkoutCount = Math.max(
    trafficSummary.funnel?.checkoutStarts || 0,
    completedOrdersCount
  );
  const cartAddsCount = Math.max(
    trafficSummary.funnel?.cartAdds || 0,
    ordersData?.totalItemsCount || 0,
    completedOrdersCount
  );
  const menuViewsCount = Math.max(
    trafficSummary.funnel?.menuViews || 0,
    trafficSummary.totalPageViews || 0,
    cartAddsCount
  );

  const funnelSteps = [
    { name: '1. Menu Browsed', count: menuViewsCount },
    { name: '2. Items Added to Cart', count: cartAddsCount },
    { name: '3. Checkout Initiated', count: checkoutCount },
    { name: '4. Orders Completed', count: completedOrdersCount },
  ];
  funnelSteps.forEach((st) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(55, 65, 81);
    doc.text(st.name, rx + 4, fuy);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(RESULT_BLUE[0], RESULT_BLUE[1], RESULT_BLUE[2]);
    doc.text(String(st.count), rx + colWidth - 4, fuy, { align: 'right' });
    fuy += 5.5;
  });

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(228, 228, 231);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(113, 113, 122);
    doc.text("Afro's Chicken (Hillcrest) • Customer Traffic & Digital Intelligence Report", margin, pageHeight - 6);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 6, { align: 'right' });
  }

  // Download File: "Traffic Insights - date"
  const now = new Date();
  const d = new Date(now);
  if (rangeLabel.toLowerCase().includes('yesterday')) {
    d.setDate(d.getDate() - 1);
  }
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const dateFormatted = `${day}-${month}-${year}`;

  doc.setProperties({ title: `Traffic Insights - ${dateFormatted}` });
  doc.save(`Traffic Insights - ${dateFormatted}.pdf`);
}

/**
 * ============================================================================
 * EXPORT REVIEWS & MEAL COMPETITION ENTRIES TO PDF
 * ============================================================================
 */
export function exportReviewEntriesToPdf(entries: ReviewDrawEntry[]) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 18;

  // Header Banner
  doc.setFillColor(19, 19, 26);
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Accent Line
  doc.setFillColor(255, 209, 0); // Afro's Yellow #FFD100
  doc.rect(0, 28, pageWidth, 1.5, 'F');

  // Brand Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text("AFRO'S CHICKEN (HILLCREST)", margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 212, 216);
  doc.text('Weekly Google Review Meal Contest Entries', margin, 18);

  // Meta on Right
  doc.setFontSize(8);
  doc.setTextColor(255, 209, 0); // Afro's Yellow #FFD100
  doc.text(`Total Entries: ${entries.length}`, pageWidth - margin, 12, { align: 'right' });
  doc.setTextColor(161, 161, 170);
  doc.text(`Generated: ${getNowFormatted()}`, pageWidth - margin, 18, { align: 'right' });

  y = 36;

  // Header
  doc.setFillColor(228, 228, 231);
  doc.rect(margin, y, pageWidth - margin * 2, 6.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(39, 39, 42);
  doc.text('NAME', margin + 3, y + 4.5);
  doc.text('WHATSAPP PHONE', margin + 45, y + 4.5);
  doc.text('FAVOURITE MEAL', margin + 85, y + 4.5);
  doc.text('STATUS', margin + 140, y + 4.5);
  doc.text('DATE', pageWidth - margin - 3, y + 4.5, { align: 'right' });
  y += 7.5;

  entries.forEach((entry, idx) => {
    if (y > pageHeight - 20) {
      doc.addPage();
      y = 16;
      doc.setFillColor(228, 228, 231);
      doc.rect(margin, y, pageWidth - margin * 2, 6.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(39, 39, 42);
      doc.text('NAME', margin + 3, y + 4.5);
      doc.text('WHATSAPP PHONE', margin + 45, y + 4.5);
      doc.text('FAVOURITE MEAL', margin + 85, y + 4.5);
      doc.text('STATUS', margin + 140, y + 4.5);
      doc.text('DATE', pageWidth - margin - 3, y + 4.5, { align: 'right' });
      y += 7.5;
    }

    if (idx % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(margin, y - 1, pageWidth - margin * 2, 7, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(24, 24, 27);
    const entryName = entry.fullName || (entry as any).customerName || '-';
    doc.text(entryName.slice(0, 22), margin + 3, y + 3.5);

    doc.setFont('helvetica', 'normal');
    doc.text(entry.phone || '-', margin + 45, y + 3.5);
    const entryDetail = (entry as any).favoriteMeal || entry.receiptNumber || entry.comments || '-';
    doc.text(entryDetail.slice(0, 26), margin + 85, y + 3.5);

    const isWinner = entry.status === 'winner';
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(isWinner ? 245 : 113, isWinner ? 158 : 113, isWinner ? 11 : 122);
    doc.text(isWinner ? 'WINNER' : 'PENDING', margin + 140, y + 3.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(113, 113, 122);
    const dateStr = entry.createdAt ? new Date(entry.createdAt).toLocaleDateString('en-ZA') : '-';
    doc.text(dateStr, pageWidth - margin - 3, y + 3.5, { align: 'right' });

    y += 7;
  });

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(228, 228, 231);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(113, 113, 122);
    doc.text("Afro's Chicken (Hillcrest) • Weekly Google Review Draw Register", margin, pageHeight - 6);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 6, { align: 'right' });
  }

  doc.save('afros-chicken-review-entries.pdf');
}

export interface DriverPayrollTripRow {
  orderId: string;
  createdAt: string;
  dateStr: string;
  customerName: string;
  suburb: string;
  driverId: string;
  driverName: string;
  paymentMethod: string;
  isCod: boolean;
  status: string;
  subtotal: number;
  deliveryFee: number;
  storeDeliveryShare: number;
  commission: number;
  tip: number;
  grandTotal: number;
  driverTotal: number;
  codCollected: number;
  shopShareTotal: number;
}

export interface DriverPayrollSummaryRow {
  driverId: string;
  driverName: string;
  driver?: DriverProfile;
  runsCount: number;
  onlineRunsCount: number;
  codRunsCount: number;
  foodSubtotalTotal: number;
  deliveryFeesTotal: number;
  storeDeliveryShareTotal: number;
  baseCommissionTotal: number;
  tipsTotal: number;
  totalPayoutDue: number;
  onlineOrderValueTotal: number;
  codOrderValueTotal: number;
  codShopShareTotal: number;
  netIfDriverHoldsCod: number; // positive = Afro's owes driver; negative = driver owes shop
  trips: DriverPayrollTripRow[];
}

/**
 * ============================================================================
 * EXPORT FULL PER-DRIVER RECONCILIATION & PAYROLL TO CSV
 * ============================================================================
 */
export function exportDriverPayrollToCsv(
  summaryRows: DriverPayrollSummaryRow[],
  trips: DriverPayrollTripRow[],
  periodLabel: string
): void {
  const escapeCsv = (val: string | number | undefined | null) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines: string[] = [];
  lines.push(`"AFRO'S CHICKEN (HILLCREST) - FULL DRIVER RECONCILIATION & PAYROLL REPORT"`);
  lines.push(`"Period","${periodLabel.replace(/"/g, '""')}"`);
  lines.push(`"Generated","${getNowFormatted()}"`);
  lines.push('');
  lines.push('ALL-DRIVERS RECONCILIATION SUMMARY');
  lines.push(
    [
      'Driver ID',
      'Driver Name',
      'Total Runs',
      'Online Runs',
      'COD Runs',
      'Food Subtotal (ZAR)',
      'Customer Delivery Fees (ZAR)',
      'Shop Delivery Share (ZAR)',
      'Driver Commission (ZAR)',
      'Driver Tips 100% (ZAR)',
      'Gross Driver Earnings (ZAR)',
      'Total COD Collected (ZAR)',
      'If COD Settled at Shop -> Pay Driver (ZAR)',
      'If Driver Holds COD -> Net Balance (+Pay Driver / -Driver Owes Shop)',
      'Bank Name',
      'Account Holder',
      'Account Number',
      'Branch Code',
    ]
      .map(escapeCsv)
      .join(',')
  );

  for (const row of summaryRows) {
    lines.push(
      [
        row.driverId,
        row.driverName,
        row.runsCount,
        row.onlineRunsCount,
        row.codRunsCount,
        row.foodSubtotalTotal.toFixed(2),
        row.deliveryFeesTotal.toFixed(2),
        row.storeDeliveryShareTotal.toFixed(2),
        row.baseCommissionTotal.toFixed(2),
        row.tipsTotal.toFixed(2),
        row.totalPayoutDue.toFixed(2),
        row.codOrderValueTotal.toFixed(2),
        row.totalPayoutDue.toFixed(2),
        row.netIfDriverHoldsCod.toFixed(2),
        row.driver?.bankName || 'On File',
        row.driver?.accountHolder || row.driverName,
        row.driver?.accountNumber || 'On File',
        row.driver?.branchCode || '',
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  // Individual Per-Driver Itemized Reconciliation Blocks
  for (const row of summaryRows) {
    if (row.runsCount === 0) continue;
    lines.push('');
    lines.push(`"=== FULL RECONCILIATION: ${row.driverName.toUpperCase()} (${row.driverId}) ==="`);
    lines.push(
      [
        'Order ID',
        'Date & Time',
        'Customer',
        'Suburb',
        'Payment Method',
        'Food Subtotal (ZAR)',
        'Delivery Fee (ZAR)',
        'Shop Fee Share (ZAR)',
        'Driver Rate (ZAR)',
        'Driver Tip (ZAR)',
        'Order Total (ZAR)',
        'Driver Earned (ZAR)',
        'COD Collected (ZAR)',
        'Shop Share (ZAR)',
      ]
        .map(escapeCsv)
        .join(',')
    );

    for (const t of row.trips) {
      lines.push(
        [
          `#${t.orderId}`,
          t.createdAt,
          t.customerName,
          t.suburb,
          t.paymentMethod.toUpperCase(),
          t.subtotal.toFixed(2),
          t.deliveryFee.toFixed(2),
          t.storeDeliveryShare.toFixed(2),
          t.commission.toFixed(2),
          t.tip.toFixed(2),
          t.grandTotal.toFixed(2),
          t.driverTotal.toFixed(2),
          t.codCollected.toFixed(2),
          t.shopShareTotal.toFixed(2),
        ]
          .map(escapeCsv)
          .join(',')
      );
    }

    lines.push(
      [
        'SUBTOTAL',
        `${row.runsCount} runs`,
        '',
        '',
        `${row.onlineRunsCount} Online / ${row.codRunsCount} COD`,
        row.foodSubtotalTotal.toFixed(2),
        row.deliveryFeesTotal.toFixed(2),
        row.storeDeliveryShareTotal.toFixed(2),
        row.baseCommissionTotal.toFixed(2),
        row.tipsTotal.toFixed(2),
        (row.onlineOrderValueTotal + row.codOrderValueTotal).toFixed(2),
        row.totalPayoutDue.toFixed(2),
        row.codOrderValueTotal.toFixed(2),
        (row.foodSubtotalTotal + row.storeDeliveryShareTotal).toFixed(2),
      ]
        .map(escapeCsv)
        .join(',')
    );
    lines.push(`"Reconciliation Note (If COD already handed into shop)","Pay Driver via EFT","R${row.totalPayoutDue.toFixed(2)}"`);
    if (row.codOrderValueTotal > 0) {
      lines.push(
        row.netIfDriverHoldsCod >= 0
          ? `"Reconciliation Note (If Driver still holds R${row.codOrderValueTotal.toFixed(2)} COD cash)","Pay Driver Net Balance","R${row.netIfDriverHoldsCod.toFixed(2)}"`
          : `"Reconciliation Note (If Driver still holds R${row.codOrderValueTotal.toFixed(2)} COD cash)","Driver Owes Afro's Shop","R${Math.abs(row.netIfDriverHoldsCod).toFixed(2)}"`
      );
    }
  }

  // Keep `trips` referenced for compatibility when exporting a filtered subset
  if (trips.length > 0 && summaryRows.every((r) => r.runsCount === 0)) {
    lines.push('');
    lines.push('ITEMIZED DELIVERIES');
    for (const t of trips) {
      lines.push([`#${t.orderId}`, t.createdAt, t.driverName, t.driverTotal.toFixed(2)].map(escapeCsv).join(','));
    }
  }

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeSlug = periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  link.href = url;
  link.setAttribute('download', `afros-driver-reconciliation-${safeSlug || 'report'}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * ============================================================================
 * EXPORT FULL PER-DRIVER RECONCILIATION & WEEKLY PAYOUT REPORT TO BRANDED PDF
 * ============================================================================
 */
export function exportDriverPayrollToPdf(
  summaryRows: DriverPayrollSummaryRow[],
  _trips: DriverPayrollTripRow[],
  periodLabel: string,
  singleDriverName?: string
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;

  const drawPageHeader = (subtitle: string) => {
    doc.setFillColor(19, 19, 26);
    doc.rect(0, 0, pageWidth, 26, 'F');
    doc.setFillColor(255, 209, 0);
    doc.rect(0, 26, pageWidth, 1.5, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text("AFRO'S CHICKEN (HILLCREST)", margin, 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(212, 212, 216);
    doc.text(subtitle, margin, 17);

    doc.setFontSize(7.5);
    doc.setTextColor(255, 209, 0);
    doc.text(`Period: ${periodLabel}`, pageWidth - margin, 11, { align: 'right' });
    doc.setTextColor(161, 161, 170);
    doc.text(`Generated: ${getNowFormatted()}`, pageWidth - margin, 17, { align: 'right' });
  };

  drawPageHeader(
    singleDriverName
      ? `Full Driver Reconciliation Statement — ${singleDriverName}`
      : 'Full Weekly Driver Reconciliation & Payout Report'
  );

  let y = 35;

  const grandRuns = summaryRows.reduce((s, r) => s + r.runsCount, 0);
  const grandFees = summaryRows.reduce((s, r) => s + r.deliveryFeesTotal, 0);
  const grandComm = summaryRows.reduce((s, r) => s + r.baseCommissionTotal, 0);
  const grandTips = summaryRows.reduce((s, r) => s + r.tipsTotal, 0);
  const grandTotal = summaryRows.reduce((s, r) => s + r.totalPayoutDue, 0);
  const grandCod = summaryRows.reduce((s, r) => s + r.codOrderValueTotal, 0);
  const grandStoreDeliveryShare = summaryRows.reduce((s, r) => s + r.storeDeliveryShareTotal, 0);

  // Executive Summary KPI Row (shown on multi-driver master report)
  if (!singleDriverName) {
    doc.setTextColor(24, 24, 27);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('Fleet Reconciliation Overview', margin, y);
    y += 4.5;

    const cardWidth = (pageWidth - margin * 2 - 9) / 4;
    const cardHeight = 17;
    const kpis = [
      { label: 'TOTAL DELIVERIES', val: String(grandRuns), accent: [24, 24, 27] as [number, number, number] },
      { label: 'DRIVER COMMISSIONS', val: formatZAR(grandComm), accent: [217, 119, 6] as [number, number, number] },
      { label: 'DRIVER TIPS (100%)', val: formatZAR(grandTips), accent: [16, 185, 129] as [number, number, number] },
      { label: 'GROSS DRIVER PAYOUT', val: formatZAR(grandTotal), accent: [22, 163, 74] as [number, number, number] },
    ];

    kpis.forEach((k, idx) => {
      const x = margin + idx * (cardWidth + 3);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(228, 228, 231);
      doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(113, 113, 122);
      doc.text(k.label, x + 2.5, y + 5.5);
      doc.setFontSize(10.5);
      doc.setTextColor(k.accent[0], k.accent[1], k.accent[2]);
      doc.text(k.val, x + 2.5, y + 13);
    });

    y += cardHeight + 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(82, 82, 91);
    doc.text(
      `Customer Delivery Fees: ${formatZAR(grandFees)}  |  Afro's Delivery Share: ${formatZAR(grandStoreDeliveryShare)}  |  Total COD Collected: ${formatZAR(grandCod)}`,
      margin,
      y + 2
    );
    y += 8;

    // Fleet Summary Table
    doc.setFillColor(24, 24, 27);
    doc.rect(margin, y, pageWidth - margin * 2, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text('DRIVER', margin + 2.5, y + 4.5);
    doc.text('RUNS', margin + 52, y + 4.5);
    doc.text('RATE', margin + 68, y + 4.5);
    doc.text('TIPS', margin + 88, y + 4.5);
    doc.text('GROSS EARNED', margin + 108, y + 4.5);
    doc.text('COD COLLECTED', margin + 136, y + 4.5);
    doc.text('NET IF COD HELD', pageWidth - margin - 2, y + 4.5, { align: 'right' });
    y += 7.5;

    summaryRows.forEach((row, idx) => {
      if (idx % 2 === 0) {
        doc.setFillColor(249, 250, 251);
        doc.rect(margin, y - 1, pageWidth - margin * 2, 7, 'F');
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(24, 24, 27);
      doc.text(`${row.driverName.slice(0, 24)} (${row.driverId})`, margin + 2.5, y + 3.8);
      doc.text(String(row.runsCount), margin + 54, y + 3.8);
      doc.text(formatZAR(row.baseCommissionTotal), margin + 68, y + 3.8);
      doc.setTextColor(16, 185, 129);
      doc.text(formatZAR(row.tipsTotal), margin + 88, y + 3.8);
      doc.setTextColor(22, 163, 74);
      doc.text(formatZAR(row.totalPayoutDue), margin + 108, y + 3.8);
      doc.setTextColor(row.codOrderValueTotal > 0 ? 180 : 113, row.codOrderValueTotal > 0 ? 83 : 113, row.codOrderValueTotal > 0 ? 9 : 122);
      doc.text(formatZAR(row.codOrderValueTotal), margin + 136, y + 3.8);

      const netLabel =
        row.netIfDriverHoldsCod >= 0
          ? `Pay ${formatZAR(row.netIfDriverHoldsCod)}`
          : `Owes ${formatZAR(Math.abs(row.netIfDriverHoldsCod))}`;
      doc.setTextColor(row.netIfDriverHoldsCod >= 0 ? 22 : 220, row.netIfDriverHoldsCod >= 0 ? 163 : 38, row.netIfDriverHoldsCod >= 0 ? 74 : 38);
      doc.text(netLabel, pageWidth - margin - 2, y + 3.8, { align: 'right' });
      y += 7;
    });

    y += 6;
  }

  // Dedicated Full Individual Reconciliation Statement for EACH driver
  const driversToDetail = summaryRows.filter((r) => r.runsCount > 0 || Boolean(singleDriverName));

  driversToDetail.forEach((row, driverIdx) => {
    // Put each driver on a clean new page if needed (or after the master overview)
    if ((!singleDriverName && y > pageHeight - 105) || (driverIdx > 0 && y > pageHeight - 95)) {
      doc.addPage();
      drawPageHeader(`Full Driver Reconciliation Statement — ${row.driverName}`);
      y = 35;
    }

    // Driver Section Banner
    doc.setFillColor(24, 24, 27);
    doc.roundedRect(margin, y, pageWidth - margin * 2, 14, 2, 2, 'F');
    doc.setFillColor(255, 209, 0);
    doc.rect(margin, y, 2.5, 14, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text(`${row.driverName} (${row.driverId})`, margin + 5.5, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(212, 212, 216);
    const bankMeta = row.driver
      ? `${row.driver.bankName || 'Bank On File'} • Holder: ${row.driver.accountHolder || row.driver.name} • Acc: ${row.driver.accountNumber || 'On File'} ${row.driver.branchCode ? `(${row.driver.branchCode})` : ''}`
      : 'Banking details on file';
    doc.text(bankMeta.slice(0, 95), margin + 5.5, y + 11);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 209, 0);
    doc.text(`${row.runsCount} Completed ${row.runsCount === 1 ? 'Run' : 'Runs'}`, pageWidth - margin - 3, y + 6, { align: 'right' });
    doc.setFontSize(7.5);
    doc.setTextColor(134, 239, 172);
    doc.text(`${row.onlineRunsCount} Paid Online • ${row.codRunsCount} COD`, pageWidth - margin - 3, y + 11, { align: 'right' });

    y += 17;

    // Driver's Itemized Trips Table Header
    const drawDriverTripHeader = () => {
      doc.setFillColor(244, 244, 245);
      doc.rect(margin, y, pageWidth - margin * 2, 6.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(63, 63, 70);
      doc.text('ORDER & DATE', margin + 2, y + 4.3);
      doc.text('CUSTOMER & SUBURB', margin + 36, y + 4.3);
      doc.text('PAY', margin + 78, y + 4.3);
      doc.text('FOOD', margin + 96, y + 4.3);
      doc.text('DEL FEE', margin + 112, y + 4.3);
      doc.text('RATE', margin + 128, y + 4.3);
      doc.text('TIP', margin + 142, y + 4.3);
      doc.text('COD HELD', margin + 157, y + 4.3);
      doc.text('EARNED', pageWidth - margin - 2, y + 4.3, { align: 'right' });
      y += 7;
    };

    drawDriverTripHeader();

    if (row.trips.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(113, 113, 122);
      doc.text('No completed deliveries for this driver during the selected period.', margin + 3, y + 4);
      y += 9;
    } else {
      row.trips.forEach((t, tIdx) => {
        if (y > pageHeight - 36) {
          doc.addPage();
          drawPageHeader(`Full Driver Reconciliation Statement — ${row.driverName} (cont.)`);
          y = 35;
          drawDriverTripHeader();
        }
        if (tIdx % 2 === 0) {
          doc.setFillColor(250, 250, 250);
          doc.rect(margin, y - 0.8, pageWidth - margin * 2, 7.2, 'F');
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(24, 24, 27);
        doc.text(`#${t.orderId}`, margin + 2, y + 2.5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.8);
        doc.setTextColor(113, 113, 122);
        doc.text(t.createdAt.slice(0, 16), margin + 2, y + 5.5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.6);
        doc.setTextColor(24, 24, 27);
        doc.text(t.customerName.slice(0, 18), margin + 36, y + 2.5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.8);
        doc.setTextColor(113, 113, 122);
        doc.text(t.suburb.slice(0, 20), margin + 36, y + 5.5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.2);
        doc.setTextColor(t.isCod ? 220 : 16, t.isCod ? 38 : 185, t.isCod ? 38 : 129);
        doc.text(t.paymentMethod.toUpperCase().slice(0, 8), margin + 78, y + 4);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(63, 63, 70);
        doc.text(formatZAR(t.subtotal), margin + 96, y + 4);
        doc.text(formatZAR(t.deliveryFee), margin + 112, y + 4);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(24, 24, 27);
        doc.text(formatZAR(t.commission), margin + 128, y + 4);
        doc.setTextColor(16, 185, 129);
        doc.text(formatZAR(t.tip), margin + 142, y + 4);

        doc.setTextColor(t.codCollected > 0 ? 220 : 161, t.codCollected > 0 ? 38 : 161, t.codCollected > 0 ? 38 : 170);
        doc.text(t.codCollected > 0 ? formatZAR(t.codCollected) : 'R0.00', margin + 157, y + 4);

        doc.setTextColor(22, 163, 74);
        doc.text(formatZAR(t.driverTotal), pageWidth - margin - 2, y + 4, { align: 'right' });

        y += 7.2;
      });
    }

    // Reconciliation Settlement Box for this Driver
    if (y > pageHeight - 48) {
      doc.addPage();
      drawPageHeader(`Full Driver Reconciliation Statement — ${row.driverName} (Settlement)`);
      y = 35;
    }

    y += 2;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    const boxHeight = row.codOrderValueTotal > 0 ? 31 : 22;
    doc.roundedRect(margin, y, pageWidth - margin * 2, boxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(24, 24, 27);
    doc.text(`RECONCILIATION SUMMARY — ${row.driverName.toUpperCase()}`, margin + 3, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(63, 63, 70);
    doc.text(`Base Commissions (${row.runsCount} runs): ${formatZAR(row.baseCommissionTotal)}   +   Tips (100%): ${formatZAR(row.tipsTotal)}`, margin + 3, y + 11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(22, 163, 74);
    doc.text(`GROSS DRIVER EARNINGS: ${formatZAR(row.totalPayoutDue)}`, pageWidth - margin - 3, y + 11, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(63, 63, 70);
    doc.text(
      `Option A — If all COD cash/speedpoint was handed into shop till: EFT PAYOUT TO DRIVER = ${formatZAR(row.totalPayoutDue)}`,
      margin + 3,
      y + 17
    );

    if (row.codOrderValueTotal > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(row.netIfDriverHoldsCod >= 0 ? 22 : 220, row.netIfDriverHoldsCod >= 0 ? 163 : 38, row.netIfDriverHoldsCod >= 0 ? 74 : 38);
      const optB =
        row.netIfDriverHoldsCod >= 0
          ? `Option B — If driver retains ${formatZAR(row.codOrderValueTotal)} COD cash: AFRO'S PAYS DRIVER NET = ${formatZAR(row.netIfDriverHoldsCod)}`
          : `Option B — If driver retains ${formatZAR(row.codOrderValueTotal)} COD cash: DRIVER OWES AFRO'S SHOP = ${formatZAR(Math.abs(row.netIfDriverHoldsCod))}`;
      doc.text(optB, margin + 3, y + 23.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(113, 113, 122);
      doc.text(
        `(Shop Food Subtotal: ${formatZAR(row.foodSubtotalTotal)} + Shop Delivery Share: ${formatZAR(row.storeDeliveryShareTotal)} = ${formatZAR(row.foodSubtotalTotal + row.storeDeliveryShareTotal)} total store value)`,
        margin + 3,
        y + 28.5
      );
    }

    y += boxHeight + 6;

    // Sign-off line on single-driver statement
    if (singleDriverName && y < pageHeight - 24) {
      doc.setDrawColor(161, 161, 170);
      doc.line(margin, y + 10, margin + 70, y + 10);
      doc.line(pageWidth - margin - 70, y + 10, pageWidth - margin, y + 10);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(113, 113, 122);
      doc.text(`Driver Signature (${row.driverName})`, margin, y + 14.5);
      doc.text("Manager / Afro's Hillcrest Approval & Date", pageWidth - margin - 70, y + 14.5);
      y += 18;
    }
  });

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(228, 228, 231);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(113, 113, 122);
    doc.text("Afro's Chicken (Hillcrest) • Official Full Driver Reconciliation & Payroll Statement", margin, pageHeight - 6);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 6, { align: 'right' });
  }

  const safeSlug = (singleDriverName || periodLabel)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`afros-driver-reconciliation-${safeSlug || 'report'}.pdf`);
}
