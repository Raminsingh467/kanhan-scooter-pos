import React, { useState } from 'react';
import { Plus, Upload, Edit3, Trash2, Search, Barcode, CopyPlus } from 'lucide-react';
import { db } from '../../db/database';

export default function StockTable({ items, onOpenAdd, onOpenEdit, onOpenClone, onOpenImport }) {
  const [search, setSearch] = useState('');
  const [scanCode, setScanCode] = useState('');
  const [scanMsg, setScanMsg] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const handleQuickRestockScan = async (e) => {
    if ((e.key === 'Enter' || e.key === 'Tab') && scanCode.trim()) {
      e.preventDefault();
      const code = scanCode.trim();
      const found = items.find(
        (i) =>
          i.barcode?.toLowerCase() === code.toLowerCase() ||
          i.part_number?.toLowerCase() === code.toLowerCase()
      );

      if (found) {
        await db.items.update(found.id, { stock_qty: (found.stock_qty || 0) + 1 });
        setScanMsg(`+1 Added to "${found.item_name}" (${found.brand}) — New Stock: ${found.stock_qty + 1}`);
        setScanCode('');
        setTimeout(() => setScanMsg(''), 3000);
      } else {
        setScanCode('');
        onOpenAdd(code);
      }
    }
  };

  const handleDelete = async (item) => {
    if (window.confirm(`Delete "${item.item_name}" (${item.brand})?`)) {
      await db.items.delete(item.id);
    }
  };

  const filtered = items.filter((item) => {
    if (onlyLowStock && item.stock_qty > item.min_stock_alert) return false;
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      item.item_name?.toLowerCase().includes(q) ||
      item.part_number?.toLowerCase().includes(q) ||
      item.barcode?.toLowerCase().includes(q) ||
      item.compatible_models?.toLowerCase().includes(q) ||
      item.brand?.toLowerCase().includes(q) ||
      item.rack_location?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Spare Parts & Tyres Stock</h2>
          <p className="text-xs text-slate-500">
            Click <strong>+ Brand</strong> on any row to add another brand for the same bike model without retyping.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onOpenImport}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700"
          >
            <Upload className="w-4 h-4" />
            Bulk CSV Import
          </button>
          <button
            onClick={() => onOpenAdd('')}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add New Part / Tyre
          </button>
        </div>
      </div>

      {/* Quick Barcode Restock Bar */}
      <div className="mb-4 bg-amber-50/70 border border-amber-200 rounded-lg p-2.5 flex flex-wrap items-center gap-2">
        <Barcode className="w-5 h-5 text-amber-600 shrink-0" />
        <input
          type="text"
          value={scanCode}
          onChange={(e) => setScanCode(e.target.value)}
          onKeyDown={handleQuickRestockScan}
          placeholder="Scan barcode here to +1 restock or add new part..."
          className="flex-1 bg-white border border-amber-300 rounded px-3 py-1.5 text-sm outline-none"
        />
        {scanMsg && <span className="text-xs font-bold text-emerald-700">{scanMsg}</span>}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by part name, bike model (e.g. Activa 3G), brand, rack..."
            className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyLowStock}
            onChange={(e) => setOnlyLowStock(e.target.checked)}
            className="rounded"
          />
          Show Low Stock Only
        </label>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
            <tr>
              <th className="p-2.5">Part / Tyre & Brand</th>
              <th className="p-2.5">Fits Bike Models</th>
              <th className="p-2.5">Rack</th>
              <th className="p-2.5 text-right">Retail</th>
              <th className="p-2.5 text-right">Mechanic</th>
              <th className="p-2.5 text-center">Stock</th>
              <th className="p-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((item) => {
              const isLow = item.stock_qty <= item.min_stock_alert;
              return (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="p-2.5">
                    <div className="font-semibold text-slate-900">
                      {item.item_name}{' '}
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                        {item.brand}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {item.part_number} {item.barcode ? `• Barcode: ${item.barcode}` : ''}
                    </div>
                  </td>
                  <td className="p-2.5 text-xs text-slate-600">{item.compatible_models}</td>
                  <td className="p-2.5">
                    <span className="text-xs font-semibold bg-slate-100 px-2 py-0.5 rounded">
                      {item.rack_location}
                    </span>
                  </td>
                  <td className="p-2.5 text-right font-bold">₹{item.retail_price}</td>
                  <td className="p-2.5 text-right text-slate-600">₹{item.wholesale_price}</td>
                  <td className="p-2.5 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        item.stock_qty <= 0
                          ? 'bg-red-100 text-red-700'
                          : isLow
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {item.stock_qty}
                    </span>
                  </td>
                  <td className="p-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => onOpenClone && onOpenClone(item)}
                        title="Add another brand with same bike models & part name"
                        className="inline-flex items-center gap-1 bg-amber-100 hover:bg-amber-200 text-amber-900 px-2 py-1 rounded text-xs font-bold"
                      >
                        <CopyPlus className="w-3.5 h-3.5" />
                        + Brand
                      </button>
                      <button
                        onClick={() => onOpenEdit(item)}
                        title="Edit item"
                        className="p-1.5 text-slate-500 hover:text-blue-600 rounded"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        title="Delete item"
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
