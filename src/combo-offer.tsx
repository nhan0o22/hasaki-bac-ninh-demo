import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { money, type Sku } from '../shared/catalog';
import { suggestCombo } from '../shared/combos';
import { ProductPhoto } from './product-photo';
import { useShop } from './session';
import { getState } from './data';

export function ComboOffer({ anchor }: { anchor: Sku }) {
  const { view } = useShop();
  const offer = suggestCombo(view.combos, view.products, view.skus, view.comboRankIds, anchor, view.cart);
  return offer ? <ComboSelection key={`${anchor.id}:${offer.combo.id}`} offer={offer} anchor={anchor} /> : null;
}

function ComboSelection({ offer, anchor }: { offer: NonNullable<ReturnType<typeof suggestCombo>>; anchor: Sku }) {
  const { busy, dispatch, replace } = useShop();
  const [excluded, setExcluded] = useState<number[]>([]);
  const { combo, items } = offer;
  const selected = items.filter((_, index) => !excluded.includes(index));
  const subtotal = selected.reduce((sum, item) => sum + item.sku.price, 0);
  const discount = selected.length === items.length ? Math.round(subtotal * combo.percent / 100) : 0;
  async function addSelected() {
    const result = await dispatch({
      type: 'cartCombo', id: combo.id, skuIds: selected.map((item) => item.sku.id),
    }, `Đã thêm ${selected.length} món vào giỏ hàng.`);
    if (!result) await replace(getState);
  }
  return (
    <section className="plain section-space combo-offer" aria-label="Gợi ý mua theo chu trình">
      <div className="combo-heading">
        <Layers size={22} aria-hidden="true" />
        <div><h2>{combo.name}</h2><p>Gợi ý mua theo chu trình</p></div>
        <span className="combo-badge">Giảm {combo.percent}% khi đủ bộ</span>
      </div>
      <div className="combo-layout">
        <div className="combo-items">
          {items.map(({ product, sku, step }, index) => (
            <article className="combo-item" key={sku.id}>
              <div className="combo-step"><span>{step}</span>
                {sku.id !== anchor.id && <input type="checkbox" aria-label={`Chọn ${step.toLowerCase()}`}
                  checked={!excluded.includes(index)} disabled={busy} onChange={(event) => {
                    setExcluded(event.currentTarget.checked ? excluded.filter((entry) => entry !== index) : [...excluded, index]);
                  }} />}
              </div>
              <Link to={`/san-pham/${product.id}`}>
                <ProductPhoto product={product} alt="" width="120" height="120" />
                <strong>{product.name}</strong>
              </Link>
              <small>{sku.name}</small>
              <b>{money(sku.price)}</b>
            </article>
          ))}
        </div>
        <div className="combo-summary">
          <span>{selected.length} món đã chọn</span>
          <div className="combo-total">
            <strong>{money(subtotal - discount)}</strong>
            {discount > 0 && <del>{money(subtotal)}</del>}
          </div>
          {discount > 0 && <small>Tiết kiệm {money(discount)}</small>}
          <button className="button orange" disabled={busy} onClick={() => void addSelected()}>
            Thêm {selected.length} món vào giỏ
          </button>
          <Link to="/gio-hang">Xem giỏ hàng</Link>
        </div>
      </div>
    </section>
  );
}
