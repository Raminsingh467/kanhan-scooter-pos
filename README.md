# Kanhan Scooter — Offline 2-Wheeler Spare Parts & Tyres POS

A fast, offline-first Point of Sale (POS), inventory management, and mechanic credit (Udhaar) ledger web application built specifically for "Kanhan Scooter" (Naka No. 7, J.N Road, Kandri, Kanhan, Maharashtra).

Designed to run locally on macOS (or any desktop browser) with zero cloud dependency, instant barcode scanning, dual Retail/Wholesale pricing, and branded A5/A4 PDF & WhatsApp invoicing.


## Key Features

- Fast Counter Billing (POS):** Instant search by bike/scooter model, tyre size, OEM part number, rack location, or barcode.
- Dual Pricing Tiers:** One-click toggle between **Retail (Customer)** and **Wholesale (Mechanic/Garage)** rates.
- Hardware & Phone Barcode Scanning:** Global keyboard-wedge listener supporting both `Enter` and `Tab` suffixes (works with physical USB/Bluetooth scanners or smartphone camera apps like *Barcode to PC*).
- 2,000+ SKU Inventory & Bulk CSV Import:** Native RFC-4180 CSV parser to import distributor price lists, plus a one-click starter catalogue of 160+ Indian 2-wheeler parts, tyres, oils, and batteries.
- Auto-Fill & Quick Restock:** Scanning an existing barcode in Inventory increments stock by `+1`; scanning an unknown barcode opens the *Add New Part* modal with the barcode pre-filled.
- Mechanic & Regular Customer Ledger (*Udhaar*):** Tracks credit sales, split payments, and running due balances per garage or customer.
- Branded PDF & WhatsApp Invoices:** Generates A5 retail cash memos and A4 wholesale estimates with a diagonal **KANHAN SCOOTER** watermark, shop address, and one-click WhatsApp bill sharing.
- 100% Offline Local Storage & Backup:** Powered by IndexedDB (`Dexie.js`) with full `.JSON` snapshot export and restore for iCloud or Google Drive backups.


## Tech Stack

- Frontend: React, Vite, Tailwind CSS, Lucide Icons
- Local Database:** IndexedDB via Dexie.js (`dexie-react-hooks`)
- PDF Generation:** `jsPDF` + `jspdf-autotable`
- Data Import/Export: Native RFC-4180 CSV parser & JSON backup service


## Local Setup & Running

1. **Install dependencies:**
   ```bash
   npm install

## Project Structure

spare-parts-pos/
├── public/
│   └── master-parts.csv           160+ Indian 2-wheeler spare parts & tyres starter CSV
├── src/
│   ├── components/
│   │   ├── inventory/
│   │   │   ├── CsvImport.jsx      Native CSV parser & one-click master catalogue loader
│   │   │   ├── ItemModal.jsx      Add/Edit part modal with barcode pre-fill
│   │   │   └── StockTable.jsx     Searchable stock table with live barcode restock
│   │   ├── invoice/
│   │   │   └── PdfGenerator.js    A5/A4 PDF invoice generator with shop watermark
│   │   ├── ledger/
│   │   │   └── UdhaarLedger.jsx   Mechanic & customer credit balance tracker
│   │   └── pos/
│   │       ├── CartTable.jsx      Active billing cart with quantity & tier controls
│   │       ├── CheckoutModal.jsx  Post-sale WhatsApp share & PDF download modal
│   │       └── FastSearch.jsx     Global barcode scanner & bike-model search
│   ├── db/
│   │   ├── backupService.js       Full IndexedDB JSON export/restore
│   │   └── database.js            Dexie.js schema (items, customers, invoices)
│   └── App.jsx                    Main POS layout, live billing watermark & navigation
└── package.json
