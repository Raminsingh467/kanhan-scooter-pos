import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ShoppingCart,
  Package,
  BookOpen,
  DatabaseBackup,
  Receipt,
  Download,
  Upload,
  CheckCircle2,
  FileDown
} from 'lucide-react';
import { db } from './db/database';
import { exportFullBackup, importFullBackup } from './db/backupService';
import FastSearch from './components/pos/FastSearch';
import CartTable from './components/pos/CartTable';
import CheckoutModal from './components/pos/CheckoutModal';
import StockTable from './components/inventory/StockTable';
import ItemModal from './components/inventory/ItemModal';
import CsvImport from './components/inventory/CsvImport';
import UdhaarLedger from './components/ledger/UdhaarLedger';
import { generateInvoicePDF } from './components/invoice/PdfGenerator';

export default function App() {
  const [activeTab, setActiveTab] = useState('pos');

  const items = useLiveQuery(() => db.items.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const invoices = useLiveQuery(() => db.invoices.reverse().toArray(), []) || [];

  const [pricingTier, setPricingTier] = useState('Retail');
  const [cart, setCart] = useState([]);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [splitPaid, setSplitPaid] = useState('');
  const [completedInvoice, setCompletedInvoice] = useState(null);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [cloningItem, setCloningItem] = useState(null);
  const [prefillBarcode, setPrefillBarcode] = useState('');
  const [csvModalOpen, setCsvModalOpen] = useState(false);

  const handleAddToCart = (item) => {
    if (item.stock_qty <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        if (existing.qty + 1 > item.stock_qty) {
          alert(`Only ${item.stock_qty} in stock!`);
          return prev;
        }
        return prev.map((c) => (c.item.id === item.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { item, qty: 1 }];
    });
  };

  const handleUpdateQty = (itemId, delta) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.item.id !== itemId) return c;
          const nextQty = c.qty + delta;
          if (nextQty > c.item.stock_qty) return c;
          return { ...c, qty: nextQty };
        })
        .filter((c) => c.qty > 0)
    );
  };

  const handleRemoveFromCart = (itemId) => {
    setCart((prev) => prev.filter((c) => c.item.id !== itemId));
  };

  const handleSelectExistingCustomer = (selectedId) => {
    const found = customers.find((c) => String(c.id) === selectedId);
    if (found) {
      setCustName(found.name);
      setCustPhone(found.phone || '');
      if (found.customer_type === 'Mechanic') setPricingTier('Wholesale');
    }
  };

  const subtotal = cart.reduce((sum, entry) => {
    const rate = pricingTier === 'Retail' ? entry.item.retail_price : entry.item.wholesale_price;
    return sum + rate * entry.qty;
  }, 0);

  const grandTotal = Math.max(0, subtotal - (Number(discount) || 0));

  const handleCompleteSale = async () => {
    if (cart.length === 0) return alert('Add at least one item to the bill.');

    const finalCustName = custName.trim() || 'Walk-in Customer';
    const finalCustPhone = custPhone.trim();

    let amountPaid = grandTotal;
    if (paymentMode === 'Udhaar') amountPaid = 0;
    else if (paymentMode === 'Split') amountPaid = Math.min(grandTotal, Number(splitPaid) || 0);

    const dueAmount = Math.max(0, grandTotal - amountPaid);

    if (dueAmount > 0 && finalCustName === 'Walk-in Customer') {
      return alert('Please enter a Customer or Garage name for Udhaar / Credit bills.');
    }

    const invoiceNo = `INV-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(4, '0')}`;

    const lineItems = cart.map((entry) => {
      const unitPrice =
        pricingTier === 'Retail' ? entry.item.retail_price : entry.item.wholesale_price;
      return {
        item_id: entry.item.id,
        part_number: entry.item.part_number,
        item_name: entry.item.item_name,
        qty: entry.qty,
        unit_price: unitPrice,
        line_total: unitPrice * entry.qty
      };
    });

    let savedInvoice = null;

    await db.transaction('rw', db.items, db.customers, db.invoices, async () => {
      for (const entry of cart) {
        const fresh = await db.items.get(entry.item.id);
        if (fresh) {
          await db.items.update(fresh.id, {
            stock_qty: Math.max(0, fresh.stock_qty - entry.qty)
          });
        }
      }

      let customerId = null;
      if (dueAmount > 0 || finalCustPhone) {
        let existingCust = await db.customers
          .filter(
            (c) =>
              (finalCustPhone && c.phone === finalCustPhone) ||
              c.name.toLowerCase() === finalCustName.toLowerCase()
          )
          .first();

        if (existingCust) {
          customerId = existingCust.id;
          await db.customers.update(existingCust.id, {
            total_due: (existingCust.total_due || 0) + dueAmount,
            phone: finalCustPhone || existingCust.phone
          });
        } else {
          customerId = await db.customers.add({
            name: finalCustName,
            phone: finalCustPhone,
            customer_type: pricingTier === 'Wholesale' ? 'Mechanic' : 'Retail',
            total_due: dueAmount
          });
        }
      }

      const invoicePayload = {
        invoice_no: invoiceNo,
        customer_id: customerId,
        customer_name: finalCustName,
        customer_phone: finalCustPhone,
        pricing_tier: pricingTier,
        items: lineItems,
        subtotal,
        discount: Number(discount) || 0,
        grand_total: grandTotal,
        amount_paid: amountPaid,
        due_amount: dueAmount,
        payment_mode: paymentMode,
        created_at: new Date().toISOString()
      };

      const id = await db.invoices.add(invoicePayload);
      savedInvoice = { ...invoicePayload, id };
    });

    setCompletedInvoice(savedInvoice);
    setCart([]);
    setDiscount(0);
    setSplitPaid('');
  };

  const handleRestoreFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      await importFullBackup(file);
      alert('Backup restored successfully!');
    } catch (err) {
      alert('Restore failed: ' + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-slate-900 text-white px-5 py-3 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-lg font-extrabold tracking-tight text-amber-400">
                KANHAN SCOOTER
              </span>
              <span className="text-[11px] bg-slate-800 border border-slate-700 px-2 py-0.5 rounded text-slate-300">
                Offline • Non-GST
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              Naka No.7, J.N Road, Kandri, Kanhan • Mob: 9764509684
            </div>
          </div>

          <nav className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveTab('pos')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition ${
                activeTab === 'pos'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              Fast POS
            </button>
            <button
              onClick={() => setActiveTab('inventory')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition ${
                activeTab === 'inventory'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Package className="w-4 h-4" />
              Inventory ({items.length})
            </button>
            <button
              onClick={() => setActiveTab('ledger')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition ${
                activeTab === 'ledger'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Mechanic Ledger
            </button>
            <button
              onClick={() => setActiveTab('bills')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition ${
                activeTab === 'bills'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Receipt className="w-4 h-4" />
              Bills ({invoices.length})
            </button>
            <button
              onClick={() => setActiveTab('backup')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition ${
                activeTab === 'backup'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <DatabaseBackup className="w-4 h-4" />
              Backup
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto p-4 flex-1">
        {/* 1. FAST POS VIEW */}
        {activeTab === 'pos' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7">
              <FastSearch
                items={items}
                pricingTier={pricingTier}
                onAddToCart={handleAddToCart}
              />
            </div>

            <div className="relative overflow-hidden lg:col-span-5 bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between">
              {/* Diagonal Live Billing Watermark */}
              <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0">
                <span className="text-slate-200/60 font-black text-3xl tracking-widest -rotate-30 uppercase whitespace-nowrap">
                  KANHAN SCOOTER
                </span>
              </div>

              <div className="relative z-10">
                <div className="flex items-center justify-between bg-slate-100/90 p-2 rounded-lg mb-3">
                  <span className="text-xs font-bold uppercase text-slate-600">Rate Mode:</span>
                  <div className="inline-flex rounded-lg overflow-hidden border border-slate-300">
                    <button
                      onClick={() => setPricingTier('Retail')}
                      className={`px-3.5 py-1.5 text-xs font-bold transition ${
                        pricingTier === 'Retail'
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Retail (Customer)
                    </button>
                    <button
                      onClick={() => setPricingTier('Wholesale')}
                      className={`px-3.5 py-1.5 text-xs font-bold transition ${
                        pricingTier === 'Wholesale'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Wholesale (Mechanic)
                    </button>
                  </div>
                </div>

                {customers.length > 0 && (
                  <select
                    onChange={(e) => handleSelectExistingCustomer(e.target.value)}
                    defaultValue=""
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 mb-2 bg-slate-50/90"
                  >
                    <option value="">-- Select Saved Mechanic / Regular Customer --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.customer_type}) {c.total_due > 0 ? `- Due: ₹${c.total_due}` : ''}
                      </option>
                    ))}
                  </select>
                )}

                <div className="grid grid-cols-2 gap-2 mb-2">
                  <input
                    type="text"
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="Customer / Garage Name"
                    className="border rounded-lg px-3 py-1.5 text-sm bg-white/90"
                  />
                  <input
                    type="tel"
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    placeholder="WhatsApp No. (10 digits)"
                    className="border rounded-lg px-3 py-1.5 text-sm bg-white/90"
                  />
                </div>

                <CartTable
                  cart={cart}
                  pricingTier={pricingTier}
                  onUpdateQty={handleUpdateQty}
                  onRemove={handleRemoveFromCart}
                />
              </div>

              <div className="relative z-10 pt-2">
                <div className="flex justify-between text-xs text-slate-500 mb-1">
                  <span>Subtotal:</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-slate-600 mb-2">
                  <span>Discount (₹):</span>
                  <input
                    type="number"
                    min="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-24 text-right border rounded px-2 py-1 text-sm bg-white/90"
                  />
                </div>
                <div className="flex justify-between items-center text-xl font-extrabold text-slate-900 mb-3 pt-2 border-t">
                  <span>Grand Total:</span>
                  <span>₹{grandTotal}</span>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-3">
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    className="border rounded-lg px-2.5 py-2 text-sm font-semibold bg-slate-50/90"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Udhaar">Udhaar (Credit)</option>
                    <option value="Split">Partial / Split</option>
                  </select>

                  {paymentMode === 'Split' && (
                    <input
                      type="number"
                      value={splitPaid}
                      onChange={(e) => setSplitPaid(e.target.value)}
                      placeholder="Amount Paid ₹"
                      className="col-span-2 border rounded-lg px-3 py-2 text-sm bg-white/90"
                    />
                  )}
                </div>

                <button
                  onClick={handleCompleteSale}
                  className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow text-sm transition"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Save Bill & Share / PDF
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. INVENTORY VIEW */}
        {activeTab === 'inventory' && (
          <>
            <StockTable
              items={items}
              onOpenAdd={(scannedCode = '') => {
                setEditingItem(null);
                setCloningItem(null);
                setPrefillBarcode(typeof scannedCode === 'string' ? scannedCode : '');
                setItemModalOpen(true);
              }}
              onOpenEdit={(item) => {
                setEditingItem(item);
                setCloningItem(null);
                setPrefillBarcode('');
                setItemModalOpen(true);
              }}
              onOpenClone={(item) => {
                setEditingItem(null);
                setCloningItem(item);
                setPrefillBarcode('');
                setItemModalOpen(true);
              }}
              onOpenImport={() => setCsvModalOpen(true)}
            />
            <ItemModal
              isOpen={itemModalOpen}
              editItem={editingItem}
              cloneItem={cloningItem}
              prefillBarcode={prefillBarcode}
              onClose={() => {
                setItemModalOpen(false);
                setCloningItem(null);
                setPrefillBarcode('');
              }}
            />
            <CsvImport isOpen={csvModalOpen} onClose={() => setCsvModalOpen(false)} />
          </>
        )}

        {/* 3. MECHANIC LEDGER VIEW */}
        {activeTab === 'ledger' && <UdhaarLedger customers={customers} />}

        {/* 4. RECENT BILLS HISTORY */}
        {activeTab === 'bills' && (
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Saved Bills & Estimates</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
                  <tr>
                    <th className="p-2.5">Bill No</th>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5">Customer</th>
                    <th className="p-2.5">Tier</th>
                    <th className="p-2.5">Mode</th>
                    <th className="p-2.5 text-right">Total</th>
                    <th className="p-2.5 text-right">Due</th>
                    <th className="p-2.5 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="p-2.5 font-mono font-semibold text-xs">{inv.invoice_no}</td>
                      <td className="p-2.5 text-xs text-slate-500">
                        {new Date(inv.created_at).toLocaleString('en-IN')}
                      </td>
                      <td className="p-2.5 font-medium">{inv.customer_name}</td>
                      <td className="p-2.5 text-xs">{inv.pricing_tier}</td>
                      <td className="p-2.5 text-xs">{inv.payment_mode}</td>
                      <td className="p-2.5 text-right font-bold">₹{inv.grand_total}</td>
                      <td className="p-2.5 text-right text-red-600 font-semibold">
                        {inv.due_amount > 0 ? `₹${inv.due_amount}` : '-'}
                      </td>
                      <td className="p-2.5 text-right">
                        <button
                          onClick={() => generateInvoicePDF(inv, 'a5')}
                          className="inline-flex items-center gap-1 bg-slate-800 text-white px-2.5 py-1 rounded text-xs"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          A5 PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. BACKUP & RESTORE VIEW */}
        {activeTab === 'backup' && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 max-w-lg mx-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              Local Database Backup (iCloud / Google Drive)
            </h2>
            <p className="text-xs text-slate-600 mb-5">
              All inventory, bills, and mechanic Udhaar records are stored locally inside your MacBook's IndexedDB database. Download a JSON snapshot at closing time and keep it in iCloud Drive or Google Drive.
            </p>
            <div className="space-y-3">
              <button
                onClick={exportFullBackup}
                className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-semibold text-sm"
              >
                <Download className="w-4 h-4" />
                Download Full Backup (.JSON)
              </button>

              <label className="w-full flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:bg-slate-50 rounded-xl p-5 cursor-pointer">
                <Upload className="w-6 h-6 text-blue-600 mb-1" />
                <span className="text-sm font-semibold text-blue-600">
                  Restore Database from Backup (.JSON)
                </span>
                <input type="file" accept=".json" onChange={handleRestoreFile} className="hidden" />
              </label>
            </div>
          </div>
        )}
      </main>

      {/* Post-Sale Modal (WhatsApp + A5/A4 PDF) */}
      <CheckoutModal invoice={completedInvoice} onClose={() => setCompletedInvoice(null)} />
    </div>
  );
}
