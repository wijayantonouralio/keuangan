function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function getLocalDateString(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getLocalMonthKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

function parseMonthKey(monthKey: string): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) {
    throw new RangeError(`Invalid month key: ${monthKey}`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    throw new RangeError(`Invalid month key: ${monthKey}`);
  }

  return { year, month };
}

export function shiftMonth(monthKey: string, offset: number): string {
  if (!Number.isInteger(offset)) {
    throw new RangeError('Month offset must be an integer.');
  }

  const { year, month } = parseMonthKey(monthKey);
  const shifted = new Date(year, month - 1 + offset, 1);
  return getLocalMonthKey(shifted);
}
