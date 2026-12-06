import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export function generateInvoicePDF(invoice, size = 'a5') {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: size
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Diagonal Watermark across the page
  doc.saveGraphicsState();
  doc.setTextColor(235, 238, 242);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(size === 'a5' ? 32 : 46);
  doc.text('KANHAN SCOOTER', pageWidth / 2, pageHeight / 2 + 10, {
    align: 'center',
    angle: 35
  });
  doc.restoreGraphicsState();

  // Shop Header
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(size === 'a5' ? 15 : 20);
  doc.setFont('helvetica', 'bold');
  doc.text('KANHAN SCOOTER', pageWidth / 2, 13, { align: 'center' });

  doc.setFontSize(size === 'a5' ? 8.5 : 10);
  doc.setFont('helvetica', 'normal');
  doc.text('Naka No.7, J.N Road, Kandri, Kanhan • Mob: 9764509684', pageWidth / 2, 18, { align: 'center' });
  doc.text('2-Wheeler Spare Parts & Tyres • Cash Memo / Estimate (Non-GST)', pageWidth / 2, 22.5, { align: 'center' });

  doc.setLineWidth(0.4);
  doc.line(10, 25.5, pageWidth - 10, 25.5);

  // Bill & Customer Meta
  doc.setFontSize(9);
  doc.text(`Bill No: ${invoice.invoice_no}`, 10, 31);
  doc.text(`Date: ${new Date(invoice.created_at).toLocaleString('en-IN')}`, pageWidth - 10, 31, { align: 'right' });

  doc.text(`Customer: ${invoice.customer_name}`, 10, 36);
  if (invoice.customer_phone) {
    doc.text(`Mobile: ${invoice.customer_phone}`, pageWidth - 10, 36, { align: 'right' });
  }
  doc.text(`Rate Tier: ${invoice.pricing_tier} | Payment: ${invoice.payment_mode}`, 10, 41);

  // Items Table
  autoTable(doc, {
    startY: 45,
    margin: { left: 10, right: 10 },
    head: [['#', 'Part / Tyre Description', 'Qty', 'Rate', 'Total']],
    body: invoice.items.map((item, idx) => [
      idx + 1,
      `${item.item_name}\n(${item.part_number})`,
      item.qty,
      `Rs.${item.unit_price}`,
      `Rs.${item.line_total}`
    ]),
    styles: { fontSize: 8, cellPadding: 2, fillColor: false },
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
    columnStyles: {
      0: { cellWidth: 8 },
      2: { halign: 'center', cellWidth: 12 },
      3: { halign: 'right', cellWidth: 20 },
      4: { halign: 'right', cellWidth: 22 }
    }
  });

  const finalY = doc.lastAutoTable.finalY + 6;

  // Totals Block
  doc.setFontSize(9);
  doc.text(`Subtotal: Rs.${invoice.subtotal}`, pageWidth - 10, finalY, { align: 'right' });
  if (invoice.discount > 0) {
    doc.text(`Discount: -Rs.${invoice.discount}`, pageWidth - 10, finalY + 5, { align: 'right' });
  }

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`Grand Total: Rs.${invoice.grand_total}`, pageWidth - 10, finalY + 11, { align: 'right' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Amount Paid: Rs.${invoice.amount_paid}`, pageWidth - 10, finalY + 16, { align: 'right' });

  if (invoice.due_amount > 0) {
    doc.setTextColor(200, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.text(`Balance Due (Udhaar): Rs.${invoice.due_amount}`, pageWidth - 10, finalY + 21, { align: 'right' });
    doc.setTextColor(0, 0, 0);
  }

  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text('Thank you for visiting Kanhan Scooter! Goods once sold will be exchanged within 7 days if unused.', pageWidth / 2, pageHeight - 10, { align: 'center' });

  doc.save(`${invoice.invoice_no}.pdf`);
}
