import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, ClipboardList, Headphones, LayoutDashboard, PackageOpen, Users } from 'lucide-react';
import { money, normalizeSearch, type Product, type Sku } from '../shared/catalog';
import { returnLabels, returnTransitions, statusLabels, transitions, type Coupon } from '../shared/commerce';
import {
  AdminDialog,
  CatalogEditor,
  ItemActions,
  ListBar,
  ListPager,
  emptyList,
  pageOf,
  type AdminData,
} from './admin-tools';
import { ConcernPicker } from './pages';
import { useShop } from './session';
import { Empty, Page } from './shop';

const navigation = [
  {
    label: 'Hàng hóa',
    Icon: Boxes,
    links: [
      ['products', 'Sản phẩm và kho'],
      ['groups', 'Danh mục'],
      ['brands', 'Thương hiệu'],
      ['coupons', 'Ưu đãi'],
    ],
  },
  {
    label: 'Bán hàng',
    Icon: ClipboardList,
    links: [
      ['orders', 'Đơn hàng'],
      ['returns', 'Đổi trả'],
      ['tickets', 'Hỗ trợ'],
    ],
  },
  {
    label: 'Khách hàng',
    Icon: Users,
    links: [
      ['customers', 'Tài khoản khách'],
      ['reviews', 'Đánh giá'],
    ],
  },
] as const;
type Section = (typeof navigation)[number]['links'][number][0] | 'overview';
const visibleFilters: [string, string][] = [
  ['active', 'Đang hiển thị'],
  ['hidden', 'Lưu trữ'],
];
const filters: Record<Exclude<Section, 'overview'>, [string, string][]> = {
  products: [...visibleFilters, ['low', 'SKU sắp hết (≤ 5)']],
  groups: visibleFilters,
  brands: visibleFilters,
  coupons: [
    ['active', 'Đang dùng'],
    ['expired', 'Hết hạn'],
    ['hidden', 'Lưu trữ'],
  ],
  orders: Object.entries(statusLabels),
  returns: Object.entries(returnLabels),
  tickets: [
    ['open', 'Chờ xử lý'],
    ['closed', 'Đã xử lý'],
  ],
  customers: [
    ['active', 'Đang mở'],
    ['locked', 'Đã khóa'],
  ],
  reviews: visibleFilters,
};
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
  const [tab, setTab] = useState<Section>('overview');
  const [control, setControl] = useState(emptyList);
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
  const admin = view.admin;
  const { products, skus, coupons } = admin;
  const normalized = normalizeSearch(control.search);
  const matches = (term: string, status: string) =>
    (!control.filter || control.filter === status) && normalizeSearch(term).includes(normalized);
  const storefrontIds = new Set(view.products.map((product) => product.id));
  const low = skus.filter((sku) => storefrontIds.has(sku.productId) && sku.active && sku.stock <= 5);
  const lowIds = new Set(low.map((sku) => sku.productId));
  const productPage = pageOf(
    products.filter((product) =>
      matches(
        `${product.id} ${product.name}`,
        control.filter === 'low' && lowIds.has(product.id) ? 'low' : product.active ? 'active' : 'hidden',
      ),
    ),
    control,
  );
  const orderPage = pageOf(
    view.orders.filter((order) => matches(`${order.id} ${order.recipient}`, order.status)),
    control,
  );
  const couponPage = pageOf(
    coupons.filter((coupon) =>
      matches(
        coupon.code,
        !coupon.active
          ? 'hidden'
          : coupon.expiresAt !== null && coupon.expiresAt <= Date.now()
            ? 'expired'
            : 'active',
      ),
    ),
    control,
  );
  const returnPage = pageOf(
    view.returns.filter((entry) =>
      matches(`${entry.id} ${entry.orderId} ${entry.skuId} ${entry.reason}`, entry.status),
    ),
    control,
  );
  const ticketPage = pageOf(
    view.tickets.filter((ticket) => matches(`${ticket.id} ${ticket.orderId} ${ticket.topic}`, ticket.status)),
    control,
  );
  const customerPage = pageOf(
    admin.customers.filter((customer) =>
      matches(`${customer.login} ${customer.name}`, customer.locked ? 'locked' : 'active'),
    ),
    control,
  );
  const reviewPage = pageOf(
    admin.reviews.filter((review) =>
      matches(
        `${review.author} ${review.productId} ${review.orderId} ${review.text}`,
        review.hidden ? 'hidden' : 'active',
      ),
    ),
    control,
  );
  const namedPage = pageOf(
    [...(tab === 'groups' ? admin.groups : admin.brands)].filter((item) =>
      matches(`${item.id} ${item.name}`, item.active ? 'active' : 'hidden'),
    ),
    control,
  );
  const onPage = (page: number) => setControl({ ...control, page });
  function open(next: Section, filter = '') {
    setTab(next);
    setControl({ ...emptyList, filter });
  }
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
      <div className="admin-shell">
        <nav className="plain admin-nav" aria-label="Chức năng quản trị">
          <button aria-pressed={tab === 'overview'} onClick={() => open('overview')}>
            <LayoutDashboard size={17} /> Tổng quan
          </button>
          {navigation.map(({ label, Icon, links }) => (
            <div key={label}>
              <strong>
                <Icon size={16} /> {label}
              </strong>
              {links.map(([key, name]) => (
                <button key={key} aria-pressed={tab === key} onClick={() => open(key)}>
                  {name}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="admin-workspace">
          {tab === 'overview' ? (
            <section className="plain">
              <h2>Tổng quan</h2>
              <div className="admin-summary">
                <button onClick={() => open('orders', 'pending')}>
                  <ClipboardList size={22} />
                  <strong>{view.orders.filter((order) => order.status === 'pending').length}</strong>
                  <span>Đơn chờ xác nhận</span>
                </button>
                <button onClick={() => open('products', 'low')}>
                  <PackageOpen size={22} />
                  <strong>{low.length}</strong>
                  <span>SKU sắp hết</span>
                </button>
                <button onClick={() => open('returns', 'requested')}>
                  <Boxes size={22} />
                  <strong>{view.returns.filter((entry) => entry.status === 'requested').length}</strong>
                  <span>Đổi trả chờ duyệt</span>
                </button>
                <button onClick={() => open('tickets', 'open')}>
                  <Headphones size={22} />
                  <strong>{view.tickets.filter((entry) => entry.status === 'open').length}</strong>
                  <span>Phiếu chờ xử lý</span>
                </button>
              </div>
              <div className="row spaced">
                <button
                  className="button"
                  onClick={() => {
                    open('products');
                    setEdit({
                      product: {
                        ...blankProduct,
                        category: admin.groups.find((group) => group.active)?.id ?? '',
                        brandId: admin.brands.find((brand) => brand.active)?.id,
                      },
                      skus: [{ ...blankSku }],
                      create: true,
                    });
                  }}
                >
                  Thêm sản phẩm
                </button>
                <button className="button outline" onClick={() => open('groups')}>
                  Quản lý danh mục
                </button>
              </div>
            </section>
          ) : (
            <ListBar
              label="Tìm trong danh sách"
              control={control}
              setControl={setControl}
              filters={filters[tab]}
            />
          )}
          {(tab === 'groups' || tab === 'brands') && (
            <section className="plain section-space">
              <CatalogEditor
                key={tab}
                admin={admin}
                type={tab === 'groups' ? 'group' : 'brand'}
                result={namedPage}
                onPage={onPage}
              />
            </section>
          )}
          {tab === 'products' && (
            <section className="plain section-space">
              <div className="section-head">
                <h2>Sản phẩm và kho</h2>
                <button
                  className="button small"
                  onClick={() =>
                    setEdit({
                      product: {
                        ...blankProduct,
                        category: admin.groups.find((group) => group.active)?.id ?? '',
                        brandId: admin.brands.find((brand) => brand.active)?.id,
                      },
                      skus: [{ ...blankSku }],
                      create: true,
                    })
                  }
                >
                  Thêm sản phẩm
                </button>
              </div>
              {edit && (
                <AdminDialog
                  title={edit.create ? 'Thêm sản phẩm' : `Chỉnh sửa ${edit.product.id}`}
                  close={() => setEdit(undefined)}
                >
                  <ProductForm
                    edit={edit}
                    onChange={setEdit}
                    onSubmit={submitProduct}
                    onClose={() => setEdit(undefined)}
                    busy={busy}
                    admin={admin}
                  />
                </AdminDialog>
              )}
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
                    {productPage.rows.map((p) => (
                      <tr key={p.id}>
                        <th scope="row">
                          {p.name}
                          <small>{p.id}</small>
                        </th>
                        <td>{admin.brands.find((brand) => brand.id === p.brandId)?.name ?? p.brand}</td>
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
                          <ItemActions
                            kind="product"
                            id={p.id}
                            active={p.active}
                            referenced={admin.references.product.includes(p.id)}
                            edit={() => showProduct(p)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ListPager result={productPage} onPage={onPage} />
            </section>
          )}
          {tab === 'orders' && (
            <section className="plain section-space">
              <h2>Đơn hàng</h2>
              {orderPage.count ? (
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
                      {orderPage.rows.map((order) => (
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
                <p>Không có đơn phù hợp.</p>
              )}
              <ListPager result={orderPage} onPage={onPage} />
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
                <AdminDialog
                  title={discount.create ? 'Thêm mã ưu đãi' : `Sửa ${discount.coupon.code}`}
                  close={() => setDiscount(undefined)}
                >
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
                          setDiscount({
                            ...discount,
                            coupon: { ...discount.coupon, active: event.target.checked },
                          })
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
                </AdminDialog>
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
                    {couponPage.rows.map((coupon) => (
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
                          <ItemActions
                            kind="coupon"
                            id={coupon.code}
                            active={coupon.active}
                            referenced={admin.references.coupon.includes(coupon.code)}
                            edit={() => setDiscount({ coupon: { ...coupon }, create: false })}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ListPager result={couponPage} onPage={onPage} />
            </section>
          )}
          {tab === 'returns' && (
            <section className="plain section-space">
              <h2>Yêu cầu đổi trả</h2>
              {returnPage.count ? (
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
                      {returnPage.rows.map((entry) => (
                        <tr key={entry.id}>
                          <th scope="row">
                            {entry.id}
                            <small>{entry.orderId}</small>
                          </th>
                          <td>
                            {findOrder(entry.orderId)?.items.find((item) => item.skuId === entry.skuId)?.name}{' '}
                            × {entry.quantity}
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
                <p>Không có yêu cầu đổi trả phù hợp.</p>
              )}
              <ListPager result={returnPage} onPage={onPage} />
            </section>
          )}
          {tab === 'tickets' && (
            <section className="plain section-space">
              <h2>Phiếu hỗ trợ</h2>
              {ticketPage.count ? (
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
                      {ticketPage.rows.map((entry) => (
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
                <p>Không có phiếu hỗ trợ phù hợp.</p>
              )}
              <ListPager result={ticketPage} onPage={onPage} />
            </section>
          )}
          {tab === 'customers' && (
            <section className="plain section-space">
              <h2>Tài khoản khách</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Khách</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customerPage.rows.map((customer) => (
                      <tr key={customer.id}>
                        <th scope="row">
                          {customer.name}
                          <small>{customer.login}</small>
                        </th>
                        <td>{customer.locked ? 'Đã khóa' : 'Đang mở'}</td>
                        <td>
                          <button
                            disabled={busy}
                            className="button outline small"
                            onClick={() => {
                              if (
                                customer.locked ||
                                confirm(`Khóa tài khoản ${customer.login} và kết thúc các phiên đang mở?`)
                              )
                                void dispatch(
                                  { type: 'customerLock', id: customer.id, locked: !customer.locked },
                                  customer.locked ? 'Đã mở tài khoản.' : 'Đã khóa tài khoản.',
                                );
                            }}
                          >
                            {customer.locked ? 'Mở tài khoản' : 'Khóa tài khoản'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ListPager result={customerPage} onPage={onPage} />
            </section>
          )}
          {tab === 'reviews' && (
            <section className="plain section-space">
              <h2>Đánh giá</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Đánh giá</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviewPage.rows.map((review) => (
                      <tr key={`${review.orderId}-${review.productId}`}>
                        <th scope="row">
                          {review.author} · {review.rating}/5
                          <small>
                            {review.productId} · {review.orderId}
                          </small>
                          <small className="admin-review">{review.text}</small>
                        </th>
                        <td>{review.hidden ? 'Đã ẩn' : 'Hiển thị'}</td>
                        <td>
                          <button
                            disabled={busy}
                            className="button outline small"
                            onClick={() =>
                              dispatch(
                                {
                                  type: 'reviewVisibility',
                                  id: review.orderId,
                                  productId: review.productId,
                                  hidden: !review.hidden,
                                },
                                review.hidden ? 'Đã hiện đánh giá.' : 'Đã ẩn đánh giá.',
                              )
                            }
                          >
                            {review.hidden ? 'Hiện đánh giá' : 'Ẩn đánh giá'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ListPager result={reviewPage} onPage={onPage} />
            </section>
          )}
        </div>
      </div>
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
  admin,
}: {
  edit: Editing;
  onChange: (edit: Editing) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  busy: boolean;
  admin: AdminData;
}) {
  const { dispatch } = useShop();
  const { product, skus, create } = edit;
  const set = (fields: Partial<Product>) => onChange({ ...edit, product: { ...product, ...fields } });
  const setSku = (index: number, fields: Partial<Sku>) =>
    onChange({ ...edit, skus: skus.map((sku, i) => (i === index ? { ...sku, ...fields } : sku)) });
  return (
    <form className="admin-form fields" onSubmit={onSubmit}>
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
          <select
            value={product.brandId ?? ''}
            onChange={(event) => set({ brandId: event.target.value })}
            required
          >
            <option value="" disabled>
              Chọn thương hiệu
            </option>
            {admin.brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
                {brand.active ? '' : ' · Lưu trữ'}
              </option>
            ))}
          </select>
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
            required
          >
            <option value="" disabled>
              Chọn danh mục
            </option>
            {admin.groups.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
                {entry.active ? '' : ' · Lưu trữ'}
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
            {sku.productId &&
              skus.filter((entry) => entry.productId).length > 1 &&
              !admin.references.sku.includes(sku.id) && (
                <button
                  type="button"
                  className="text admin-danger"
                  disabled={busy}
                  onClick={async () => {
                    if (!confirm(`Xóa vĩnh viễn SKU ${sku.id}?`)) return;
                    const result = await dispatch(
                      { type: 'deleteCatalogItem', kind: 'sku', id: sku.id },
                      'Đã xử lý biến thể.',
                    );
                    const saved = result?.state.admin?.skus.find((entry) => entry.id === sku.id);
                    if (result && !saved) onChange({ ...edit, skus: skus.filter((_, i) => i !== index) });
                    if (saved) setSku(index, { active: saved.active });
                  }}
                >
                  Xóa SKU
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
