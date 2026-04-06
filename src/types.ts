export interface ProductSerial {
  id: string;
  serialNumber: string;
  status: 'in stock' | 'sold';
}

export interface Product {
  id: string;
  name: string;
  category: string;
  brand: string;
  purchasePrice: number;
  sellingPrice: number;
  warrantyMonths: number;
  serials: ProductSerial[];
}

export interface Serial extends ProductSerial {
  productId: string;
}

export interface Sale {
  id: string;
  productId: string;
  productName: string;
  serialNumber: string;
  totalPrice: number;
  profit: number;
  date: string; // ISO string
  warrantyExpiry: string; // ISO string
  warrantyMonths: number;
}

export interface InvoiceItem {
  productName: string;
  serialNumber: string;
  unitPrice: number;
  warrantyMonths: number;
  warrantyExpiry: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName?: string;
  customerPhone?: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  grandTotal: number;
  date: string;
}

export interface User {
  username: string;
  isLoggedIn: boolean;
}

export interface GoogleTokens {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

export interface BackupData {
  products: Product[];
  sales: Sale[];
  invoices?: Invoice[];
  timestamp: string;
}
