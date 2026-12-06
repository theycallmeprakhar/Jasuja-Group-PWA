// Client-side utilities for generating valid previewable/downloadable PDFs
// and crisp sample payment receipt images for demonstration workflows.

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a valid, standards-compliant single-page PDF Data URL representing
 * a Jasuja Group Rent Agreement so seeded agreements can be previewed and downloaded.
 */
export function buildSampleAgreementPdfDataUrl(params: {
  agreementId: string;
  propertyName: string;
  unitLabel: string;
  occupantName: string;
  monthlyRent: number;
  securityDeposit: number;
  startDate: string;
  endDate: string;
}): string {
  const lines = [
    'JASUJA GROUP - REGISTERED LEAVE & LICENSE / RENT AGREEMENT',
    `Agreement Reference: ${params.agreementId}`,
    `Owner / Landlord: Vijay Jasuja (Jasuja Group, Pune)`,
    `Property: ${params.propertyName} - ${params.unitLabel}`,
    `Tenant / Lessee: ${params.occupantName}`,
    `Lease Period: ${params.startDate} to ${params.endDate}`,
    `Monthly Rent: INR ${params.monthlyRent.toLocaleString('en-IN')}`,
    `Refundable Security Deposit: INR ${params.securityDeposit.toLocaleString('en-IN')}`,
    'Terms: Electricity & municipal charges payable against Manager-issued bills.',
    'Payment verification via UTR / Transaction Receipt approved by Property Manager.',
  ];

  const streamOps = [
    'BT',
    '/F1 13 Tf',
    '48 770 Td',
    `(${escapePdfText(lines[0])}) Tj`,
    '/F1 10 Tf',
    ...lines.slice(1).map((line, i) => `0 ${i === 0 ? -28 : -20} Td (${escapePdfText(line)}) Tj`),
    'ET',
  ].join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamOps.length} >>\nstream\n${streamOps}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return `data:application/pdf;base64,${btoa(pdf)}`;
}

/**
 * Generates a realistic vector UPI/NEFT payment confirmation slip data URL
 * for pre-seeded payment verification proofs.
 */
export function buildSampleReceiptImageUrl(params: {
  payerName: string;
  amount: number;
  mode: string;
  transactionId: string;
  date: string;
  billLabel: string;
}): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="340" viewBox="0 0 520 340">
    <rect width="520" height="340" rx="16" fill="#F8FAFC"/>
    <rect x="16" y="16" width="488" height="308" rx="12" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
    <rect x="16" y="16" width="488" height="62" rx="12" fill="#062B20"/>
    <text x="38" y="46" fill="#ECFDF5" font-family="sans-serif" font-size="16" font-weight="700">PAYMENT TRANSFER RECEIPT</text>
    <text x="38" y="65" fill="#A7F3D0" font-family="sans-serif" font-size="11">${esc(params.mode)} · Jasuja Group Accounts</text>
    <text x="480" y="52" text-anchor="end" fill="#34D399" font-family="sans-serif" font-size="13" font-weight="700">PAID</text>
    <text x="38" y="114" fill="#64748B" font-family="sans-serif" font-size="11">AMOUNT TRANSFERRED</text>
    <text x="38" y="144" fill="#0F172A" font-family="monospace" font-size="26" font-weight="700">INR ${esc(params.amount.toLocaleString('en-IN'))}</text>
    <line x1="38" y1="164" x2="482" y2="164" stroke="#E2E8F0" stroke-width="1"/>
    <text x="38" y="192" fill="#64748B" font-family="sans-serif" font-size="11">Payer</text>
    <text x="482" y="192" text-anchor="end" fill="#0F172A" font-family="sans-serif" font-size="12" font-weight="600">${esc(params.payerName)}</text>
    <text x="38" y="220" fill="#64748B" font-family="sans-serif" font-size="11">Bill / Purpose</text>
    <text x="482" y="220" text-anchor="end" fill="#0F172A" font-family="sans-serif" font-size="12" font-weight="600">${esc(params.billLabel)}</text>
    <text x="38" y="248" fill="#64748B" font-family="sans-serif" font-size="11">Transaction / UTR ID</text>
    <text x="482" y="248" text-anchor="end" fill="#047857" font-family="monospace" font-size="12" font-weight="700">${esc(params.transactionId)}</text>
    <text x="38" y="276" fill="#64748B" font-family="sans-serif" font-size="11">Payment Date</text>
    <text x="482" y="276" text-anchor="end" fill="#0F172A" font-family="monospace" font-size="12">${esc(params.date)}</text>
    <text x="38" y="306" fill="#94A3B8" font-family="sans-serif" font-size="10">Uploaded by occupant for Property Manager verification · No payment gateway</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Reads an uploaded browser File object into a base64 Data URL for client-side preview.
 */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}
