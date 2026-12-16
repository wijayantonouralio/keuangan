export interface ReceiptFields {
  date?: string;
  merchant?: string;
  amount?: number;
  rawText: string;
}

interface AmountCandidate {
  priority: number;
  amount: number;
}

const TOTAL_LABELS = [
  /total\s*bayar/i,
  /grand\s*total/i,
  /total\s*tagihan/i,
  /jumlah\s*bayar/i,
  /amount\s*due/i,
  /\btotal\b/i,
];

function parseAmount(value: string): number | undefined {
  const amountText = value.match(/(?:rp\s*)?(\d[\d.,\s]*\d|\d)/i)?.[1];
  if (!amountText) return undefined;

  const digits = amountText.replace(/\D/g, '');
  if (!digits) return undefined;

  const amount = Number(digits);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : undefined;
}

function extractAmountAfterLabel(line: string, label: RegExp, nextLine?: string): number | undefined {
  const match = label.exec(line);
  if (!match) return undefined;

  const sameLineAmount = parseAmount(line.slice(match.index + match[0].length));
  return sameLineAmount ?? (nextLine ? parseAmount(nextLine) : undefined);
}

function extractAmount(lines: string[]): number | undefined {
  const candidates: AmountCandidate[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    for (let priority = 0; priority < TOTAL_LABELS.length; priority += 1) {
      const amount = extractAmountAfterLabel(line, TOTAL_LABELS[priority], lines[index + 1]);
      if (amount !== undefined) candidates.push({ priority, amount });
    }
  }

  if (candidates.length === 0) return undefined;
  const bestPriority = Math.min(...candidates.map((candidate) => candidate.priority));
  const bestAmounts = new Set(
    candidates
      .filter((candidate) => candidate.priority === bestPriority)
      .map((candidate) => candidate.amount),
  );

  return bestAmounts.size === 1 ? [...bestAmounts][0] : undefined;
}

function toLocalDate(year: number, month: number, day: number): string | undefined {
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined;
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function dateFromMatch(match: RegExpExecArray, order: 'ymd' | 'dmy'): string | undefined {
  const first = Number(match[1]);
  const second = Number(match[2]);
  const third = Number(match[3]);
  return order === 'ymd'
    ? toLocalDate(first, second, third)
    : toLocalDate(third, second, first);
}

function getDateCandidates(line: string): string[] {
  const candidates = new Set<string>();
  const formats: Array<{ regex: RegExp; order: 'ymd' | 'dmy' }> = [
    { regex: /\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/g, order: 'ymd' },
    { regex: /\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/g, order: 'dmy' },
  ];

  for (const format of formats) {
    for (const match of line.matchAll(format.regex)) {
      const date = dateFromMatch(match, format.order);
      if (date) candidates.add(date);
    }
  }

  return [...candidates];
}

function extractDate(lines: string[]): string | undefined {
  const allDates = new Set<string>();
  const labeledDates = new Set<string>();

  for (const line of lines) {
    const dates = getDateCandidates(line);
    dates.forEach((date) => allDates.add(date));
    if (/\b(tgl|tanggal|date|issued|invoice date)\b/i.test(line)) {
      dates.forEach((date) => labeledDates.add(date));
    }
  }

  const candidates = labeledDates.size > 0 ? labeledDates : allDates;
  return candidates.size === 1 ? [...candidates][0] : undefined;
}

function extractMerchant(lines: string[]): string | undefined {
  return lines.find((line) => /[a-z]/i.test(line) && getDateCandidates(line).length === 0)?.slice(0, 120);
}

export function parseReceiptText(text: string): ReceiptFields {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  return {
    date: extractDate(lines),
    merchant: extractMerchant(lines),
    amount: extractAmount(lines),
    rawText: text.trim(),
  };
}
