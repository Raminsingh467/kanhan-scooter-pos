import React, { useState } from 'react';
import { Upload, Download, X, CheckCircle, AlertCircle, Zap } from 'lucide-react';
import { db } from '../../db/database';

// Native RFC-4180 CSV parser (handles quoted commas cleanly with zero dependencies)
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.replace(/^\uFEFF/, '').trim());
  return rows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] || '';
    });
    return obj;
  });
}

export default function CsvImport({ isOpen, onClose }) {
  const [status, setStatus] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const importCsvText = async (csvText) => {
    setLoading(true);
    setStatus(null);
    setErrorMsg(null);
    try {
      const records = parseCSV(csvText);
      let added = 0;
      let updated = 0;

      await db.transaction('rw', db.items, async () => {
        const currentCount = await db.items.count();
        let seq = currentCount + 1;

        for (const row of records) {
          const name = (row.item_name || row['Part Name'] || row['Item Name'] || '').trim();
          if (!name) continue;

          const models = (row.compatible_models || row['Compatible Bikes'] || row['Bike Name'] || 'Universal').trim();
          let partNo = (row.part_number || row['Part Number'] || '').trim();

          if (!partNo) {
            partNo = `PART-${String(seq).padStart(4, '0')}`;
            seq++;
          }

          const existing = await db.items.where('part_number').equals(partNo).first();
          const incomingQty = Number(row.stock_qty) || 0;

          if (existing) {
            await db.items.update(existing.id, {
              stock_qty: existing.stock_qty + incomingQty,
              purchase_price: Number(row.purchase_price) || existing.purchase_price,
              retail_price: Number(row.retail_price) || existing.retail_price,
              wholesale_price: Number(row.wholesale_price) || existing.wholesale_price,
              rack_location: row.rack_location?.trim() || existing.rack_location,
              compatible_models: models || existing.compatible_models
            });
            updated++;
          } else {
            await db.items.add({
              part_number: partNo,
              barcode: (row.barcode || '').trim(),
              item_name: name,
              brand: (row.brand || 'Generic').trim(),
              category: (row.category || 'Part').trim(),
              compatible_models: models,
              rack_location: (row.rack_location || 'UNASSIGNED').trim(),
              purchase_price: Number(row.purchase_price) || 0,
              retail_price: Number(row.retail_price) || 0,
              wholesale_price: Number(row.wholesale_price) || Number(row.retail_price) || 0,
              stock_qty: incomingQty,
              min_stock_alert: Number(row.min_stock_alert) || 2
            });
            added++;
          }
        }
      });

      if (added === 0 && updated === 0) {
        setErrorMsg('No valid rows found in CSV.');
      } else {
        setStatus(`Success: ${added} new items added, ${updated} existing items updated!`);
      }
    } catch (err) {
      setErrorMsg(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMasterList = async () => {
    try {
      const res = await fetch('/master-parts.csv');
      if (!res.ok) throw new Error('Master CSV file not found in public folder.');
      const text = await res.text();
      await importCsvText(text);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    await importCsvText(text);
    e.target.value = '';
  };

  const downloadTemplate = () => {
    const headers =
      'part_number,barcode,item_name,brand,category,compatible_models,rack_location,purchase_price,retail_price,wholesale_price,stock_qty,min_stock_alert\n' +
      'TVS-909012-TT,890999111,Eurogrip 90/90-12 Tube Type,TVS,Tyre,"Activa, Maestro, Pleasure",TYRE-3,980,1250,1100,8,3\n' +
      'BAJ-36DU1007,890999112,Front Disc Pad Set,Bajaj Genuine,Part,"Pulsar 150, Pulsar 180, Discover",RACK-C1,180,260,215,15,4';

    const blob = new Blob([headers], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'distributor-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl">
        <div className="flex justify-between items-center border-b pb-3 mb-4">
          <h3 className="font-bold text-lg text-slate-900">Bulk CSV Distributor Import</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          onClick={handleLoadMasterList}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 py-2.5 rounded-lg text-sm font-bold mb-3 shadow-sm"
        >
          <Zap className="w-4 h-4" />
          One-Click Load 160+ Indian 2-Wheeler Parts
        </button>

        <div className="relative flex py-2 items-center mb-3">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="flex-shrink mx-3 text-xs text-slate-400">OR UPLOAD YOUR OWN CSV</span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>

        <label className="flex flex-col items-center justify-center border-2 border-dashed border-blue-300 bg-blue-50/50 hover:bg-blue-50 rounded-xl p-5 cursor-pointer transition mb-3">
          <Upload className="w-7 h-7 text-blue-600 mb-1.5" />
          <span className="text-sm font-semibold text-blue-700">Click to Choose Custom CSV File</span>
          <span className="text-xs text-slate-500 mt-1">Distributor sheets or custom part lists</span>
          <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
        </label>

        <button
          onClick={downloadTemplate}
          className="w-full flex items-center justify-center gap-2 border border-slate-300 hover:bg-slate-50 py-2 rounded-lg text-xs font-semibold text-slate-700"
        >
          <Download className="w-4 h-4" />
          Download Blank CSV Template
        </button>

        {status && (
          <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2 font-semibold">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{status}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
}
