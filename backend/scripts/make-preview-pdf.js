const fs = require('fs');

function pdfEscape(s) {
  return s.split('\\').join('\\\\').split('(').join('\\(').split(')').join('\\)');
}

function buildPdf(text) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).length > 90) { lines.push(cur); cur = w; }
    else { cur = cur ? cur + ' ' + w : w; }
  }
  if (cur) lines.push(cur);

  let streamOps = 'BT /F1 11 Tf 40 700 Td 14 TL\n';
  for (const line of lines) streamOps += '(' + pdfEscape(line) + ') Tj T*\n';
  streamOps += 'ET';

  const objs = [];
  objs[1] = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
  objs[2] = '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
  objs[3] = '3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>\nendobj\n';
  objs[4] = '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
  objs[5] = '5 0 obj\n<< /Length ' + Buffer.byteLength(streamOps, 'latin1') + ' >>\nstream\n' + streamOps + '\nendstream\nendobj\n';

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 1; i <= 5; i++) { offsets.push(Buffer.byteLength(pdf, 'latin1')); pdf += objs[i]; }
  const xrefStart = Buffer.byteLength(pdf, 'latin1');
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefStart + '\n%%EOF';
  return Buffer.from(pdf, 'latin1');
}

const outPath = process.argv[2];
const text = process.argv[3];
fs.writeFileSync(outPath, buildPdf(text));
console.log('written', outPath);
