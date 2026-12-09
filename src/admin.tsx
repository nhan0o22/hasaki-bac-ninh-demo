import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { categories, money, normalizeSearch, type Product, type Sku } from '../shared/catalog';
import { returnLabels, returnTransitions, statusLabels, transitions, type Coupon } from '../shared/commerce';
import { ConcernPicker } from './pages';
import { useShop } from './session';
import { Empty, Page } from './shop';

const sections = [
  ['products', 'Sản phẩm và kho'],
  ['orders', 'Đơn hàng'],
  ['coupons', 'Ưu đãi'],
  ['returns', 'Đổi trả'],
  ['tickets', 'Hỗ trợ'],
] as const;
type Section = (typeof sections)[number][0];
const blankProduct: Product = {
  id: '',
  name: '',
  brand: '',
  size: '',
  category: 'face',
  description: '',
  concerns: [],
  price: 0,
  stock: 0,
  active: true,
};
const blankSku: Sku = { id: '', productId: '', name: '', price: 0, stock: 0, active: true };
const blankCoupon: Coupon = { code: '', percent: 10, minimum: 250000, active: true, expiresAt: null };

export function Admin() {
  const { view, busy, dispatch } = useShop();
  const [tab, setTab] = useState<Section>('products');
  const [search, setSearch] = useState('');
  const [edit, setEdit] = useState<{ product: Product; skus: Sku[]; create: boolean }>();
  const [discount, setDiscount] = useState<{ coupon: Coupon; create: boolean }>();
  if (!view.admin)
    return (
      <Page title="Quản trị cửa hàng">
        <Empty>
          <p>Chọn vai trò quản trị demo hoặc đăng nhập tài khoản quản trị trên máy.</p>
          <Link className="button" to="/tai-khoan">
            Mở tài khoản
          </Link>
        </Empty>
      </Page>
    );
  const { products, skus, coupons } = view.admin;
  function showProduct(item: Product) {
    setEdit({
      product: { ...item },
      skus: skus.filter((entry) => entry.productId === item.id).map((entry) => ({ ...entry })),
      create: false,
    });
  }
  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!edit) return;
    const result = await dispatch(
      {
        ...edit,
        type: 'saveProduct',
        skus: edit.skus.map((entry) => ({ ...entry, productId: edit.product.id })),
      },
      'Đã lưu sản phẩm và tồn kho.',
    );
    if (result) setEdit(undefined);
  }
  async function submitCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (discount && (await dispatch({ ...discount, type: 'saveCoupon' }, 'Đã lưu mã ưu đãi.')))
      setDiscount(undefined);
  }
  const findOrder = (id: string) => view.orders.find((order) => order.id === id);
  return (
    <Page
      title="Quản trị cửa hàng Bắc Ninh"
      intro="Quản lý SKU, tồn kho, đơn hàng và yêu cầu của cửa hàng mô phỏng."
    >
      <nav className="plain tabbar" aria-label="Chức năng quản trị">
        {sections.map(([key, label]) => (
          <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </nav>
      {tab === 'products' && (
        <section className="plain section-space">
          <div className="section-head">
            <h2>Sản phẩm và kho</h2>
            <button
              className="button small"
              onClick={() => setEdit({ product: { ...blankProduct }, skus: [{ ...blankSku }], create: true })}
            >
              Thêm sản phẩm
            </button>
          </div>
          {edit && (
            <ProductForm
              edit={edit}
              onChange={setEdit}
              onSubmit={submitProduct}
              onClose={() => setEdit(undefined)}
              busy={busy}
            />
          )}
          <label className="admin-search">
            Tìm trong kho
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tên hoặc mã sản phẩm"
            />
          </label>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Thương hiệu</th>
                  <th>Biến thể và tồn kho</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {products
                  .filter((p) => normalizeSearch(`${p.id} ${p.name}`).includes(normalizeSearch(search)))
                  .map((p) => (
                    <tr key={p.id}>
                      <th scope="row">
                        {p.name}
                        <small>{p.id}</small>
                      </th>
                      <td>{p.brand}</td>
                      <td>
                        {skus
                          .filter((s) => s.productId === p.id)
                          .map((s) => (
                            <small className="sku-row" key={s.id}>
                              {s.name} · {s.stock} · {money(s.price)}
                              {s.active ? '' : ' · Đã ẩn'}
                            </small>
                          ))}
                      </td>
                      <td>{p.active ? 'Đang bán' : 'Đã ẩn'}</td>
                      <td>
                        <button
                          className="text"
                          aria-label={`Sửa ${p.id}`}
                          onClick={() => {
                            showProduct(p);
                            document.getElementById('main')?.scrollIntoView();
                          }}
                        >
                          Sửa
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {tab === 'orders' && (
        <section className="plain section-space">
          <h2>Đơn hàng</h2>
          {view.orders.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Đơn hàng</th>
                    <th>Tổng</th>
                    <th>Trạng thái</th>
                    <th>Chuyển trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {view.orders.map((order) => (
                    <tr key={order.id}>
                      <th scope="row">
                        <Link to={`/don-hang/${order.id}`}>{order.id}</Link>
                        <small>{order.recipient}</small>
                      </th>
                      <td>{money(order.total)}</td>
                      <td>{statusLabels[order.status]}</td>
                      <td>
                        <div className="row">
                          {transitions[order.status].map((status) => (
                            <button
                              key={status}
                              className="button outline small"
                              disabled={busy}
                              onClick={() => {
                                if (status !== 'cancelled' || confirm(`Hủy đơn ${order.id}?`))
                                  void dispatch(
                                    { type: 'status', id: order.id, status },
                                    'Đã cập nhật đơn hàng.',
                                  );
                              }}
                            >
                              {statusLabels[status]}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Chưa có đơn hàng.</p>
          )}
        </section>
      )}
      {tab === 'coupons' && (
        <section className="plain section-space">
          <div className="section-head">
            <h2>Mã ưu đãi</h2>
            <button
              className="button small"
              onClick={() => setDiscount({ coupon: { ...blankCoupon }, create: true })}
            >
              Thêm mã
            </button>
          </div>
          {discount && (
            <form className="admin-form fields" onSubmit={submitCoupon}>
              <div className="form-grid">
                <label>
                  Mã ưu đãi
                  <input
                    required
                    disabled={!discount.create}
                    value={discount.coupon.code}
                    minLength={2}
                    maxLength={24}
                    onChange={(event) =>
                      setDiscount({
                        ...discount,
                        coupon: { ...discount.coupon, code: event.target.value.toUpperCase() },
                      })
                    }
                  />
                </label>
                <label>
                  Phần trăm giảm
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={discount.coupon.percent}
                    onChange={(event) =>
                      setDiscount({
                        ...discount,
                        coupon: { ...discount.coupon, percent: Number(event.target.value) },
                      })
                    }
                  />
                </label>
                <label>
                  Đơn tối thiểu
                  <input
                    type="number"
                    min={0}
                    max={100000000}
                    required
                    value={discount.coupon.minimum}
                    onChange={(event) =>
                      setDiscount({
                        ...discount,
                        coupon: { ...discount.coupon, minimum: Number(event.target.value) },
                      })
                    }
                  />
                </label>
                <label>
                  Ngày hết hạn (UTC)
                  <input
                    type="date"
                    value={
                      discount.coupon.expiresAt
                        ? new Date(discount.coupon.expiresAt).toISOString().slice(0, 10)
                        : ''
                    }
                    onChange={(event) =>
                      setDiscount({
                        ...discount,
                        coupon: {
                          ...discount.coupon,
                          expiresAt: event.target.value ? Date.parse(event.target.value) : null,
                        },
                      })
                    }
                  />
                </label>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={discount.coupon.active}
                  onChange={(event) =>
                    setDiscount({ ...discount, coupon: { ...discount.coupon, active: event.target.checked } })
                  }
                />
                Đang sử dụng
              </label>
              <div className="row">
                <button className="button" disabled={busy}>
                  Lưu mã ưu đãi
                </button>
                <button className="text" type="button" onClick={() => setDiscount(undefined)}>
                  Đóng
                </button>
              </div>
            </form>
          )}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Giảm</th>
                  <th>Tối thiểu</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => (
                  <tr key={coupon.code}>
                    <th scope="row">{coupon.code}</th>
                    <td>{coupon.percent}%</td>
                    <td>{money(coupon.minimum)}</td>
                    <td>
                      {!coupon.active
                        ? 'Đã tắt'
                        : coupon.expiresAt !== null && coupon.expiresAt <= Date.now()
                          ? 'Đã hết hạn'
                          : 'Đang dùng'}
                    </td>
                    <td>
                      <button
                        className="text"
                        onClick={() => setDiscount({ coupon: { ...coupon }, create: false })}
                      >
                        Sửa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {tab === 'returns' && (
        <section className="plain section-space">
          <h2>Yêu cầu đổi trả</h2>
          {view.returns.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Yêu cầu</th>
                    <th>Sản phẩm</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {view.returns.map((entry) => (
                    <tr key={entry.id}>
                      <th scope="row">
                        {entry.id}
                        <small>{entry.orderId}</small>
                      </th>
                      <td>
                        {findOrder(entry.orderId)?.items.find((item) => item.skuId === entry.skuId)?.name} ×{' '}
                        {entry.quantity}
                        <small>{entry.reason}</small>
                      </td>
                      <td>{returnLabels[entry.status]}</td>
                      <td>
                        <div className="row">
                          {returnTransitions[entry.status].map((status) => (
                            <button
                              className="button outline small"
                              key={status}
                              disabled={busy}
                              onClick={() =>
                                dispatch(
                                  { type: 'returnStatus', id: entry.id, status },
                                  'Đã cập nhật đổi trả.',
                                )
                              }
                            >
                              {returnLabels[status]}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Chưa có yêu cầu đổi trả.</p>
          )}
        </section>
      )}
      {tab === 'tickets' && (
        <section className="plain section-space">
          <h2>Phiếu hỗ trợ</h2>
          {view.tickets.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Phiếu</th>
                    <th>Đơn</th>
                    <th>Chủ đề</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {view.tickets.map((entry) => (
                    <tr key={entry.id}>
                      <th scope="row">{entry.id}</th>
                      <td>{entry.orderId}</td>
                      <td>{entry.topic}</td>
                      <td>
                        {entry.status === 'open' ? (
                          <button
                            className="button outline small"
                            disabled={busy}
                            onClick={() =>
                              dispatch({ type: 'ticketClose', id: entry.id }, 'Đã xử lý phiếu hỗ trợ.')
                            }
                          >
                            Đánh dấu đã xử lý
                          </button>
                        ) : (
                          'Đã xử lý'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Chưa có phiếu hỗ trợ.</p>
          )}
        </section>
      )}
    </Page>
  );
}

interface Editing {
  product: Product;
  skus: Sku[];
  create: boolean;
}
function ProductForm({
  edit,
  onChange,
  onSubmit,
  onClose,
  busy,
}: {
  edit: Editing;
  onChange: (edit: Editing) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  busy: boolean;
}) {
  const { product, skus, create } = edit;
  const set = (fields: Partial<Product>) => onChange({ ...edit, product: { ...product, ...fields } });
  const setSku = (index: number, fields: Partial<Sku>) =>
    onChange({ ...edit, skus: skus.map((sku, i) => (i === index ? { ...sku, ...fields } : sku)) });
  return (
    <form className="admin-form fields" onSubmit={onSubmit}>
      <h3>{create ? 'Thêm sản phẩm' : `Chỉnh sửa ${product.id}`}</h3>
      <div className="form-grid">
        <label>
          Mã sản phẩm
          <input
            value={product.id}
            disabled={!create}
            onChange={(event) => set({ id: event.target.value })}
            required
            minLength={2}
            maxLength={70}
          />
        </label>
        <label>
          Tên sản phẩm
          <input
            value={product.name}
            onChange={(event) => set({ name: event.target.value })}
            required
            minLength={2}
            maxLength={120}
          />
        </label>
        <label>
          Thương hiệu
          <input
            value={product.brand}
            onChange={(event) => set({ brand: event.target.value })}
            required
            minLength={2}
            maxLength={70}
          />
        </label>
        <label>
          Quy cách
          <input
            value={product.size}
            onChange={(event) => set({ size: event.target.value })}
            required
            maxLength={50}
          />
        </label>
        <label>
          Danh mục
          <select
            value={product.category}
            onChange={(event) => set({ category: event.target.value as Product['category'] })}
          >
            {categories.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Giá trước ưu đãi
          <input
            type="number"
            min={1}
            max={100000000}
            value={product.formerPrice ?? ''}
            onChange={(event) =>
              set({ formerPrice: event.target.value ? Number(event.target.value) : undefined })
            }
          />
        </label>
      </div>
      <label>
        Mô tả
        <textarea
          value={product.description}
          onChange={(event) => set({ description: event.target.value })}
          required
          minLength={3}
          maxLength={1000}
        />
      </label>
      <ConcernPicker values={product.concerns} onChange={(values) => set({ concerns: values })} />
      <label className="check">
        <input
          type="checkbox"
          checked={product.active}
          onChange={(event) => set({ active: event.target.checked })}
        />
        Hiển thị sản phẩm
      </label>
      <div className="section-head">
        <h3>Biến thể và tồn kho</h3>
        <button
          className="button outline small"
          type="button"
          disabled={skus.length >= 12}
          onClick={() => onChange({ ...edit, skus: [...skus, { ...blankSku }] })}
        >
          Thêm biến thể
        </button>
      </div>
      {skus.map((sku, index) => (
        <fieldset key={index}>
          <legend>Biến thể {index + 1}</legend>
          <div className="form-grid">
            <label>
              Mã SKU
              <input
                value={sku.id}
                disabled={sku.productId !== ''}
                onChange={(event) => setSku(index, { id: event.target.value })}
                required
                minLength={2}
                maxLength={70}
              />
            </label>
            <label>
              Tên biến thể
              <input
                value={sku.name}
                onChange={(event) => setSku(index, { name: event.target.value })}
                required
                maxLength={60}
              />
            </label>
            <label>
              Giá bán
              <input
                type="number"
                min={1}
                max={100000000}
                value={sku.price || ''}
                onChange={(event) => setSku(index, { price: Number(event.target.value) })}
                required
              />
            </label>
            <label>
              Tồn kho
              <input
                type="number"
                min={0}
                max={100000}
                value={sku.stock}
                onChange={(event) => setSku(index, { stock: Number(event.target.value) })}
                required
              />
            </label>
          </div>
          <div className="row spaced">
            <label className="check">
              <input
                type="checkbox"
                checked={sku.active}
                onChange={(event) => setSku(index, { active: event.target.checked })}
              />
              Đang bán
            </label>
            {!sku.productId && skus.length > 1 && (
              <button
                className="text"
                type="button"
                onClick={() => onChange({ ...edit, skus: skus.filter((_, i) => i !== index) })}
              >
                Bỏ dòng biến thể này
              </button>
            )}
          </div>
        </fieldset>
      ))}
      <div className="row">
        <button className="button" disabled={busy}>
          Lưu sản phẩm và tồn kho
        </button>
        <button className="text" type="button" onClick={onClose}>
          Đóng
        </button>
      </div>
    </form>
  );
}
