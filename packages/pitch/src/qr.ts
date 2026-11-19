import QRCode from 'qrcode';

/** A QR code for `url` as inline SVG (scales cleanly in print). */
export const qrSvg = (url: string): Promise<string> =>
  QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
