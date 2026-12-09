import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { categories, type Brand, type CatalogGroup } from '../shared/catalog';
import type { ManagedItem, ShopView } from '../shared/commerce';
import { useShop } from './session';

export type AdminData = NonNullable<ShopView['admin']>;
export interface ListControl {
  search: string;
  filter: string;
  page: number;
}
export const emptyList: ListControl = { search: '', filter: '', page: 1 };
export const pageSize = 12;

export function ListBar({
  label,
  control,
  setControl,
  filters,
}: {
  label: string;
  control: ListControl;
  setControl: (next: ListControl) => void;
  filters: [string, string][];
}) {
  return (
    <div className="admin-toolbar">
      <label>
        {label}
        <input
          type="search"
          value={control.search}
          onChange={(event) => setControl({ ...control, search: event.target.value, page: 1 })}
          placeholder="Nhập tên hoặc mã"
        />
      </label>
      <label>
        Trạng thái
        <select
          value={control.filter}
          onChange={(event) => setControl({ ...control, filter: event.target.value, page: 1 })}
        >
          <option value="">Tất cả</option>
          {filters.map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function pageOf<T>(rows: T[], control: ListControl) {
  const total = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(control.page, total);
  return { rows: rows.slice((page - 1) * pageSize, page * pageSize), total, page, count: rows.length };
}

export function ListPager({
  result,
  onPage,
}: {
  result: { total: number; page: number; count: number };
  onPage: (next: number) => void;
}) {
  return (
    <div className="admin-pager" aria-label="Phân trang">
      <span>{result.count} kết quả</span>
      {result.total > 1 && (
        <div className="row">
          <button
            type="button"
            className="button outline small"
            disabled={result.page === 1}
            onClick={() => onPage(result.page - 1)}
          >
            Trang trước
          </button>
          <span>
            {result.page} / {result.total}
          </span>
          <button
            type="button"
            className="button outline small"
            disabled={result.page === result.total}
            onClick={() => onPage(result.page + 1)}
          >
            Trang sau
          </button>
        </div>
      )}
    </div>
  );
}

export function AdminDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const { notice } = useShop();
  const firstNotice = useRef(notice);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog
      className="admin-dialog"
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="admin-dialog-title">
        <h2>{title}</h2>
        <button className="icon-button" type="button" aria-label="Đóng biểu mẫu" onClick={close}>
          <X size={19} />
        </button>
      </div>
      <div className="admin-dialog-body">
        {notice?.error && notice !== firstNotice.current && (
          <p className="admin-error" role="alert">
            {notice.message}
          </p>
        )}
        {children}
      </div>
    </dialog>
  );
}

export function ItemActions({
  kind,
  id,
  active,
  referenced,
  edit,
}: {
  kind: ManagedItem;
  id: string;
  active: boolean;
  referenced: boolean;
  edit?: () => void;
}) {
  const { busy, dispatch } = useShop();
  return (
    <div className="admin-item-actions">
      {edit && (
        <button className="button outline small" aria-label={`Sửa ${id}`} onClick={edit}>
          Sửa
        </button>
      )}
      <details>
        <summary>
          Thao tác<span className="sr-only"> {id}</span>
        </summary>
        <div className="admin-action-menu">
          <button
            className="text"
            disabled={busy}
            onClick={(event) => {
              event.currentTarget.closest('details')?.removeAttribute('open');
              void dispatch(
                { type: 'catalogVisibility', kind, id, active: !active },
                active ? 'Đã lưu trữ mục.' : 'Đã khôi phục mục.',
              );
            }}
          >
            {active ? 'Ẩn và lưu trữ' : 'Khôi phục hiển thị'}
          </button>
          {!referenced && (
            <button
              className="text admin-danger"
              disabled={busy}
              onClick={(event) => {
                event.currentTarget.closest('details')?.removeAttribute('open');
                if (confirm(`Xóa vĩnh viễn ${id}?`))
                  void dispatch({ type: 'deleteCatalogItem', kind, id }, 'Đã xử lý mục đã chọn.');
              }}
            >
              Xóa vĩnh viễn
            </button>
          )}
        </div>
      </details>
    </div>
  );
}

type Editor =
  | { type: 'group'; item: CatalogGroup; create: boolean }
  | { type: 'brand'; item: Brand; create: boolean };

export function CatalogEditor({
  type,
  admin,
  result,
  onPage,
}: {
  type: Editor['type'];
  admin: AdminData;
  result: ReturnType<typeof pageOf<Brand | CatalogGroup>>;
  onPage: (next: number) => void;
}) {
  const { busy, dispatch } = useShop();
  const [editor, setEditor] = useState<Editor>();
  const name = type === 'group' ? 'danh mục' : 'thương hiệu';
  const close = () => setEditor(undefined);
  function start(item?: Brand | CatalogGroup) {
    if (type === 'group')
      setEditor({
        type,
        item: item && 'asset' in item ? { ...item } : { id: '', name: '', asset: 'face', active: true },
        create: !item,
      });
    else setEditor({ type, item: item ? { ...item } : { id: '', name: '', active: true }, create: !item });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    const form = new FormData(event.currentTarget);
    const item = {
      ...editor.item,
      id: editor.create ? String(form.get('id')).trim() : editor.item.id,
      name: String(form.get('name')).trim(),
    };
    const updated =
      editor.type === 'group'
        ? await dispatch(
            {
              type: 'saveGroup',
              group: { ...item, asset: String(form.get('asset')) as CatalogGroup['asset'] },
              create: editor.create,
            },
            'Đã lưu danh mục.',
          )
        : await dispatch({ type: 'saveBrand', brand: item, create: editor.create }, 'Đã lưu thương hiệu.');
    if (updated) close();
  }
  return (
    <>
      <div className="section-head">
        <h2>{type === 'group' ? 'Danh mục' : 'Thương hiệu'}</h2>
        <button type="button" className="button small" onClick={() => start()}>
          Thêm {name}
        </button>
      </div>
      {editor && (
        <AdminDialog title={`${editor.create ? 'Thêm' : 'Sửa'} ${name}`} close={close}>
          <form className="admin-form fields" onSubmit={save}>
            <label>
              Mã cố định
              <input
                name="id"
                defaultValue={editor.item.id}
                disabled={!editor.create}
                minLength={2}
                maxLength={70}
                required
              />
            </label>
            <label>
              Tên {name}
              <input
                name="name"
                defaultValue={editor.item.name}
                minLength={2}
                maxLength={type === 'group' ? 80 : 70}
                required
              />
            </label>
            {editor.type === 'group' && (
              <label>
                Ảnh và biểu tượng
                <select name="asset" defaultValue={editor.item.asset}>
                  {categories.map((entry) => (
                    <option value={entry.id} key={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button className="button" disabled={busy}>
              Lưu {name}
            </button>
          </form>
        </AdminDialog>
      )}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Tên</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((item) => (
              <tr key={item.id}>
                <th scope="row">
                  {item.name}
                  <small>{item.id}</small>
                </th>
                <td>{item.active ? 'Hiển thị' : 'Lưu trữ'}</td>
                <td>
                  <ItemActions
                    kind={type}
                    id={item.id}
                    active={item.active}
                    referenced={admin.references[type].includes(item.id)}
                    edit={() => start(item)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ListPager result={result} onPage={onPage} />
    </>
  );
}
