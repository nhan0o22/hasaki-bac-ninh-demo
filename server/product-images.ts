import { Resolver } from 'node:dns/promises';
import { request } from 'node:https';
import { BlockList, isIP } from 'node:net';
import { ShopError } from '../shared/commerce';

export const maxSourceBytes = 5 * 1024 * 1024;
export const maxCoverBytes = 512 * 1024;
const resolver = new Resolver({ timeout: 2500, tries: 1 });
const nonPublic = new BlockList();
for (const [network, length] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3],
] as const) nonPublic.addSubnet(network, length, 'ipv4');

function imageType(bytes: Buffer, type: string) {
  if (type === 'image/jpeg') return bytes.length >= 4 && bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
  if (type === 'image/png') return bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  return type === 'image/webp' && bytes.length >= 20 && bytes.toString('ascii', 0, 4) === 'RIFF'
    && bytes.readUInt32LE(4) === bytes.length - 8 && bytes.toString('ascii', 8, 12) === 'WEBP'
    && ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16));
}

export function decodeCover(value: unknown) {
  if (value === null) return null;
  if (typeof value !== 'string' || value.length > Math.ceil(maxCoverBytes / 3) * 4) {
    throw new ShopError('Ảnh sau xử lý vượt quá 512 KB.');
  }
  const bytes = Buffer.from(value, 'base64');
  if (bytes.length > maxCoverBytes || bytes.toString('base64') !== value || !imageType(bytes, 'image/webp')) {
    throw new ShopError('Tệp ảnh WebP không hợp lệ.');
  }
  return bytes;
}

export async function importImage(input: string) {
  const signal = AbortSignal.timeout(10_000);
  let next = input;
  try {
    for (let redirects = 0; redirects <= 3; redirects += 1) {
      const url = new URL(next);
      if (url.protocol !== 'https:' || url.port || url.username || url.password
        || !url.hostname.includes('.') || isIP(url.hostname) || url.hostname.endsWith('.')) {
        throw new ShopError('Dùng link HTTPS trực tiếp từ một nguồn ảnh công khai.');
      }
      const addresses = await resolver.resolve4(url.hostname);
      if (!addresses.length || addresses.some((ip) => nonPublic.check(ip, 'ipv4'))) {
        throw new ShopError('Nguồn ảnh phải có địa chỉ mạng công khai.');
      }
      const result = await download(url, addresses[0], signal);
      if ('redirect' in result) next = new URL(result.redirect, url).href;
      else return result;
    }
    throw new ShopError('Link ảnh chuyển hướng quá nhiều lần.');
  } catch (error) {
    if (error instanceof ShopError) throw error;
    throw new ShopError('Không tải được ảnh từ link. Kiểm tra link hoặc chọn tệp ảnh.', 422);
  }
}

function download(url: URL, address: string, signal: AbortSignal) {
  return new Promise<{ redirect: string } | { bytes: Buffer; type: string }>((resolve, reject) => {
    const req = request({
      hostname: address,
      servername: url.hostname,
      path: url.pathname + url.search,
      headers: { Host: url.hostname, Accept: 'image/jpeg,image/png,image/webp', 'Accept-Encoding': 'identity' },
      agent: false,
      signal,
    }, (res) => {
      const status = res.statusCode ?? 0;
      if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
        resolve({ redirect: res.headers.location });
        res.destroy();
        return;
      }
      const type = (res.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
      if (status !== 200 || !['image/webp', 'image/jpeg', 'image/png'].includes(type)) {
        reject(new ShopError('Link phải dẫn trực tiếp đến ảnh JPG, PNG hoặc WebP.', 422));
        res.destroy();
        return;
      }
      const oversized = () => new ShopError('Ảnh nguồn vượt quá 5 MB.', 413);
      if (Number(res.headers['content-length']) > maxSourceBytes) {
        reject(oversized());
        res.destroy();
        return;
      }
      const chunks: Buffer[] = [];
      let length = 0;
      res.on('error', reject);
      res.on('data', (chunk: Buffer) => {
        length += chunk.length;
        if (length > maxSourceBytes) {
          reject(oversized());
          res.destroy();
          return;
        }
        chunks.push(chunk);
      });
      res.on('end', () => {
        const bytes = Buffer.concat(chunks, length);
        if (imageType(bytes, type)) resolve({ bytes, type });
        else reject(new ShopError('Nội dung tại link không phải ảnh phù hợp.', 422));
      });
    });
    req.on('error', reject);
    req.end();
  });
}
