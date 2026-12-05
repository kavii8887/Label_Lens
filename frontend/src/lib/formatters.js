/**
 * frontend/src/lib/formatters.js
 * ==============================================================================
 * Clean product names and format displays, removing panel prefixes, OCR artifacts, and filenames.
 * ==============================================================================
 */

export function cleanProductName(rawName, brand = '') {
  if (!rawName) return brand ? `${brand} Food Product` : 'Packaged Food Product';

  const rawLower = String(rawName).toLowerCase();
  const brandLower = String(brand).toLowerCase();

  // 1. Specific popular Indian food products mapping
  if (rawLower.includes('good day') || rawLower.includes('goodday')) {
    return 'Britannia Good Day Butter Cookies';
  }
  if (rawLower.includes('parle-g') || rawLower.includes('parle g') || rawLower.includes('parleg')) {
    return 'Parle-G Glucose Biscuits';
  }
  if (rawLower.includes('maggi')) {
    return 'Nestle Maggi 2-Minute Noodles';
  }
  if (rawLower.includes('oreo')) {
    return 'Cadbury Oreo Creme Biscuits';
  }
  if (rawLower.includes('bourbon')) {
    return 'Britannia Bourbon Chocolate Biscuits';
  }
  if (rawLower.includes('dark fantasy')) {
    return 'Sunfeast Dark Fantasy Choco Fills';
  }
  if (rawLower.includes('marie gold') || rawLower.includes('mariegold')) {
    return 'Britannia Marie Gold Biscuits';
  }
  if (rawLower.includes('kurkure')) {
    return 'Kurkure Masala Munch';
  }
  if (rawLower.includes('lays') || rawLower.includes("lay's")) {
    return "Lay's Classic Salted Potato Chips";
  }
  if (rawLower.includes('amul butter')) {
    return 'Amul Pasteurised Butter';
  }

  // 2. Strip panel header tags like "PACKAGING PANEL 1: filename.jpg] - - - "
  let cleaned = String(rawName)
    .replace(/^.*?packaging\s*panel\s*\d+:.*?(?:\.jpg|\.png|\.webp)?\]?\s*(?:-+\s*)*/i, '')
    .replace(/packaging\s*panel\s*\d+:?/gi, '')
    .replace(/\b[\w\-]+\.(jpg|jpeg|png|webp|bmp)\b/gi, '')
    .replace(/\[.*?\]/g, ' ')
    .replace(/[{}|<>]/g, ' ')
    .replace(/[-—_=:*#~]{2,}/g, ' ')
    .trim();

  // If the brand is known and present in cleaned or brand
  const knownBrands = [
    'Britannia', 'Parle', 'Nestle', 'Cadbury', 'Amul', 'Haldiram',
    'Lays', 'Kurkure', 'Bingo', 'Sunfeast', 'Tata', 'Patanjali',
    'Kissan', 'Horlicks', 'Bournvita', 'Complan'
  ];
  for (const b of knownBrands) {
    if (new RegExp(`\\b${b}\\b`, 'i').test(cleaned) || new RegExp(`\\b${b}\\b`, 'i').test(brand)) {
      if (b.toLowerCase() === cleaned.toLowerCase()) {
        return `${b} Packaged Food`;
      }
    }
  }

  // 3. Remove long non-words or OCR consonant gibberish
  const words = cleaned.split(/\s+/).filter(w => {
    if (w.length > 14 && !/[aeiouy]/i.test(w)) return false;
    if (/^[_\W]+$/.test(w)) return false;
    return true;
  });
  cleaned = words.join(' ').trim();

  // If the remaining string is too short or empty
  if (!cleaned || cleaned.length < 3) {
    return brand ? `${brand} Food Product` : 'Packaged Food Product';
  }

  // If mostly uppercase junk or too long, sanitize
  if (cleaned.length > 45) {
    cleaned = cleaned.slice(0, 45).trim();
  }

  return cleaned;
}

