import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search } from 'lucide-react';
import { api, qs } from '../api.js';
import PageHead from './PageHead.jsx';

const PAGE_SIZES = [25, 50, 100];
const EMPTY = { rows: [], total: 0, page: 1, pages: 1, page_size: 25 };

// Generic report: search box (+ optional date range), a table of saved records, and a pager.
// The server sends one page at a time; `footer(result)` reads totals for the whole search from result.summary.
// columns: [{ label, render: (row) => value, num?: true, code?: true }]
export default function ReportPage({ title, description, endpoint, columns, placeholder, searchLabel, dateRange, footer }) {
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [applied, setApplied] = useState({ q: '', from: '', to: '' }); // the search the table is showing
  const [pageSize, setPageSize] = useState(25);
  const [result, setResult] = useState(EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async (filters, page, size = pageSize) => {
    setLoading(true);
    setError('');
    try {
      setResult(await api(endpoint + qs({ ...filters, page: String(page), page_size: String(size) })));
      setApplied(filters);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // A new search always starts from page 1.
  const search = (e) => {
    e?.preventDefault();
    load({ q, from, to }, 1);
  };

  useEffect(() => { load(applied, 1); }, []); // show all saved records on open

  const { rows, total, page, pages } = result;
  const first = total ? (page - 1) * result.page_size + 1 : 0;
  const last = Math.min(total, page * result.page_size);
  const go = (p) => load(applied, p);
  const filtered = applied.q || applied.from || applied.to;

  return (
    <section>
      <PageHead title={title}>{description ?? 'Search records saved in the database.'}</PageHead>
      <form className="search" onSubmit={search} role="search">
        {searchLabel && <label htmlFor="report-q" className="search-label">{searchLabel}:</label>}
        <input id="report-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80}
          placeholder={placeholder ?? 'Search…'} aria-label={searchLabel ?? placeholder ?? 'Search'} />
        {dateRange && (
          <>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From" />
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To" />
          </>
        )}
        <button type="submit" disabled={loading}><Search size={18} aria-hidden="true" />{loading ? 'Searching…' : 'Search'}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="report-tile patterned">
      <div className="table-wrap" aria-busy={loading}>
        <table>
          <thead>
            <tr>{columns.map((c) => <th key={c.label} className={c.num ? 'num' : undefined}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={columns.length} className="empty">
                {loading ? 'Loading…' : filtered ? 'No saved records match this search.' : 'No records saved yet.'}
              </td></tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  {columns.map((c) => (
                    <td key={c.label} className={c.num ? 'num' : c.code ? 'code' : undefined}>{c.render(r)}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      </div>

      {total > 0 && (
        <nav className="pager" aria-label={`${title} pages`}>
          <p className="pager-count" aria-live="polite">
            Showing <strong>{first}–{last}</strong> of <strong>{total.toLocaleString('en-PH')}</strong>
          </p>
          <div className="pager-controls">
            <label className="pager-size">
              <span>Rows</span>
              <select value={pageSize} onChange={(e) => { const s = Number(e.target.value); setPageSize(s); load(applied, 1, s); }}>
                {PAGE_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <button type="button" className="secondary icon-only" onClick={() => go(1)} disabled={loading || page <= 1} aria-label="First page"><ChevronsLeft size={18} aria-hidden="true" /></button>
            <button type="button" className="secondary icon-only" onClick={() => go(page - 1)} disabled={loading || page <= 1} aria-label="Previous page"><ChevronLeft size={18} aria-hidden="true" /></button>
            <span className="pager-page">Page {page} of {pages}</span>
            <button type="button" className="secondary icon-only" onClick={() => go(page + 1)} disabled={loading || page >= pages} aria-label="Next page"><ChevronRight size={18} aria-hidden="true" /></button>
            <button type="button" className="secondary icon-only" onClick={() => go(pages)} disabled={loading || page >= pages} aria-label="Last page"><ChevronsRight size={18} aria-hidden="true" /></button>
          </div>
        </nav>
      )}
      {footer && total > 0 && <div className="report-footer">{footer(result)}</div>}
    </section>
  );
}
