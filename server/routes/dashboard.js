import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { canAccess } from '../roles.js';
import { round2 } from '../../shared/payroll.js';

// The store runs on Philippine time (UTC+8, no daylight saving).
const PH_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const phDayKey = (date) => new Date(new Date(date).getTime() + PH_OFFSET_MS).toISOString().slice(0, 10);

// GET /api/dashboard (Home): today's sales, the last 7 days, the latest sales,
// plus staff and payroll figures for roles that can see them.
export default function dashboardRoutes(store, { now = () => Date.now() } = {}) {
  const router = Router();
  router.use(requireAuth);

  router.get('/', async (req, res) => {
    const todayKey = phDayKey(now());
    const startOfToday = Date.parse(`${todayKey}T00:00:00Z`) - PH_OFFSET_MS; // midnight in Manila, as UTC
    const sales = await store.sales.since(new Date(startOfToday - 6 * DAY_MS).toISOString());

    const week = Array.from({ length: 7 }, (_, i) => ({ date: phDayKey(startOfToday - (6 - i) * DAY_MS), total: 0, count: 0 }));
    const byKey = Object.fromEntries(week.map((d) => [d.date, d]));
    for (const s of sales) {
      const d = byKey[phDayKey(s.created_at)];
      if (d) {
        d.total += Number(s.total_discounted);
        d.count += 1;
      }
    }
    week.forEach((d) => (d.total = round2(d.total)));
    const today = week[6];

    const result = {
      today: { date: todayKey, sales: today.total, receipts: today.count },
      week,
      weekTotal: round2(week.reduce((s, d) => s + d.total, 0)),
      vsYesterday: week[5].count > 0 ? round2(today.total - week[5].total) : null,
      latest: [...sales]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 6)
        .map((s) => ({ sale_no: s.sale_no, total: s.total_discounted, cashier: s.cashier, created_at: s.created_at })),
    };

    if (canAccess(req.user.role, 'employee-report')) {
      result.employees = (await store.employees.search('')).length;
    }
    if (canAccess(req.user.role, 'payroll-report')) {
      const monthStart = `${todayKey.slice(0, 7)}-01`;
      const pay = (await store.payroll.search('')).filter((p) => p.paydate >= monthStart);
      result.payrollThisMonth = round2(pay.reduce((s, p) => s + Number(p.net_income), 0));
    }

    res.json(result);
  });

  return router;
}
