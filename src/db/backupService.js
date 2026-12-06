import { db } from './database';

export async function exportFullBackup() {
  const payload = {
    app: 'MotoSparesPOS',
    version: 1,
    exportedAt: new Date().toISOString(),
    items: await db.items.toArray(),
    customers: await db.customers.toArray(),
    invoices: await db.invoices.toArray(),
    ledger_payments: await db.ledger_payments.toArray()
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `moto-spares-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importFullBackup(file) {
  const text = await file.text();
  const data = JSON.parse(text);

  if (data.app !== 'MotoSparesPOS' || !Array.isArray(data.items)) {
    throw new Error('Invalid backup file format.');
  }

  await db.transaction('rw', db.items, db.customers, db.invoices, db.ledger_payments, async () => {
    await db.items.clear();
    await db.customers.clear();
    await db.invoices.clear();
    await db.ledger_payments.clear();

    if (data.items?.length) await db.items.bulkAdd(data.items);
    if (data.customers?.length) await db.customers.bulkAdd(data.customers);
    if (data.invoices?.length) await db.invoices.bulkAdd(data.invoices);
    if (data.ledger_payments?.length) await db.ledger_payments.bulkAdd(data.ledger_payments);
  });
}
