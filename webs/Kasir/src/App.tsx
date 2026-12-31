import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Boxes,
  Settings,
  ShoppingCart,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  CartItem,
  Employee,
  PaymentMethod,
  PosDatabase,
  Product,
  StockMovement,
  StockMovementType,
  StoreSettings,
  Transaction,
  ViewRoute,
} from './types';
import { createSeedDatabase } from './data/seedData';
import {
  calculateCartTotals,
  formatRupiah,
  generateInvoiceNumber,
  generatePaymentReference,
  getStockStatus,
  toLocalDateKey,
} from './utils/posLogic';
import { loadDatabase, saveDatabase, subscribeRealtimeSync } from './utils/storage';
import { PosView } from './components/PosView';
import { InventoryView } from './components/InventoryView';
import { ReportsView } from './components/ReportsView';
import { EmployeesView } from './components/EmployeesView';
import { SettingsView } from './components/SettingsView';
import { PaymentModal } from './components/PaymentModal';
import { ReceiptModal } from './components/ReceiptModal';
import { PinSwitchModal } from './components/PinSwitchModal';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

const NAV_ITEMS: Array<{ id: ViewRoute; label: string; icon: typeof ShoppingCart }> = [
  { id: 'kasir', label: 'Kasir', icon: ShoppingCart },
  { id: 'inventaris', label: 'Inventaris', icon: Boxes },
  { id: 'laporan', label: 'Laporan', icon: BarChart3 },
  { id: 'karyawan', label: 'Karyawan', icon: Users },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

const VIEW_TITLES: Record<ViewRoute, string> = {
  kasir: 'Kasir',
  inventaris: 'Manajemen Inventaris',
  laporan: 'Laporan Harian',
  karyawan: 'Karyawan & Shift',
  pengaturan: 'Pengaturan',
};

export default function App() {
  const [db, setDb] = useState<PosDatabase>(() => loadDatabase());
  const [route, setRoute] = useState<ViewRoute>('kasir');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [receiptAutoPrint, setReceiptAutoPrint] = useState(false);
  const [pinSwitchOpen, setPinSwitchOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  // Real-time multi-tab synchronization
  useEffect(() => {
    return subscribeRealtimeSync(() => {
      setDb(loadDatabase());
    });
  }, []);

  const commitDb = useCallback((updater: (prev: PosDatabase) => PosDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDatabase(next, true);
      return next;
    });
  }, []);

  const activeEmployee: Employee = useMemo(() => {
    return (
      db.employees.find((e) => e.id === db.activeEmployeeId) ??
      db.employees[0]
    );
  }, [db.employees, db.activeEmployeeId]);

  const todayKey = toLocalDateKey(new Date().toISOString());
  const todayStats = useMemo(() => {
    const todayTxs = db.transactions.filter(
      (t) => toLocalDateKey(t.createdAt) === todayKey
    );
    const completed = todayTxs.filter((t) => t.status === 'SELESAI');
    const revenue = completed.reduce((s, t) => s + t.total, 0);
    return {
      totalCountAll: todayTxs.length,
      completedCount: completed.length,
      revenue,
    };
  }, [db.transactions, todayKey]);

  const lowStockCount = useMemo(
    () => db.products.filter((p) => getStockStatus(p) !== 'AMAN').length,
    [db.products]
  );

  const cartTotals = useMemo(
    () => calculateCartTotals(cart, discount, db.settings.taxRate),
    [cart, discount, db.settings.taxRate]
  );

  const invoicePreview = useMemo(
    () => generateInvoiceNumber(new Date(), todayStats.totalCountAll),
    [todayStats.totalCountAll]
  );

  // Cart Actions
  const handleAddToCart = useCallback(
    (product: Product) => {
      if (product.stock <= 0) {
        notify(`Stok "${product.name}" habis.`, 'error');
        return;
      }
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.productId === product.id);
        if (idx >= 0) {
          const item = prev[idx];
          if (item.quantity >= product.stock) {
            notify(`Maksimal stok "${product.name}" adalah ${product.stock}.`, 'error');
            return prev;
          }
          const copy = [...prev];
          copy[idx] = { ...item, quantity: item.quantity + 1, maxStock: product.stock };
          return copy;
        }
        return [
          ...prev,
          {
            productId: product.id,
            barcode: product.barcode,
            name: product.name,
            unit: product.unit,
            sellPrice: product.sellPrice,
            costPrice: product.costPrice,
            quantity: 1,
            maxStock: product.stock,
          },
        ];
      });
    },
    [notify]
  );

  const handleUpdateQty = useCallback((productId: string, nextQty: number) => {
    setCart((prev) => {
      if (nextQty <= 0) {
        return prev.filter((i) => i.productId !== productId);
      }
      return prev.map((i) =>
        i.productId === productId
          ? { ...i, quantity: Math.min(i.maxStock, nextQty) }
          : i
      );
    });
  }, []);

  const handleRemoveFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
    setDiscount(0);
  }, []);

  // Checkout Action
  const handleConfirmPayment = useCallback(
    (payload: {
      method: PaymentMethod;
      provider?: string;
      reference?: string;
      amountPaid: number;
      change: number;
      autoPrint: boolean;
    }) => {
      if (cart.length === 0) return;
      const now = new Date();
      const nowIso = now.toISOString();
      const currentTodayCount = db.transactions.filter(
        (t) => toLocalDateKey(t.createdAt) === toLocalDateKey(nowIso)
      ).length;
      const invoiceNumber = generateInvoiceNumber(now, currentTodayCount);

      const newTx: Transaction = {
        id: `tx-${now.getTime()}`,
        invoiceNumber,
        createdAt: nowIso,
        cashierId: activeEmployee.id,
        cashierName: activeEmployee.name,
        items: cart.map((i) => ({
          productId: i.productId,
          barcode: i.barcode,
          name: i.name,
          unit: i.unit,
          quantity: i.quantity,
          sellPrice: i.sellPrice,
          costPrice: i.costPrice,
          subtotal: i.sellPrice * i.quantity,
        })),
        subtotal: cartTotals.subtotal,
        discount: cartTotals.discount,
        taxRate: db.settings.taxRate,
        taxAmount: cartTotals.taxAmount,
        total: cartTotals.grandTotal,
        totalCost: cartTotals.totalCost,
        profit: cartTotals.estimatedProfit,
        paymentMethod: payload.method,
        paymentProvider: payload.provider,
        paymentRef:
          payload.method === 'TUNAI'
            ? undefined
            : payload.reference || generatePaymentReference(payload.method, now),
        amountPaid: payload.amountPaid,
        change: payload.change,
        status: 'SELESAI',
      };

      commitDb((prev) => {
        const movements: StockMovement[] = [];
        const nextProducts = prev.products.map((prod) => {
          const sold = cart.find((c) => c.productId === prod.id);
          if (!sold) return prod;
          const nextStock = Math.max(0, prod.stock - sold.quantity);
          movements.push({
            id: `mv-${now.getTime()}-${prod.id}`,
            productId: prod.id,
            productName: prod.name,
            type: 'PENJUALAN',
            qtyChange: -sold.quantity,
            previousStock: prod.stock,
            newStock: nextStock,
            note: `Transaksi ${invoiceNumber}`,
            actorName: activeEmployee.name,
            createdAt: nowIso,
          });
          return { ...prod, stock: nextStock, updatedAt: nowIso };
        });

        return {
          ...prev,
          products: nextProducts,
          transactions: [newTx, ...prev.transactions],
          stockMovements: [...movements, ...prev.stockMovements].slice(0, 300),
        };
      });

      setCart([]);
      setDiscount(0);
      setPaymentModalOpen(false);
      setReceiptAutoPrint(payload.autoPrint);
      setReceiptTx(newTx);
      notify(`Transaksi ${invoiceNumber} berhasil disimpan.`, 'success');
    },
    [cart, cartTotals, db.settings.taxRate, db.transactions, activeEmployee, commitDb, notify]
  );

  // Void Transaction
  const handleVoidTransaction = useCallback(
    (txId: string) => {
      const target = db.transactions.find((t) => t.id === txId);
      if (!target || target.status === 'DIBATALKAN') return;
      const nowIso = new Date().toISOString();

      commitDb((prev) => {
        const restoredMoves: StockMovement[] = [];
        const nextProducts = prev.products.map((prod) => {
          const item = target.items.find((i) => i.productId === prod.id);
          if (!item) return prod;
          const newStock = prod.stock + item.quantity;
          restoredMoves.push({
            id: `mv-void-${Date.now()}-${prod.id}`,
            productId: prod.id,
            productName: prod.name,
            type: 'MASUK',
            qtyChange: item.quantity,
            previousStock: prod.stock,
            newStock,
            note: `Pengembalian batal ${target.invoiceNumber}`,
            actorName: activeEmployee.name,
            createdAt: nowIso,
          });
          return { ...prod, stock: newStock, updatedAt: nowIso };
        });

        return {
          ...prev,
          products: nextProducts,
          transactions: prev.transactions.map((t) =>
            t.id === txId ? { ...t, status: 'DIBATALKAN' } : t
          ),
          stockMovements: [...restoredMoves, ...prev.stockMovements].slice(0, 300),
        };
      });
      notify(`Transaksi ${target.invoiceNumber} dibatalkan dan stok dikembalikan.`, 'info');
    },
    [db.transactions, activeEmployee.name, commitDb, notify]
  );

  // Inventory CRUD
  const handleSaveProduct = useCallback(
    (product: Product, isNew: boolean) => {
      commitDb((prev) => {
        if (isNew) {
          const move: StockMovement = {
            id: `mv-init-${Date.now()}`,
            productId: product.id,
            productName: product.name,
            type: 'MASUK',
            qtyChange: product.stock,
            previousStock: 0,
            newStock: product.stock,
            note: 'Stok awal produk baru',
            actorName: activeEmployee.name,
            createdAt: product.updatedAt,
          };
          return {
            ...prev,
            products: [product, ...prev.products],
            stockMovements: product.stock > 0 ? [move, ...prev.stockMovements] : prev.stockMovements,
          };
        }
        return {
          ...prev,
          products: prev.products.map((p) => (p.id === product.id ? product : p)),
        };
      });
      notify(isNew ? `Produk "${product.name}" ditambahkan.` : `Produk "${product.name}" diperbarui.`, 'success');
    },
    [activeEmployee.name, commitDb, notify]
  );

  const handleDeleteProduct = useCallback(
    (productId: string) => {
      const target = db.products.find((p) => p.id === productId);
      if (!target) return;
      commitDb((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== productId),
      }));
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      notify(`Produk "${target.name}" dihapus dari inventaris.`, 'info');
    },
    [db.products, commitDb, notify]
  );

  const handleAdjustStock = useCallback(
    (payload: {
      productId: string;
      type: StockMovementType;
      qtyValue: number;
      note: string;
    }) => {
      const target = db.products.find((p) => p.id === payload.productId);
      if (!target) return;
      const prevStock = target.stock;
      const newStock =
        payload.type === 'MASUK'
          ? prevStock + payload.qtyValue
          : payload.type === 'KELUAR'
            ? Math.max(0, prevStock - payload.qtyValue)
            : Math.max(0, payload.qtyValue);
      const qtyChange = newStock - prevStock;
      const nowIso = new Date().toISOString();

      const mv: StockMovement = {
        id: `mv-${Date.now()}`,
        productId: target.id,
        productName: target.name,
        type: payload.type,
        qtyChange,
        previousStock: prevStock,
        newStock,
        note: payload.note,
        actorName: activeEmployee.name,
        createdAt: nowIso,
      };

      commitDb((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === target.id ? { ...p, stock: newStock, updatedAt: nowIso } : p
        ),
        stockMovements: [mv, ...prev.stockMovements].slice(0, 300),
      }));
      notify(`Stok "${target.name}" diperbarui menjadi ${newStock} ${target.unit}.`, 'success');
    },
    [db.products, activeEmployee.name, commitDb, notify]
  );

  // Employee Actions
  const handleSaveEmployee = useCallback(
    (employee: Employee, isNew: boolean) => {
      commitDb((prev) => ({
        ...prev,
        employees: isNew
          ? [...prev.employees, employee]
          : prev.employees.map((e) => (e.id === employee.id ? employee : e)),
      }));
      notify(isNew ? `Karyawan ${employee.name} ditambahkan.` : `Data ${employee.name} diperbarui.`, 'success');
    },
    [commitDb, notify]
  );

  const handleToggleEmployeeActive = useCallback(
    (employeeId: string) => {
      commitDb((prev) => ({
        ...prev,
        employees: prev.employees.map((e) =>
          e.id === employeeId ? { ...e, active: !e.active } : e
        ),
      }));
      notify('Status karyawan diperbarui.', 'info');
    },
    [commitDb, notify]
  );

  const handleSwitchEmployee = useCallback(
    (employee: Employee) => {
      commitDb((prev) => ({ ...prev, activeEmployeeId: employee.id }));
      notify(`Kasir aktif diganti ke ${employee.name} (${employee.role}).`, 'success');
    },
    [commitDb, notify]
  );

  // Settings Actions
  const handleSaveSettings = useCallback(
    (next: StoreSettings) => {
      commitDb((prev) => ({ ...prev, settings: next }));
      notify('Pengaturan toko berhasil disimpan.', 'success');
    },
    [commitDb, notify]
  );

  const handleResetDemo = useCallback(() => {
    const fresh = createSeedDatabase();
    saveDatabase(fresh, true);
    setDb(fresh);
    setCart([]);
    setDiscount(0);
    notify('Data demo berhasil diatur ulang.', 'info');
  }, [notify]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f5f6f7] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[228px] shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-slate-200 px-5">
          <span className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
            WarungKita
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Navigasi utama">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = route === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setRoute(id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </span>
                {id === 'inventaris' && lowStockCount > 0 && (
                  <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
                    {lowStockCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <p className="text-[11px] text-slate-400">Omzet Hari Ini</p>
          <p className="mt-0.5 font-mono text-base font-bold text-slate-900 tabular-nums">
            {formatRupiah(todayStats.revenue)}
          </p>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {todayStats.completedCount} transaksi selesai
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar (3 clean zones) */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="text-base font-extrabold tracking-tight text-slate-900 lg:hidden whitespace-nowrap">
              WarungKita
            </span>
            <h1 className="truncate text-base font-semibold text-slate-900 whitespace-nowrap sm:text-lg">
              {VIEW_TITLES[route]}
            </h1>
          </div>

          <p className="hidden text-xs text-slate-500 md:block whitespace-nowrap">
            {new Date().toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>

          <button
            type="button"
            onClick={() => setPinSwitchOpen(true)}
            className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100"
          >
            <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
            <span>{activeEmployee.name}</span>
          </button>
        </header>

        {/* Main Workspace */}
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden pb-14 lg:pb-0">
          {route === 'kasir' && (
            <PosView
              products={db.products}
              cart={cart}
              discount={discount}
              settings={db.settings}
              onAddToCart={handleAddToCart}
              onUpdateQty={handleUpdateQty}
              onRemoveFromCart={handleRemoveFromCart}
              onClearCart={handleClearCart}
              onChangeDiscount={setDiscount}
              onOpenPayment={() => setPaymentModalOpen(true)}
              onNotify={notify}
            />
          )}

          {route === 'inventaris' && (
            <InventoryView
              products={db.products}
              stockMovements={db.stockMovements}
              activeEmployeeName={activeEmployee.name}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onAdjustStock={handleAdjustStock}
            />
          )}

          {route === 'laporan' && (
            <ReportsView
              transactions={db.transactions}
              onViewReceipt={(tx) => {
                setReceiptAutoPrint(false);
                setReceiptTx(tx);
              }}
              onVoidTransaction={handleVoidTransaction}
            />
          )}

          {route === 'karyawan' && (
            <EmployeesView
              employees={db.employees}
              transactions={db.transactions}
              activeEmployeeId={activeEmployee.id}
              onSaveEmployee={handleSaveEmployee}
              onToggleActive={handleToggleEmployeeActive}
              onRequestSwitch={() => setPinSwitchOpen(true)}
            />
          )}

          {route === 'pengaturan' && (
            <SettingsView
              settings={db.settings}
              database={db}
              onSaveSettings={handleSaveSettings}
              onResetDemo={handleResetDemo}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi seluler"
        className="fixed inset-x-0 bottom-0 z-40 grid h-14 grid-cols-5 border-t border-slate-200 bg-white lg:hidden"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = route === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setRoute(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <PaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        grandTotal={cartTotals.grandTotal}
        itemCount={cartTotals.totalItems}
        invoicePreview={invoicePreview}
        settings={db.settings}
        onConfirmPayment={handleConfirmPayment}
      />

      <ReceiptModal
        transaction={receiptTx}
        settings={db.settings}
        shouldAutoPrint={receiptAutoPrint}
        onClose={() => {
          setReceiptTx(null);
          setReceiptAutoPrint(false);
        }}
      />

      <PinSwitchModal
        isOpen={pinSwitchOpen}
        onClose={() => setPinSwitchOpen(false)}
        employees={db.employees}
        activeEmployeeId={activeEmployee.id}
        onSelectEmployee={handleSwitchEmployee}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 left-4 right-4 z-[60] rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg transition-opacity lg:bottom-5 lg:left-auto lg:right-5 lg:max-w-sm ${
            toast.tone === 'error'
              ? 'bg-red-700 text-white'
              : toast.tone === 'success'
                ? 'bg-emerald-800 text-white'
                : 'bg-slate-900 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
