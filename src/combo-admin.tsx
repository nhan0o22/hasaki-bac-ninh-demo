import { useState, type FormEvent } from 'react';
import { Layers } from 'lucide-react';
import { normalizeSearch, type Product } from '../shared/catalog';
import { comboSteps, type Combo } from '../shared/combos';
import { AdminDialog, type AdminData } from './admin-tools';
import { useShop } from './session';

export function ComboAdmin({ admin }: { admin: AdminData }) {
  const { view, busy, dispatch } = useShop();
  const [draft, setDraft] = useState<Combo>();
  const [search, setSearch] = useState('');
  const available = new Set(view.skus.filter((sku) => sku.stock > 0).map((sku) => sku.productId));
  const products = new Map(admin.products.map((product) => [product.id, product]));
  const productLabel = (product: Product) => `${product.name} · ${product.size} (${product.id})`;
  const term = normalizeSearch(search);
  const matching = admin.products.filter((product) => normalizeSearch(productLabel(product)).includes(term));
  function updatePool(index: number, ids: string[]) {
    setDraft((current) => current && ({ ...current, pools: current.pools.map((pool, i) => i === index ? ids : pool) }));
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (draft && await dispatch({ type: 'saveCombo', combo: draft }, 'Đã lưu cấu hình combo.')) setDraft(undefined);
  }
  return (
    <section className="plain section-space">
      <div className="section-head"><h2>Combo</h2></div>
      <div className="combo-admin-list">
        {admin.combos.map((combo) => (
          <article className="combo-admin-card" key={combo.id}>
            <div className="section-head"><h3><Layers size={15} aria-hidden="true" /> {combo.name}</h3>
              <button type="button" className="button outline small" aria-label={`Sửa ${combo.name}`} onClick={() => {
                setSearch('');
                setDraft(structuredClone(combo));
              }}>Sửa</button>
            </div>
            <p>{combo.active ? `Đang áp dụng · Giảm ${combo.percent}%` : 'Đã tắt'}</p>
            <ul>{combo.pools.map((pool, index) => (
              <li key={index}>{comboSteps(combo.id)[index]} · {pool.filter((id) => available.has(id)).length} món còn hàng
                {!pool.some((id) => available.has(id)) && <strong className="admin-danger"> · Chưa đủ hàng</strong>}
              </li>
            ))}</ul>
          </article>
        ))}
      </div>
      {draft && <AdminDialog title="Chỉnh sửa combo" close={() => setDraft(undefined)}>
        <form className="admin-form fields" onSubmit={save}>
          <div className="form-grid">
            <label>Tên combo<input required minLength={2} maxLength={80} value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
            <label>Mức giảm (%)<input required type="number" min={1} max={50} value={draft.percent || ''}
              onChange={(event) => setDraft({ ...draft, percent: Number(event.target.value) })} /></label>
          </div>
          <label className="check"><input type="checkbox" checked={draft.active}
            onChange={(event) => setDraft({ ...draft, active: event.target.checked })} /> Bật combo</label>
          <label>Tìm sản phẩm để thêm<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          {draft.pools.map((pool, index) => {
            const step = comboSteps(draft.id)[index];
            return <fieldset className="combo-admin-step fields" key={step}>
              <legend>{step}</legend>
              {pool.map((id) => <div className="combo-admin-product" key={id}>
                <span>{products.has(id) ? productLabel(products.get(id)!) : id}</span>
                <button type="button" className="text" aria-label={`Bỏ ${id}`} onClick={() => updatePool(index, pool.filter((entry) => entry !== id))}>Bỏ</button>
              </div>)}
              <label>Thêm vào bước {step.toLowerCase()}
                <select value="" disabled={pool.length >= 40} onChange={(event) => {
                  if (event.target.value) updatePool(index, [...pool, event.target.value]);
                }}>
                  <option value="">Chọn sản phẩm</option>
                  {matching.filter((product) => !draft.pools.some((items) => items.includes(product.id))).map((product) => (
                    <option value={product.id} key={product.id}>{productLabel(product)}</option>
                  ))}
                </select>
              </label>
              {!pool.some((id) => available.has(id)) && <small className="admin-danger">Bước này chưa có sản phẩm khả dụng.</small>}
            </fieldset>;
          })}
          <div className="row"><button className="button" disabled={busy}>Lưu combo</button></div>
        </form>
      </AdminDialog>}
    </section>
  );
}
