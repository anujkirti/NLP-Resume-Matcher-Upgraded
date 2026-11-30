// Turn an uploaded PDF, DOCX or text file into plain text. Libraries load only when needed.
// Throws an Error with a message that is safe to show to the user.
import { createOcr, MAX_OCR_PAGES } from './ocr.js';

const MAX_BYTES = 10 * 1024 * 1024;
export const ACCEPT = '.pdf,.docx,.txt,.md';
const BULLET_START = /^[•\-*·▪◦●○■□➢►▸»✓✔\uf0b7\uf0a7]\s*/;

/** @param onProgress called with a short status message while a slow step (OCR) runs. */
export async function readFile(file, onProgress = () => {}) {
  const ext = file.name.toLowerCase().split('.').pop();
  if (ext === 'doc') throw new Error('Old .doc files are not supported. Save it as .docx or PDF.');
  if (!['pdf', 'docx', 'txt', 'md'].includes(ext)) throw new Error('Unsupported file type. Use PDF, DOCX or TXT.');
  if (file.size > MAX_BYTES) throw new Error('File is larger than 10 MB.');

  let text;
  try {
    text = ext === 'pdf' ? await readPdf(file, onProgress) : ext === 'docx' ? await readDocx(file) : await file.text();
  } catch (err) {
    console.error(err);
    if (err instanceof OcrError) throw err;
    if (err?.name === 'PasswordException') throw new Error('This PDF is password protected.');
    throw new Error('The file could not be read. It may be damaged.');
  }
  if (text.includes('\u0000')) throw new Error('This is not a plain-text file.');
  text = tidy(text);
  if (!text) throw new Error(ext === 'pdf' ? 'No readable text found, even with text recognition (OCR).' : 'The file is empty.');
  return text;
}

/** Normalise spaces and collapse runs of blank lines. */
export const tidy = text => text
  .replace(/\r\n?/g, '\n')
  .replace(/\u00a0/g, ' ')
  .replace(/[ \t]+$/gm, '')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

/** A bullet that wraps in a PDF continues on a line starting in lower case: join the two. */
export function joinWrappedBullets(lines) {
  const out = [];
  let inBullet = false;
  for (const line of lines) {
    if (inBullet && /^[a-z(]/.test(line)) out[out.length - 1] += ` ${line}`;
    else { out.push(line); inBullet = BULLET_START.test(line); }
  }
  return out;
}

class OcrError extends Error {}
// A page with fewer visible characters than this is treated as a picture of text.
const MIN_PAGE_CHARS = 25;
export const needsOcr = lines => lines.join('').replace(/\s/g, '').length < MIN_PAGE_CHARS;

/** OCR often reads a bullet dot as "e", "¢", "«" or "o"; turn those back into bullets. */
export const fixOcrBullets = line => line.replace(/^\s*(?:[e¢°«»©®*+]|o(?=\s+[A-Z]))\s+(?=\S)/, '• ');

async function readPdf(file, onProgress) {
  const pdfjs = await import('pdfjs-dist');
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const { items } = await (await pdf.getPage(p)).getTextContent();
    pages.push(textLines(items));
  }

  const blank = pages.map((lines, i) => (needsOcr(lines) ? i : -1)).filter(i => i >= 0);
  if (blank.length) await ocrPages(pdf, pages, blank, onProgress);

  const lines = pages.flat();
  return joinWrappedBullets(lines.map(l => l.replace(/\s+/g, ' ').trim()).filter((l, i, a) => l || a[i - 1])).join('\n');
}

/** Rebuild lines from pdf.js text items: a change in y position starts a new line. */
function textLines(items) {
  const lines = [];
  let y = null, line = '';
  for (const item of items) {
    const iy = Math.round(item.transform[5]);
    if (y !== null && Math.abs(iy - y) > 2) { lines.push(line); line = ''; }
    line += (line && !line.endsWith(' ') && !item.str.startsWith(' ') ? ' ' : '') + item.str;
    y = iy;
    if (item.hasEOL) { lines.push(line); line = ''; y = null; }
  }
  if (line) lines.push(line);
  return lines;
}

/** Replace the text of picture-only pages with what OCR reads from them. */
async function ocrPages(pdf, pages, blank, onProgress) {
  const todo = blank.slice(0, MAX_OCR_PAGES);
  const hasText = blank.length < pages.length;
  let ocr;
  try {
    onProgress('Starting text recognition…');
    ocr = await createOcr();
    for (const [k, i] of todo.entries()) {
      onProgress(`Reading text from image, page ${k + 1} of ${todo.length}…`);
      const read = (await ocr.read(await pdf.getPage(i + 1))).split('\n').map(fixOcrBullets);
      if (!needsOcr(read)) pages[i] = read;
    }
  } catch (err) {
    console.error(err);
    // Keep the text we already have; only fail if OCR was the sole way to read the file.
    if (!hasText) throw new OcrError('This PDF is an image and text recognition could not run. Reload the page and try again.');
  } finally {
    await ocr?.close();
  }
}

// mammoth's raw-text mode drops list bullets (which mark job requirements), so read its HTML instead.
async function readDocx(file) {
  const { default: mammoth } = await import('mammoth/mammoth.browser.js');
  const { value } = await mammoth.convertToHtml(
    { arrayBuffer: await file.arrayBuffer() },
    { convertImage: mammoth.images.imgElement(async () => ({ src: '' })) },
  );
  // DOMParser builds an inert document: nothing in it runs or loads.
  const doc = new DOMParser().parseFromString(value, 'text/html');
  doc.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
  return [...doc.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6')]
    .filter(el => !(el.tagName === 'P' && el.closest('li')))
    .map(el => {
      const own = el.cloneNode(true);
      own.querySelectorAll('ul, ol').forEach(n => n.remove());
      const text = own.textContent.trim();
      return text && el.tagName === 'LI' ? `• ${text}` : text;
    })
    .filter(Boolean)
    .join('\n');
}
