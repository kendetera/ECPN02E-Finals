import { useMemo, useRef, useState } from 'react';
import { Minus, Plus, Search, ShoppingCart, X } from 'lucide-react';
import { api, peso } from '../api.js';
import Modal from '../components/Modal.jsx';
import PageHead from '../components/PageHead.jsx';
import { CATEGORIES, PRODUCTS, findProduct } from '../../../shared/catalog.js';
import { DISCOUNTS, priceOrder, changeFor, evaluate } from '../../../shared/pos.js';

const money = (n) => (n === null || n === undefined || n === '' ? '' : Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const MAX_QTY = 9999; // same limit as the server (server/store/sales.js)
const KEYS = ['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', 'C', '+'];

// POS (project brief "Store" pages): the five prelim stores as tabs, an order cart,
// one discount per order, ENTER for totals, then Calculate Change and Save.
export default function Pos() {
  const [category, setCategory] = useState(CATEGORIES[0].key);
  const [picked, setPicked] = useState('');      // dropdown value
  const [product, setProduct] = useState(null);   // item shown in Order Details
  const [qty, setQty] = useState('');
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState('none');
  const [priced, setPriced] = useState(null);     // set by ENTER, cleared when the cart or discount changes
  const [cash, setCash] = useState('');
  const [change, setChange] = useState(null);     // set by CALCULATE CHANGE
  const [saleNo, setSaleNo] = useState(null);     // Sale ID after SAVE, for UPDATE
  const [target, setTarget] = useState('qty');    // which field the keypad types into
  const [popup, setPopup] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const qtyRef = useRef(null);

  const shown = CATEGORIES.find((c) => c.key === category);
  const lastLine = priced?.lines.at(-1);

  const invalidate = () => { setPriced(null); setChange(null); };

  const choose = (p) => {
    setProduct(p);
    setCategory(p.category ?? category);
    setQty('1');
    setError('');
    qtyRef.current?.focus();
  };

  const searchProduct = () => {
    const p = PRODUCTS.find((x) => x.id === picked);
    if (!p) return setError('Select a product first.');
    choose(p);
    document.getElementById(`tile-${p.id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const addToCart = () => {
    if (!product) return setError('Pick a product from the photos or the dropdown.');
    const q = evaluate(qty);
    if (!Number.isInteger(q) || q < 1) return setError('Quantity must be a whole number of at least 1.');
    const inCart = cart.find((l) => l.product_id === product.id)?.quantity ?? 0;
    if (q + inCart > MAX_QTY) return setError(`At most ${MAX_QTY.toLocaleString('en-PH')} of one item per sale.`);
    setError('');
    setCart((c) => {
      const existing = c.find((l) => l.product_id === product.id);
      return existing
        ? c.map((l) => (l === existing ? { ...l, quantity: l.quantity + q } : l))
        : [...c, { product_id: product.id, name: product.name, price: product.price, quantity: q }];
    });
    setProduct(null);
    setQty('');
    invalidate();
  };

  const removeLine = (id) => {
    setCart((c) => c.filter((l) => l.product_id !== id));
    invalidate();
  };

  // Change a cart line's quantity in place; going below 1 removes the line.
  const setLineQty = (id, quantity) => {
    if (!Number.isInteger(quantity)) return;
    setCart((c) => (quantity < 1 ? c.filter((l) => l.product_id !== id) : c.map((l) => (l.product_id === id ? { ...l, quantity } : l))));
    invalidate();
  };

  // ENTER: finish keypad arithmetic in the active field, then price the order with its discount.
  const enter = () => {
    if (target === 'cash' && /[-+*/]/.test(cash)) {
      const v = evaluate(cash);
      if (v === null) return setError('Cash Given is not a valid amount.');
      setCash(String(v));
      return;
    }
    if (target === 'qty' && /[-+*/]/.test(qty)) {
      const v = evaluate(qty);
      if (v === null) return setError('Quantity is not a valid number.');
      setQty(String(v));
      return;
    }
    if (!cart.length) return setError('Add at least one item to the cart first.');
    setError('');
    setPriced(priceOrder(cart, discount));
    setChange(null);
  };

  const calculateChange = () => {
    if (!priced) return setError('Press ENTER to compute the totals first.');
    const c = evaluate(cash);
    if (c === null) return setError('Enter the Cash Given.');
    if (c < priced.total_discounted) return setError(`Cash Given is short by ${peso(priced.total_discounted - c)}.`);
    setError('');
    setCash(String(c));
    setChange(changeFor(c, priced.total_discounted));
  };

  const send = async (method) => {
    if (!priced || change === null) return setError('Press ENTER, then CALCULATE CHANGE before saving.');
    setBusy(true);
    setError('');
    try {
      const body = { items: cart.map(({ product_id, quantity }) => ({ product_id, quantity })), discount, cash: Number(cash) };
      const res = await api(method === 'POST' ? '/sales' : `/sales/${saleNo}`, { method, body });
      setSaleNo(res.sale.sale_no);
      setPopup(method === 'POST' ? `Sale saved. Sale ID ${res.sale.sale_no}.` : `Sale ID ${res.sale.sale_no} updated.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const newOrder = () => {
    setProduct(null); setQty(''); setCart([]); setDiscount('none'); setCash('');
    setPicked(''); setSaleNo(null); setError(''); invalidate();
  };

  // Keypad: types into Quantity or Cash Given (whichever was last focused).
  const press = (k) => {
    const set = target === 'cash' ? setCash : setQty;
    set((value) => (k === 'C' ? '' : value + k)); // build on the latest value, even for fast taps
    if (target === 'cash') setChange(null);
  };

  const options = useMemo(() => CATEGORIES.map((c) => (
    <optgroup key={c.key} label={c.label}>
      {c.products.map((p) => <option key={p.id} value={p.id}>{p.name} · {peso(p.price)}</option>)}
    </optgroup>
  )), []);

  return (
    <section>
      <PageHead title="POS">SukiMart store: pick an item, Add to cart, choose a discount, ENTER, then Calculate Change and Save.</PageHead>

      <div className="pos-layout">
      {/* Left: the catalogue, where every sale starts */}
      <div className="pos-catalog">
      <div className="pos-search">
        <button type="button" onClick={searchProduct}><Search size={18} aria-hidden="true" /> Search</button>
        <select value={picked} onChange={(e) => setPicked(e.target.value)} aria-label="Select product">
          <option value="">---------- select product ----------</option>
          {options}
        </select>
      </div>

      <div className="pos-tabs" role="tablist" aria-label="Store">
        {CATEGORIES.map((c) => (
          <button key={c.key} type="button" role="tab" aria-selected={c.key === category}
            className={c.key === category ? 'tab on' : 'tab'} onClick={() => setCategory(c.key)}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="products" role="tabpanel" aria-label={shown.label}>
        {shown.products.map((p) => (
          <button key={p.id} id={`tile-${p.id}`} type="button"
            className={`product${product?.id === p.id ? ' picked' : ''}`}
            onClick={() => choose({ ...p, category: shown.key })}>
            <img src={p.image} alt="" loading="lazy" width="256" height="256" />
            <span className="product-name">{p.name} <strong>{peso(p.price)}</strong></span>
          </button>
        ))}
      </div>
      </div>

      {/* Right: the order ticket, in task order (details and cart, then discount, keypad, payment) */}
      <aside className="pos-order" aria-label="Order">
        <div className="card order-details">
          <h2>Order Details</h2>
          <div className="od-grid">
            <Out label="Name of an Item" value={product?.name ?? ''} />
            <label className="field">
              <span>Quantity</span>
              <input ref={qtyRef} value={qty} inputMode="numeric" onFocus={() => setTarget('qty')} onClick={() => setTarget('qty')}
                onChange={(e) => setQty(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addToCart()} />
            </label>
            <Out label="Price" value={product ? money(product.price) : ''} />
            <button type="button" className="add-cart" onClick={addToCart} disabled={!product}>
              <ShoppingCart size={18} aria-hidden="true" /> Add to cart
            </button>
            <Out label="Discount Amount" value={money(lastLine?.discount_amount)} />
            <Out label="Discounted Amount" value={money(lastLine?.discounted_amount)} />
            <Out label="Total Quantity" value={priced?.total_quantity ?? ''} />
            <Out label="Total Discount Given" value={money(priced?.total_discount)} />
            <Out label="Total Discounted Amount" value={money(priced?.total_discounted)} strong />
            <label className="field">
              <span>Cash Given</span>
              <input value={cash} inputMode="decimal" onFocus={() => setTarget('cash')} onClick={() => setTarget('cash')}
                onChange={(e) => { setCash(e.target.value); setChange(null); }} />
            </label>
            <Out label="Change" value={money(change)} strong />
          </div>

          <h3>Cart</h3>
          {cart.length === 0 ? (
            <p className="muted cart-empty">No items yet.</p>
          ) : (
            <div className="cart-scroll">
            <table className="compact cart-table">
              <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Amount</th><th><span className="sr-only">Remove</span></th></tr></thead>
              <tbody>
                {cart.map((l) => {
                  const p = priced?.lines.find((x) => x.product_id === l.product_id);
                  return (
                    <tr key={l.product_id}>
                      <td className="cart-item">
                        {l.name}
                        <span className="cart-each">{money(l.price)} each</span>
                      </td>
                      <td className="num">
                        <div className="qty-step">
                          <button type="button" className="step" onClick={() => setLineQty(l.product_id, l.quantity - 1)}
                            aria-label={l.quantity === 1 ? `Remove ${l.name}` : `One less ${l.name}`}><Minus size={16} aria-hidden="true" /></button>
                          <input type="number" min="1" step="1" inputMode="numeric" value={l.quantity} aria-label={`Quantity of ${l.name}`}
                            onChange={(e) => e.target.value !== '' && setLineQty(l.product_id, Number(e.target.value))} />
                          <button type="button" className="step" onClick={() => setLineQty(l.product_id, l.quantity + 1)}
                            aria-label={`One more ${l.name}`}><Plus size={16} aria-hidden="true" /></button>
                        </div>
                      </td>
                      <td className="num">{money(p ? p.discounted_amount : l.price * l.quantity)}</td>
                      <td><button type="button" className="icon-btn remove" onClick={() => removeLine(l.product_id)} aria-label={`Remove ${l.name}`}><X size={18} aria-hidden="true" /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          )}
        </div>

        <div className="card order-actions">
          <h2>Order Discount Options</h2>
          <div className="discounts" role="radiogroup" aria-label="Order Discount Options">
            {DISCOUNTS.map((d) => (
              <label key={d.key} className="radio">
                <input type="radio" name="discount" value={d.key} checked={discount === d.key}
                  onChange={() => { setDiscount(d.key); invalidate(); }} />
                {d.label}
              </label>
            ))}
          </div>
          <div className="pos-buttons">
            <button type="button" onClick={calculateChange}>Calculate Change</button>
            <button type="button" className="secondary" onClick={newOrder}>New</button>
            <button type="button" onClick={() => send('POST')} disabled={busy || saleNo !== null || change === null}
              title={change === null ? 'Press ENTER, then Calculate Change, to enable Save' : undefined}>Save</button>
            <button type="button" onClick={() => send('PUT')} disabled={busy || saleNo === null}>Update</button>
          </div>
          <div className="keypad" aria-label={`Keypad, typing into ${target === 'cash' ? 'Cash Given' : 'Quantity'}`}>
            <button type="button" className="enter" onMouseDown={(e) => e.preventDefault()} onClick={enter}>ENTER</button>
            {KEYS.map((k) => (
              <button key={k} type="button" className="key" onMouseDown={(e) => e.preventDefault()} onClick={() => press(k)}>
                {k === '*' ? '×' : k === '/' ? '÷' : k}
              </button>
            ))}
          </div>
          <p className="muted keypad-note">Keypad types into <strong>{target === 'cash' ? 'Cash Given' : 'Quantity'}</strong>.</p>
          {saleNo !== null && <p className="note">Saved as Sale ID {saleNo}. Change the order and press Update, or New for the next customer.</p>}
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      </aside>
      </div>
      <Modal message={popup} onClose={() => setPopup('')} />
    </section>
  );
}

const Out = ({ label, value, strong }) => (
  <label className={`field${strong ? ' strong' : ''}`}>
    <span>{label}</span>
    <input value={value} readOnly tabIndex={-1} />
  </label>
);
