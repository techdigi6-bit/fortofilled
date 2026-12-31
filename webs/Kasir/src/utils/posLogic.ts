import type {
  CartItem,
  Employee,
  PaymentMethod,
  Product,
  ProductCategory,
  Transaction,
} from '../types';

export interface CartTotals {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
  totalCost: number;
  estimatedProfit: number;
  totalItems: number;
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatCompactNumber(amount: number): string {
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')} jt`;
  }
  if (amount >= 1_000) {
    return `${(amount / 1_000).toFixed(0)} rb`;
  }
  return String(Math.round(amount));
}

export function calculateCartTotals(
  items: CartItem[],
  discountInput: number,
  taxRatePercent: number
): CartTotals {
  const subtotal = items.reduce(
    (sum, item) => sum + item.sellPrice * item.quantity,
    0
  );
  const totalCost = items.reduce(
    (sum, item) => sum + item.costPrice * item.quantity,
    0
  );
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const clampedDiscount = Math.max(0, Math.min(subtotal, Math.round(discountInput || 0)));
  const taxableAmount = Math.max(0, subtotal - clampedDiscount);
  const safeTaxRate = Math.max(0, Math.min(100, taxRatePercent || 0));
  const taxAmount = Math.round((taxableAmount * safeTaxRate) / 100);
  const grandTotal = taxableAmount + taxAmount;
  const estimatedProfit = taxableAmount - totalCost;

  return {
    subtotal,
    discount: clampedDiscount,
    taxableAmount,
    taxAmount,
    grandTotal,
    totalCost,
    estimatedProfit,
    totalItems,
  };
}

export function calculateChange(
  grandTotal: number,
  amountPaid: number
): { change: number; isSufficient: boolean; shortfall: number } {
  const safeTotal = Math.max(0, Math.round(grandTotal));
  const safePaid = Math.max(0, Math.round(amountPaid || 0));
  if (safePaid >= safeTotal) {
    return { change: safePaid - safeTotal, isSufficient: true, shortfall: 0 };
  }
  return { change: 0, isSufficient: false, shortfall: safeTotal - safePaid };
}

export function getQuickCashSuggestions(grandTotal: number): number[] {
  const total = Math.max(0, Math.round(grandTotal));
  if (total === 0) return [0];
  const suggestions = new Set<number>([total]);
  const bills = [5000, 10000, 20000, 50000, 100000, 150000, 200000, 500000];
  for (const bill of bills) {
    const rounded = Math.ceil(total / bill) * bill;
    if (rounded >= total) {
      suggestions.add(rounded);
    }
    if (suggestions.size >= 4) break;
  }
  return Array.from(suggestions).sort((a, b) => a - b).slice(0, 4);
}

export function generateInvoiceNumber(date: Date, existingCountToday: number): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const seq = String(existingCountToday + 1).padStart(4, '0');
  return `WK-${yyyy}${mm}${dd}-${seq}`;
}

export function generatePaymentReference(method: PaymentMethod, date: Date): string {
  const suffix = String(date.getTime()).slice(-6);
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `${method}-${suffix}-${rand}`;
}

export function toLocalDateKey(isoString: string): string {
  const d = new Date(isoString);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function buildQrisPayload(
  merchantName: string,
  nmid: string,
  amount: number,
  invoiceNumber: string
): string {
  // Structured EMVCo-style QRIS payload string suitable for local QR rendering & scanner display
  const cleanName = merchantName.toUpperCase().slice(0, 25);
  const amtStr = String(Math.max(0, Math.round(amount)));
  return [
    '000201010212',
    `26570014ID.CO.QRIS.WWW0215${nmid}`,
    `52045411530336054${String(amtStr.length).padStart(2, '0')}${amtStr}`,
    `5802ID59${String(cleanName.length).padStart(2, '0')}${cleanName}`,
    `62${String(invoiceNumber.length + 4).padStart(2, '0')}05${String(invoiceNumber.length).padStart(2, '0')}${invoiceNumber}`,
    '6304WK01',
  ].join('');
}

export interface ProductValidationInput {
  barcode: string;
  name: string;
  category: ProductCategory;
  unit: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
}

export function validateProductInput(
  input: ProductValidationInput,
  existingProducts: Product[],
  editingId?: string
): Record<string, string> {
  const errors: Record<string, string> = {};
  const barcode = input.barcode.trim();
  const name = input.name.trim();
  const unit = input.unit.trim();

  if (!barcode) {
    errors.barcode = 'Barcode wajib diisi.';
  } else if (!/^[A-Za-z0-9-]{3,32}$/.test(barcode)) {
    errors.barcode = 'Barcode hanya boleh huruf, angka, atau strip (3-32 karakter).';
  } else {
    const duplicate = existingProducts.find(
      (p) => p.barcode.toLowerCase() === barcode.toLowerCase() && p.id !== editingId
    );
    if (duplicate) {
      errors.barcode = `Barcode sudah dipakai oleh "${duplicate.name}".`;
    }
  }

  if (!name || name.length < 2) {
    errors.name = 'Nama produk minimal 2 karakter.';
  }

  if (!unit) {
    errors.unit = 'Satuan produk wajib diisi (contoh: pcs, kg, btl).';
  }

  if (!Number.isFinite(input.costPrice) || input.costPrice < 0) {
    errors.costPrice = 'Harga modal tidak boleh negatif.';
  }

  if (!Number.isFinite(input.sellPrice) || input.sellPrice <= 0) {
    errors.sellPrice = 'Harga jual harus lebih dari Rp0.';
  }

  if (!Number.isFinite(input.stock) || input.stock < 0 || !Number.isInteger(input.stock)) {
    errors.stock = 'Stok harus berupa bilangan bulat ≥ 0.';
  }

  if (!Number.isFinite(input.minStock) || input.minStock < 0 || !Number.isInteger(input.minStock)) {
    errors.minStock = 'Batas stok minimum harus bilangan bulat ≥ 0.';
  }

  return errors;
}

export function validateEmployeeInput(
  input: { name: string; pin: string; phone: string },
  existingEmployees: Employee[],
  editingId?: string
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Nama karyawan minimal 2 karakter.';
  }
  if (!/^\d{4}$/.test(input.pin.trim())) {
    errors.pin = 'PIN harus tepat 4 digit angka.';
  } else {
    const dup = existingEmployees.find(
      (e) => e.pin === input.pin.trim() && e.id !== editingId
    );
    if (dup) {
      errors.pin = `PIN sudah digunakan oleh ${dup.name}.`;
    }
  }
  if (!input.phone.trim() || input.phone.trim().length < 8) {
    errors.phone = 'Nomor telepon minimal 8 digit.';
  }
  return errors;
}

export interface DailyReportSummary {
  dateKey: string;
  revenue: number;
  profit: number;
  transactionCount: number;
  cancelledCount: number;
  itemsSold: number;
  averageBasket: number;
  byPaymentMethod: Array<{ method: PaymentMethod; count: number; total: number; share: number }>;
  hourlySeries: Array<{ hour: string; revenue: number; profit: number; transactions: number }>;
  topProducts: Array<{ productId: string; name: string; unit: string; qty: number; revenue: number; profit: number }>;
  byCashier: Array<{ cashierId: string; cashierName: string; transactions: number; items: number; revenue: number; profit: number }>;
  filteredTransactions: Transaction[];
}

export function buildDailyReport(
  transactions: Transaction[],
  dateKey: string
): DailyReportSummary {
  const dayAll = transactions.filter((tx) => toLocalDateKey(tx.createdAt) === dateKey);
  const completed = dayAll.filter((tx) => tx.status === 'SELESAI');
  const cancelledCount = dayAll.filter((tx) => tx.status === 'DIBATALKAN').length;

  const revenue = completed.reduce((sum, tx) => sum + tx.total, 0);
  const profit = completed.reduce((sum, tx) => sum + tx.profit, 0);
  const transactionCount = completed.length;
  const itemsSold = completed.reduce(
    (sum, tx) => sum + tx.items.reduce((s, item) => s + item.quantity, 0),
    0
  );
  const averageBasket = transactionCount > 0 ? Math.round(revenue / transactionCount) : 0;

  const methods: PaymentMethod[] = ['TUNAI', 'QRIS', 'EWALLET', 'TRANSFER', 'DEBIT'];
  const paymentMap = new Map<PaymentMethod, { count: number; total: number }>();
  for (const m of methods) paymentMap.set(m, { count: 0, total: 0 });
  for (const tx of completed) {
    const prev = paymentMap.get(tx.paymentMethod) ?? { count: 0, total: 0 };
    paymentMap.set(tx.paymentMethod, { count: prev.count + 1, total: prev.total + tx.total });
  }
  const byPaymentMethod = methods.map((method) => {
    const entry = paymentMap.get(method)!;
    return {
      method,
      count: entry.count,
      total: entry.total,
      share: revenue > 0 ? Math.round((entry.total / revenue) * 100) : 0,
    };
  });

  // Hourly bucket from 07:00 to 22:00 (expand automatically if tx exists outside)
  const hourMap = new Map<number, { revenue: number; profit: number; transactions: number }>();
  for (let h = 7; h <= 22; h++) hourMap.set(h, { revenue: 0, profit: 0, transactions: 0 });
  for (const tx of completed) {
    const h = new Date(tx.createdAt).getHours();
    const prev = hourMap.get(h) ?? { revenue: 0, profit: 0, transactions: 0 };
    hourMap.set(h, {
      revenue: prev.revenue + tx.total,
      profit: prev.profit + tx.profit,
      transactions: prev.transactions + 1,
    });
  }
  const hourlySeries = Array.from(hourMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([h, v]) => ({
      hour: `${String(h).padStart(2, '0')}:00`,
      revenue: v.revenue,
      profit: v.profit,
      transactions: v.transactions,
    }));

  const prodMap = new Map<
    string,
    { productId: string; name: string; unit: string; qty: number; revenue: number; profit: number }
  >();
  for (const tx of completed) {
    for (const item of tx.items) {
      const prev = prodMap.get(item.productId) ?? {
        productId: item.productId,
        name: item.name,
        unit: item.unit,
        qty: 0,
        revenue: 0,
        profit: 0,
      };
      prev.qty += item.quantity;
      prev.revenue += item.subtotal;
      prev.profit += (item.sellPrice - item.costPrice) * item.quantity;
      prodMap.set(item.productId, prev);
    }
  }
  const topProducts = Array.from(prodMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  const cashierMap = new Map<
    string,
    { cashierId: string; cashierName: string; transactions: number; items: number; revenue: number; profit: number }
  >();
  for (const tx of completed) {
    const prev = cashierMap.get(tx.cashierId) ?? {
      cashierId: tx.cashierId,
      cashierName: tx.cashierName,
      transactions: 0,
      items: 0,
      revenue: 0,
      profit: 0,
    };
    prev.transactions += 1;
    prev.items += tx.items.reduce((s, item) => s + item.quantity, 0);
    prev.revenue += tx.total;
    prev.profit += tx.profit;
    cashierMap.set(tx.cashierId, prev);
  }
  const byCashier = Array.from(cashierMap.values()).sort((a, b) => b.revenue - a.revenue);

  return {
    dateKey,
    revenue,
    profit,
    transactionCount,
    cancelledCount,
    itemsSold,
    averageBasket,
    byPaymentMethod,
    hourlySeries,
    topProducts,
    byCashier,
    filteredTransactions: dayAll.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
  };
}

export function exportTransactionsToCsv(transactions: Transaction[]): string {
  const header = [
    'No. Struk',
    'Waktu',
    'Kasir',
    'Metode Bayar',
    'Provider',
    'Jumlah Item',
    'Subtotal',
    'Diskon',
    'Pajak',
    'Total',
    'Laba',
    'Status',
  ];
  const escape = (val: string | number) => {
    const str = String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = transactions.map((tx) => {
    const totalQty = tx.items.reduce((s, i) => s + i.quantity, 0);
    return [
      tx.invoiceNumber,
      new Date(tx.createdAt).toLocaleString('id-ID'),
      tx.cashierName,
      tx.paymentMethod,
      tx.paymentProvider ?? '-',
      totalQty,
      tx.subtotal,
      tx.discount,
      tx.taxAmount,
      tx.total,
      tx.profit,
      tx.status,
    ]
      .map(escape)
      .join(',');
  });
  return [header.join(','), ...rows].join('\n');
}

export function findProductByBarcode(
  products: Product[],
  rawCode: string
): Product | undefined {
  const cleaned = rawCode.trim().toLowerCase();
  if (!cleaned) return undefined;
  return products.find((p) => p.barcode.toLowerCase() === cleaned);
}

export function getStockStatus(product: Product): 'HABIS' | 'MENIPIS' | 'AMAN' {
  if (product.stock <= 0) return 'HABIS';
  if (product.stock <= product.minStock) return 'MENIPIS';
  return 'AMAN';
}
