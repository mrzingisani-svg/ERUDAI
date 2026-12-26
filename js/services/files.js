import { MAX_SOURCE } from './generate.js';

const PDF_BASE = new URL('../../assets/vendor/pdfjs/', import.meta.url);

export async function readStudyFile(file, onProgress = () => {}) {
  if (!file) throw new Error('Choose a file first.');
  const name = file.name || '';
  const extension = name.split('.').pop().toLowerCase();
  const isPdf = extension === 'pdf' || file.type === 'application/pdf';
  const isText = ['txt', 'md', 'markdown', 'csv'].includes(extension) || (!isPdf && file.type.startsWith('text/'));
  if (!isPdf && !isText) throw new Error('Choose a PDF, TXT or Markdown file.');
  if (file.size > (isPdf ? 10 : 1) * 1024 * 1024) {
    throw new Error(isPdf ? 'Choose a PDF smaller than 10 MB.' : 'Choose a text file smaller than 1 MB.');
  }

  let content = '';
  let truncated = false;
  if (isPdf) {
    onProgress('Opening PDF…');
    let pdfjs;
    try {
      pdfjs = await import(new URL('pdf.min.mjs', PDF_BASE).href);
    } catch {
      throw new Error('The PDF reader could not be loaded. Connect to the internet and try again, or paste the text.');
    }
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', PDF_BASE).href;
    let document;
    try {
      document = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
      const pages = Math.min(document.numPages, 30);
      for (let number = 1; number <= pages; number += 1) {
        onProgress(`Reading page ${number} of ${pages}…`);
        const page = await document.getPage(number);
        const data = await page.getTextContent();
        let pageText = '';
        for (const item of data.items) {
          if (typeof item.str !== 'string') continue;
          pageText += item.str;
          if (item.hasEOL) pageText += '\n';
          else if (item.str && !item.str.endsWith(' ')) pageText += ' ';
        }
        // Join wrapped PDF lines into continuous sentences.
        pageText = pageText.replace(/-\n(?=\p{Ll})/gu, '').replace(/\n+/g, ' ').trim();
        content += `${content ? '\n' : ''}${pageText}`;
        page.cleanup();
        if (content.length >= MAX_SOURCE) {
          truncated = content.length > MAX_SOURCE || number < document.numPages;
          break;
        }
      }
      if (document.numPages > pages) truncated = true;
    } catch (error) {
      if (error?.name === 'PasswordException') throw new Error('This PDF is password-protected. Upload an unlocked copy or paste the text.');
      throw new Error('This PDF could not be read. Try another file or paste the text.');
    } finally {
      if (document) await document.destroy().catch(() => {});
    }
    if (!content.trim()) throw new Error('No text was found in this PDF. Scanned PDFs need text recognition; paste the notes or upload a PDF with selectable text.');
  } else {
    content = await file.text();
  }

  content = content.replace(/\u0000/g, '').trim();
  if (!content) throw new Error('This file is empty.');
  if (content.length > MAX_SOURCE) {
    truncated = true;
    const cut = content.slice(0, MAX_SOURCE);
    const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('\n'));
    content = end > MAX_SOURCE * 0.6 ? cut.slice(0, end + 1) : cut;
  }
  return {
    text: content,
    title: name.replace(/\.[^.]+$/, '').slice(0, 100),
    truncated
  };
}
