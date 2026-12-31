export type ProductCategory =
  | 'Sembako'
  | 'Minuman'
  | 'Makanan Ringan'
  | 'Mie & Bumbu'
  | 'Kebutuhan Rumah';

export type PaymentMethod =
  | 'TUNAI'
  | 'QRIS'
  | 'EWALLET'
  | 'TRANSFER'
  | 'DEBIT';

export type EWalletProvider = 'GoPay' | 'OVO' | 'DANA' | 'ShopeePay';

export type EmployeeRole = 'Pemilik' | 'Kasir' | 'Gudang';

export type ViewRoute = 'kasir' | 'inventaris' | 'laporan' | 'karyawan' | 'pengaturan';

export interface Product {
  id: string;
  barcode: string;
  name: string;
  category: ProductCategory;
  unit: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  imageUrl?: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  barcode: string;
  name: string;
  unit: string;
  sellPrice: number;
  costPrice: number;
  quantity: number;
  maxStock: number;
}

export interface TransactionItem {
  productId: string;
  barcode: string;
  name: string;
  unit: string;
  quantity: number;
  sellPrice: number;
  costPrice: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  invoiceNumber: string;
  createdAt: string; // ISO string
  cashierId: string;
  cashierName: string;
  items: TransactionItem[];
  subtotal: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  totalCost: number;
  profit: number;
  paymentMethod: PaymentMethod;
  paymentProvider?: string;
  paymentRef?: string;
  amountPaid: number;
  change: number;
  status: 'SELESAI' | 'DIBATALKAN';
}

export type StockMovementType = 'MASUK' | 'KELUAR' | 'OPNAME' | 'PENJUALAN';

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: StockMovementType;
  qtyChange: number;
  previousStock: number;
  newStock: number;
  note: string;
  actorName: string;
  createdAt: string;
}

export interface Employee {
  id: string;
  name: string;
  role: EmployeeRole;
  pin: string; // 4-digit PIN
  phone: string;
  shift: 'Pagi (07:00-15:00)' | 'Sore (15:00-23:00)' | 'Fleksibel';
  active: boolean;
  joinedAt: string;
}

export interface StoreSettings {
  storeName: string;
  address: string;
  phone: string;
  receiptFooter: string;
  taxRate: number; // percentage, e.g. 0 or 11
  autoPrintReceipt: boolean;
  paperWidth: '58mm' | '80mm';
  qrisMerchantName: string;
  qrisNmid: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
}

export interface PosDatabase {
  products: Product[];
  transactions: Transaction[];
  stockMovements: StockMovement[];
  employees: Employee[];
  settings: StoreSettings;
  activeEmployeeId: string;
  lastUpdatedAt: string;
}

export const CATEGORY_IMAGES: Record<ProductCategory, string> = {
  Sembako: './images/grocery_staples_rice_1798410843004.jpg',
  Minuman: './images/grocery_beverages_bottles_1798410842886.jpg',
  'Makanan Ringan': './images/grocery_snacks_pack_1798410844454.jpg',
  'Mie & Bumbu': './images/grocery_instant_noodles_1798410843760.jpg',
  'Kebutuhan Rumah': './images/grocery_homecare_soap_1798410843570.jpg',
};

export const ALL_CATEGORIES: ProductCategory[] = [
  'Sembako',
  'Minuman',
  'Makanan Ringan',
  'Mie & Bumbu',
  'Kebutuhan Rumah',
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  TUNAI: 'Tunai',
  QRIS: 'QRIS',
  EWALLET: 'E-Wallet',
  TRANSFER: 'Transfer Bank',
  DEBIT: 'Kartu Debit',
};
