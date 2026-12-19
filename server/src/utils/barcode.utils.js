import { BARCODE_FORMATS } from '../models/ProductBarcode.js';

function computeGs1CheckDigit(digitsWithoutCheck) {
  let sum = 0;
  const reversed = digitsWithoutCheck.split('').reverse();
  for (let i = 0; i < reversed.length; i += 1) {
    const num = Number(reversed[i]);
    sum += i % 2 === 0 ? num * 3 : num;
  }
  return (10 - (sum % 10)) % 10;
}

export function validateAndNormalizeBarcode(rawCode) {
  if (!rawCode || typeof rawCode !== 'string') {
    return { valid: false, reason: 'Barcode is required' };
  }

  const trimmed = rawCode.trim();
  if (/^\d+$/.test(trimmed)) {
    if (trimmed.length === 13) {
      const expected = computeGs1CheckDigit(trimmed.slice(0, 12));
      if (Number(trimmed[12]) !== expected) {
        return { valid: false, reason: 'Invalid EAN-13 check digit' };
      }
      return { valid: true, normalized: trimmed, format: BARCODE_FORMATS.EAN_13 };
    }

    if (trimmed.length === 12) {
      const expected = computeGs1CheckDigit(trimmed.slice(0, 11));
      if (Number(trimmed[11]) !== expected) {
        return { valid: false, reason: 'Invalid UPC-A check digit' };
      }
      return { valid: true, normalized: trimmed, format: BARCODE_FORMATS.UPC_A };
    }

    if (trimmed.length === 8) {
      const expected = computeGs1CheckDigit(trimmed.slice(0, 7));
      if (Number(trimmed[7]) === expected) {
        return { valid: true, normalized: trimmed, format: BARCODE_FORMATS.EAN_8 };
      }
      // UPC-E 8-digit barcodes start with 0 or 1
      if (trimmed[0] === '0' || trimmed[0] === '1') {
        return { valid: true, normalized: trimmed, format: BARCODE_FORMATS.UPC_E };
      }
      return { valid: false, reason: 'Invalid EAN-8/UPC-E barcode' };
    }
  }

  // Code 128 or internal SKU (alphanumeric + hyphen/underscore, 4..48 chars)
  if (/^[A-Za-z0-9_-]{4,48}$/.test(trimmed)) {
    const format = trimmed.startsWith('DG-')
      ? BARCODE_FORMATS.INTERNAL_SKU
      : BARCODE_FORMATS.CODE_128;
    return { valid: true, normalized: trimmed.toUpperCase(), format };
  }

  return { valid: false, reason: 'Unsupported or malformed barcode format' };
}

export function normalizeProductIdentity({ name, brand = '', variant = '', packageSize, unit }) {
  return {
    normalizedName: name.trim().toLowerCase().replace(/\s+/g, ' '),
    normalizedBrand: brand.trim().toLowerCase().replace(/\s+/g, ' '),
    normalizedVariant: variant.trim().toLowerCase().replace(/\s+/g, ' '),
    normalizedPackageSize: packageSize.trim().toLowerCase().replace(/\s+/g, ' '),
    unit,
  };
}
