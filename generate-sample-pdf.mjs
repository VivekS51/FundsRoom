import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PrismaClient } from '@prisma/client';
import fs from 'fs';

const prisma = new PrismaClient();

async function main() {
  console.log('Fetching customer from database...');
  const customer = await prisma.customer.findFirst();

  if (!customer) {
    console.log('No customer found.');
    return;
  }

  const invoiceData = {
    customerName: customer.name,
    companyName: customer.businessName || 'Co',
    email: customer.email,
    mobile: customer.mobile
  };

  console.log('Generating PDF for:', invoiceData.customerName);

  // EXACT BLUEPRINT LOGIC FROM invoiceGenerator.ts
  const doc = new jsPDF('p', 'pt', 'a4');
  const brandColor = [94, 80, 150]; // Purple theme matching the design

  // 1. LOGO & BUSINESS NAME
  // Draw an elegant 'F' logo
  doc.setFillColor(brandColor[0], brandColor[1], brandColor[2]);
  doc.circle(55, 65, 15, 'F');
  doc.setTextColor(255, 255, 255); // White text inside logo
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('F', 49, 71); // Centered in the circle

  doc.setFontSize(22);
  doc.setTextColor(brandColor[0], brandColor[1], brandColor[2]);
  doc.text('FundsRoom', 40, 100);
  doc.text('Enterprises.', 40, 122);

  // 2. INVOICE TITLE (Top Right)
  doc.setFontSize(28);
  doc.text('INVOICE', 555, 75, { align: 'right' });
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0); // Black
  doc.setFont('helvetica', 'bold');
  const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  doc.text(dateStr, 555, 92, { align: 'right' });

  // 3. ADDRESSES
  const startYAddress = 175;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Office Address', 40, startYAddress);
  doc.setFont('helvetica', 'normal');
  doc.text('Main street, Number 06/B,\nSouth Mountain, YK\n\n(+62) 123 456 7890', 40, startYAddress + 15);

  const customerName = invoiceData?.customerName || 'Wagino Subianto';
  const companyName = invoiceData?.companyName || 'Your Loc';
  const mobile = invoiceData?.mobile || 'Number 06/B';

  doc.setFont('helvetica', 'bold');
  doc.text('To :', 350, startYAddress);
  doc.setFont('helvetica', 'normal');
  doc.text(`${customerName}\nMain street, ${companyName}\n${mobile}`, 350, startYAddress + 15);

  // 4. TABLE
  autoTable(doc, {
    startY: 260,
    head: [['Items Description', 'Unit Price', 'Qnt', 'Total']],
    body: [
      ['Items Name\nLorem ipsum dolor sit amet, consectetuer adipiscing elit,\nsed diam nonummy nibh euismod tincidunt', '$ 20,00', '1', '$ 20,00'],
      ['Items Name\nLorem ipsum dolor sit amet, consectetuer adipiscing elit,\nsed diam nonummy nibh euismod tincidunt', '$ 50,00', '1', '$ 50,00'],
      ['Items Name\nLorem ipsum dolor sit amet, consectetuer adipiscing elit,\nsed diam nonummy nibh euismod tincidunt', '$ 30,00', '1', '$ 30,00'],
      ['Items Name\nLorem ipsum dolor sit amet, consectetuer adipiscing elit,\nsed diam nonummy nibh euismod tincidunt', '$ 60,00', '1', '$ 60,00'],
    ],
    theme: 'plain',
    headStyles: {
      fillColor: brandColor,
      textColor: 255,
      fontStyle: 'bold'
    },
    styles: {
      fontSize: 8,
      cellPadding: 10,
    },
    columnStyles: {
      0: { cellWidth: 260 },
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'center' },
    },
    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 0) {
        data.cell.styles.fontStyle = 'bold';
      }
    },
    willDrawCell: function(data) {
      // Small trick to make only the first line bold in the cell, but jspdf-autotable applies styles to whole cell.
      // We accept whole cell bold, or we keep it normal. Let's keep it normal.
      data.cell.styles.fontStyle = 'normal';
    },
    didDrawCell: function (data) {
      if (data.row.index >= 0 && data.section === 'body') {
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height);
      }
    }
  });

  const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY : 450;

  // 5. TOTALS SECTION
  const totalsY = finalY + 30;
  
  // Note on left
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Note:', 40, totalsY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('Lorem ipsum dolor sit amet, consectetuer adipiscing elit,\nsed diam nonummy nibh euismod tincidunt ut laoreet dolore\nmagna aliquam erat volutpat.', 40, totalsY + 12);

  const subTotal = 160.00;
  const taxAmount = 22.00;
  const discount = 12.00;
  const grandTotal = 170.00;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  
  doc.text('SUBTOTAL :', 470, totalsY, { align: 'right' });
  doc.text(`$ 160,00`, 555, totalsY, { align: 'right' });

  doc.text('Tax VAT 15% :', 470, totalsY + 20, { align: 'right' });
  doc.text(`$ 22,00`, 555, totalsY + 20, { align: 'right' });

  doc.text('DISCOUNT 5% :', 470, totalsY + 40, { align: 'right' });
  doc.text(`$ 12,00`, 555, totalsY + 40, { align: 'right' });

  // TOTAL DUE block
  doc.setFillColor(brandColor[0], brandColor[1], brandColor[2]);
  doc.rect(350, totalsY + 55, 205, 30, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text('TOTAL DUE :', 470, totalsY + 75, { align: 'right' });
  doc.text(`$ 170,00`, 545, totalsY + 75, { align: 'right' });

  // 6. THANK YOU
  doc.setTextColor(brandColor[0], brandColor[1], brandColor[2]);
  doc.setFontSize(12);
  doc.text('Thank you for your Business', 40, totalsY + 125);

  // 7. FOOTER
  const footerY = 750;
  doc.setDrawColor(brandColor[0], brandColor[1], brandColor[2]);
  doc.setLineWidth(1);
  doc.line(40, footerY - 15, 555, footerY - 15);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Questions?', 40, footerY);
  doc.text('Payment Info :', 250, footerY);
  doc.text('Terms & Conditions/Note:', 400, footerY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(0, 0, 0);
  
  doc.text('Email us : company@mail.site\nCall us     : +628 123 456 789', 40, footerY + 15);
  doc.text('Account    : 1234 567 890\nA/C Name : Bodat Supeno\nBank Detail: Bank Pribadi', 250, footerY + 15);
  doc.text('Lorem ipsum dolor sit amet, consectetuer\nadipiscing elit, sed diam nonummy nibh euismod\ntincidunt.', 400, footerY + 15);

  const safeName = customerName.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase();
  const safeCompany = companyName.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase();
  const fileName = `${safeName}_${safeCompany}_INVOICE.pdf`;

  // Output to file system for Node.js
  const pdfData = doc.output();
  fs.writeFileSync(fileName, pdfData, 'binary');
  
  console.log(`✅ PDF Generated Successfully: ${fileName}`);
}

main()
  .catch((e) => console.error(e))
  .finally(async () => await prisma.$disconnect());
