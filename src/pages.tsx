import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  CircleCheck,
  ClipboardList,
  Heart,
  Headphones,
  MapPin,
  PackageCheck,
  Search,
  ShoppingCart,
  Trash2,
  Truck,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { concerns, mockLocations, money, type Concern } from '../shared/catalog';
import {
  quote,
  returnLabels,
  returnReasons,
  sampleRecipients,
  shipping,
  statusLabels,
  supportTopics,
  type Order,
  type Payment,
  type Quote,
  type Shipping,
} from '../shared/commerce';
import { evaluate } from '../shared/recommend';
import { cutoff, makeSeedActivities, seedProducts, seedProfiles } from '../shared/seed';
import { choose, isPages, login, lookup, register, sampleProfiles } from './data';
import { ProductPhoto } from './product-photo';
import { useShop } from './session';
import { Empty, Page, Quantity } from './shop';

export function ConcernPicker({
  values,
  onChange,
}: {
  values: Concern[];
  onChange: (value: Concern[]) => void;
}) {
  return (
    <div className="row">
      {concerns.map((concern) => (
        <button
          type="button"
          key={concern}
          className="variant"
          aria-pressed={values.includes(concern)}
          onClick={() =>
            onChange(
              values.includes(concern) ? values.filter((value) => value !== concern) : [...values, concern],
            )
          }
        >
          {values.includes(concern) && <Check size={14} />}
          {concern}
        </button>
      ))}
    </div>
  );
}

export function Account() {
  const { view, replace, dispatch, busy } = useShop();
  const [creating, setCreating] = useState(false);
  const [values, setValues] = useState<Concern[]>([]);
  const preferenceKeys = view.profile?.concerns.join('|') ?? '';
  useEffect(
    () => setValues(preferenceKeys ? (preferenceKeys.split('|') as Concern[]) : []),
    [preferenceKeys, view.profile?.id],
  );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const id = String(fields.get('id'));
    const password = String(fields.get('password'));
    void replace(() => (creating ? register(id, String(fields.get('name')), password) : login(id, password)));
  }
  return (
    <Page title="Tài khoản và cá nhân hóa">
      <div className="split">
        <section className="plain">
          <h2>Hồ sơ cá nhân hóa</h2>
          <div className="personas">
            {sampleProfiles.map((profile) => (
              <button
                key={profile.id}
                className="persona"
                aria-pressed={view.profile?.id === profile.id}
                disabled={busy}
                onClick={() => replace(() => choose(profile.id))}
              >
                <span>{profile.name[0]}</span>
                <div>
                  <b>{profile.name}</b>
                  <small>{profile.description}</small>
                </div>
              </button>
            ))}
          </div>
          {isPages && view.profile?.role !== 'admin' && (
            <button
              className="button outline small"
              disabled={busy}
              onClick={() => replace(() => choose('admin-demo'))}
            >
              Chuyển sang quản trị
            </button>
          )}
          {view.profile && (
            <button
              className="text"
              type="button"
              disabled={busy}
              onClick={() => replace(() => choose(null))}
            >
              Chuyển sang khách vãng lai
            </button>
          )}
        </section>
        <section className="plain">
          {view.profile?.role === 'admin' ? (
            <>
              <h2>Quản trị cửa hàng</h2>
              <p>Quản lý sản phẩm, đơn hàng và yêu cầu hỗ trợ.</p>
              <Link className="button" to="/quan-tri">
                Vào trang quản trị
              </Link>
            </>
          ) : view.profile ? (
            <>
              <h2>Nhu cầu của {view.profile.name}</h2>
              <ConcernPicker values={values} onChange={setValues} />
              <div className="row spaced">
                <button
                  className="button"
                  disabled={busy}
                  onClick={() => dispatch({ type: 'preferences', values }, 'Đã cập nhật sở thích.')}
                >
                  Lưu sở thích
                </button>
                <Link className="button outline" to="/">
                  Xem gợi ý
                </Link>
              </div>
            </>
          ) : isPages ? (
            <>
              <h2>Khách vãng lai</h2>
              <p>Gợi ý cho khách vãng lai dựa trên độ phổ biến của sản phẩm.</p>
            </>
          ) : (
            <>
              <h2>{creating ? 'Đăng ký tài khoản' : 'Đăng nhập'}</h2>
              <p className="muted">Sử dụng thông tin mẫu cho bản mô phỏng.</p>
              <form onSubmit={submit} className="fields">
                {creating && (
                  <label>
                    Biệt danh
                    <input name="name" minLength={2} maxLength={50} required />
                  </label>
                )}
                <label>
                  Tên tài khoản
                  <input name="id" autoComplete="username" minLength={3} maxLength={32} required />
                </label>
                <label>
                  Mật khẩu
                  <input
                    name="password"
                    type="password"
                    autoComplete={creating ? 'new-password' : 'current-password'}
                    minLength={8}
                    maxLength={100}
                    required
                  />
                </label>
                <div className="row">
                  <button className="button" disabled={busy}>
                    {creating ? 'Tạo tài khoản' : 'Đăng nhập'}
                  </button>
                  <button className="text" type="button" onClick={() => setCreating(!creating)}>
                    {creating ? 'Quay lại đăng nhập' : 'Đăng ký'}
                  </button>
                </div>
              </form>
            </>
          )}
          <div className="row spaced">
            <Link to="/don-hang">Đơn hàng của tôi</Link>
            <Link to="/yeu-thich">
              <Heart size={15} /> Yêu thích
            </Link>
          </div>
        </section>
      </div>
    </Page>
  );
}

function Totals({ totals }: { totals: Quote }) {
  return (
    <dl className="totals">
      <div>
        <dt>Tạm tính</dt>
        <dd>{money(totals.subtotal)}</dd>
      </div>
      <div>
        <dt>Phí giao hàng</dt>
        <dd>{money(totals.fee)}</dd>
      </div>
      {totals.appliedCombos?.map((combo) => (
        <div key={combo.id}>
          <dt>Giảm combo · {combo.name}{combo.count > 1 ? ` × ${combo.count}` : ''}</dt>
          <dd>−{money(combo.discount)}</dd>
        </div>
      ))}
      {!!(totals.couponDiscount ?? totals.discount) && (
        <div>
          <dt>{totals.couponDiscount === undefined ? 'Giảm giá' : 'Giảm mã ưu đãi'}</dt>
          <dd>−{money(totals.couponDiscount ?? totals.discount)}</dd>
        </div>
      )}
      <div className="total">
        <dt>Tổng thanh toán</dt>
        <dd>{money(totals.total)}</dd>
      </div>
    </dl>
  );
}

export function Cart() {
  const { view, busy, dispatch, show } = useShop();
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [coupon, setCoupon] = useState('');
  const [error, setError] = useState('');
  let totals: Quote | undefined;
  let stale = '';
  try {
    totals = quote(view, view.cart, coupon, 'standard', Date.now());
  } catch (error) {
    stale = (error as Error).message;
  }
  function apply(event: FormEvent) {
    event.preventDefault();
    try {
      setCoupon(quote(view, view.cart, draft, 'standard', Date.now()).coupon);
      setError('');
      if (draft.trim()) show('Đã áp dụng mã ưu đãi.');
    } catch (error) {
      setError((error as Error).message);
    }
  }
  return (
    <Page title="Giỏ hàng">
      {!view.cart.length ? (
        <Empty>
          <ShoppingCart size={38} />
          <p>Giỏ hàng đang trống.</p>
          <Link className="button" to="/san-pham">
            Tiếp tục mua sắm
          </Link>
        </Empty>
      ) : (
        <div className="cart-layout">
          <section className="plain">
            <div className="section-head">
              <h2>Sản phẩm trong giỏ</h2>
              <Link to="/san-pham">Tiếp tục mua sắm</Link>
            </div>
            {view.cart.map((line) => {
              const sku = view.skus.find((entry) => entry.id === line.skuId);
              const product = view.products.find((entry) => entry.id === sku?.productId);
              return (
                <article className="cart-line" key={line.skuId}>
                  {product && <ProductPhoto product={product} alt="" />}
                  <div className="cart-name">
                    {product ? (
                      <Link to={`/san-pham/${product.id}`}>{product.name}</Link>
                    ) : (
                      <strong>Sản phẩm đã ẩn</strong>
                    )}
                    <small>{sku?.name ?? line.skuId}</small>
                  </div>
                  <strong>{sku ? money(sku.price) : 'Không còn bán'}</strong>
                  <Quantity
                    value={line.quantity}
                    min={1}
                    max={Math.min(sku?.stock ?? 0, 99)}
                    disabled={busy}
                    onChange={(quantity) => dispatch({ type: 'cart', id: line.skuId, quantity })}
                  />
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Xóa ${product?.name ?? line.skuId}`}
                    disabled={busy}
                    onClick={() => dispatch({ type: 'cart', id: line.skuId, quantity: 0 })}
                  >
                    <Trash2 size={18} />
                  </button>
                </article>
              );
            })}
          </section>
          <section className="plain summary">
            <h2>Thông tin đơn hàng</h2>
            <form className="coupon-form" onSubmit={apply}>
              <label>
                Mã ưu đãi
                <input
                  value={draft}
                  maxLength={24}
                  placeholder="BACNINH10"
                  onChange={(event) => setDraft(event.target.value)}
                />
              </label>
              <button className="button outline">Áp dụng</button>
            </form>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            {coupon && (
              <button
                className="text"
                onClick={() => {
                  setCoupon('');
                  setDraft('');
                  setError('');
                }}
              >
                Bỏ mã {coupon}
              </button>
            )}
            {stale && (
              <p className="error" role="alert">
                {stale}
              </p>
            )}
            {totals && <Totals totals={totals} />}
            <button
              className="button orange full"
              disabled={!totals || busy}
              onClick={() =>
                navigate(coupon ? `/thanh-toan?ma=${encodeURIComponent(coupon)}` : '/thanh-toan')
              }
            >
              Tiến hành đặt hàng
            </button>
          </section>
        </div>
      )}
    </Page>
  );
}

export function CheckoutPage() {
  const { view, dispatch, busy } = useShop();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [recipient, setRecipient] = useState<string>(sampleRecipients[0]);
  const [destination, setDestination] = useState<string>(mockLocations[0]);
  const [method, setMethod] = useState<Shipping>('standard');
  const [payment, setPayment] = useState<Payment>('cod');
  const [outcome, setOutcome] = useState<'success' | 'fail'>('success');
  const key = useRef('');
  const coupon = params.get('ma') ?? '';
  const testingPayment = params.get('kiem-thu') === '1';
  let totals: Quote | undefined;
  let error = '';
  try {
    totals = quote(view, view.cart, coupon, method, Date.now());
  } catch (errorValue) {
    error = (errorValue as Error).message;
  }
  async function place(event: FormEvent) {
    event.preventDefault();
    key.current ||= crypto.randomUUID();
    const result = await dispatch({
      type: 'checkout',
      key: key.current,
      recipient,
      destination,
      shipping: method,
      payment,
      coupon,
      outcome: testingPayment ? outcome : 'success',
    });
    if (result?.orderId) navigate(`/don-hang/${result.orderId}`, { state: { confirmed: true } });
  }
  return (
    <Page title="Thanh toán" intro="Giao dịch mô phỏng, không thu tiền hoặc giao hàng.">
      {view.cart.length ? (
        <form onSubmit={place} className="cart-layout">
          <section className="plain fields">
            <h2>Thông tin nhận hàng</h2>
            <label>
              Người nhận
              <select value={recipient} onChange={(event) => setRecipient(event.target.value)}>
                {sampleRecipients.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Khu vực nhận hàng
              <select value={destination} onChange={(event) => setDestination(event.target.value)}>
                {mockLocations.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>Phương thức giao hàng</legend>
              {Object.entries(shipping).map(([value, item]) => (
                <label className="check" key={value}>
                  <input
                    type="radio"
                    name="method"
                    checked={method === value}
                    onChange={() => setMethod(value as Shipping)}
                  />
                  {item.label} · {money(item.fee)}
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Phương thức thanh toán</legend>
              <label className="check">
                <input
                  type="radio"
                  name="payment"
                  checked={payment === 'cod'}
                  onChange={() => setPayment('cod')}
                />
                Thanh toán khi nhận hàng
              </label>
              <label className="check">
                <input
                  type="radio"
                  name="payment"
                  checked={payment === 'online'}
                  onChange={() => setPayment('online')}
                />
                Thanh toán trực tuyến
              </label>
            </fieldset>
            {testingPayment && payment === 'online' && (
              <label>
                Kết quả giao dịch
                <select
                  value={outcome}
                  onChange={(event) => setOutcome(event.target.value as 'success' | 'fail')}
                >
                  <option value="success">Thành công</option>
                  <option value="fail">Thất bại</option>
                </select>
              </label>
            )}
          </section>
          <section className="plain summary">
            <h2>Xác nhận đơn</h2>
            {coupon && (
              <p>
                Mã đang áp dụng: <strong>{coupon}</strong>
              </p>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            {totals && <Totals totals={totals} />}
            <button className="button orange full" disabled={busy || !totals}>
              Đặt hàng
            </button>
            <Link className="text spaced" to="/gio-hang">
              Quay lại giỏ hàng
            </Link>
          </section>
        </form>
      ) : (
        <Empty>
          Giỏ hàng đang trống. <Link to="/san-pham">Quay lại mua sắm</Link>
        </Empty>
      )}
    </Page>
  );
}

export function Timeline({ history }: { history: Order['history'] }) {
  return (
    <ol className="timeline">
      {history.map((entry) => (
        <li key={entry.status}>
          <Check size={15} />
          <strong>{statusLabels[entry.status]}</strong>
          <time dateTime={new Date(entry.at).toISOString()}>
            {new Date(entry.at).toLocaleString('vi-VN')}
          </time>
        </li>
      ))}
    </ol>
  );
}
const paymentLabel = {
  awaiting_cod: 'Chờ thu COD',
  paid: 'Đã thanh toán',
  void: 'Đã hủy giao dịch',
  partial_refund: 'Đã hoàn một phần',
  refunded: 'Đã hoàn tiền',
};

export function Orders() {
  const { id } = useParams();
  const location = useLocation();
  const { view, busy, dispatch } = useShop();
  const order = view.orders.find((entry) => entry.id === id);
  if (!id)
    return (
      <Page title="Đơn hàng của tôi">
        {view.orders.length ? (
          <div className="list">
            {view.orders.map((entry) => (
              <Link className="plain order-summary" to={`/don-hang/${entry.id}`} key={entry.id}>
                <strong>{entry.id}</strong>
                <span>{statusLabels[entry.status]}</span>
                <b>{money(entry.total)}</b>
              </Link>
            ))}
          </div>
        ) : (
          <Empty>
            <ClipboardList size={32} />
            <p>Chưa có đơn trong phiên này.</p>
            <Link className="button outline" to="/tra-cuu">
              Tra cứu bằng mã đơn
            </Link>
          </Empty>
        )}
      </Page>
    );
  if (!order)
    return (
      <Page title="Không tìm thấy đơn">
        <Empty>
          <Link className="button" to="/tra-cuu">
            Tra cứu đơn
          </Link>
        </Empty>
      </Page>
    );
  const transaction = view.payments.find((entry) => entry.orderId === order.id);
  const returns = view.returns.filter((entry) => entry.orderId === order.id);
  return (
    <Page
      title={location.state?.confirmed ? 'Đặt hàng thành công' : `Đơn hàng ${order.id}`}
      intro="Đơn hàng trong hệ thống mô phỏng."
    >
      <div className="split">
        <section className="plain">
          <div className="section-head">
            <h2>Đơn {order.id}</h2>
            <span className="chip">{statusLabels[order.status]}</span>
          </div>
          <p>
            Mã bảo mật tra cứu <strong className="mono">{order.lookup}</strong>
          </p>
          <p>
            {order.recipient} · {order.destination}
          </p>
          <p>
            {shipping[order.shipping].label} · {transaction && paymentLabel[transaction.status]}
            {!!transaction?.refundAmount && ` · ${money(transaction.refundAmount)}`}
          </p>
          <div className="order-lines">
            {order.items.map((item) => (
              <div key={item.skuId}>
                <Link to={`/san-pham/${item.productId}`}>{item.name}</Link>
                <span>× {item.quantity}</span>
                <b>{money(item.price * item.quantity - (item.discountAmount ?? 0))}</b>
              </div>
            ))}
          </div>
          <Totals totals={order} />
          <div className="row">
            <Link className="button outline" to={`/tra-cuu?don=${order.id}`}>
              Tra cứu đơn
            </Link>
            {order.status === 'pending' && view.profile?.role !== 'admin' && (
              <button
                className="button outline"
                disabled={busy}
                onClick={() => {
                  if (confirm(`Hủy đơn ${order.id}?`))
                    void dispatch({ type: 'cancel', id: order.id }, 'Đã hủy và hoàn tồn kho.');
                }}
              >
                Hủy đơn
              </button>
            )}
          </div>
        </section>
        <section className="plain">
          <h2>Lịch sử trạng thái</h2>
          <Timeline history={order.history} />
          <h3>Yêu cầu hỗ trợ</h3>
          <TicketForm order={order.id} />
          {view.tickets
            .filter((entry) => entry.orderId === order.id)
            .map((entry) => (
              <p key={entry.id}>
                {entry.id} · {entry.topic} · {entry.status === 'open' ? 'Đang xử lý' : 'Đã xử lý'}
              </p>
            ))}
        </section>
      </div>
      {order.status === 'delivered' && view.profile?.role !== 'admin' && (
        <div className="split section-space">
          <ReturnForm order={order} returned={returns} />
          <ReviewForm order={order} />
        </div>
      )}
    </Page>
  );
}

function TicketForm({ order }: { order: string }) {
  const { dispatch, busy, view } = useShop();
  if (view.profile?.role === 'admin') return <Link to="/quan-tri">Mở bảng quản trị</Link>;
  return (
    <form
      className="fields"
      onSubmit={(event) => {
        event.preventDefault();
        void dispatch(
          { type: 'ticket', id: order, topic: String(new FormData(event.currentTarget).get('topic')) },
          'Đã gửi yêu cầu hỗ trợ.',
        );
      }}
    >
      <label>
        Chủ đề hỗ trợ
        <select name="topic">
          {supportTopics.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <button className="button outline" disabled={busy}>
        Gửi yêu cầu hỗ trợ
      </button>
    </form>
  );
}

function ReturnForm({
  order,
  returned,
}: {
  order: Order;
  returned: ReturnType<typeof useShop>['view']['returns'];
}) {
  const { dispatch, busy } = useShop();
  const [skuId, setSku] = useState(order.items[0].skuId);
  const item = order.items.find((entry) => entry.skuId === skuId);
  const requested = returned
    .filter((entry) => entry.skuId === skuId && entry.status !== 'rejected')
    .reduce((sum, entry) => sum + entry.quantity, 0);
  const available = (item?.quantity ?? 0) - requested;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void dispatch(
      {
        type: 'return',
        id: order.id,
        skuId,
        quantity: Number(data.get('quantity')),
        reason: String(data.get('reason')),
      },
      'Đã gửi yêu cầu đổi trả.',
    );
  }
  return (
    <section className="plain">
      <h2>Yêu cầu đổi trả</h2>
      <p className="muted">Trong 30 ngày sau khi giao.</p>
      <form className="fields" onSubmit={submit}>
        <label>
          Biến thể
          <select value={skuId} onChange={(event) => setSku(event.target.value)}>
            {order.items.map((item) => (
              <option key={item.skuId} value={item.skuId}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Số lượng trả
          <input
            name="quantity"
            type="number"
            key={skuId}
            defaultValue={1}
            min={1}
            max={Math.max(1, available)}
            required
          />
        </label>
        <label>
          Lý do đổi trả
          <select name="reason">
            {returnReasons.map((reason) => (
              <option key={reason}>{reason}</option>
            ))}
          </select>
        </label>
        <button className="button" disabled={busy || available < 1}>
          Gửi yêu cầu đổi trả
        </button>
      </form>
      {returned.map((entry) => (
        <p key={entry.id} className="spaced">
          {entry.id} · × {entry.quantity} · {returnLabels[entry.status]}
        </p>
      ))}
    </section>
  );
}

function ReviewForm({ order }: { order: Order }) {
  const { dispatch, busy } = useShop();
  const items = [...new Map(order.items.map((item) => [item.productId, item])).values()];
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void dispatch(
      {
        type: 'review',
        id: order.id,
        productId: String(data.get('product')),
        rating: Number(data.get('rating')),
        text: String(data.get('text')),
      },
      'Đã lưu đánh giá.',
    );
  }
  return (
    <section className="plain">
      <h2>Đánh giá sau mua</h2>
      <form className="fields" onSubmit={submit}>
        <label>
          Sản phẩm đánh giá
          <select name="product">
            {items.map((item) => (
              <option key={item.productId} value={item.productId}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Số sao
          <select name="rating">
            {[5, 4, 3, 2, 1].map((rating) => (
              <option key={rating} value={rating}>
                {rating} sao
              </option>
            ))}
          </select>
        </label>
        {isPages ? (
          <label>
            Nhận xét
            <select name="text">
              <option>Sản phẩm giống mô tả.</option>
              <option>Đóng gói cẩn thận.</option>
              <option>Tôi muốn xem thêm biến thể.</option>
            </select>
          </label>
        ) : (
          <label>
            Nhận xét
            <textarea name="text" minLength={3} maxLength={500} required />
          </label>
        )}
        <button className="button" disabled={busy}>
          Lưu đánh giá
        </button>
      </form>
    </section>
  );
}

export function Lookup() {
  const [params] = useSearchParams();
  const [result, setResult] = useState<Awaited<ReturnType<typeof lookup>>>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    setResult(undefined);
    try {
      setResult(await lookup(String(data.get('id')), String(data.get('key'))));
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page title="Tra cứu đơn hàng" intro="Nhập mã đơn và mã bảo mật hiển thị sau khi đặt hàng.">
      <div className="split">
        <section className="plain">
          <form className="fields" onSubmit={submit}>
            <label>
              Mã đơn
              <input
                name="id"
                defaultValue={params.get('don') ?? ''}
                placeholder="BN-…"
                required
                maxLength={40}
              />
            </label>
            <label>
              Mã bảo mật
              <input name="key" autoComplete="off" required maxLength={30} />
            </label>
            <button className="button" disabled={busy}>
              <Search size={17} /> Tra cứu
            </button>
          </form>
          {error && (
            <p className="error spaced" role="alert">
              {error}
            </p>
          )}
        </section>
        {result && (
          <section className="plain">
            <h2>
              {result.id} · {statusLabels[result.status]}
            </h2>
            <p>
              {result.destination} · {money(result.total)}
            </p>
            <Timeline history={result.history} />
          </section>
        )}
      </div>
    </Page>
  );
}

export function Support() {
  return (
    <Page title="Hỗ trợ khách hàng">
      <div className="split">
        <section className="plain">
          <h2>
            <Headphones size={19} /> Hỗ trợ đơn hàng
          </h2>
          <p>Mở chi tiết đơn để gửi yêu cầu về giao hàng, ưu đãi hoặc đổi trả.</p>
          <div className="row">
            <Link className="button" to="/don-hang">
              Đơn hàng của tôi
            </Link>
            <Link className="button outline" to="/tra-cuu">
              Tra cứu đơn
            </Link>
          </div>
          <h3 className="spaced">Đổi trả</h3>
          <p>
            Trong 30 ngày sau khi giao. Chọn biến thể, số lượng và lý do trong chi tiết đơn. Khi kho nhận lại
            hàng, trạng thái và tồn kho được cập nhật.
          </p>
        </section>
        <section className="plain" id="kho">
          <h2>
            <MapPin size={19} /> Khu vực giao hàng tại Bắc Ninh
          </h2>
          <ul>
            {mockLocations.map((destination) => (
              <li key={destination}>{destination}</li>
            ))}
          </ul>
          <p>
            <Truck size={19} /> Giao tiêu chuẩn hoặc giao nhanh.
          </p>
        </section>
      </div>
    </Page>
  );
}

export function Study() {
  const result = useMemo(() => evaluate(seedProducts, seedProfiles, makeSeedActivities(), cutoff), []);
  const labels = { popular: 'Theo độ phổ biến', content: 'Theo nội dung', hybrid: 'Kết hợp' };
  const fmt = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 2 });
  return (
    <Page
      title="Đánh giá hệ thống gợi ý"
      intro="Nghiên cứu hệ thống gợi ý sản phẩm trong thương mại điện tử và đề xuất giải pháp cá nhân hóa sản phẩm tại Hasaki – Chi nhánh Bắc Ninh."
    >
      <div className="study-counts">
        <div className="plain">
          <b>{seedProducts.length}</b>Sản phẩm mẫu
        </div>
        <div className="plain">
          <b>{result.profiles}</b>Hồ sơ đánh giá
        </div>
        <div className="plain">
          <b>{(result.trainingCount + result.testCount).toLocaleString('vi-VN')}</b>Sự kiện mẫu
        </div>
      </div>
      <section className="plain">
        <h2>Hiệu quả trên dữ liệu mô phỏng</h2>
        <p>
          {result.trainingCount.toLocaleString('vi-VN')} sự kiện trước mốc thời gian được dùng để xếp hạng.
          Lượt mua trong {result.testCount.toLocaleString('vi-VN')} sự kiện sau mốc làm căn cứ đánh giá.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Phương pháp</th>
                <th>Recall@10</th>
                <th>NDCG@10</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr key={row.strategy}>
                  <th scope="row">{labels[row.strategy]}</th>
                  <td>{fmt.format(row.recall)}</td>
                  <td>{fmt.format(row.ndcg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted spaced">
          Recall@10 đo tỷ lệ sản phẩm đã mua xuất hiện trong 10 gợi ý. NDCG@10 đánh giá thứ tự của các sản
          phẩm liên quan, với trọng số cao hơn cho vị trí đầu. Kết quả chỉ phản ánh dữ liệu mô phỏng.
        </p>
      </section>
      <section className="plain section-space">
        <h2>Cách tính gợi ý kết hợp</h2>
        <p>
          50% mức phù hợp hồ sơ, 30% hành vi gần đây, 20% độ phổ biến. Khách mới nhận gợi ý theo độ phổ biến.
          Hệ thống lọc sản phẩm hết hàng trước khi xếp hạng.
        </p>
        <Link className="button" to="/tai-khoan">
          <CircleCheck size={18} /> Hồ sơ cá nhân hóa
        </Link>
      </section>
    </Page>
  );
}
