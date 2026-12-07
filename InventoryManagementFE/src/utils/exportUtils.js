import * as XLSX from 'xlsx';

/**
 * Left-aligns every cell (headers and all attributes/values) in a SheetJS worksheet
 * and auto-fits column widths so no header or value is clipped in Excel.
 */
export function leftAlignWorksheet(worksheet) {
  if (!worksheet) return worksheet;

  const colMaxLengths = {};

  Object.keys(worksheet).forEach((key) => {
    if (key.startsWith('!')) return;
    const cell = worksheet[key];
    if (!cell) return;

    const rawVal = cell.w !== undefined
      ? cell.w
      : (cell.v !== undefined && cell.v !== null ? String(cell.v) : '');
    const strVal = String(rawVal);

    cell.t = 's';
    cell.v = strVal;
    delete cell.w;
    delete cell.z;
    cell.s = {
      ...(cell.s || {}),
      alignment: {
        horizontal: 'left',
        vertical: 'center',
      },
    };

    try {
      const decoded = XLSX.utils.decode_cell(key);
      const colIdx = decoded.c;
      const lineMax = strVal
        .split(/\r?\n/)
        .reduce((max, line) => Math.max(max, line.length), 0);
      colMaxLengths[colIdx] = Math.max(colMaxLengths[colIdx] || 0, lineMax);
    } catch (_) {
      // Ignore non-standard cell keys
    }
  });

  const colIndices = Object.keys(colMaxLengths).map(Number);
  if (colIndices.length > 0) {
    const maxCol = Math.max(...colIndices);
    const existingCols = Array.isArray(worksheet['!cols']) ? worksheet['!cols'] : [];
    const fittedCols = [];

    for (let c = 0; c <= maxCol; c += 1) {
      const contentLen = colMaxLengths[c] || 0;
      const autoWch = Math.max(12, Math.ceil(contentLen * 1.15) + 5);
      const prevWch = existingCols[c]?.wch || 0;
      fittedCols[c] = { wch: Math.max(prevWch, autoWch) };
    }

    worksheet['!cols'] = fittedCols;
  }

  return worksheet;
}
