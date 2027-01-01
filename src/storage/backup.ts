import type { Account, AccountType } from '../domain/account';
import type { Budget } from '../domain/budget';
import type { RecurringRule } from '../domain/recurring';
import type { PlanningItem, PlanningType, PlanStatus } from '../domain/planning';
import type { Transfer } from '../domain/transfer';
import type { Transaction } from '../domain/transaction';
import type { ExpenseCategory } from '../domain/expenseCategory';
import { createDefaultExpenseCategories } from '../domain/categories';
import { getDatabase } from './database';
import { listAllBudgets } from './budgets';
import { listRecurringRules } from './recurring';
import { listAllPlanning } from './planning';
import { listExpenseCategories } from './expenseCategories';

export interface BackupTransaction {
  id: string;
  type: Transaction['type'];
  amount: number;
  date: string;
  category: string;
  accountId: string;
  merchant?: string;
  note?: string;
  receiptImage?: string;
}

export interface BackupData {
  app: 'kauangan';
  schemaVersion: 4;
  exportedAt: string;
  accounts: Account[];
  transactions: BackupTransaction[];
  transfers: Transfer[];
  planning: PlanningItem[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  expenseCategories: ExpenseCategory[];
}

interface BackupFile {
  app?: unknown;
  schemaVersion?: unknown;
  exportedAt?: unknown;
  accounts?: unknown;
  transactions?: unknown;
  transfers?: unknown;
  planning?: unknown;
  budgets?: unknown;
  recurringRules?: unknown;
  expenseCategories?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Data cadangan tidak valid: ${field}.`);
  }
  return value;
}

function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw new Error(`Data cadangan tidak valid: ${field}.`);
  }
  return value;
}

function requirePositiveInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`Data cadangan tidak valid: ${field}.`);
  }
  return value;
}

function requireNonNegativeInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Data cadangan tidak valid: ${field}.`);
  }
  return value;
}

function requireInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new Error(`Data cadangan tidak valid: ${field}.`);
  }
  return value;
}

function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function requireDate(value: unknown, field: string): string {
  const date = requireString(value, field);
  if (!isValidDate(date)) throw new Error(`Data cadangan tidak valid: ${field}.`);
  return date;
}

function requireMonth(value: unknown, field: string): string {
  const month = requireString(value, field);
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) throw new Error(`Data cadangan tidak valid: ${field}.`);
  const monthNumber = Number(match[2]);
  if (monthNumber < 1 || monthNumber > 12) {
    throw new Error(`Data cadangan tidak valid: ${field}.`);
  }
  return month;
}

function parseAccountType(value: unknown): AccountType {
  const type = requireString(value, 'account.type');
  if (type !== 'cash' && type !== 'bank' && type !== 'e-wallet' && type !== 'savings' && type !== 'other') {
    throw new Error('Data cadangan tidak valid: account.type.');
  }
  return type;
}

function parseAccount(value: unknown): Account {
  if (!isRecord(value)) throw new Error('Data cadangan tidak valid: akun.');
  return {
    id: requireString(value.id, 'account.id'),
    name: requireString(value.name, 'account.name'),
    type: parseAccountType(value.type),
    openingBalance: requireInteger(value.openingBalance, 'account.openingBalance'),
  };
}

function parseTransaction(value: unknown): BackupTransaction {
  if (!isRecord(value)) throw new Error('Data cadangan tidak valid: transaksi.');
  const type = value.type;
  if (type !== 'income' && type !== 'expense') {
    throw new Error('Data cadangan tidak valid: transaksi.type.');
  }

  const receiptImage = optionalString(value.receiptImage, 'transaction.receiptImage');
  if (receiptImage !== undefined && !receiptImage.startsWith('data:')) {
    throw new Error('Data cadangan tidak valid: transaksi.receiptImage.');
  }

  return {
    id: requireString(value.id, 'transaction.id'),
    type,
    amount: requirePositiveInteger(value.amount, 'transaction.amount'),
    date: requireDate(value.date, 'transaction.date'),
    category: requireString(value.category, 'transaction.category'),
    accountId: requireString(value.accountId, 'transaction.accountId'),
    merchant: optionalString(value.merchant, 'transaction.merchant'),
    note: optionalString(value.note, 'transaction.note'),
    receiptImage,
  };
}

function parseTransfer(value: unknown): Transfer {
  if (!isRecord(value)) throw new Error('Data cadangan tidak valid: transfer.');
  return {
    id: requireString(value.id, 'transfer.id'),
    amount: requirePositiveInteger(value.amount, 'transfer.amount'),
    date: requireDate(value.date, 'transfer.date'),
    fromAccountId: requireString(value.fromAccountId, 'transfer.fromAccountId'),
    toAccountId: requireString(value.toAccountId, 'transfer.toAccountId'),
    note: optionalString(value.note, 'transfer.note'),
  };
}

function parsePlanning(value: unknown): PlanningItem {
  if (!isRecord(value)) throw new Error('Data cadangan tidak valid: rencana.');
  const type = value.type;
  if (type !== 'saving' && type !== 'dream' && type !== 'plan') {
    throw new Error('Data cadangan tidak valid: rencana.type.');
  }

  const status = value.status;
  if (status !== undefined && status !== 'planned' && status !== 'progress' && status !== 'done') {
    throw new Error('Data cadangan tidak valid: rencana.status.');
  }

  return {
    id: requireString(value.id, 'planning.id'),
    type: type as PlanningType,
    title: requireString(value.title, 'planning.title'),
    targetAmount:
      value.targetAmount === undefined || value.targetAmount === null
        ? undefined
        : requirePositiveInteger(value.targetAmount, 'planning.targetAmount'),
    savedAmount:
      value.savedAmount === undefined || value.savedAmount === null
        ? undefined
        : requireNonNegativeInteger(value.savedAmount, 'planning.savedAmount'),
    targetDate:
      value.targetDate === undefined || value.targetDate === null
        ? undefined
        : requireDate(value.targetDate, 'planning.targetDate'),
    status: status as PlanStatus | undefined,
    note: optionalString(value.note, 'planning.note'),
  };
}

function parseBudget(value: unknown): Budget {
  if (!isRecord(value)) throw new Error('Data cadangan tidak valid: anggaran.');
  return {
    id: requireString(value.id, 'budget.id'),
    monthKey: requireMonth(value.monthKey, 'budget.monthKey'),
    category: requireString(value.category, 'budget.category'),
    amount: requirePositiveInteger(value.amount, 'budget.amount'),
  };
}

function parseRecurringRule(value: unknown): RecurringRule {
  if (!isRecord(value)) throw new Error('Data cadangan tidak valid: rencana berulang.');
  const type = value.type;
  if (type !== 'income' && type !== 'expense') {
    throw new Error('Data cadangan tidak valid: rencana berulang.type.');
  }

  const dayOfMonth = requireInteger(value.dayOfMonth, 'recurringRule.dayOfMonth');
  if (dayOfMonth < 1 || dayOfMonth > 31) {
    throw new Error('Data cadangan tidak valid: rencana berulang.dayOfMonth.');
  }

  const startDate = requireDate(value.startDate, 'recurringRule.startDate');
  const endDate =
    value.endDate === undefined || value.endDate === null
      ? undefined
      : requireDate(value.endDate, 'recurringRule.endDate');

  if (endDate && endDate < startDate) {
    throw new Error('Data cadangan tidak valid: rencana berulang.endDate.');
  }

  return {
    id: requireString(value.id, 'recurringRule.id'),
    type,
    amount: requirePositiveInteger(value.amount, 'recurringRule.amount'),
    category: requireString(value.category, 'recurringRule.category'),
    accountId: requireString(value.accountId, 'recurringRule.accountId'),
    dayOfMonth,
    startDate,
    endDate,
    note: optionalString(value.note, 'recurringRule.note'),
  };
}

function parseExpenseCategory(value: unknown): ExpenseCategory {
  if (!isRecord(value)) throw new Error('Data cadangan tidak valid: kategori.');
  return {
    id: requireString(value.id, 'expenseCategory.id'),
    name: requireString(value.name, 'expenseCategory.name'),
  };
}

function mergeMissingDefaultCategories(categories: ExpenseCategory[]): ExpenseCategory[] {
  const result = [...categories];
  const names = new Set(result.map((category) => category.name.toLocaleLowerCase('id')));
  for (const category of createDefaultExpenseCategories()) {
    const key = category.name.toLocaleLowerCase('id');
    if (names.has(key)) continue;
    result.push(category);
    names.add(key);
  }
  return result;
}

function assertUniqueIds(items: unknown[], label: string): void {
  const ids = new Set<string>();
  for (const item of items) {
    if (!isRecord(item)) continue;
    const id = item.id;
    if (typeof id !== 'string') continue;
    if (ids.has(id)) throw new Error(`Data cadangan duplikat di ${label}.`);
    ids.add(id);
  }
}

export function parseBackup(json: string): BackupData {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error('File cadangan bukan JSON yang valid.');
  }

  if (
    !isRecord(raw) ||
    (raw.schemaVersion !== 1 &&
      raw.schemaVersion !== 2 &&
      raw.schemaVersion !== 3 &&
      raw.schemaVersion !== 4) ||
    raw.app !== 'kauangan'
  ) {
    throw new Error('File bukan cadangan Catatan Keuangan.');
  }

  const file = raw as BackupFile;
  if (
    !Array.isArray(file.accounts) ||
    !Array.isArray(file.transactions) ||
    !Array.isArray(file.transfers) ||
    !Array.isArray(file.planning) ||
    !Array.isArray(file.budgets)
  ) {
    throw new Error('Data cadangan tidak lengkap.');
  }

  if (raw.schemaVersion >= 2 && !Array.isArray(file.recurringRules)) {
    throw new Error('Data cadangan tidak lengkap.');
  }

  if (raw.schemaVersion === 4 && !Array.isArray(file.expenseCategories)) {
    throw new Error('Data cadangan tidak lengkap.');
  }

  const accounts = file.accounts.map(parseAccount);
  const transactions = file.transactions.map(parseTransaction);
  const transfers = file.transfers.map(parseTransfer);
  const planning = file.planning.map(parsePlanning);
  const budgets = file.budgets.map(parseBudget);
  const recurringRules = (
    Array.isArray(file.recurringRules) ? file.recurringRules : []
  ).map(parseRecurringRule);
  const categoryValues = Array.isArray(file.expenseCategories) ? file.expenseCategories : [];
  const parsedCategories = categoryValues.map(parseExpenseCategory);
  const expenseCategories =
    raw.schemaVersion === 4 ? parsedCategories : mergeMissingDefaultCategories(parsedCategories);

  assertUniqueIds(accounts, 'akun');
  assertUniqueIds(transactions, 'transaksi');
  assertUniqueIds(transfers, 'transfer');
  assertUniqueIds(planning, 'rencana');
  assertUniqueIds(budgets, 'anggaran');
  assertUniqueIds(recurringRules, 'rencana berulang');
  assertUniqueIds(expenseCategories, 'kategori pengeluaran');

  const categoryNames = new Set<string>();
  for (const category of expenseCategories) {
    const key = category.name.toLocaleLowerCase('id');
    if (categoryNames.has(key)) {
      throw new Error('Data cadangan memiliki nama kategori duplikat.');
    }
    categoryNames.add(key);
  }

  const accountIds = new Set(accounts.map((account) => account.id));
  for (const transaction of transactions) {
    if (!accountIds.has(transaction.accountId)) {
      throw new Error('Ada transaksi yang merujuk akun yang tidak ada.');
    }
  }
  for (const transfer of transfers) {
    if (!accountIds.has(transfer.fromAccountId) || !accountIds.has(transfer.toAccountId)) {
      throw new Error('Ada transfer yang merujuk akun yang tidak ada.');
    }
  }
  for (const rule of recurringRules) {
    if (!accountIds.has(rule.accountId)) {
      throw new Error('Ada rencana berulang yang merujuk akun yang tidak ada.');
    }
  }

  return {
    app: 'kauangan',
    schemaVersion: 4,
    exportedAt:
      typeof raw.exportedAt === 'string' ? raw.exportedAt : new Date().toISOString(),
    accounts,
    transactions,
    transfers,
    planning,
    budgets,
    recurringRules,
    expenseCategories,
  };
}

function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca foto.'));
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) throw new Error('Data foto cadangan tidak valid.');

  const header = dataUrl.slice(0, comma);
  const payload = dataUrl.slice(comma + 1);
  const mimeMatch = /data:([^;]+)/.exec(header);
  const mime = mimeMatch?.[1] ?? 'application/octet-stream';
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new Blob([bytes], { type: mime });
}

export async function exportBackup(): Promise<BackupData> {
  const database = await getDatabase();
  const [accounts, transactions, transfers, planning, budgets, recurringRules, expenseCategories] =
    await Promise.all([
      database.getAll('accounts'),
      database.getAll('transactions'),
      database.getAll('transfers'),
      listAllPlanning(),
      listAllBudgets(),
      listRecurringRules(),
      listExpenseCategories(),
    ]);

  const backupTransactions: BackupTransaction[] = [];
  for (const transaction of transactions) {
    backupTransactions.push({
      ...transaction,
      receiptImage: transaction.receiptImage
        ? await blobToDataURL(transaction.receiptImage)
        : undefined,
    });
  }

  return {
    app: 'kauangan',
    schemaVersion: 4,
    exportedAt: new Date().toISOString(),
    accounts,
    transactions: backupTransactions,
    transfers,
    planning,
    budgets,
    recurringRules,
    expenseCategories,
  };
}

export function downloadBackup(data: BackupData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `catatan-keuangan-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function applyBackup(data: BackupData): Promise<void> {
  const transactions = await Promise.all(
    data.transactions.map(async (transaction) => ({
      ...transaction,
      receiptImage: transaction.receiptImage
        ? dataUrlToBlob(transaction.receiptImage)
        : undefined,
    })),
  );

  const database = await getDatabase();
  const writeTransaction = database.transaction(
    [
      'accounts',
      'transactions',
      'transfers',
      'planning',
      'budgets',
      'recurringRules',
      'expenseCategories',
    ],
    'readwrite',
  );
  const accounts = writeTransaction.objectStore('accounts');
  const transactionStore = writeTransaction.objectStore('transactions');
  const transferStore = writeTransaction.objectStore('transfers');
  const planningStore = writeTransaction.objectStore('planning');
  const budgetStore = writeTransaction.objectStore('budgets');
  const recurringRuleStore = writeTransaction.objectStore('recurringRules');
  const categoryStore = writeTransaction.objectStore('expenseCategories');

  await accounts.clear();
  await transactionStore.clear();
  await transferStore.clear();
  await planningStore.clear();
  await budgetStore.clear();
  await recurringRuleStore.clear();
  await categoryStore.clear();

  for (const account of data.accounts) await accounts.put(account);
  for (const transaction of transactions) await transactionStore.put(transaction);
  for (const transfer of data.transfers) await transferStore.put(transfer);
  for (const item of data.planning) await planningStore.put(item);
  for (const budget of data.budgets) await budgetStore.put(budget);
  for (const rule of data.recurringRules) await recurringRuleStore.put(rule);
  for (const category of data.expenseCategories) await categoryStore.put(category);

  await writeTransaction.done;
}