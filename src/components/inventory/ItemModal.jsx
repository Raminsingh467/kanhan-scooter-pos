import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { db } from '../../db/database';

const emptyForm = {
  part_number: '',
  barcode: '',
  item_name: '',
  brand: '',
  category: 'Part',
  compatible_models: '',
  rack_location: '',
  purchase_price: '',
  retail_price: '',
  wholesale_price: '',
  stock_qty: '',
  min_stock_alert: 2
};

export default function ItemModal({ isOpen, editItem, prefillBarcode = '', onClose }) {
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (editItem) {
      setForm({ ...emptyForm, ...editItem });
    } else {
      setForm({ ...emptyForm, barcode: prefillBarcode || '' });
    }
  }, [editItem, prefillBarcode, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.part_number.trim() || !form.item_name.trim() || !form.retail_price) {
      return alert('Part Number, Item Name, and Retail Price are required.');
    }

    const payload = {
      part_number: form.part_number.trim(),
      barcode: form.barcode.trim(),
      item_name: form.item_name.trim(),
      brand: form.brand.trim() || 'Generic',
      category: form.category || 'Part',
      compatible_models: form.compatible_models.trim() || 'Universal',
      rack_location: form.rack_location.trim() || 'UNASSIGNED',
      purchase_price: Number(form.purchase_price) || 0,
      retail_price: Number(form.retail_price),
      wholesale_price: Number(form.wholesale_price) || Number(form.retail_price),
      stock_qty: Number(form.stock_qty) || 0,
      min_stock_alert: Number(form.min_stock_alert) || 2
    };

    try {
      if (editItem?.id) {
        await db.items.update(editItem.id, payload);
      } else {
        await db.items.add(payload);
      }
      onClose();
    } catch (err) {
      alert('Error saving item (check if Part Number already exists): ' + err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-lg w-full p-5 shadow-xl">
        <div className="flex justify-between items-center border-b pb-3 mb-4">
          <h3 className="font-bold text-lg text-slate-900">
            {editItem ? 'Edit Part / Tyre' : 'Add New Part or Tyre'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Part Number *</label>
            <input
              required
              autoFocus
              value={form.part_number}
              onChange={(e) => setForm({ ...form, part_number: e.target.value })}
              placeholder="e.g. MRF-909012-TL"
              className="w-full border rounded-lg p-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Barcode (Optional)</label>
            <input
              value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
              placeholder="Scan or type"
              className="w-full border rounded-lg p-2 bg-amber-50/40"
            />
          </div>

          <div className="col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Item Name / Tyre Size *</label>
            <input
              required
              value={form.item_name}
              onChange={(e) => setForm({ ...form, item_name: e.target.value })}
              placeholder="e.g. Zapper FG 90/90-12 Tubeless Tyre"
              className="w-full border rounded-lg p-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Brand</label>
            <input
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              placeholder="MRF, CEAT, Hero, Castrol"
              className="w-full border rounded-lg p-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full border rounded-lg p-2 bg-white"
            >
              <option value="Part">Spare Part</option>
              <option value="Tyre">Tyre</option>
              <option value="Tube">Tube</option>
              <option value="Oil">Engine Oil / Lube</option>
              <option value="Battery">Battery</option>
            </select>
          </div>

          <div className="col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Compatible Bike Models</label>
            <input
              value={form.compatible_models}
              onChange={(e) => setForm({ ...form, compatible_models: e.target.value })}
              placeholder="e.g. Activa 3G/4G/5G/6G, Jupiter, Access 125"
              className="w-full border rounded-lg p-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Rack / Shelf Location</label>
            <input
              value={form.rack_location}
              onChange={(e) => setForm({ ...form, rack_location: e.target.value })}
              placeholder="e.g. RACK-A2 or TYRE-1"
              className="w-full border rounded-lg p-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Purchase Price (₹)</label>
            <input
              type="number"
              value={form.purchase_price}
              onChange={(e) => setForm({ ...form, purchase_price: e.target.value })}
              placeholder="Landing cost"
              className="w-full border rounded-lg p-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Retail Price (₹) *</label>
            <input
              required
              type="number"
              value={form.retail_price}
              onChange={(e) => setForm({ ...form, retail_price: e.target.value })}
              placeholder="Customer rate"
              className="w-full border rounded-lg p-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Mechanic / Wholesale (₹) *</label>
            <input
              required
              type="number"
              value={form.wholesale_price}
              onChange={(e) => setForm({ ...form, wholesale_price: e.target.value })}
              placeholder="Garage rate"
              className="w-full border rounded-lg p-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Current Stock Qty *</label>
            <input
              required
              type="number"
              value={form.stock_qty}
              onChange={(e) => setForm({ ...form, stock_qty: e.target.value })}
              className="w-full border rounded-lg p-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Min Stock Alert</label>
            <input
              type="number"
              value={form.min_stock_alert}
              onChange={(e) => setForm({ ...form, min_stock_alert: e.target.value })}
              className="w-full border rounded-lg p-2"
            />
          </div>

          <div className="col-span-2 flex justify-end gap-2 mt-3 pt-3 border-t">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-lg font-semibold">
              Save Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
