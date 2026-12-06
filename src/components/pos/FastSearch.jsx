import React, { useState, useEffect, useRef } from 'react';
import { Search, PlusCircle, AlertTriangle } from 'lucide-react';

export default function FastSearch({ items, pricingTier, onAddToCart }) {
  const [query, setQuery] = useState('');
  const [scanAlert, setScanAlert] = useState('');
  const inputRef = useRef(null);
  const scanBuffer = useRef('');
  const lastKeyTime = useRef(0);

  const processBarcode = (rawCode) => {
    const code = rawCode.trim().toLowerCase();
    if (!code) return false;

    const exactMatch = items.find(
      (i) =>
        i.barcode?.trim().toLowerCase() === code ||
        i.part_number?.trim().toLowerCase() === code
    );

    if (exactMatch) {
      if (exactMatch.stock_qty <= 0) {
        setScanAlert(`"${exactMatch.item_name}" is out of stock!`);
      } else {
        onAddToCart(exactMatch);
        setScanAlert(`Added: ${exactMatch.item_name}`);
      }
      setQuery('');
      setTimeout(() => setScanAlert(''), 2500);
      return true;
    }

    setScanAlert(`Barcode "${rawCode.trim()}" not found in inventory.`);
    setTimeout(() => setScanAlert(''), 3500);
    return false;
  };

  // Global listener: captures fast hardware scanner keystrokes even when input isn't focused
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const now = Date.now();
      if (now - lastKeyTime.current > 80) {
        scanBuffer.current = '';
      }
      lastKeyTime.current = now;

      if (e.key === 'Enter' || e.key === 'Tab') {
        if (scanBuffer.current.length >= 3) {
          e.preventDefault();
          processBarcode(scanBuffer.current);
          scanBuffer.current = '';
        }
      } else if (e.key.length === 1) {
        scanBuffer.current += e.key;
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [items, pricingTier]);

  const handleInputKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === 'Tab') && query.trim()) {
      e.preventDefault();
      processBarcode(query);
    }
  };

  const filtered = items.filter((item) => {
    const q = query.toLowerCase().trim();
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
    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col h-full">
      <div className="relative mb-2">
        <Search className="w-5 h-5 text-slate-400 absolute left-3 top-3" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder="Scan barcode or search bike model, tyre size, part #..."
          className="w-full pl-10 pr-4 py-2.5 border-2 border-slate-300 focus:border-amber-500 rounded-lg text-sm outline-none"
          autoFocus
        />
      </div>

      {scanAlert && (
        <div className="mb-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
          {scanAlert}
        </div>
      )}

      <div className="overflow-y-auto flex-1 max-h-[68vh] divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <p className="text-center text-slate-400 py-8 text-sm">No matching parts or tyres found.</p>
        ) : (
          filtered.map((item) => {
            const rate = pricingTier === 'Retail' ? item.retail_price : item.wholesale_price;
            const isLow = item.stock_qty <= item.min_stock_alert;
            const outOfStock = item.stock_qty <= 0;

            return (
              <div
                key={item.id}
                onClick={() => !outOfStock && onAddToCart(item)}
                className={`py-2.5 px-3 flex justify-between items-center rounded-lg transition ${
                  outOfStock
                    ? 'opacity-50 cursor-not-allowed bg-slate-50'
                    : 'hover:bg-amber-50 cursor-pointer'
                }`}
              >
                <div className="pr-2">
                  <div className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                    {item.item_name}
                    <span className="text-xs font-normal text-slate-500">({item.brand})</span>
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Fits: <span className="font-medium">{item.compatible_models || 'Universal'}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                    <span className="font-mono">{item.part_number}</span>
                    <span>•</span>
                    <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-semibold">
                      Rack: {item.rack_location || 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 flex items-center gap-3">
                  <div>
                    <div className="text-base font-bold text-slate-900">₹{rate}</div>
                    <div
                      className={`text-xs flex items-center justify-end gap-1 ${
                        outOfStock
                          ? 'text-red-600 font-bold'
                          : isLow
                          ? 'text-amber-600 font-semibold'
                          : 'text-emerald-600'
                      }`}
                    >
                      {isLow && <AlertTriangle className="w-3 h-3" />}
                      Stock: {item.stock_qty}
                    </div>
                  </div>
                  {!outOfStock && <PlusCircle className="w-5 h-5 text-amber-500" />}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
