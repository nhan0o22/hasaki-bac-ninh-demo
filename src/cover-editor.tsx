import { useEffect, useRef, useState } from 'react';
import type { Product } from '../shared/catalog';
import { getLinkedImage, isPages } from './data';
import { ProductPhoto } from './product-photo';

async function normalizeImage(source: Blob) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(source.type)) {
    throw new Error('Chọn ảnh JPG, PNG hoặc WebP.');
  }
  if (!source.size || source.size > 5 * 1024 * 1024) throw new Error('Ảnh nguồn phải từ 1 byte đến 5 MB.');
  const bitmap = await createImageBitmap(source);
  try {
    const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Trình duyệt không xử lý được ảnh.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.86, 0.66]) {
      const result = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
      if (result?.type === 'image/webp' && result.size <= 512 * 1024) return result;
    }
    throw new Error('Không thể tạo ảnh WebP dưới 512 KB. Hãy thử ảnh nhỏ hơn.');
  } finally {
    bitmap.close();
  }
}

export function CoverEditor({ product, cover, working, onChange, onWorking }: {
  product: Product;
  cover: Blob | null | undefined;
  working: boolean;
  onChange: (cover: Blob | null) => void;
  onWorking: (working: boolean) => void;
}) {
  const [preview, setPreview] = useState('');
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const linkInput = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!cover) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(cover);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [cover]);
  async function prepare(source: (signal: AbortSignal) => Promise<Blob>) {
    controller.current?.abort();
    const { signal } = (controller.current = new AbortController());
    onWorking(true);
    setError('');
    try {
      const processed = await normalizeImage(await source(signal));
      if (!signal.aborted) {
        onChange(processed);
        clearLink();
      }
    } catch (error) {
      if (!signal.aborted) setError(error instanceof Error && error.name !== 'InvalidStateError'
        ? error.message : 'Tệp ảnh bị lỗi hoặc không thể mở.');
    } finally {
      if (!signal.aborted) onWorking(false);
    }
  }
  function clearLink() {
    setLink('');
    linkInput.current?.setCustomValidity('');
  }
  function importLink() {
    if (link.trim() && !working) void prepare((signal) => getLinkedImage(link.trim(), signal));
  }
  return (
    <fieldset className="cover-editor">
      <legend>Ảnh sản phẩm</legend>
      <div className="cover-preview">
        {preview ? <img src={preview} alt="Xem trước ảnh sản phẩm" />
          : <ProductPhoto product={cover === null ? { ...product, cover: undefined } : product} alt="Ảnh sản phẩm hiện tại" />}
      </div>
      <div className="fields">
        <label>
          Tải ảnh từ máy
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={working} onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void prepare(async () => file);
          }} />
        </label>
        {!isPages && (
          <div className="cover-link">
            <label>
              Dán link ảnh
              <input ref={linkInput} type="text" inputMode="url" autoComplete="off" maxLength={2048} placeholder="https://…"
                value={link} disabled={working} onChange={(event) => {
                  const value = event.currentTarget.value;
                  setLink(value);
                  event.currentTarget.setCustomValidity(value.trim() ? 'Bấm Nhập ảnh để xem trước ảnh từ link.' : '');
                }} onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  importLink();
                }} />
            </label>
            <button className="button outline small" type="button" disabled={working || !link.trim()}
              onClick={importLink}>
              Nhập ảnh
            </button>
          </div>
        )}
        <small>JPG, PNG hoặc WebP · tối đa 5 MB</small>
        {working && <small role="status">Đang chuẩn bị ảnh…</small>}
        {error && <small className="admin-danger" role="alert">{error}</small>}
        {cover !== null && (cover || product.cover) && (
          <button className="text" type="button" disabled={working} onClick={() => {
            onChange(null);
            setError('');
            clearLink();
          }}>Dùng ảnh mặc định</button>
        )}
      </div>
    </fieldset>
  );
}
