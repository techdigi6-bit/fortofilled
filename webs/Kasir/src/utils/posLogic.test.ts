import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyReport,
  buildQrisPayload,
  calculateCartTotals,
  calculateChange,
  exportTransactionsToCsv,
  findProductByBarcode,
  generateInvoiceNumber,
  getQuickCashSuggestions,
  getStockStatus,
  validateEmployeeInput,
  validateProductInput,
} from './posLogic';
import type { CartItem, Employee, Product, Transaction } from '../types';

const sampleCart: CartItem[] = [
  {
    productId: 'p1',
    barcode: '8992761111014',
    name: 'Beras Pulen 5kg',
    unit: 'zak',
    sellPrice: 72000,
    costPrice: 64000,
    quantity: 1,
    maxStock: 10,
  },
  {
    productId: 'p2',
    barcode: '8998866200011',
    name: 'Indomie Goreng',
    unit: 'bks',
    sellPrice: 3500,
    costPrice: 2800,
    quantity: 4,
    maxStock: 50,
  },
];

test('calculateCartTotals computes subtotal, discount, tax, grandTotal, and profit', () => {
  const result = calculateCartTotals(sampleCart, 6000, 10);
  // subtotal = 72000 + 14000 = 86000
  // taxable = 86000 - 6000 = 80000
  // tax = 8000
  // grandTotal = 88000
  // cost = 64000 + 11200 = 75200
  // profit = 80000 - 75200 = 4800
  assert.equal(result.subtotal, 86000);
  assert.equal(result.discount, 6000);
  assert.equal(result.taxAmount, 8000);
  assert.equal(result.grandTotal, 88000);
  assert.equal(result.totalCost, 75200);
  assert.equal(result.estimatedProfit, 4800);
  assert.equal(result.totalItems, 5);
});

test('calculateCartTotals clamps discount to subtotal', () => {
  const result = calculateCartTotals(sampleCart, 999999, 0);
  assert.equal(result.discount, 86000);
  assert.equal(result.grandTotal, 0);
});

test('calculateChange reports sufficient payment and shortfall', () => {
  const ok = calculateChange(42500, 50000);
  assert.equal(ok.isSufficient, true);
  assert.equal(ok.change, 7500);
  assert.equal(ok.shortfall, 0);

  const short = calculateChange(42500, 40000);
  assert.equal(short.isSufficient, false);
  assert.equal(short.change, 0);
  assert.equal(short.shortfall, 2500);
});

test('getQuickCashSuggestions includes exact total and sorted denominations', () => {
  const s = getQuickCashSuggestions(37500);
  assert.equal(s[0], 37500);
  assert.ok(s.every((v, idx) => idx === 0 || v > s[idx - 1]));
});

test('generateInvoiceNumber formats date and zero-padded sequence', () => {
  const inv = generateInvoiceNumber(new Date(2026, 11, 27), 4);
  assert.equal(inv, 'WK-20261227-0005');
});

test('validateProductInput flags missing fields and duplicate barcodes', () => {
  const existing: Product[] = [
    {
      id: 'p1',
      barcode: '8991234567890',
      name: 'Teh Botol',
      category: 'Minuman',
      unit: 'btl',
      costPrice: 3000,
      sellPrice: 4500,
      stock: 10,
      minStock: 3,
      updatedAt: new Date().toISOString(),
    },
  ];
  const errs = validateProductInput(
    {
      barcode: '8991234567890',
      name: 'A',
      category: 'Minuman',
      unit: '',
      costPrice: -100,
      sellPrice: 0,
      stock: 1.5,
      minStock: -1,
    },
    existing
  );
  assert.ok(errs.barcode);
  assert.ok(errs.name);
  assert.ok(errs.unit);
  assert.ok(errs.costPrice);
  assert.ok(errs.sellPrice);
  assert.ok(errs.stock);
  assert.ok(errs.minStock);

  const valid = validateProductInput(
    {
      barcode: '8991234567890',
      name: 'Teh Botol 350ml',
      category: 'Minuman',
      unit: 'btl',
      costPrice: 3000,
      sellPrice: 4500,
      stock: 12,
      minStock: 3,
    },
    existing,
    'p1'
  );
  assert.equal(Object.keys(valid).length, 0);
});

test('validateEmployeeInput enforces 4-digit unique PIN', () => {
  const employees: Employee[] = [
    {
      id: 'e1',
      name: 'Rina',
      role: 'Kasir',
      pin: '1234',
      phone: '081234567890',
      shift: 'Pagi (07:00-15:00)',
      active: true,
      joinedAt: '2026-01-01',
    },
  ];
  const errs = validateEmployeeInput(
    { name: 'Budi', pin: '1234', phone: '08123' },
    employees
  );
  assert.ok(errs.pin);
  assert.ok(errs.phone);
});

test('buildDailyReport aggregates revenue, profit, methods, top products, and ignores cancelled in totals', () => {
  const txs: Transaction[] = [
    {
      id: 't1',
      invoiceNumber: 'WK-20261227-0001',
      createdAt: '2026-12-27T09:15:00.000Z',
      cashierId: 'e1',
      cashierName: 'Rina',
      items: [
        { productId: 'p1', barcode: '111', name: 'Minyak 1L', unit: 'btl', quantity: 2, sellPrice: 18000, costPrice: 15000, subtotal: 36000 },
      ],
      subtotal: 36000,
      discount: 0,
      taxRate: 0,
      taxAmount: 0,
      total: 36000,
      totalCost: 30000,
      profit: 6000,
      paymentMethod: 'QRIS',
      amountPaid: 36000,
      change: 0,
      status: 'SELESAI',
    },
    {
      id: 't2',
      invoiceNumber: 'WK-20261227-0002',
      createdAt: '2026-12-27T10:30:00.000Z',
      cashierId: 'e2',
      cashierName: 'Dodi',
      items: [
        { productId: 'p2', barcode: '222', name: 'Gula 1kg', unit: 'bks', quantity: 1, sellPrice: 17000, costPrice: 14500, subtotal: 17000 },
      ],
      subtotal: 17000,
      discount: 0,
      taxRate: 0,
      taxAmount: 0,
      total: 17000,
      totalCost: 14500,
      profit: 2500,
      paymentMethod: 'TUNAI',
      amountPaid: 20000,
      change: 3000,
      status: 'DIBATALKAN',
    },
  ];
  const dateKey = `${new Date('2026-12-27T09:15:00.000Z').getFullYear()}-${String(new Date('2026-12-27T09:15:00.000Z').getMonth() + 1).padStart(2, '0')}-${String(new Date('2026-12-27T09:15:00.000Z').getDate()).padStart(2, '0')}`;
  const report = buildDailyReport(txs, dateKey);
  assert.equal(report.revenue, 36000);
  assert.equal(report.profit, 6000);
  assert.equal(report.transactionCount, 1);
  assert.equal(report.cancelledCount, 1);
  assert.equal(report.itemsSold, 2);
  assert.equal(report.topProducts[0].name, 'Minyak 1L');
  const activeHour = report.hourlySeries.find((h) => h.transactions === 1);
  assert.ok(activeHour);
  assert.equal(activeHour.revenue, 36000);
  assert.equal(activeHour.profit, 6000);
  assert.equal(report.byCashier[0].cashierName, 'Rina');
  assert.equal(report.byCashier[0].items, 2);
  assert.equal(report.byCashier[0].profit, 6000);
});

test('findProductByBarcode, getStockStatus, QRIS payload, and CSV export work cleanly', () => {
  const prod: Product = {
    id: 'p1',
    barcode: '8992761111014',
    name: 'Minyak Goreng 1L',
    category: 'Sembako',
    unit: 'btl',
    costPrice: 15000,
    sellPrice: 18500,
    stock: 3,
    minStock: 5,
    updatedAt: new Date().toISOString(),
  };
  assert.equal(findProductByBarcode([prod], '  8992761111014  ')?.id, 'p1');
  assert.equal(getStockStatus(prod), 'MENIPIS');
  assert.equal(getStockStatus({ ...prod, stock: 0 }), 'HABIS');
  assert.equal(getStockStatus({ ...prod, stock: 20 }), 'AMAN');

  const qris = buildQrisPayload('WarungKita', 'ID1026000012345', 25000, 'WK-20261227-0001');
  assert.ok(qris.includes('ID1026000012345'));
  assert.ok(qris.includes('25000'));

  const csv = exportTransactionsToCsv([]);
  assert.ok(csv.startsWith('No. Struk,'));
});
