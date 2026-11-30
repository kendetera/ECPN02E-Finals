import { Router } from 'express';
import { requireAuth, requirePage } from '../auth.js';
import { buildSale, toReportRows } from '../store/sales.js';
import { paginate } from '../paginate.js';
import { round2 } from '../../shared/payroll.js';

export default function salesRoutes(store) {
  const router = Router();
  router.use(requireAuth);

  // SAVE: one Sale ID, one row per cart item. Prices and totals come from the catalogue.
  router.post('/', requirePage('pos'), async (req, res) => {
    const built = buildSale(req.body, req.user.username);
    if (built.error) return res.status(400).json({ error: built.error });
    const sale = await store.sales.create(built.sale, built.items);
    res.json({ ok: true, sale });
  });

  // UPDATE: re-save a sale (e.g. after correcting Cash Given or the cart).
  router.put('/:saleNo', requirePage('pos'), async (req, res) => {
    const saleNo = Number(req.params.saleNo);
    const existing = Number.isInteger(saleNo) ? await store.sales.findByNo(saleNo) : null;
    if (!existing) return res.status(404).json({ error: `No sale with Sale ID ${req.params.saleNo}` });
    const built = buildSale(req.body, req.user.username);
    if (built.error) return res.status(400).json({ error: built.error });
    const sale = await store.sales.replace(saleNo, built.sale, built.items);
    res.json({ ok: true, sale });
  });

  // POS Sales Report: one row per item; search by Sale ID or product name.
  router.get('/', requirePage('sales-report'), async (req, res) => {
    const rows = toReportRows(await store.sales.all(), req.query.q);
    // Footer totals cover every matching row, not just the page shown.
    const summary = {
      sales: new Set(rows.map((r) => r.sale_no)).size,
      total_sold: round2(rows.reduce((s, r) => s + Number(r.discounted_amount), 0)),
    };
    res.json(paginate(rows, req.query, summary));
  });

  return router;
}
