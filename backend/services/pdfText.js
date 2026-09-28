const { PDFParse } = require('pdf-parse');

// Best-effort text extraction — a failed/garbled PDF should never block an upload.
// Note: pdf-parse v2 uses a class-based API (new PDFParse({data}).getText()),
// not the old v1 pdfParse(buffer) function signature.
async function extractText(buffer) {
  let parser;
  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    return result.text || '';
  } catch (err) {
    console.error('PDF text extraction failed:', err.message);
    return '';
  } finally {
    if (parser) await parser.destroy();
  }
}

module.exports = { extractText };
