import * as XLSX from 'xlsx';

function safeCell(value: unknown): string | number {
  if (typeof value === 'number') return value;
  const s = String(value ?? '');
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(s)) {
    return `'${s}`;
  }
  return s;
}

export function exportRowsToCsv(filename: string, rows: Array<Record<string, unknown>>): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(','),
    ...rows.map((row) =>
      headers.map((h) => `"${String(safeCell(row[h])).replace(/"/g, '""')}"`).join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function exportSheetsToExcel(
  filename: string,
  sheets: Array<{ name: string; rows: Array<Record<string, unknown>> }>
): void {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const sanitized = sheet.rows.map((row) => {
      const out: Record<string, string | number> = {};
      for (const [k, v] of Object.entries(row)) {
        out[k] = safeCell(v);
      }
      return out;
    });
    const ws = XLSX.utils.json_to_sheet(sanitized.length > 0 ? sanitized : [{ Note: 'No records' }]);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
  }
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export function exportJsonBackup(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}

export function printReportPdf(): void {
  window.print();
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
