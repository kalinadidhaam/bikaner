import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

/**
 * Exports a rendered HTML element (with full Devanagari/Hindi typography)
 * into a crisp A4 portrait PDF download.
 */
export async function downloadElementAsPdf(element: HTMLElement, fileName: string): Promise<void> {
  const dataUrl = await toPng(element, {
    quality: 0.98,
    pixelRatio: 2,
    backgroundColor: '#FFFFFF',
    cacheBust: true,
    skipFonts: false,
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 8;
  const usableWidth = pageWidth - margin * 2;

  const imgProps = pdf.getImageProperties(dataUrl);
  const imgHeight = (imgProps.height * usableWidth) / imgProps.width;

  if (imgHeight <= pageHeight - margin * 2) {
    pdf.addImage(dataUrl, 'PNG', margin, margin, usableWidth, imgHeight);
  } else {
    // Scale proportionally to fit nicely on a single clean A4 sheet
    const scale = (pageHeight - margin * 2) / imgHeight;
    const fittedWidth = usableWidth * scale;
    const fittedHeight = imgHeight * scale;
    const xOffset = (pageWidth - fittedWidth) / 2;
    pdf.addImage(dataUrl, 'PNG', xOffset, margin, fittedWidth, fittedHeight);
  }

  pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
}
