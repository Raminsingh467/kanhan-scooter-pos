import React, { useState } from 'react';
import { Plus, Upload, Edit2, Trash2, AlertTriangle, Search, ScanBarcode } from 'lucide-react';
import { db } from '../../db/database';

export default function StockTable({ items, onOpenAdd, onOpenEdit, onOpenImport }) {
  const [filter, setFilter] = useState('');
  const [scanCode, setScanCode] = useState('');
  const [scanMsg, setScanMsg] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const handleBarcodeScan = async (e) => {
    if (e.key !== 'Enter' || !scanCode.trim()) return;
    e.preventDefault();
    const code = scanCode.trim();
    setScanCode('');

    const existing = items.find(
      (i) =>
        i.barcode?.toLowerCase() === code.toLowerCase() ||
        i.part_number?.toLowerCase() === code.toLowerCase()
    );

    if (existing) {
      const nextQty = (Number(existing.stock_qty) || 0) + 1;
      await db.items.update(existing.id, { stock_qty: nextQty });
      setScanMsg(`+1 Stock added to "${existing.item_name}" (New Qty: ${nextQty})`);
      setTimeout(() => setScanMsg(''), 3500);
    } else {
      onOpenAdd(code);
    }
  };

  const filtered = items.filter((item) => {
    const q = filter.toLowerCase().trim();
    const matchesQuery =
      !q ||
      item.item_name?.toLowerCase().includes(q) ||
      item.part_number?.toLowerCase().includes(q) ||
      item.barcode?.toLowerCase().includes(q) ||
      item.brand?.toLowerCase().includes(q) ||
      item.compatible_models?.toLowerCase().includes(q) ||
      item.rack_location?.toLowerCase().includes(q);

    const matchesLow = !onlyLowStock || item.stock_qty <= item.min_stock_alert;
    return matchesQuery && matchesLow;
  });

  const totalCostValue = items.reduce(
    (sum, i) => sum + (Number(i.purchase_price) || 0) * (Number(i.stock_qty) || 0),
    0
  );
  const lowStockCount = items.filter((i) => i.stock_qty <= i.min_stock_alert).length;

  const handleDelete = async (item) => {
    if (window.confirm(`Delete "${item.item_name}" (${item.part_number})?`)) {
      await db.items.delete(item.id);
    }
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Parts & Tyres Inventory ({items.length} SKUs)</h2>
          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap gap-3">
            <span>
              Total Stock Cost Value: <strong className="text-slate-800">₹{totalCostValue.toLocaleString('en-IN')}</strong>
            </span>
            {lowStockCount > 0 && (
              <span className="text-red-600 font-semibold">
                • {lowStockCount} item(s) low on stock
              </span>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onOpenImport}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white px-3.5 py-2 rounded-lg text-sm font-medium"
          >
            <Upload className="w-4 h-4" />
            Bulk CSV Import
          </button>
          <button
            onClick={() => onOpenAdd('')}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-lg text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Part / Tyre
          </button>
        </div>
      </div>

      {/* Quick Barcode Scan-to-Add / Restock Bar */}
      <div className="mb-4 bg-amber-50 border border-amber-200 rounded-lg p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <ScanBarcode className="w-4 h-4 text-amber-600 absolute left-3 top-2.5" />
          <input
            type="text"
            value={scanCode}
            onChange={(e) => setScanCode(e.target.value)}
            onKeyDown={handleBarcodeScan}
            placeholder="Scan barcode here to +1 restock or add new part..."
            className="w-full pl-9 pr-3 py-2 border border-amber-300 bg-white rounded-lg text-sm outline-none focus:border-amber-500"
          />
        </div>
        {scanMsg && <span className="text-xs font-semibold text-emerald-700">{scanMsg}</span>}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by part #, name, brand, bike model, or rack..."
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:border-blue-500"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none bg-slate-50 px-3 py-2 rounded-lg border">
          <input
            type="checkbox"
            checked={onlyLowStock}
            onChange={(e) => setOnlyLowStock(e.target.checked)}
            className="rounded text-red-600"
          />
          <span>Show Low Stock Only ({lowStockCount})</span>
        </label>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
            <tr>
              <th className="p-2.5">Part # / Barcode</th>
              <th className="p-2.5">Item & Brand</th>
              <th className="p-2.5">Compatible Bikes</th>
              <th className="p-2.5">Rack</th>
              <th className="p-2.5 text-right">Buy ₹</th>
              <th className="p-2.5 text-right">Retail ₹</th>
              <th className="p-2.5 text-right">Mech ₹</th>
              <th className="p-2.5 text-center">Stock</th>
              <th className="p-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const isLow = item.stock_qty <= item.min_stock_alert;
              return (
                <tr key={item.id} className={isLow ? 'bg-red-50/70' : 'hover:bg-slate-50'}>
                  <td className="p-2.5 font-mono text-xs text-slate-700">
                    <div>{item.part_number}</div>
                    {item.barcode && <div className="text-[10px] text-slate-400">{item.barcode}</div>}
                  </td>
                  <td className="p-2.5">
                    <div className="font-semibold text-slate-900">{item.item_name}</div>
                    <div className="text-xs text-slate-500">{item.brand} • {item.category}</div>
                  </td>
                  <td className="p-2.5 text-xs text-slate-600 max-w-xs">{item.compatible_models}</td>
                  <td className="p-2.5">
                    <span className="bg-slate-200 text-slate-800 text-xs font-bold px-2 py-0.5 rounded">
                      {item.rack_location || '-'}
                    </span>
                  </td>
                  <td className="p-2.5 text-right text-slate-500">₹{item.purchase_price}</td>
                  <td className="p-2.5 text-right font-semibold">₹{item.retail_price}</td>
                  <td className="p-2.5 text-right font-semibold text-amber-700">₹{item.wholesale_price}</td>
                  <td className="p-2.5 text-center">
                    <span
                      className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded text-xs ${
                        isLow ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {isLow && <AlertTriangle className="w-3 h-3" />}
                      {item.stock_qty}
                    </span>
                  </td>
                  <td className="p-2.5 text-right whitespace-nowrap">
                    <button
                      onClick={() => onOpenEdit(item)}
                      className="text-blue-600 hover:bg-blue-50 p-1.5 rounded mr-1"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      className="text-red-500 hover:bg-red-50 p-1.5 rounded"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
