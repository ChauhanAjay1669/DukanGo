import { Router } from 'express';
import { USER_ROLES } from '@dukaango/shared-constants';
import { Invoice } from '../../models/Invoice.js';
import { Shop } from '../../models/Shop.js';
import { authenticate } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();
router.use(authenticate);

async function loadAuthorizedInvoice(invoiceId, user) {
  const invoice = await Invoice.findById(invoiceId);
  if (!invoice) {
    throw new AppError('Invoice not found', 404, 'INVOICE_NOT_FOUND');
  }

  const shop = await Shop.findById(invoice.shopId).select('ownerId');
  const isCustomer = invoice.customerId.equals(user._id);
  const isVendor = shop && shop.ownerId.equals(user._id);
  const isAdmin = user.role === USER_ROLES.ADMIN;

  if (!isCustomer && !isVendor && !isAdmin) {
    throw new AppError('You do not have access to this invoice', 403, 'FORBIDDEN');
  }
  return invoice;
}

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const invoice = await loadAuthorizedInvoice(req.params.id, req.user);
    res.status(200).json({ success: true, data: { invoice } });
  })
);

router.get(
  '/:id/download',
  asyncHandler(async (req, res) => {
    const invoice = await loadAuthorizedInvoice(req.params.id, req.user);
    const rows = invoice.items
      .map(
        (i) =>
          `<tr><td>${i.productName} (${i.packageSize} ${i.unit})</td><td>${i.quantity}</td><td>₹${(
            i.unitPricePaise / 100
          ).toFixed(2)}</td><td>₹${(i.lineTotalPaise / 100).toFixed(2)}</td></tr>`
      )
      .join('');

    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Invoice ${invoice.invoiceNumber}</title></head>
<body style="font-family:sans-serif;max-width:720px;margin:24px auto;color:#182230">
  <h2>DukaanGo — ${invoice.sellerSnapshot.isGstRegistered ? 'Tax Invoice' : 'Bill of Supply'}</h2>
  <p><strong>Invoice #:</strong> ${invoice.invoiceNumber}<br/>
  <strong>Seller:</strong> ${invoice.sellerSnapshot.shopName} (${invoice.sellerSnapshot.address})<br/>
  ${invoice.sellerSnapshot.isGstRegistered ? `<strong>GSTIN:</strong> ${invoice.sellerSnapshot.gstNumber}<br/>` : ''}
  <strong>Customer:</strong> ${invoice.customerSnapshot.name} (${invoice.customerSnapshot.deliveryAddress})</p>
  <table border="1" cellpadding="8" cellspacing="0" width="100%">
    <thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p style="text-align:right">
    Subtotal: ₹${(invoice.subtotalPaise / 100).toFixed(2)}<br/>
    Delivery: ₹${(invoice.deliveryFeePaise / 100).toFixed(2)}<br/>
    <strong>Grand Total: ₹${(invoice.totalPaise / 100).toFixed(2)}</strong>
  </p>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoiceNumber}.html"`);
    res.status(200).send(html);
  })
);

export default router;
