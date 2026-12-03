// jsPDF imports "canvg" on demand, only for pdf.addSvgAsImage(). The invoice PDF (utils/invoicePdf.js) only adds a
// JPEG picture, so the 160 KB library is replaced by this empty module (see vite.config.js resolve.alias).
// If an SVG ever has to go into a PDF, remove the alias and install canvg.
export const Canvg = undefined;
export default {};
