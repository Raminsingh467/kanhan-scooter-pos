import React from 'react';
import { FileDown, MessageCircle, X, CheckCircle2 } from 'lucide-react';
import { generateInvoicePDF } from '../invoice/PdfGenerator';

export default function CheckoutModal({ invoice, onClose }) {
  if (!invoice) return null;

  const waLines = invoice.items
    .map((i) => `• ${i.item_name} (${i.qty} x ₹${i.unit_price}) = ₹${i.line_total}`)
    .join('\n');

  const rawText = [
    `*KANHAN SCOOTER*`,
    `Naka No.7, J.N Road, Kandri, Kanhan`,
    `Mob: 9764509684`,
    `----------------------------`,
    `Bill No: ${invoice.invoice_no}`,
    `Customer: ${invoice.customer_name}`,
    ``,
    waLines,
    ``,
    `*Grand Total: ₹${invoice.grand_total}*`,
    `Paid (${invoice.payment_mode}): ₹${invoice.amount_paid}`,
    invoice.due_amount > 0 ? `*Balance Due (Udhaar): ₹${invoice.due_amount}*` : null,
    `Thank you for visiting Kanhan Scooter!`
  ]
    .filter((line) => line !== null)
    .join('\n');

  const encodedText = encodeURIComponent(rawText);
  const cleanPhone = (invoice.customer_phone || '').replace(/\D/g, '');
  const waUrl =
    cleanPhone.length === 10
      ? `https://wa.me/91${cleanPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl">
        <div className="flex justify-between items-center border-b pb-3 mb-3">
          <div className="flex items-center gap-2 text-emerald-600 font-bold">
            <CheckCircle2 className="w-5 h-5" />
            <span>Bill Saved ({invoice.invoice_no})</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative overflow-hidden bg-slate-50 border rounded-lg p-3 text-xs space-y-1.5 mb-4">
          {/* Receipt Watermark */}
          <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center">
            <span className="text-slate-200/80 font-black text-2xl tracking-widest -rotate-25 uppercase">
              KANHAN SCOOTER
            </span>
          </div>

          <div className="relative z-10 text-center border-b pb-2 mb-2">
            <div className="font-extrabold text-sm text-slate-900">KANHAN SCOOTER</div>
            <div className="text-[11px] text-slate-500">Naka No.7, J.N Road, Kandri, Kanhan • 9764509684</div>
          </div>

          <div className="relative z-10 flex justify-between">
            <span className="text-slate-500">Customer:</span>
            <span className="font-semibold">
              {invoice.customer_name} ({invoice.pricing_tier})
            </span>
          </div>
          <div className="relative z-10 flex justify-between">
            <span className="text-slate-500">Payment Mode:</span>
            <span className="font-semibold">{invoice.payment_mode}</span>
          </div>
          <div className="relative z-10 border-t pt-1.5 mt-1.5 space-y-1">
            {invoice.items.map((item, idx) => (
              <div key={idx} className="flex justify-between">
                <span>
                  {item.item_name} × {item.qty}
                </span>
                <span>₹{item.line_total}</span>
              </div>
            ))}
          </div>
          <div className="relative z-10 border-t pt-1.5 flex justify-between text-sm font-bold text-slate-900">
            <span>Grand Total:</span>
            <span>₹{invoice.grand_total}</span>
          </div>
          {invoice.due_amount > 0 && (
            <div className="relative z-10 flex justify-between text-red-600 font-bold">
              <span>Added to Udhaar:</span>
              <span>₹{invoice.due_amount}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 mb-2">
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-lg font-semibold text-sm"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp Bill
          </a>
          <button
            onClick={() => generateInvoicePDF(invoice, 'a5')}
            className="flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-lg font-semibold text-sm"
          >
            <FileDown className="w-4 h-4" />
            Download A5 PDF
          </button>
        </div>

        <button
          onClick={() => generateInvoicePDF(invoice, 'a4')}
          className="w-full border border-slate-300 hover:bg-slate-50 text-slate-700 py-2 rounded-lg text-xs font-medium"
        >
          Download A4 Wholesale PDF
        </button>
      </div>
    </div>
  );
}
