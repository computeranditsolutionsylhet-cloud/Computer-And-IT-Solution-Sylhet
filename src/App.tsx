/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  BarChart3, 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  X,
  AlertTriangle, 
  LogOut, 
  Download,
  Filter,
  ChevronRight,
  PackagePlus,
  Cloud,
  RefreshCw,
  Upload,
  Database,
  ShieldCheck,
  Hash,
  FileText,
  Printer,
  Home,
  ArrowLeft,
  Check
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { format, startOfMonth, endOfMonth, isSameDay, parseISO, startOfDay, endOfDay, addMonths, isAfter } from 'date-fns';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { cn, formatCurrency } from './lib/utils';
import { Product, Sale, User, GoogleTokens, BackupData, Serial, Invoice, InvoiceItem, ProductSerial } from './types';

// Mock Auth
const AUTH_KEY = 'stock_pro_auth';
const PRODUCTS_KEY = 'stock_pro_products';
const SERIALS_KEY = 'stock_pro_serials';
const SALES_KEY = 'stock_pro_sales';
const INVOICES_KEY = 'stock_pro_invoices';
const GOOGLE_TOKENS_KEY = 'stock_pro_google_tokens';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'sales' | 'reports' | 'backup' | 'serials' | 'warranty' | 'invoices'>('dashboard');
  const [products, setProducts] = useState<Product[]>([]);
  const serials = useMemo(() => 
    products.flatMap(p => p.serials.map(s => ({ ...s, productId: p.id } as Serial))),
    [products]
  );
  const [sales, setSales] = useState<Sale[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [googleTokens, setGoogleTokens] = useState<GoogleTokens | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);

  // Login State
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Product Form State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState<Omit<Product, 'id' | 'serials'> & { quantity: number }>({
    name: '',
    category: '',
    brand: '',
    purchasePrice: 0,
    sellingPrice: 0,
    warrantyMonths: 12,
    quantity: 0
  });
  const [bulkSerials, setBulkSerials] = useState('');

  // Sales Form State
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedSerialIds, setSelectedSerialIds] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState(0);

  // Warranty Check State
  const [warrantySearchQuery, setWarrantySearchQuery] = useState('');

  // Shop Details State
  const [shopDetails, setShopDetails] = useState({
    name: 'Computer & IT Solution',
    address: '123 Tech Street, Sylhet, Bangladesh',
    phone: '+880 1234 567890'
  });

  // Search/Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Load Data
  useEffect(() => {
    const storedUser = localStorage.getItem(AUTH_KEY);
    if (storedUser) setUser(JSON.parse(storedUser));

    const storedProducts = localStorage.getItem(PRODUCTS_KEY);

    if (storedProducts) {
      const parsed = JSON.parse(storedProducts);
      // Migration: Ensure serials array exists and other fields
      const migratedProducts = parsed.map((p: any) => ({
        ...p,
        name: p.name || 'Unnamed Product',
        brand: p.brand || '',
        category: p.category || 'General',
        serials: p.serials || []
      }));
      setProducts(migratedProducts);
    }

    const storedSales = localStorage.getItem(SALES_KEY);
    if (storedSales) {
      const parsed = JSON.parse(storedSales);
      // Migration: Ensure serialNumber exists
      const migratedSales = parsed.map((s: any) => ({
        ...s,
        productName: s.productName || 'Unknown Product',
        serialNumber: s.serialNumber || ''
      }));
      setSales(migratedSales);
    }

    const storedInvoices = localStorage.getItem(INVOICES_KEY);
    if (storedInvoices) setInvoices(JSON.parse(storedInvoices));

    const storedTokens = localStorage.getItem(GOOGLE_TOKENS_KEY);
    if (storedTokens) setGoogleTokens(JSON.parse(storedTokens));

    setIsAuthReady(true);
  }, []);

  // Save Data
  useEffect(() => {
    if (isAuthReady) {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
      localStorage.setItem(SALES_KEY, JSON.stringify(sales));
      localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices));
      if (googleTokens) {
        localStorage.setItem(GOOGLE_TOKENS_KEY, JSON.stringify(googleTokens));
      } else {
        localStorage.removeItem(GOOGLE_TOKENS_KEY);
      }
    }
  }, [products, sales, invoices, isAuthReady]);

  // Auto-backup to Google Drive if connected
  useEffect(() => {
    if (isAuthReady && googleTokens && (products.length > 0 || sales.length > 0)) {
      const timer = setTimeout(() => {
        uploadToGoogleDrive(false);
      }, 3000); // Debounce auto-backup
      return () => clearTimeout(timer);
    }
  }, [products, sales]);

  // OAuth Message Listener
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
        setGoogleTokens(event.data.tokens);
        alert('Connected to Google Drive successfully!');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts if user is typing in an input/textarea (except Escape)
      const isTyping = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      
      if (e.key === 'Escape') {
        setIsProductModalOpen(false);
        setIsInvoiceModalOpen(false);
        if (!isTyping) setActiveTab('dashboard');
        return;
      }

      if (isTyping) return;

      switch (e.key) {
        case 'F2':
          e.preventDefault();
          setActiveTab('products');
          break;
        case 'F3':
          e.preventDefault();
          setActiveTab('sales');
          break;
        case 'F4':
          e.preventDefault();
          setEditingProduct(null);
          setProductForm({ name: '', category: '', brand: '', purchasePrice: 0, sellingPrice: 0, warrantyMonths: 12, quantity: 0 });
          setBulkSerials('');
          setActiveTab('products');
          setIsProductModalOpen(true);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveTab, setIsProductModalOpen, setIsInvoiceModalOpen, setEditingProduct, setProductForm, setBulkSerials]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginUsername === 'admin' && loginPassword === 'admin123') {
      const newUser = { username: loginUsername, isLoggedIn: true };
      setUser(newUser);
      localStorage.setItem(AUTH_KEY, JSON.stringify(newUser));
      setLoginError('');
    } else {
      setLoginError('Invalid username or password');
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem(AUTH_KEY);
  };

  const addOrUpdateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Saving product...', productForm);
    
    const serialList = (bulkSerials || '')
      .split(/[\n,\s]+/)
      .map(s => s.trim())
      .filter(s => s !== '');

    // If no serials provided but quantity is set, generate generic serials
    if (serialList.length === 0 && (productForm.quantity || 0) > 0) {
      for (let i = 1; i <= (productForm.quantity || 0); i++) {
        serialList.push(`SN-${Math.random().toString(36).substr(2, 6).toUpperCase()}-${i}`);
      }
    }

    // Check for duplicate serials in the input
    const uniqueInputSerials = new Set(serialList);
    if (uniqueInputSerials.size !== serialList.length) {
      alert('Duplicate serial numbers in input!');
      return;
    }

    // Check against existing serials (excluding current product if editing)
    const existingSerialNumbers = products
      .filter(p => !editingProduct || p.id !== editingProduct.id)
      .flatMap(p => p.serials.map(s => s.serialNumber));
    
    const duplicates = serialList.filter(s => existingSerialNumbers.includes(s));
    if (duplicates.length > 0) {
      alert(`The following serial numbers already exist in another product: ${duplicates.join(', ')}`);
      return;
    }

    // Validation
    if (!productForm.name || isNaN(productForm.purchasePrice) || isNaN(productForm.sellingPrice)) {
      alert('Please fill in all required fields correctly.');
      return;
    }

    const newSerials: ProductSerial[] = serialList.map(sn => ({
      id: Math.random().toString(36).substr(2, 9),
      serialNumber: sn,
      status: 'in stock'
    }));

    try {
      if (editingProduct) {
        setProducts(products.map(p => 
          p.id === editingProduct.id 
            ? { ...p, ...productForm, serials: [...p.serials, ...newSerials] } 
            : p
        ));
      } else {
        const newProduct: Product = {
          ...productForm,
          id: Math.random().toString(36).substr(2, 9),
          serials: newSerials
        };
        setProducts([...products, newProduct]);
      }

      setIsProductModalOpen(false);
      setEditingProduct(null);
      setProductForm({ name: '', category: '', brand: '', purchasePrice: 0, sellingPrice: 0, warrantyMonths: 12, quantity: 0 });
      setBulkSerials('');
      alert('Product saved successfully!');
    } catch (err) {
      console.error('Error saving product:', err);
      alert('Failed to save product. Please try again.');
    }
  };

  const deleteProduct = (id: string) => {
    if (window.confirm('Are you sure you want to delete this product? This will also delete all its serial numbers.')) {
      setProducts(products.filter(p => p.id !== id));
    }
  };

  const handleSale = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Processing sale...', { selectedProductId, selectedSerialIds, discount });
    
    const product = products.find(p => p.id === selectedProductId);
    if (!product) {
      alert('Product not found!');
      return;
    }

    if (selectedSerialIds.length === 0) {
      alert('Please select at least one serial number!');
      return;
    }

    try {
      const saleDate = new Date();
      const warrantyExpiry = addMonths(saleDate, product.warrantyMonths);

      const newSales: Sale[] = selectedSerialIds.map(sid => {
        const serial = serials.find(s => s.id === sid);
        const totalSalePrice = product.sellingPrice;
        const totalPurchasePrice = product.purchasePrice;
        const profit = totalSalePrice - totalPurchasePrice;

        return {
          id: Math.random().toString(36).substr(2, 9),
          productId: product.id,
          productName: product.name,
          serialNumber: serial?.serialNumber || '',
          totalPrice: totalSalePrice,
          profit: profit,
          date: saleDate.toISOString(),
          warrantyExpiry: warrantyExpiry.toISOString(),
          warrantyMonths: product.warrantyMonths
        };
      });

      // Generate Invoice
      const subtotal = product.sellingPrice * selectedSerialIds.length;
      const grandTotal = subtotal - (discount || 0);
      const invoiceNumber = `INV-${(invoices.length + 1).toString().padStart(4, '0')}`;
      
      const newInvoice: Invoice = {
        id: Math.random().toString(36).substr(2, 9),
        invoiceNumber,
        customerName: customerName || 'Walk-in Customer',
        customerPhone,
        items: selectedSerialIds.map(sid => {
          const serial = serials.find(s => s.id === sid);
          return {
            productName: product.name,
            serialNumber: serial?.serialNumber || '',
            unitPrice: product.sellingPrice,
            warrantyMonths: product.warrantyMonths,
            warrantyExpiry: warrantyExpiry.toISOString()
          };
        }),
        subtotal,
        discount: discount || 0,
        grandTotal,
        date: saleDate.toISOString()
      };

      setSales([...newSales, ...sales]);
      setInvoices([newInvoice, ...invoices]);
      
      // Update product serials status
      setProducts(products.map(p => 
        p.id === product.id 
          ? { 
              ...p, 
              serials: p.serials.map(s => 
                selectedSerialIds.includes(s.id) ? { ...s, status: 'sold' } : s
              ) 
            } 
          : p
      ));
      
      setSelectedProductId('');
      setSelectedSerialIds([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscount(0);
      
      setSelectedInvoice(newInvoice);
      setIsInvoiceModalOpen(true);
      alert('Sale successful! Invoice generated.');
    } catch (err) {
      console.error('Error processing sale:', err);
      alert('Failed to process sale. Please try again.');
    }
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text('Hardware Stock Pro - Sales Report', 14, 15);
    
    const tableData = sales.map(s => [
      format(parseISO(s.date), 'yyyy-MM-dd HH:mm'),
      s.productName,
      s.serialNumber,
      formatCurrency(s.totalPrice),
      formatCurrency(s.profit)
    ]);

    (doc as any).autoTable({
      head: [['Date', 'Product', 'S/N', 'Total', 'Profit']],
      body: tableData,
      startY: 20
    });

    doc.save(`sales-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  const exportWarrantyReport = () => {
    const doc = new jsPDF();
    doc.text('Hardware Stock Pro - Warranty Report', 14, 15);
    
    const tableData = sales.map(s => {
      const isExpired = isAfter(new Date(), parseISO(s.warrantyExpiry));
      return [
        s.serialNumber,
        s.productName,
        format(parseISO(s.date), 'yyyy-MM-dd'),
        format(parseISO(s.warrantyExpiry), 'yyyy-MM-dd'),
        isExpired ? 'Expired' : 'Valid'
      ];
    });

    (doc as any).autoTable({
      head: [['S/N', 'Product', 'Sale Date', 'Expiry', 'Status']],
      body: tableData,
      startY: 20
    });

    doc.save(`warranty-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  const generateInvoicePDF = (invoice: Invoice) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header - Centered
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    doc.setTextColor(30, 41, 59); // slate-800
    const shopNameWidth = doc.getTextWidth(shopDetails.name);
    doc.text(shopDetails.name, (pageWidth - shopNameWidth) / 2, 20);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139); // slate-500
    const addressWidth = doc.getTextWidth(shopDetails.address);
    doc.text(shopDetails.address, (pageWidth - addressWidth) / 2, 28);
    
    const phoneWidth = doc.getTextWidth(`Phone: ${shopDetails.phone}`);
    doc.text(`Phone: ${shopDetails.phone}`, (pageWidth - phoneWidth) / 2, 33);
    
    // Horizontal Line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.line(14, 38, pageWidth - 14, 38);
    
    // Invoice Details
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59);
    doc.text('INVOICE', 14, 50);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Invoice #: ${invoice.invoiceNumber}`, 14, 58);
    doc.text(`Date: ${format(parseISO(invoice.date), 'MMM dd, yyyy')}`, 14, 63);
    
    // Customer Info
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Bill To:', 140, 50);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(invoice.customerName || 'Walk-in Customer', 140, 57);
    if (invoice.customerPhone) {
      doc.text(`Phone: ${invoice.customerPhone}`, 140, 62);
    }
    
    // Items Table
    const tableData = invoice.items.map(item => [
      item.productName,
      item.serialNumber,
      `${item.warrantyMonths} Months`,
      formatCurrency(item.unitPrice),
      formatCurrency(item.unitPrice)
    ]);
    
    (doc as any).autoTable({
      head: [['Product', 'S/N', 'Warranty', 'Unit Price', 'Total']],
      body: tableData,
      startY: 75,
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235] }, // blue-600
    });
    
    // Totals
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.text('Subtotal:', 140, finalY);
    doc.text(formatCurrency(invoice.subtotal), 170, finalY);
    
    doc.text('Discount:', 140, finalY + 7);
    doc.text(`- ${formatCurrency(invoice.discount)}`, 170, finalY + 7);
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Grand Total:', 140, finalY + 15);
    doc.text(formatCurrency(invoice.grandTotal), 170, finalY + 15);
    
    // Footer
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('Thank you for your business!', 14, finalY + 30);
    doc.text('Terms: Warranty valid from the date of purchase.', 14, finalY + 35);
    
    doc.save(`invoice-${invoice.invoiceNumber}.pdf`);
  };

  // Backup & Sync Logic
  const getBackupData = (): BackupData => ({
    products,
    sales,
    invoices,
    timestamp: new Date().toISOString()
  });

  const downloadLocalBackup = () => {
    const data = getBackupData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock_backup_${format(new Date(), 'yyyy-MM-dd')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const restoreLocalBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data: BackupData = JSON.parse(event.target?.result as string);
        if (data.products && data.sales) {
          if (window.confirm('This will overwrite your current data. Continue?')) {
            setProducts(data.products);
            setSales(data.sales);
            if (data.invoices) setInvoices(data.invoices);
            alert('Data restored successfully!');
          }
        } else {
          throw new Error('Invalid backup file format');
        }
      } catch (err) {
        alert('Failed to restore backup: Invalid file');
      }
    };
    reader.readAsText(file);
  };

  const connectGoogleDrive = async () => {
    try {
      const res = await fetch('/api/auth/google/url');
      const { url } = await res.json();
      window.open(url, 'google_auth', 'width=600,height=700');
    } catch (err) {
      alert('Failed to connect to Google Drive');
    }
  };

  const uploadToGoogleDrive = async (manual = true) => {
    if (!googleTokens) return;
    if (manual) setIsBackingUp(true);

    try {
      const data = getBackupData();
      const fileName = 'stock_backup.json';
      const folderName = 'Stock Manager Backup';

      // 1. Find or create folder
      let folderId = '';
      const folderSearchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`, {
        headers: { Authorization: `Bearer ${googleTokens.access_token}` }
      });
      const folderSearchData = await folderSearchRes.json();

      if (folderSearchData.files?.length > 0) {
        folderId = folderSearchData.files[0].id;
      } else {
        const createFolderRes = await fetch('https://www.googleapis.com/drive/v3/files', {
          method: 'POST',
          headers: { 
            Authorization: `Bearer ${googleTokens.access_token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: folderName,
            mimeType: 'application/vnd.google-apps.folder'
          })
        });
        const createFolderData = await createFolderRes.json();
        folderId = createFolderData.id;
      }

      // 2. Find existing backup file in that folder
      const fileSearchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${fileName}' and '${folderId}' in parents and trashed=false`, {
        headers: { Authorization: `Bearer ${googleTokens.access_token}` }
      });
      const fileSearchData = await fileSearchRes.json();

      const metadata = {
        name: fileName,
        parents: [folderId]
      };

      const fileContent = JSON.stringify(data);
      const file = new Blob([fileContent], { type: 'application/json' });
      const formData = new FormData();
      formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      formData.append('file', file);

      if (fileSearchData.files?.length > 0) {
        // Update existing
        const fileId = fileSearchData.files[0].id;
        await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${googleTokens.access_token}` },
          body: formData
        });
      } else {
        // Create new
        await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
          method: 'POST',
          headers: { Authorization: `Bearer ${googleTokens.access_token}` },
          body: formData
        });
      }

      if (manual) alert('Backup uploaded to Google Drive!');
    } catch (err) {
      console.error('Google Drive Backup Error:', err);
      if (manual) alert('Failed to backup to Google Drive. Please check your connection.');
    } finally {
      if (manual) setIsBackingUp(false);
    }
  };

  const syncFromGoogleDrive = async () => {
    if (!googleTokens) return;
    setIsSyncing(true);

    try {
      const fileName = 'stock_backup.json';
      const folderName = 'Stock Manager Backup';

      const folderSearchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`, {
        headers: { Authorization: `Bearer ${googleTokens.access_token}` }
      });
      const folderSearchData = await folderSearchRes.json();

      if (folderSearchData.files?.length === 0) {
        alert('No backup found in Google Drive.');
        return;
      }

      const folderId = folderSearchData.files[0].id;
      const fileSearchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${fileName}' and '${folderId}' in parents and trashed=false`, {
        headers: { Authorization: `Bearer ${googleTokens.access_token}` }
      });
      const fileSearchData = await fileSearchRes.json();

      if (fileSearchData.files?.length === 0) {
        alert('No backup file found in Google Drive.');
        return;
      }

      const fileId = fileSearchData.files[0].id;
      const downloadRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
        headers: { Authorization: `Bearer ${googleTokens.access_token}` }
      });
      const data: BackupData = await downloadRes.json();

      if (data.products && data.sales) {
        if (window.confirm(`Backup found from ${format(parseISO(data.timestamp), 'MMM dd, HH:mm')}. Restore it?`)) {
          setProducts(data.products);
          setSales(data.sales);
          if (data.invoices) setInvoices(data.invoices);
          alert('Data synced from Google Drive!');
        }
      }
    } catch (err) {
      alert('Failed to sync from Google Drive');
    } finally {
      setIsSyncing(false);
    }
  };

  // Calculations
  const totalProducts = products.length;
  const totalUnits = products.reduce((sum, p) => sum + p.serials.filter(s => s.status === 'in stock').length, 0);
  const totalSalesAmount = sales.reduce((sum, s) => sum + s.totalPrice, 0);
  const totalProfit = sales.reduce((sum, s) => sum + s.profit, 0);
  const lowStockProducts = products.filter(p => p.serials.filter(s => s.status === 'in stock').length < 5);

  const filteredProducts = products.filter(p => {
    const matchesSearch = (p.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                         (p.brand || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categories = ['All', ...Array.from(new Set(products.map(p => p.category)))];

  // Chart Data
  const salesByDay = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return format(d, 'MMM dd');
    }).reverse();

    return last7Days.map(day => {
      const daySales = sales.filter(s => format(parseISO(s.date), 'MMM dd') === day);
      return {
        name: day,
        sales: daySales.reduce((sum, s) => sum + s.totalPrice, 0),
        profit: daySales.reduce((sum, s) => sum + s.profit, 0)
      };
    });
  }, [sales]);

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-slate-100">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-blue-200">
              <Package className="text-white w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Hardware Stock Pro</h1>
            <p className="text-slate-500 text-sm">Manage your inventory with ease</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
              <input 
                type="text" 
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                placeholder="admin"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input 
                type="password" 
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>
            {loginError && <p className="text-red-500 text-xs mt-1">{loginError}</p>}
            <button 
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg shadow-lg shadow-blue-100 transition-all active:scale-[0.98]"
            >
              Sign In
            </button>
            <p className="text-center text-xs text-slate-400 mt-4">
              Default: admin / admin123
            </p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col fixed h-full z-20">
        <div className="p-6 flex items-center gap-3 border-b border-slate-50">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-100">
            <Package className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-slate-900 tracking-tight">StockPro</span>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <SidebarItem 
            icon={<Home size={20} />} 
            label="Home" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={<Package size={20} />} 
            label="Products" 
            active={activeTab === 'products'} 
            onClick={() => setActiveTab('products')} 
          />
          <SidebarItem 
            icon={<ShoppingCart size={20} />} 
            label="Sales" 
            active={activeTab === 'sales'} 
            onClick={() => setActiveTab('sales')} 
          />
          <SidebarItem 
            icon={<BarChart3 size={20} />} 
            label="Reports" 
            active={activeTab === 'reports'} 
            onClick={() => setActiveTab('reports')} 
          />
          <SidebarItem 
            icon={<FileText size={20} />} 
            label="Invoices" 
            active={activeTab === 'invoices'} 
            onClick={() => setActiveTab('invoices')} 
          />
          <SidebarItem 
            icon={<Hash size={20} />} 
            label="Serial Management" 
            active={activeTab === 'serials'} 
            onClick={() => setActiveTab('serials')} 
          />
          <SidebarItem 
            icon={<ShieldCheck size={20} />} 
            label="Warranty Check" 
            active={activeTab === 'warranty'} 
            onClick={() => setActiveTab('warranty')} 
          />
          <SidebarItem 
            icon={<Database size={20} />} 
            label="Backup & Sync" 
            active={activeTab === 'backup'} 
            onClick={() => setActiveTab('backup')} 
          />
        </nav>

        <div className="p-4 border-t border-slate-50">
          <div className="bg-slate-50 rounded-xl p-3 mb-4">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-1">Keyboard Shortcuts</p>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500">Home</span>
                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded shadow-sm font-mono text-slate-900">Esc</kbd>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500">Products</span>
                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded shadow-sm font-mono text-slate-900">F2</kbd>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500">Sales</span>
                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded shadow-sm font-mono text-slate-900">F3</kbd>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500">Add Product</span>
                <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded shadow-sm font-mono text-slate-900">F4</kbd>
              </div>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
          >
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 capitalize">{activeTab}</h2>
            <p className="text-slate-500 text-sm">Welcome back, {user.username}</p>
          </div>
          <div className="flex gap-3">
            {activeTab === 'products' && (
              <button 
                onClick={() => {
                  setEditingProduct(null);
                  setProductForm({ name: '', category: '', brand: '', purchasePrice: 0, sellingPrice: 0, warrantyMonths: 12, quantity: 0 });
                  setBulkSerials('');
                  setIsProductModalOpen(true);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg shadow-blue-100 transition-all active:scale-95"
              >
                <Plus size={18} />
                Add Product
              </button>
            )}
            {activeTab === 'reports' && (
              <button 
                onClick={exportPDF}
                className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-all active:scale-95"
              >
                <Download size={18} />
                Export PDF
              </button>
            )}
            {activeTab === 'warranty' && (
              <button 
                onClick={exportWarrantyReport}
                className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-all active:scale-95"
              >
                <Download size={18} />
                Export Warranty Report
              </button>
            )}
          </div>
        </header>

        {/* Tab Content */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <StatCard 
                title="Total Products" 
                value={totalProducts} 
                icon={<Package className="text-blue-600" />} 
                color="blue"
              />
              <StatCard 
                title="Total Units" 
                value={totalUnits} 
                icon={<Hash className="text-purple-600" />} 
                color="purple"
              />
              <StatCard 
                title="Total Sales" 
                value={formatCurrency(totalSalesAmount)} 
                icon={<ShoppingCart className="text-emerald-600" />} 
                color="emerald"
              />
              <StatCard 
                title="Low Stock Alerts" 
                value={lowStockProducts.length} 
                icon={<AlertTriangle className="text-amber-600" />} 
                color="amber"
                alert={lowStockProducts.length > 0}
              />
            </div>

            {/* Quick Actions */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-6">Quick Actions</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <button 
                  onClick={() => {
                    setEditingProduct(null);
                    setProductForm({ name: '', category: '', brand: '', purchasePrice: 0, sellingPrice: 0, warrantyMonths: 12, quantity: 0 });
                    setBulkSerials('');
                    setActiveTab('products');
                    setIsProductModalOpen(true);
                  }}
                  className="flex items-center gap-3 p-4 bg-blue-50 text-blue-700 rounded-xl hover:bg-blue-100 transition-all font-bold"
                >
                  <Plus size={20} />
                  New Product Entry
                </button>
                <button 
                  onClick={() => setActiveTab('sales')}
                  className="flex items-center gap-3 p-4 bg-emerald-50 text-emerald-700 rounded-xl hover:bg-emerald-100 transition-all font-bold"
                >
                  <ShoppingCart size={20} />
                  New Sale
                </button>
                <button 
                  onClick={() => setActiveTab('invoices')}
                  className="flex items-center gap-3 p-4 bg-purple-50 text-purple-700 rounded-xl hover:bg-purple-100 transition-all font-bold"
                >
                  <FileText size={20} />
                  View Invoices
                </button>
                <button 
                  onClick={() => setActiveTab('warranty')}
                  className="flex items-center gap-3 p-4 bg-amber-50 text-amber-700 rounded-xl hover:bg-amber-100 transition-all font-bold"
                >
                  <ShieldCheck size={20} />
                  Warranty Check
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-6">Sales & Profit (Last 7 Days)</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salesByDay}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <Tooltip 
                        contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                      />
                      <Bar dataKey="sales" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Sales" />
                      <Bar dataKey="profit" fill="#10b981" radius={[4, 4, 0, 0]} name="Profit" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-6">Low Stock Items</h3>
                <div className="space-y-4">
                  {lowStockProducts.length > 0 ? (
                    lowStockProducts.map(p => (
                      <div key={p.id} className="flex items-center justify-between p-4 bg-amber-50 rounded-xl border border-amber-100">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                            <Package className="text-amber-600 w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{p.name}</p>
                            <p className="text-xs text-slate-500">{p.brand} • {p.category}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-amber-700">{p.serials.filter(s => s.status === 'in stock').length} left</p>
                          <button 
                            onClick={() => setActiveTab('products')}
                            className="text-xs text-amber-600 hover:underline"
                          >
                            Restock
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-400">
                      <PackagePlus className="mx-auto mb-2 opacity-20" size={48} />
                      <p>All stock levels are healthy</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'products' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text" 
                  placeholder="Search products or brands..." 
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-3">
                <Filter size={18} className="text-slate-400" />
                <select 
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Product</th>
                    <th className="px-6 py-4 font-semibold">Category</th>
                    <th className="px-6 py-4 font-semibold">Brand</th>
                    <th className="px-6 py-4 font-semibold">Price (P/S)</th>
                    <th className="px-6 py-4 font-semibold">Stock</th>
                    <th className="px-6 py-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{p.category}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{p.brand}</td>
                      <td className="px-6 py-4 text-sm">
                        <span className="text-slate-400">{formatCurrency(p.purchasePrice)}</span>
                        <span className="mx-1">/</span>
                        <span className="text-emerald-600 font-medium">{formatCurrency(p.sellingPrice)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-xs font-bold",
                          p.serials.filter(s => s.status === 'in stock').length < 5 ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                        )}>
                          {p.serials.filter(s => s.status === 'in stock').length} units
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => {
                              setEditingProduct(p);
                              setProductForm({ 
                                name: p.name,
                                category: p.category,
                                brand: p.brand,
                                purchasePrice: p.purchasePrice,
                                sellingPrice: p.sellingPrice,
                                warrantyMonths: p.warrantyMonths,
                                quantity: 0
                              });
                              setIsProductModalOpen(true);
                            }}
                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          >
                            <Edit size={18} />
                          </button>
                          <button 
                            onClick={() => deleteProduct(p.id)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'sales' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm sticky top-8">
                <h3 className="text-lg font-bold text-slate-900 mb-6">New Transaction</h3>
                <form onSubmit={handleSale} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Customer Name (Optional)</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter customer name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Customer Phone (Optional)</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter customer phone"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Select Product</label>
                    <select 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                      value={selectedProductId}
                      onChange={(e) => {
                        setSelectedProductId(e.target.value);
                        setSelectedSerialIds([]);
                      }}
                      required
                    >
                      <option value="">Choose a product...</option>
                      {products.map(p => {
                        const stockCount = serials.filter(s => s.productId === p.id && s.status === 'in stock').length;
                        return (
                          <option key={p.id} value={p.id} disabled={stockCount === 0}>
                            {p.name} ({stockCount} in stock) - {formatCurrency(p.sellingPrice)}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  
                  {selectedProductId && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Select Serial Numbers</label>
                      <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1 bg-slate-50">
                        {serials
                          .filter(s => s.productId === selectedProductId && s.status === 'in stock')
                          .map(s => (
                            <label key={s.id} className="flex items-center gap-2 p-2 hover:bg-white rounded cursor-pointer border border-transparent hover:border-slate-100">
                              <input 
                                type="checkbox" 
                                checked={selectedSerialIds.includes(s.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedSerialIds([...selectedSerialIds, s.id]);
                                  } else {
                                    setSelectedSerialIds(selectedSerialIds.filter(id => id !== s.id));
                                  }
                                }}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                              />
                              <span className="text-sm text-slate-700 font-mono">{s.serialNumber}</span>
                            </label>
                          ))}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">Selected: {selectedSerialIds.length} items</p>
                    </div>
                  )}

                  {selectedProductId && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Discount (৳)</label>
                      <input 
                        type="number" 
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                        value={discount}
                        onChange={(e) => setDiscount(parseInt(e.target.value) || 0)}
                      />
                    </div>
                  )}
                  
                  {selectedProductId && (
                    <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500">Subtotal:</span>
                        <span className="font-semibold text-slate-900">
                          {formatCurrency((products.find(p => p.id === selectedProductId)?.sellingPrice || 0) * selectedSerialIds.length)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500">Discount:</span>
                        <span className="font-semibold text-red-600">
                          - {formatCurrency(discount)}
                        </span>
                      </div>
                      <div className="flex justify-between text-lg font-bold border-t border-blue-200 pt-2">
                        <span className="text-slate-900">Grand Total:</span>
                        <span className="text-blue-600">
                          {formatCurrency(((products.find(p => p.id === selectedProductId)?.sellingPrice || 0) * selectedSerialIds.length) - discount)}
                        </span>
                      </div>
                    </div>
                  )}

                  <button 
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-100 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={selectedSerialIds.length === 0}
                  >
                    <ShoppingCart size={20} />
                    Complete Sale
                  </button>
                </form>
              </div>
            </div>

            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                  <h3 className="text-lg font-bold text-slate-900">Recent Sales</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                      <tr>
                        <th className="px-6 py-4 font-semibold">Date</th>
                        <th className="px-6 py-4 font-semibold">Product</th>
                        <th className="px-6 py-4 font-semibold">Qty</th>
                        <th className="px-6 py-4 font-semibold text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sales.length > 0 ? (
                        sales.slice(0, 10).map(s => (
                          <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4 text-sm text-slate-500">
                              {format(parseISO(s.date), 'MMM dd, HH:mm')}
                            </td>
                            <td className="px-6 py-4 font-medium text-slate-900">{s.productName}</td>
                            <td className="px-6 py-4 text-sm text-slate-600">{(s.serialNumber || '').split(',').length}</td>
                            <td className="px-6 py-4 text-right font-bold text-emerald-600">
                              {formatCurrency(s.totalPrice)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="px-6 py-12 text-center text-slate-400">
                            No sales recorded yet
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard 
                title="Daily Sales" 
                value={formatCurrency(sales.filter(s => isSameDay(parseISO(s.date), new Date())).reduce((sum, s) => sum + s.totalPrice, 0))} 
                icon={<BarChart3 className="text-blue-600" />} 
                color="blue"
              />
              <StatCard 
                title="Monthly Sales" 
                value={formatCurrency(sales.filter(s => {
                  const d = parseISO(s.date);
                  const now = new Date();
                  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                }).reduce((sum, s) => sum + s.totalPrice, 0))} 
                icon={<BarChart3 className="text-emerald-600" />} 
                color="emerald"
              />
              <StatCard 
                title="Total Profit" 
                value={formatCurrency(totalProfit)} 
                icon={<BarChart3 className="text-indigo-600" />} 
                color="indigo"
              />
              <StatCard 
                title="Avg. Sale Value" 
                value={formatCurrency(sales.length > 0 ? totalSalesAmount / sales.length : 0)} 
                icon={<BarChart3 className="text-violet-600" />} 
                color="violet"
              />
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-6">Sales Performance</h3>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={salesByDay}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                    <Tooltip 
                      contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                    />
                    <Line type="monotone" dataKey="sales" stroke="#3b82f6" strokeWidth={3} dot={{r: 4, fill: '#3b82f6'}} activeDot={{r: 6}} name="Sales" />
                    <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={3} dot={{r: 4, fill: '#10b981'}} activeDot={{r: 6}} name="Profit" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'backup' && (
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Local Backup Card */}
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center">
                    <Database className="text-blue-600 w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Local Backup</h3>
                    <p className="text-slate-500 text-sm">Save your data to a JSON file</p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <button 
                    onClick={downloadLocalBackup}
                    className="w-full flex items-center justify-center gap-3 bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50 font-bold py-3 rounded-xl transition-all active:scale-95"
                  >
                    <Download size={20} />
                    Backup Now
                  </button>
                  
                  <label className="w-full flex items-center justify-center gap-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl transition-all active:scale-95 cursor-pointer">
                    <Upload size={20} />
                    Restore Backup
                    <input 
                      type="file" 
                      accept=".json" 
                      className="hidden" 
                      onChange={restoreLocalBackup} 
                    />
                  </label>
                </div>
                <p className="text-xs text-slate-400 text-center italic">
                  * Local data is automatically saved to your browser's storage.
                </p>
              </div>

              {/* Google Drive Card */}
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6 relative overflow-hidden">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center">
                    <Cloud className="text-emerald-600 w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Cloud Sync</h3>
                    <p className="text-slate-500 text-sm">Sync with Google Drive</p>
                  </div>
                </div>

                {!googleTokens ? (
                  <button 
                    onClick={connectGoogleDrive}
                    className="w-full flex items-center justify-center gap-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-100 transition-all active:scale-95"
                  >
                    <Cloud size={20} />
                    Connect Google Drive
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-100 mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                        <span className="text-sm font-medium text-emerald-700">Connected</span>
                      </div>
                      <button 
                        onClick={() => setGoogleTokens(null)}
                        className="text-xs text-slate-400 hover:text-red-500 underline"
                      >
                        Disconnect
                      </button>
                    </div>
                    
                    <button 
                      onClick={() => uploadToGoogleDrive(true)}
                      disabled={isBackingUp}
                      className="w-full flex items-center justify-center gap-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-100 transition-all active:scale-95 disabled:opacity-50"
                    >
                      {isBackingUp ? <RefreshCw className="animate-spin" size={20} /> : <Upload size={20} />}
                      {isBackingUp ? 'Backing up...' : 'Upload to Drive'}
                    </button>
                    
                    <button 
                      onClick={syncFromGoogleDrive}
                      disabled={isSyncing}
                      className="w-full flex items-center justify-center gap-3 bg-white border-2 border-emerald-600 text-emerald-600 hover:bg-emerald-50 font-bold py-3 rounded-xl transition-all active:scale-95 disabled:opacity-50"
                    >
                      {isSyncing ? <RefreshCw className="animate-spin" size={20} /> : <RefreshCw size={20} />}
                      {isSyncing ? 'Syncing...' : 'Sync from Drive'}
                    </button>
                  </div>
                )}
                
                <p className="text-xs text-slate-400 text-center italic">
                  * Auto-sync is enabled when connected.
                </p>
              </div>
            </div>

            {/* Info Card */}
            <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 flex gap-4 items-start">
              <AlertTriangle className="text-blue-600 shrink-0" size={24} />
              <div className="text-sm text-blue-800 space-y-1">
                <p className="font-bold">Important Note:</p>
                <p>Google Drive integration requires a valid Client ID and Secret. If you haven't configured them, please check the project settings.</p>
                <p>Backups are stored in a folder named <span className="font-mono font-bold">Stock Manager Backup</span> in your Google Drive.</p>
              </div>
            </div>

            {/* Shop Settings Section */}
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm max-w-2xl">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 bg-violet-50 rounded-2xl flex items-center justify-center">
                  <FileText className="text-violet-600" size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Shop Settings</h3>
                  <p className="text-slate-500 text-sm">Update your business details for invoices</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Shop Name</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-violet-500"
                    value={shopDetails.name}
                    onChange={(e) => setShopDetails({...shopDetails, name: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-violet-500"
                    value={shopDetails.address}
                    onChange={(e) => setShopDetails({...shopDetails, address: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-violet-500"
                    value={shopDetails.phone}
                    onChange={(e) => setShopDetails({...shopDetails, phone: e.target.value})}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'serials' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-900">Serial Management</h3>
                <div className="flex gap-2">
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full">
                    {serials.filter(s => s.status === 'in stock').length} In Stock
                  </span>
                  <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-full">
                    {serials.filter(s => s.status === 'sold').length} Sold
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Serial Number</th>
                      <th className="px-6 py-4 font-semibold">Product</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                      <th className="px-6 py-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {serials.map(s => {
                      const product = products.find(p => p.id === s.productId);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4 font-mono text-sm text-slate-900">{s.serialNumber}</td>
                          <td className="px-6 py-4 text-sm text-slate-600">{product?.name || 'Unknown Product'}</td>
                          <td className="px-6 py-4">
                            <span className={cn(
                              "px-2.5 py-1 rounded-full text-xs font-bold",
                              s.status === 'in stock' ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-700"
                            )}>
                              {s.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {s.status === 'in stock' && (
                              <button 
                                onClick={() => {
                                  if (window.confirm('Delete this serial number?')) {
                                    setProducts(products.map(p => 
                                      p.id === s.productId 
                                        ? { ...p, serials: p.serials.filter(ser => ser.id !== s.id) } 
                                        : p
                                    ));
                                  }
                                }}
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                              >
                                <Trash2 size={18} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'warranty' && (
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm max-w-2xl mx-auto">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <ShieldCheck className="text-blue-600 w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900">Warranty Check</h3>
                <p className="text-slate-500">Enter serial number to verify warranty status</p>
              </div>

              <div className="relative mb-8">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  type="text" 
                  placeholder="Enter Serial Number (e.g. SN-12345)" 
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-lg font-mono"
                  value={warrantySearchQuery}
                  onChange={(e) => setWarrantySearchQuery(e.target.value)}
                />
              </div>

              {warrantySearchQuery && (
                <div className="space-y-4">
                  {sales.filter(s => (s.serialNumber || '').toLowerCase().includes(warrantySearchQuery.toLowerCase())).map(s => {
                    const isExpired = isAfter(new Date(), parseISO(s.warrantyExpiry));
                    return (
                      <div key={s.id} className="p-6 rounded-2xl border border-slate-100 bg-slate-50 space-y-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-slate-900 text-lg">{s.productName}</h4>
                            <p className="text-sm text-slate-500 font-mono">S/N: {s.serialNumber}</p>
                          </div>
                          <span className={cn(
                            "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                            isExpired ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                          )}>
                            {isExpired ? 'Expired' : 'Valid'}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                          <div>
                            <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Sale Date</p>
                            <p className="font-medium text-slate-700">{format(parseISO(s.date), 'MMM dd, yyyy')}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-400 uppercase font-bold tracking-wider">Warranty Expiry</p>
                            <p className={cn(
                              "font-medium",
                              isExpired ? "text-red-600" : "text-emerald-600"
                            )}>
                              {format(parseISO(s.warrantyExpiry), 'MMM dd, yyyy')}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {sales.filter(s => (s.serialNumber || '').toLowerCase().includes(warrantySearchQuery.toLowerCase())).length === 0 && (
                    <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <p className="text-slate-400">No sold items found with this serial number.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        {activeTab === 'invoices' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-900">Invoice History</h3>
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Search invoices..." 
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Invoice #</th>
                      <th className="px-6 py-4 font-semibold">Date</th>
                      <th className="px-6 py-4 font-semibold">Customer</th>
                      <th className="px-6 py-4 font-semibold text-right">Total</th>
                      <th className="px-6 py-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invoices.map(inv => (
                      <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-bold text-blue-600">{inv.invoiceNumber}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">
                          {format(parseISO(inv.date), 'MMM dd, yyyy')}
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-slate-900">{inv.customerName}</div>
                          <div className="text-xs text-slate-500">{inv.customerPhone}</div>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-slate-900">
                          {formatCurrency(inv.grandTotal)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button 
                              onClick={() => {
                                setSelectedInvoice(inv);
                                setIsInvoiceModalOpen(true);
                              }}
                              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                              title="Preview"
                            >
                              <FileText size={18} />
                            </button>
                            <button 
                              onClick={() => generateInvoicePDF(inv)}
                              className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                              title="Download PDF"
                            >
                              <Download size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {invoices.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                          No invoices found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Product Modal */}
      {isProductModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setIsProductModalOpen(false)}
                  className="p-1.5 hover:bg-white rounded-full transition-all text-slate-400 hover:text-slate-600"
                >
                  <ArrowLeft size={20} />
                </button>
                <h3 className="text-xl font-bold text-slate-900">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h3>
              </div>
              <button 
                onClick={() => setIsProductModalOpen(false)}
                className="text-slate-400 hover:text-red-600 transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <form onSubmit={addOrUpdateProduct} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Product Name</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={productForm.name}
                    onChange={(e) => setProductForm({...productForm, name: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={productForm.category}
                    onChange={(e) => setProductForm({...productForm, category: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Brand</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={productForm.brand}
                    onChange={(e) => setProductForm({...productForm, brand: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Purchase Price</label>
                  <input 
                    type="number" 
                    step="0.01"
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={productForm.purchasePrice}
                    onChange={(e) => setProductForm({...productForm, purchasePrice: parseFloat(e.target.value)})}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Selling Price</label>
                  <input 
                    type="number" 
                    step="0.01"
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={productForm.sellingPrice}
                    onChange={(e) => setProductForm({...productForm, sellingPrice: parseFloat(e.target.value)})}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Warranty (Months)</label>
                  <input 
                    type="number" 
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={productForm.warrantyMonths}
                    onChange={(e) => setProductForm({...productForm, warrantyMonths: parseInt(e.target.value)})}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quantity (Auto-Serials)</label>
                  <input 
                    type="number" 
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={productForm.quantity}
                    onChange={(e) => setProductForm({...productForm, quantity: parseInt(e.target.value) || 0})}
                    placeholder="Enter quantity to generate serials"
                    disabled={!!editingProduct}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Add Serial Numbers (Bulk)</label>
                  <textarea 
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px]"
                    placeholder="Enter serial numbers separated by commas or new lines..."
                    value={bulkSerials}
                    onChange={(e) => setBulkSerials(e.target.value)}
                    required={!editingProduct && productForm.quantity <= 0}
                  />
                  <p className="text-xs text-slate-400 mt-1 italic">
                    {editingProduct ? 'Leave empty to keep existing serials.' : 'Required if Quantity is 0.'}
                  </p>
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-3xl flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="flex-1 px-6 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-white transition-all flex items-center justify-center gap-2"
                >
                  <ArrowLeft size={18} />
                  Back / Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all flex items-center justify-center gap-2"
                >
                  <Check size={18} />
                  {editingProduct ? 'Save Changes' : 'Save & Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {isInvoiceModalOpen && selectedInvoice && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl my-8">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-3xl">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setIsInvoiceModalOpen(false)}
                  className="p-2 hover:bg-white rounded-full transition-all text-slate-400 hover:text-slate-600"
                >
                  <ArrowLeft size={24} />
                </button>
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Invoice Preview</h2>
                  <p className="text-slate-500 text-sm">Invoice Number: {selectedInvoice.invoiceNumber}</p>
                </div>
              </div>
              <button 
                onClick={() => setIsInvoiceModalOpen(false)}
                className="p-2 hover:bg-white rounded-full transition-all text-slate-400 hover:text-slate-600"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="p-8 max-h-[70vh] overflow-y-auto">
              <div id="invoice-content" className="border border-slate-200 p-8 rounded-2xl bg-white shadow-sm">
                {/* Invoice Header */}
                <div className="text-center mb-8 border-b border-slate-100 pb-8">
                  <h1 className="text-4xl font-black text-slate-900 mb-2">{shopDetails.name}</h1>
                  <p className="text-slate-500 text-sm">{shopDetails.address}</p>
                  <p className="text-slate-500 text-sm font-medium">Phone: {shopDetails.phone}</p>
                </div>

                <div className="flex justify-between mb-12">
                  <div>
                    <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Invoice Details:</h2>
                    <p className="text-slate-900 font-bold"># {selectedInvoice.invoiceNumber}</p>
                    <p className="text-slate-500 text-sm">{format(parseISO(selectedInvoice.date), 'MMM dd, yyyy')}</p>
                  </div>
                  <div className="text-right">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Bill To:</h3>
                    <p className="text-lg font-bold text-slate-900">{selectedInvoice.customerName}</p>
                    {selectedInvoice.customerPhone && (
                      <p className="text-slate-500">{selectedInvoice.customerPhone}</p>
                    )}
                  </div>
                </div>

                {/* Items Table */}
                <table className="w-full mb-12">
                  <thead>
                    <tr className="border-b-2 border-slate-900 text-left text-xs font-bold uppercase tracking-widest text-slate-400">
                      <th className="py-4">Product Description</th>
                      <th className="py-4">S/N</th>
                      <th className="py-4">Warranty</th>
                      <th className="py-4 text-right">Unit Price</th>
                      <th className="py-4 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedInvoice.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-4 text-slate-900 font-medium">{item.productName}</td>
                        <td className="py-4 font-mono text-sm text-slate-500">{item.serialNumber}</td>
                        <td className="py-4 text-sm text-slate-500">{item.warrantyMonths} Months</td>
                        <td className="py-4 text-right text-slate-600">{formatCurrency(item.unitPrice)}</td>
                        <td className="py-4 text-right font-bold text-slate-900">{formatCurrency(item.unitPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Totals */}
                <div className="flex justify-end">
                  <div className="w-64 space-y-3">
                    <div className="flex justify-between text-slate-500">
                      <span>Subtotal:</span>
                      <span>{formatCurrency(selectedInvoice.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-red-600">
                      <span>Discount:</span>
                      <span>- {formatCurrency(selectedInvoice.discount)}</span>
                    </div>
                    <div className="flex justify-between text-xl font-black text-slate-900 border-t-2 border-slate-900 pt-3">
                      <span>Grand Total:</span>
                      <span className="text-blue-600">{formatCurrency(selectedInvoice.grandTotal)}</span>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="mt-20 pt-8 border-t border-slate-100 text-center">
                  <p className="text-slate-500 text-sm mb-1">Thank you for your business!</p>
                  <p className="text-slate-400 text-xs italic">Warranty is valid from the date of purchase as mentioned above.</p>
                </div>
              </div>
            </div>

            <div className="p-8 border-t border-slate-100 flex gap-4 bg-slate-50 rounded-b-3xl">
              <button 
                onClick={() => window.print()}
                className="flex-1 px-6 py-3 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
              >
                <Printer size={20} />
                Print Invoice
              </button>
              <button 
                onClick={() => generateInvoicePDF(selectedInvoice)}
                className="flex-1 px-6 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all flex items-center justify-center gap-2"
              >
                <Download size={20} />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SidebarItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all font-medium",
        active 
          ? "bg-blue-50 text-blue-600 shadow-sm shadow-blue-50" 
          : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
      )}
    >
      {icon}
      <span>{label}</span>
      {active && <ChevronRight size={16} className="ml-auto" />}
    </button>
  );
}

function StatCard({ title, value, icon, color, alert }: { title: string, value: string | number, icon: React.ReactNode, color: string, alert?: boolean }) {
  const colors: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
    violet: "bg-violet-50 text-violet-600 border-violet-100",
  };

  return (
    <div className={cn(
      "p-6 rounded-2xl border bg-white shadow-sm transition-all hover:shadow-md",
      alert && "ring-2 ring-amber-500 ring-offset-2"
    )}>
      <div className="flex items-center justify-between mb-4">
        <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", colors[color])}>
          {icon}
        </div>
        {alert && (
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
          </span>
        )}
      </div>
      <p className="text-slate-500 text-sm font-medium mb-1">{title}</p>
      <h4 className="text-2xl font-bold text-slate-900">{value}</h4>
    </div>
  );
}
