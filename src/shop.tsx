import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Brush,
  ChevronDown,
  ChevronRight,
  Droplets,
  Flower2,
  Gift,
  Headphones,
  Heart,
  MapPin,
  Menu,
  PackageCheck,
  Palette,
  Pill,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Tag,
  Truck,
  UserCircle,
  Wind,
  Zap,
} from 'lucide-react';
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { categories, categoryName, money, normalizeSearch, type Product } from '../shared/catalog';
import { choose, image } from './data';
import { useShop } from './session';
import { Account, Cart, CheckoutPage, Lookup, Orders, Study, Support } from './pages';
import { Admin } from './admin';

const icons = {
  droplets: Droplets,
  palette: Palette,
  flower: Flower2,
  wind: Wind,
  heart: Heart,
  sparkles: Sparkles,
  pill: Pill,
  brush: Brush,
};
function groupIcon(asset: string) {
  const icon = categories.find((entry) => entry.id === asset)?.icon;
  return icon ? icons[icon] : Tag;
}
const links = [
  ['/uu-dai', 'HASAKI DEALS'],
  ['/san-pham?giam=1', 'HOT DEALS'],
  ['/thuong-hieu', 'THƯƠNG HIỆU'],
  ['/san-pham?sap=latest', 'HÀNG MỚI VỀ'],
  ['/san-pham?sap=popular', 'BÁN CHẠY'],
  ['/nghien-cuu', 'NGHIÊN CỨU'],
];

export function App() {
  const location = useLocation();
  useEffect(() => {
    const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Đến nội dung
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route index element={<Home />} />
          <Route path="/san-pham" element={<Catalog />} />
          <Route path="/danh-muc/:id" element={<Catalog />} />
          <Route path="/san-pham/:id" element={<Detail />} />
          <Route path="/thuong-hieu" element={<Brands />} />
          <Route path="/uu-dai" element={<Catalog deals />} />
          <Route path="/yeu-thich" element={<Favorites />} />
          <Route path="/tai-khoan" element={<Account />} />
          <Route path="/gio-hang" element={<Cart />} />
          <Route path="/thanh-toan" element={<CheckoutPage />} />
          <Route path="/don-hang" element={<Orders />} />
          <Route path="/don-hang/:id" element={<Orders />} />
          <Route path="/tra-cuu" element={<Lookup />} />
          <Route path="/ho-tro" element={<Support />} />
          <Route path="/nghien-cuu" element={<Study />} />
          <Route path="/quan-tri" element={<Admin />} />
          <Route
            path="*"
            element={
              <Page title="Không tìm thấy trang">
                <Link className="button" to="/">
                  Về trang chủ
                </Link>
              </Page>
            }
          />
        </Routes>
      </main>
      <footer>
        <div className="shell footer-grid">
          <div>
            <strong className="footer-brand">
              HASAKI<span>.VN</span> <small>DEMO</small>
            </strong>
            <p>Dự án học tập, không liên kết với Hasaki.</p>
          </div>
          <div>
            <strong>Mua sắm</strong>
            <Link to="/san-pham">Danh mục sản phẩm</Link>
            <Link to="/uu-dai">Ưu đãi mô phỏng</Link>
          </div>
          <div>
            <strong>Hỗ trợ</strong>
            <Link to="/tra-cuu">Tra cứu đơn</Link>
            <Link to="/ho-tro">Giao hàng và đổi trả</Link>
          </div>
          <div>
            <strong>Đề tài</strong>
            <Link to="/nghien-cuu">Đánh giá hệ thống gợi ý</Link>
            <Link to="/tai-khoan">Chọn hồ sơ thử</Link>
          </div>
        </div>
      </footer>
    </>
  );
}

function Header() {
  const { view } = useShop();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  useEffect(() => setMenu(false), [loc.pathname, loc.search]);
  const count = view.cart.reduce((sum, line) => sum + line.quantity, 0);
  function search(event: FormEvent) {
    event.preventDefault();
    navigate(`/san-pham?q=${encodeURIComponent(query.trim())}`);
  }
  return (
    <header>
      <div className="promo-strip">
        <div className="shell">
          <Link to="/uu-dai">
            <b>12.12</b> <strong>ƯU ĐÃI MỸ PHẨM BẮC NINH</strong>
            <span>KHÁM PHÁ FLASH DEALS</span>
          </Link>
          <p>DỰ ÁN HỌC TẬP · KHÔNG LIÊN KẾT VỚI HASAKI</p>
        </div>
      </div>
      <div className="header-main">
        <div className="shell header-grid">
          <Link to="/" className="logo" aria-label="Hasaki demo, trang chủ">
            <span className="logo-symbol">
              <Flower2 size={29} />
            </span>
            <span>
              <b>
                HASAKI<small>.VN</small>
              </b>
              <i>BẮC NINH · DEMO</i>
            </span>
          </Link>
          <div className="search-area">
            <div className="keywords">
              {['Kem Chống Nắng', 'Tẩy Trang', 'Sữa Rửa Mặt', 'Dưỡng Ẩm', 'Trang Điểm'].map((keyword) => (
                <Link key={keyword} to={`/san-pham?q=${encodeURIComponent(keyword)}`}>
                  {keyword}
                </Link>
              ))}
            </div>
            <form className="search" onSubmit={search} role="search">
              <input
                aria-label="Tìm sản phẩm"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm sản phẩm, thương hiệu bạn muốn…"
                maxLength={100}
              />
              <button aria-label="Tìm kiếm">
                <Search size={21} />
              </button>
            </form>
          </div>
          <div className="header-links">
            <Link to="/tai-khoan" aria-label="Tài khoản">
              <UserCircle />
              <span>
                {view.profile?.name ?? 'Đăng nhập / Đăng ký'}
                <br />
                Tài khoản
              </span>
            </Link>
            <Link className="optional" to="/ho-tro#kho" aria-label="Khu vực phục vụ">
              <Store />
              <span>
                Khu vực
                <br />
                phục vụ
              </span>
            </Link>
            <Link className="optional" to="/tra-cuu" aria-label="Tra cứu đơn">
              <PackageCheck />
              <span>
                Tra cứu
                <br />
                đơn hàng
              </span>
            </Link>
            <Link className="optional" to="/ho-tro" aria-label="Hỗ trợ khách hàng">
              <Headphones />
              <span>
                Hỗ trợ
                <br />
                khách hàng
              </span>
            </Link>
            <Link to="/gio-hang" aria-label={`Giỏ hàng (${count})`} className="cart-link">
              <ShoppingCart />
              <b>{count}</b>
            </Link>
          </div>
        </div>
      </div>
      <nav className="navigation" aria-label="Điều hướng chính">
        <div className="shell nav-grid">
          <div className="menu-wrap">
            <button
              className="menu-button"
              type="button"
              aria-expanded={menu}
              aria-controls="catalog-menu"
              onClick={() => setMenu(!menu)}
            >
              <Menu size={21} /> DANH MỤC
            </button>
            {menu && (
              <div className="drop-menu" id="catalog-menu">
                <Link to="/san-pham">
                  Tất cả sản phẩm <ChevronRight size={15} />
                </Link>
                {view.groups.map((category) => {
                  const Icon = groupIcon(category.asset);
                  return (
                    <Link key={category.id} to={`/danh-muc/${category.id}`}>
                      <Icon size={17} />
                      {category.name}
                      <ChevronRight size={15} />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
          <div className="nav-links">
            {links.map(([path, label]) => (
              <Link key={label} to={path}>
                {label}
              </Link>
            ))}
            {view.admin && <Link to="/quan-tri">QUẢN TRỊ</Link>}
          </div>
          <Link className="province" to="/ho-tro#kho">
            <MapPin size={15} /> Kho mô phỏng Bắc Ninh
          </Link>
        </div>
      </nav>
    </header>
  );
}

function Home() {
  const { view, replace, busy } = useShop();
  const [slide, setSlide] = useState(0);
  const face = view.groups.find((group) => group.id === 'face');
  const makeup = view.groups.find((group) => group.id === 'makeup');
  const banners = [
    { top: '12.12', title: 'Thêm lựa chọn làm đẹp', detail: 'Khám phá ưu đãi mô phỏng', path: '/uu-dai' },
    {
      top: 'DƯỠNG DA',
      title: 'Chăm da theo nhu cầu',
      detail: face ? `Xem ${face.name.toLowerCase()}` : 'Xem sản phẩm',
      path: face ? '/danh-muc/face' : '/san-pham',
    },
    { top: 'BẮC NINH', title: 'Gợi ý dành riêng cho bạn', detail: 'Chọn hồ sơ mẫu', path: '/tai-khoan' },
  ];
  const current = banners[slide];
  const featured = view.groups
    .flatMap(
      (category) =>
        view.products.find((p) => p.category === category.id && p.stock > 0 && p.formerPrice) ?? [],
    )
    .slice(0, 6);
  return (
    <>
      <div className="home-head">
        <div className="shell">
          <section className="hero-row" aria-label="Ưu đãi nổi bật">
            <div className={`hero-panel slide-${slide}`} style={{ backgroundImage: `url(${image('hero')})` }}>
              <div className="hero-text">
                <span>{current.top}</span>
                <h1>{current.title}</h1>
                <Link to={current.path}>
                  {current.detail}
                  <ChevronRight size={15} />
                </Link>
              </div>
              <div className="slides" aria-label="Chọn banner">
                {banners.map((banner, i) => (
                  <button
                    type="button"
                    aria-pressed={i === slide}
                    key={banner.top}
                    onClick={() => setSlide(i)}
                    aria-label={`Banner ${i + 1}`}
                  />
                ))}
              </div>
            </div>
            <div className="side-banners">
              <Link className="side-banner skincare" to={face ? '/danh-muc/face' : '/san-pham'}>
                <div>
                  <strong>{face ? face.name.toUpperCase() : 'DANH MỤC SẢN PHẨM'}</strong>
                  <span>Khám phá danh mục</span>
                </div>
                <img src={image(face?.asset ?? 'face')} alt="" />
              </Link>
              <Link className="side-banner makeup" to={makeup ? '/danh-muc/makeup' : '/uu-dai'}>
                <div>
                  <strong>{makeup ? makeup.name.toUpperCase() : 'ƯU ĐÃI MÔ PHỎNG'}</strong>
                  <span>Xem sản phẩm</span>
                </div>
                <img src={image(makeup?.asset ?? 'makeup')} alt="" />
              </Link>
            </div>
          </section>
          <div className="shortcuts">
            {view.groups.map((category, i) => {
              const Icon = groupIcon(category.asset);
              return (
                <Link
                  to={`/danh-muc/${category.id}`}
                  key={category.id}
                  style={{ '--shortcut': shortcutColors[i % shortcutColors.length] } as React.CSSProperties}
                >
                  <span>
                    <Icon size={27} />
                  </span>
                  {category.name}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
      <div className="shell home-body">
        <section className="flash">
          <div className="section-head">
            <h2>
              <Zap size={23} fill="currentColor" /> Flash deals
            </h2>
            <Link to="/uu-dai">
              Xem tất cả <ChevronRight size={15} />
            </Link>
          </div>
          <Grid products={featured} flash />
        </section>
        <section className="recommend">
          <div className="section-head">
            <div>
              <h2>Gợi ý cho bạn{view.profile?.role === 'customer' ? ` · ${view.profile.name}` : ''}</h2>
              <p>
                {view.profile?.role === 'customer'
                  ? 'Đề xuất theo sở thích và hành vi của hồ sơ mẫu.'
                  : 'Chọn hồ sơ để so sánh gợi ý cá nhân hóa.'}
              </p>
            </div>
            <div className="row">
              <button
                className="button outline small"
                aria-pressed={view.profile?.id === 'demo-001'}
                disabled={busy}
                onClick={() => replace(() => choose('demo-001'))}
              >
                Linh · Da dầu
              </button>
              <button
                className="button outline small"
                aria-pressed={view.profile?.id === 'demo-002'}
                disabled={busy}
                onClick={() => replace(() => choose('demo-002'))}
              >
                Minh · Da khô
              </button>
            </div>
          </div>
          <Grid
            products={view.suggestions.slice(0, 6).map((entry) => entry.product)}
            reasons={new Map(view.suggestions.map((entry) => [entry.product.id, entry.reason]))}
          />
        </section>
        <section className="plain section-space">
          <div className="section-head">
            <h2>Thương hiệu nổi bật</h2>
            <Link to="/thuong-hieu">
              Tất cả thương hiệu <ChevronRight size={16} />
            </Link>
          </div>
          <div className="brand-grid">
            {view.brands.slice(0, 8).map((brand) => (
              <Link to={`/san-pham?brand=${encodeURIComponent(brand.id)}`} key={brand.id}>
                {brand.name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
const shortcutColors = [
  '#e54842',
  '#f08919',
  '#1c5ad9',
  '#39a7a8',
  '#fd8057',
  '#128d87',
  '#e85713',
  '#ac53bd',
];

export function Page({ title, children, intro }: { title: string; children: ReactNode; intro?: string }) {
  return (
    <div className="shell page">
      <nav className="crumb" aria-label="Vị trí trang">
        <Link to="/">Trang chủ</Link>
        <ChevronRight size={13} />
        <span>{title}</span>
      </nav>
      <h1>{title}</h1>
      {intro && <p className="muted">{intro}</p>}
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="plain empty">{children}</div>;
}

function Grid({
  products,
  reasons,
  flash,
}: {
  products: Product[];
  reasons?: Map<string, string>;
  flash?: boolean;
}) {
  return (
    <div className={`products ${flash ? 'flash-grid' : ''}`}>
      {products.map((product) => (
        <Card key={product.id} product={product} reason={reasons?.get(product.id)} flash={flash} />
      ))}
    </div>
  );
}

function Card({ product, reason, flash }: { product: Product; reason?: string; flash?: boolean }) {
  const { view, dispatch, busy } = useShop();
  const wish = view.favorites.includes(product.id);
  const link = `/san-pham/${product.id}`;
  return (
    <article className="product-card" data-product={product.id}>
      <div className={`product-media${flash ? ' flash-media' : ''}`}>
        <Link to={link} aria-label={`${product.name} ${product.size}`}>
          <img
            loading="lazy"
            src={image(product.imageKey ?? product.category)}
            alt=""
            width="414"
            height="414"
          />
        </Link>
        {product.formerPrice && (
          <span className="discount">-{Math.round((1 - product.price / product.formerPrice) * 100)}%</span>
        )}
        <button
          className="heart-button"
          type="button"
          aria-label={`${wish ? 'Bỏ yêu thích' : 'Yêu thích'} ${product.name}`}
          aria-pressed={wish}
          disabled={busy}
          onClick={() =>
            dispatch({ type: 'favorite', id: product.id }, wish ? 'Đã bỏ yêu thích.' : 'Đã lưu yêu thích.')
          }
        >
          <Heart size={16} fill={wish ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="product-body">
        <div className="product-price">
          <strong>{money(product.price)}</strong>
          {product.formerPrice && <del>{money(product.formerPrice)}</del>}
        </div>
        <span className="product-brand">{product.brand}</span>
        <Link className="product-name" to={link}>
          {product.name} {product.size}
        </Link>
        {reason && (
          <small className="reason">
            <Sparkles size={13} />
            {reason}
          </small>
        )}
        {!product.stock && <small className="out">Hết hàng</small>}
      </div>
    </article>
  );
}

function Catalog({ deals = false }: { deals?: boolean }) {
  const { id } = useParams();
  const { view } = useShop();
  const [params, setParams] = useSearchParams();
  const category = view.groups.find((entry) => entry.id === id);
  const cx = id ?? params.get('nhom') ?? '';
  const q = params.get('q') ?? '';
  const brandParam = params.get('brand') ?? '';
  const selectedBrand =
    view.brands.find(
      (brand) => brand.id === brandParam || brand.name === brandParam || brand.legacyName === brandParam,
    )?.id ?? brandParam;
  const selectedSort = params.get('sap') ?? '';
  const sale = deals || params.get('giam') === '1';
  const sortByPopular = new Map(view.popularIds.map((productId, i) => [productId, i]));
  const brands = view.brands.slice().sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const groupNames = new Map(view.groups.map((group) => [group.id, group.name]));
  const products = view.products.filter(
    (p) =>
      (!cx || p.category === cx) &&
      (!selectedBrand || p.brandId === selectedBrand) &&
      (!sale || p.formerPrice !== undefined) &&
      (!params.has('con') || p.stock > 0) &&
      (!params.has('gia') || p.price <= Number(params.get('gia'))) &&
      normalizeSearch(q)
        .split(/\s+/)
        .every((part) =>
          normalizeSearch(
            `${p.name} ${p.brand} ${groupNames.get(p.category) ?? ''} ${p.concerns.join(' ')}`,
          ).includes(part),
        ),
  );
  if (selectedSort === 'asc') products.sort((a, b) => a.price - b.price);
  if (selectedSort === 'desc') products.sort((a, b) => b.price - a.price);
  if (selectedSort === 'latest')
    products.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0) || a.id.localeCompare(b.id));
  if (selectedSort === 'popular')
    products.sort((a, b) => (sortByPopular.get(a.id) ?? 999) - (sortByPopular.get(b.id) ?? 999));
  const pages = Math.max(1, Math.ceil(products.length / 20));
  const page = Math.min(Math.max(Number(params.get('trang')) || 1, 1), pages) | 0;
  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key !== 'trang') next.delete('trang');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
    if (key === 'trang') window.scrollTo(0, 0);
  }
  return (
    <Page
      title={
        deals
          ? 'Hasaki Deals · Ưu đãi mô phỏng'
          : (category?.name ?? (q ? `Kết quả cho “${q}”` : 'Tất cả sản phẩm'))
      }
    >
      {deals && (
        <div className="deal-info">
          <Gift size={21} />
          <span>Mã ưu đãi mẫu</span>
          {view.coupons.map((coupon) => (
            <strong key={coupon.code}>
              {coupon.code} · giảm {coupon.percent}% từ {money(coupon.minimum)}
            </strong>
          ))}
        </div>
      )}
      {category && (
        <div className="plain category-brands" aria-label="Thương hiệu trong danh mục">
          {brands
            .filter((brand) =>
              view.products.some(
                (product) => product.category === category.id && product.brandId === brand.id,
              ),
            )
            .map((brand) => (
              <button
                type="button"
                aria-pressed={selectedBrand === brand.id}
                key={brand.id}
                onClick={() => set('brand', selectedBrand === brand.id ? '' : brand.id)}
              >
                {brand.name}
              </button>
            ))}
        </div>
      )}
      <div className="catalog">
        <aside className="plain filters">
          <h2>Bộ lọc</h2>
          <div className="filter-list">
            <strong>Danh mục</strong>
            <Link to="/san-pham">Tất cả sản phẩm</Link>
            {view.groups.map((entry) => (
              <Link
                aria-current={cx === entry.id ? 'page' : undefined}
                key={entry.id}
                to={`/danh-muc/${entry.id}`}
              >
                {entry.name}
              </Link>
            ))}
          </div>
          <label>
            Thương hiệu
            <select value={selectedBrand} onChange={(event) => set('brand', event.target.value)}>
              <option value="">Tất cả</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Khoảng giá
            <select value={params.get('gia') ?? ''} onChange={(event) => set('gia', event.target.value)}>
              <option value="">Tất cả</option>
              <option value="200000">Đến 200.000 ₫</option>
              <option value="300000">Đến 300.000 ₫</option>
              <option value="400000">Đến 400.000 ₫</option>
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={params.has('con')}
              onChange={(event) => set('con', event.target.checked ? '1' : '')}
            />{' '}
            Còn hàng
          </label>
          {!deals && (
            <label className="check">
              <input
                type="checkbox"
                checked={sale}
                onChange={(event) => set('giam', event.target.checked ? '1' : '')}
              />{' '}
              Đang ưu đãi
            </label>
          )}
          <button className="text" onClick={() => setParams({})}>
            Xóa bộ lọc
          </button>
        </aside>
        <div>
          <div className="plain sort-row">
            <strong>{products.length} sản phẩm</strong>
            <label>
              Sắp xếp
              <select value={selectedSort} onChange={(event) => set('sap', event.target.value)}>
                <option value="">Mặc định</option>
                <option value="popular">Bán chạy</option>
                <option value="latest">Mới về</option>
                <option value="asc">Giá thấp đến cao</option>
                <option value="desc">Giá cao đến thấp</option>
              </select>
            </label>
          </div>
          {products.length ? (
            <Grid products={products.slice((page - 1) * 20, page * 20)} />
          ) : (
            <Empty>Không có sản phẩm phù hợp.</Empty>
          )}
          {pages > 1 && (
            <div className="pager">
              <button
                className="button outline"
                disabled={page <= 1}
                onClick={() => set('trang', String(page - 1))}
              >
                Trang trước
              </button>
              <span>
                {page} / {pages}
              </span>
              <button
                className="button outline"
                disabled={page >= pages}
                onClick={() => set('trang', String(page + 1))}
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}

function Brands() {
  const { view } = useShop();
  return (
    <Page title="Thương hiệu">
      <div className="plain brand-grid">
        {view.brands
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
          .map((brand) => (
            <Link key={brand.id} to={`/san-pham?brand=${encodeURIComponent(brand.id)}`}>
              {brand.name}
            </Link>
          ))}
      </div>
    </Page>
  );
}
function Favorites() {
  const { view } = useShop();
  const products = view.products.filter((product) => view.favorites.includes(product.id));
  return (
    <Page title="Sản phẩm yêu thích">
      {products.length ? (
        <Grid products={products} />
      ) : (
        <Empty>
          <Heart />
          <p>Bạn chưa lưu sản phẩm nào.</p>
          <Link className="button" to="/san-pham">
            Khám phá sản phẩm
          </Link>
        </Empty>
      )}
    </Page>
  );
}

function Detail() {
  const { id } = useParams();
  const { view, busy, dispatch } = useShop();
  const navigate = useNavigate();
  const product = view.products.find((entry) => entry.id === id);
  const [selection, setSelection] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [photo, setPhoto] = useState(false);
  const [tab, setTab] = useState<'detail' | 'review'>('detail');
  const productId = product?.id;
  useEffect(() => {
    setSelection('');
    setQuantity(1);
    setPhoto(false);
    if (productId) void dispatch({ type: 'view', id: productId });
  }, [productId, dispatch]);
  if (!product)
    return (
      <Page title="Không tìm thấy sản phẩm">
        <Link className="button" to="/san-pham">
          Về danh mục
        </Link>
      </Page>
    );
  const variants = view.skus.filter((sku) => sku.productId === product.id);
  const sku = variants.find((entry) => entry.id === selection) ?? variants[0];
  const count = view.cart.find((line) => line.skuId === sku?.id)?.quantity ?? 0;
  const max = Math.min(99, sku?.stock ?? 0) - count;
  const reviews = view.reviews.filter((review) => review.productId === product.id);
  const liked = view.favorites.includes(product.id);
  async function add(checkout: boolean) {
    if (!sku) return;
    const result = await dispatch(
      { type: 'cart', id: sku.id, quantity: count + quantity },
      'Đã thêm vào giỏ hàng.',
    );
    if (result && checkout) navigate('/gio-hang');
  }
  return (
    <div className="shell page">
      <nav className="crumb" aria-label="Vị trí trang">
        <Link to="/">Trang chủ</Link>
        <ChevronRight size={13} />
        <Link to={`/danh-muc/${product.category}`}>
          {view.groups.find((group) => group.id === product.category)?.name ?? categoryName(product.category)}
        </Link>
        <ChevronRight size={13} />
        <span>{product.name}</span>
      </nav>
      <div className="detail-layout">
        <div className="plain detail-main">
          <div className="product-gallery">
            <div className="thumbs">
              <button type="button" aria-pressed={!photo} onClick={() => setPhoto(false)}>
                <img src={image(product.imageKey ?? product.category)} alt="Xem ảnh sản phẩm" />
              </button>
              <button type="button" aria-pressed={photo} onClick={() => setPhoto(true)}>
                <img src={image(product.imageKey ?? product.category)} alt="Xem ảnh phóng cận" />
              </button>
            </div>
            <div className={`gallery-photo ${photo ? 'zoom' : ''}`}>
              <img
                src={image(product.imageKey ?? product.category)}
                alt={`Minh họa ${product.name}`}
                width="414"
                height="414"
              />
            </div>
            <button
              className="text gallery-like"
              aria-pressed={liked}
              disabled={busy}
              onClick={() =>
                dispatch(
                  { type: 'favorite', id: product.id },
                  liked ? 'Đã bỏ yêu thích.' : 'Đã lưu yêu thích.',
                )
              }
            >
              <Heart size={17} fill={liked ? 'currentColor' : 'none'} />{' '}
              {liked ? 'Bỏ yêu thích' : 'Thêm vào danh sách yêu thích'}
            </button>
          </div>
          <div className="product-detail">
            <Link
              className="brand-label"
              to={`/san-pham?brand=${encodeURIComponent(product.brandId ?? product.brand)}`}
            >
              {product.brand.toUpperCase()}
            </Link>
            <h1>
              {product.name} {product.size}
            </h1>
            <div className="meta">
              <button
                className="text"
                onClick={() => {
                  setTab('review');
                  document.getElementById('product-information')?.scrollIntoView();
                }}
              >
                ★ {reviews.length} đánh giá
              </button>
              <span>Mã sản phẩm {product.id}</span>
            </div>
            {product.formerPrice && (
              <Link to="/uu-dai" className="deal-strip">
                <Zap size={19} fill="currentColor" /> FLASH DEAL MÔ PHỎNG <ChevronRight size={18} />
              </Link>
            )}
            <div className="detail-price">
              <strong>{money(sku?.price ?? product.price)}</strong>
              {product.formerPrice && product.formerPrice > (sku?.price ?? product.price) && (
                <del>{money(product.formerPrice)}</del>
              )}
            </div>
            <div className="deal-note">
              <Gift size={19} /> Có thể áp mã ưu đãi mẫu tại giỏ hàng
            </div>
            <fieldset>
              <legend>Biến thể</legend>
              <div className="row">
                {variants.map((entry) => (
                  <button
                    type="button"
                    className="variant"
                    key={entry.id}
                    aria-pressed={entry.id === sku?.id}
                    onClick={() => {
                      setSelection(entry.id);
                      setQuantity(1);
                    }}
                  >
                    {entry.name}
                    {entry.stock === 0 ? ' · Hết hàng' : ''}
                  </button>
                ))}
              </div>
            </fieldset>
            <p className="stock">
              <MapPin size={16} />{' '}
              {sku?.stock ? `${sku.stock} còn tại kho mô phỏng Bắc Ninh` : 'Biến thể đang hết hàng'}
            </p>
            <div className="row">
              <Quantity value={quantity} max={Math.max(max, 1)} min={1} onChange={setQuantity} />
              <button className="button outline" disabled={busy || quantity > max} onClick={() => add(false)}>
                <ShoppingCart size={18} /> Thêm vào giỏ
              </button>
              <button className="button orange" disabled={busy || quantity > max} onClick={() => add(true)}>
                Mua ngay
              </button>
            </div>
          </div>
        </div>
        <aside className="plain service">
          <h2>Thông tin mua hàng</h2>
          <p>
            <Truck /> Giao hàng tiêu chuẩn hoặc giao nhanh
          </p>
          <p>
            <ShieldCheck /> Thanh toán mô phỏng qua COD hoặc trực tuyến
          </p>
          <p>
            <BadgeCheck /> Đổi trả trong 30 ngày theo điều kiện demo
          </p>
          <Link to="/ho-tro">
            Xem hỗ trợ <ArrowRight size={14} />
          </Link>
        </aside>
      </div>
      <section className="plain section-space" id="product-information">
        <div className="tabbar">
          <button aria-pressed={tab === 'detail'} onClick={() => setTab('detail')}>
            Thông tin sản phẩm
          </button>
          <button aria-pressed={tab === 'review'} onClick={() => setTab('review')}>
            Đánh giá ({reviews.length})
          </button>
        </div>
        {tab === 'detail' ? (
          <>
            <p>{product.description}</p>
            <div className="row">
              {product.concerns.map((concern) => (
                <span key={concern} className="chip">
                  {concern}
                </span>
              ))}
            </div>
          </>
        ) : reviews.length ? (
          reviews.map((review) => (
            <article className="review" key={review.orderId}>
              <strong>
                {review.author} · {'★'.repeat(review.rating)}
              </strong>
              <p>{review.text}</p>
            </article>
          ))
        ) : (
          <p>Chưa có đánh giá sau mua.</p>
        )}
      </section>
      <section className="section-space">
        <div className="section-head">
          <h2>Gợi ý cho bạn</h2>
        </div>
        <Grid
          products={view.suggestions
            .filter((entry) => entry.product.id !== product.id)
            .slice(0, 6)
            .map((entry) => entry.product)}
          reasons={new Map(view.suggestions.map((entry) => [entry.product.id, entry.reason]))}
        />
      </section>
    </div>
  );
}

export function Quantity({
  min,
  max,
  value,
  onChange,
  disabled,
}: {
  min: number;
  max: number;
  value: number;
  onChange: (number: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="quantity">
      <button
        type="button"
        aria-label="Giảm số lượng"
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output aria-label="Số lượng">{value}</output>
      <button
        type="button"
        aria-label="Tăng số lượng"
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
