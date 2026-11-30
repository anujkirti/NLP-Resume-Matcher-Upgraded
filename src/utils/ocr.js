// Optical character recognition for PDF pages that have no text layer (scans, image exports,
// text converted to shapes). Tesseract runs in the browser; the engine and English data are
// served by this app, so the resume is never uploaded anywhere.
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import simdCore from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';
import plainCore from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';

export const MAX_OCR_PAGES = 6;
const DPI_SCALE = 300 / 72; // Tesseract is most accurate around 300 dpi
const MAX_SIDE = 3500; // keeps canvases within browser limits (notably Safari)

// A tiny module that only validates on browsers with WebAssembly SIMD.
const hasSimd = () => WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3,
  2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));

const absolute = path => new URL(path, document.baseURI).href;

export async function createOcr() {
  const { createWorker } = await import('tesseract.js');
  let fail;
  const failed = new Promise((_, reject) => { fail = reject; });
  const worker = await Promise.race([
    createWorker('eng', 1, {
      workerPath: absolute(workerPath),
      corePath: absolute(hasSimd() ? simdCore : plainCore),
      langPath: absolute(`${import.meta.env.BASE_URL}ocr`),
      workerBlobURL: false,
      errorHandler: err => fail(new Error(String(err))),
    }),
    failed,
  ]);

  return {
    /** Render one pdf.js page to a canvas and read its text. */
    async read(page) {
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(DPI_SCALE, MAX_SIDE / Math.max(base.width, base.height));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      // intent 'print' keeps rendering going when the tab is in the background.
      await page.render({ canvasContext: canvas.getContext('2d'), viewport, intent: 'print', background: '#fff' }).promise;
      const { data } = await worker.recognize(canvas);
      canvas.width = canvas.height = 0; // release the memory straight away
      return data.text;
    },
    close: () => worker.terminate(),
  };
}
