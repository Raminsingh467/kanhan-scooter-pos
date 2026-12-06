import React, { useState } from 'react';
import { Phone, IndianRupee, CheckCircle2, UserPlus } from 'lucide-react';
import { db } from '../../db/database';

export default function UdhaarLedger({ customers }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [type, setType] = useState('Mechanic');

  const totalMarketDue = customers.reduce((sum, c) => sum + (Number(c.total_due) || 0), 0);

  const handleAddAccount = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await db.customers.add({
      name: name.trim(),
      phone: phone.trim(),
      customer_type: type,
      total_due: 0
    });
    setName('');
    setPhone('');
  };

  const handleReceivePayment = async (customer) => {
    const input = window.prompt(
      `Enter amount received from ${customer.name} (Pending Due: ₹${customer.total_due}):`
    );
    const amount = Number(input);
    if (!amount || amount <= 0) return;

    const newDue = Math.max(0, customer.total_due - amount);
    await db.transaction('rw', db.customers, db.ledger_payments, async () => {
      await db.customers.update(customer.id, { total_due: newDue });
      await db.ledger_payments.add({
        customer_id: customer.id,
        amount,
        payment_mode: 'Cash/UPI',
        paid_at: new Date().toISOString()
      });
    });
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Mechanic & Wholesale Udhaar Ledger</h2>
          <p className="text-xs text-slate-500">Track garage credit accounts and settle pending balances.</p>
        </div>
        <div className="bg-red-50 border border-red-200 px-4 py-2 rounded-lg text-right">
          <div className="text-[11px] uppercase font-semibold text-red-600">Total Market Udhaar</div>
          <div className="text-xl font-bold text-red-700">₹{totalMarketDue.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Quick Add Mechanic / Customer */}
      <form onSubmit={handleAddAccount} className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-5 bg-slate-50 p-3 rounded-lg border">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Garage / Mechanic Name *"
          className="border rounded-lg px-3 py-2 text-sm bg-white"
          required
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="WhatsApp Mobile (10 digits)"
          className="border rounded-lg px-3 py-2 text-sm bg-white"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="Mechanic">Mechanic / Garage</option>
          <option value="Retail">Regular Customer</option>
        </select>
        <button
          type="submit"
          className="flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg px-4 py-2 text-sm font-semibold"
        >
          <UserPlus className="w-4 h-4" />
          Add Account
        </button>
      </form>

      {/* Ledger Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
            <tr>
              <th className="p-2.5">Account Name</th>
              <th className="p-2.5">Type</th>
              <th className="p-2.5">Mobile</th>
              <th className="p-2.5 text-right">Pending Due (₹)</th>
              <th className="p-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="p-2.5 font-semibold text-slate-900">{c.name}</td>
                <td className="p-2.5 text-xs">
                  <span className="bg-slate-200 px-2 py-0.5 rounded font-medium">{c.customer_type}</span>
                </td>
                <td className="p-2.5 text-slate-600 text-xs">
                  {c.phone ? (
                    <a
                      href={`https://wa.me/91${c.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Hello ${c.name}, reminder from 2-Wheeler Spares & Tyres: your pending balance is ₹${c.total_due}.`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-green-700 hover:underline"
                    >
                      <Phone className="w-3 h-3" />
                      {c.phone}
                    </a>
                  ) : (
                    '-'
                  )}
                </td>
                <td
                  className={`p-2.5 text-right font-bold ${
                    c.total_due > 0 ? 'text-red-600' : 'text-emerald-600'
                  }`}
                >
                  ₹{c.total_due.toLocaleString('en-IN')}
                </td>
                <td className="p-2.5 text-right">
                  {c.total_due > 0 ? (
                    <button
                      onClick={() => handleReceivePayment(c)}
                      className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg text-xs font-semibold"
                    >
                      <IndianRupee className="w-3 h-3" />
                      Receive Payment
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Clear
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
