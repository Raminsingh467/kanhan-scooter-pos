import Dexie from 'dexie';

export const db = new Dexie('MotoSparesPOS');

db.version(1).stores({
  items: '++id, &part_number, barcode, item_name, brand, category, compatible_models, rack_location, stock_qty',
  customers: '++id, name, phone, customer_type, total_due',
  invoices: '++id, &invoice_no, customer_id, customer_name, pricing_tier, payment_mode, created_at',
  ledger_payments: '++id, customer_id, paid_at'
});

// Seed initial sample items if database is empty
db.on('populate', async () => {
  await db.items.bulkAdd([
    {
      part_number: 'MRF-909012-TL',
      barcode: '8901234001',
      item_name: 'Zapper FG 90/90-12 Tubeless Tyre',
      brand: 'MRF',
      category: 'Tyre',
      compatible_models: 'Activa 3G/4G/5G/6G, Jupiter, Access 125',
      rack_location: 'TYRE-1',
      purchase_price: 1080,
      retail_price: 1350,
      wholesale_price: 1200,
      stock_qty: 14,
      min_stock_alert: 4
    },
    {
      part_number: 'CEAT-27518-TT',
      barcode: '8901234002',
      item_name: 'Secura Zoom 2.75-18 Rear Tyre',
      brand: 'CEAT',
      category: 'Tyre',
      compatible_models: 'Splendor Plus, Passion Pro, HF Deluxe, Platina',
      rack_location: 'TYRE-2',
      purchase_price: 1290,
      retail_price: 1620,
      wholesale_price: 1440,
      stock_qty: 10,
      min_stock_alert: 3
    },
    {
      part_number: 'HERO-06430-KTC',
      barcode: '8901234003',
      item_name: 'Rear Brake Shoe Set (Standard)',
      brand: 'Hero Genuine',
      category: 'Part',
      compatible_models: 'Splendor, HF Deluxe, Glamour, Passion',
      rack_location: 'RACK-B1',
      purchase_price: 145,
      retail_price: 220,
      wholesale_price: 175,
      stock_qty: 25,
      min_stock_alert: 5
    },
    {
      part_number: 'HON-17210-KWP',
      barcode: '8901234004',
      item_name: 'Viscous Air Filter Element',
      brand: 'Honda Genuine',
      category: 'Part',
      compatible_models: 'Activa 3G, Activa 4G, Activa 5G, Aviator',
      rack_location: 'RACK-A3',
      purchase_price: 160,
      retail_price: 245,
      wholesale_price: 195,
      stock_qty: 3,
      min_stock_alert: 5
    },
    {
      part_number: 'CAS-10W30-800',
      barcode: '8901234005',
      item_name: 'Activ Essential 10W-30 4T Oil (800ml)',
      brand: 'Castrol',
      category: 'Oil',
      compatible_models: 'Activa, Dio, Shine, Unicorn, Splendor',
      rack_location: 'OIL-01',
      purchase_price: 275,
      retail_price: 365,
      wholesale_price: 310,
      stock_qty: 32,
      min_stock_alert: 8
    }
  ]);

  await db.customers.add({
    name: 'Raju Garage (Sample Mechanic)',
    phone: '9876543210',
    customer_type: 'Mechanic',
    total_due: 1450,
    notes: 'Regular garage account'
  });
});
