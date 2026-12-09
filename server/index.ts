import express, { type NextFunction, type Request, type Response } from 'express';
import { resolve } from 'node:path';
import { ShopError, type Action } from '../shared/commerce';
import { openDatabase } from './database';
import { decodeCover, importImage } from './product-images';

type Store = ReturnType<typeof openDatabase>;
const cookie = { httpOnly: true, sameSite: 'strict' as const, maxAge: 86400000, path: '/' };
const token = (req: Request) =>
  req.headers.cookie
    ?.split(';')
    .map((value) => value.trim())
    .find((value) => value.startsWith('hbn_session='))
    ?.slice(12) ?? '';
function field(value: unknown, min: number, max: number) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max)
    throw new ShopError('Thông tin nhập chưa hợp lệ.');
  return value.trim();
}

export function createServer(store: Store) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.get('host') ?? '')) {
      res.sendStatus(403);
      return;
    }
    next();
  });
  app.use(
    '/api',
    (req, res, next) => {
      res.set('Cache-Control', 'no-store');
      if (req.method !== 'GET' && req.get('origin') && req.get('origin') !== `http://${req.get('host')}`) {
        res.sendStatus(403);
        return;
      }
      next();
    },
  );

  function adminActor(req: Request) {
    const id = store.actorFor(token(req));
    if (!id || !store.isAdmin(id)) throw new ShopError('Chức năng dành cho quản trị.', 403);
    return id;
  }
  function requireAdmin(req: Request, _res: Response, next: NextFunction) {
    adminActor(req);
    next();
  }
  app.post('/api/product-images/import', requireAdmin, express.json({ limit: '4kb' }), async (req, res) => {
    const { bytes, type } = await importImage(field(req.body?.url, 8, 2048));
    res.type(type).send(bytes);
  });
  app.post('/api/product-images/save', requireAdmin, express.json({ limit: '768kb' }), (req, res) => {
    const action = req.body?.action as Action | undefined;
    if (action?.type !== 'saveProduct') throw new ShopError('Thao tác lưu ảnh không hợp lệ.');
    res.json(store.apply(adminActor(req), action, decodeCover(req.body?.image)));
  });
  app.get('/api/product-images/:id/:revision', (req, res) => {
    const bytes = store.productImage(req.params.id, req.params.revision, store.actorFor(token(req)));
    if (!bytes) {
      res.sendStatus(404);
      return;
    }
    res.type('image/webp').send(Buffer.from(bytes));
  });
  app.use('/api', express.json({ limit: '64kb' }));

  function actor(req: Request, res: Response) {
    const existing = store.actorFor(token(req));
    if (existing) return existing;
    const guest = store.startGuest();
    res.cookie('hbn_session', guest.token, cookie);
    return guest.actor;
  }
  app.get('/api/state', (req, res) => {
    res.json(store.state(actor(req, res)));
  });
  app.post('/api/login', (req, res) => {
    const session = store.login(field(req.body?.id, 3, 32).toLowerCase(), field(req.body?.password, 8, 100));
    if (store.actorFor(token(req))) store.logout(token(req));
    res.cookie('hbn_session', session.token, cookie).json(store.state(session.actor));
  });
  app.post('/api/register', (req, res) => {
    const id = field(req.body?.id, 3, 32).toLowerCase();
    if (!/^[a-z0-9-]+$/.test(id)) throw new ShopError('Tài khoản mẫu chỉ dùng chữ thường, số và gạch ngang.');
    const session = store.register(id, field(req.body?.name, 2, 50), field(req.body?.password, 8, 100));
    if (store.actorFor(token(req))) store.logout(token(req));
    res.cookie('hbn_session', session.token, cookie).json(store.state(session.actor));
  });
  app.post('/api/logout', (req, res) => {
    if (store.actorFor(token(req))) store.logout(token(req));
    const guest = store.startGuest();
    res.cookie('hbn_session', guest.token, cookie).json(store.state(guest.actor));
  });
  app.post('/api/action', (req, res) => {
    if (!req.body || typeof req.body.type !== 'string') throw new ShopError('Thao tác không hợp lệ.');
    res.json(store.apply(actor(req, res), req.body as Action));
  });
  app.post('/api/lookup', (req, res) => {
    res.json(store.lookup(field(req.body?.id, 3, 40), field(req.body?.lookup, 4, 30)));
  });
  app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'API không tồn tại.' });
  });
  app.use(express.static(resolve('dist')));
  app.get('/', (_req, res) => {
    res.status(503).send('Chạy npm run build trước khi mở bản local.');
  });
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof ShopError) {
      res.status(error.status).json({ message: error.message });
      return;
    }
    if (
      error instanceof SyntaxError ||
      (typeof error === 'object' && error !== null && 'status' in error && error.status === 413)
    ) {
      res.status(400).json({ message: 'Dữ liệu yêu cầu không hợp lệ.' });
      return;
    }
    console.error(error);
    res.status(500).json({ message: 'Máy chủ gặp lỗi.' });
  });
  return app;
}

if (process.env.HBN_TEST !== '1') {
  const db = openDatabase(process.env.HBN_DB);
  const port = Number(process.env.HBN_PORT ?? 4175);
  const app = createServer(db);
  app.listen(port, '127.0.0.1', () => console.log(`Hasaki Bắc Ninh demo: http://127.0.0.1:${port}/`));
}
