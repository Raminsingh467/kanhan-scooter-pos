import React from 'react';
import { Trash2, Plus, Minus } from 'lucide-react';

export default function CartTable({ cart, pricingTier, onUpdateQty, onRemove }) {
  if (cart.length === 0) {
    return (
      <div className="py-12 text-center text-slate-400 text-sm border-t border-b my-2">
        Click any part or tyre on the left to start billing.
      </div>
    );
  }

  return (
    <div className="overflow-y-auto max-h-[38vh] border-t border-b my-2">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-500 text-xs uppercase sticky top-0">
          <tr>
            <th className="py-2 px-1 text-left">Item</th>
            <th className="py-2 px-1 text-center">Qty</th>
            <th className="py-2 px-1 text-right">Rate</th>
            <th className="py-2 px-1 text-right">Total</th>
            <th className="py-2 px-1"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {cart.map((entry) => {
            const rate = pricingTier === 'Retail' ? entry.item.retail_price : entry.item.wholesale_price;
            const total = rate * entry.qty;
            return (
              <tr key={entry.item.id}>
                <td className="py-2 px-1">
                  <div className="font-medium text-slate-900 text-xs">{entry.item.item_name}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{entry.item.part_number}</div>
                </td>
                <td className="py-2 px-1 text-center whitespace-nowrap">
                  <div className="inline-flex items-center border rounded bg-slate-50">
                    <button
                      onClick={() => onUpdateQty(entry.item.id, -1)}
                      className="p-1 hover:bg-slate-200 text-slate-700"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-2 font-bold text-xs">{entry.qty}</span>
                    <button
                      onClick={() => onUpdateQty(entry.item.id, 1)}
                      className="p-1 hover:bg-slate-200 text-slate-700"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </td>
                <td className="py-2 px-1 text-right text-xs">₹{rate}</td>
                <td className="py-2 px-1 text-right font-semibold text-xs">₹{total}</td>
                <td className="py-2 px-1 text-right">
                  <button
                    onClick={() => onRemove(entry.item.id)}
                    className="text-red-400 hover:text-red-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
