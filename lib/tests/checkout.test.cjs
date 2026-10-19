const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

// Use the project's existing TypeScript compiler, without adding a test runner.
const loaded = new Map();
function loadTs(name) {
  const filename = path.resolve(__dirname, '..', name + '.ts');
  if (loaded.has(filename)) return loaded.get(filename).exports;
  const mod = new Module(filename, module);
  mod.filename = filename;
  mod.paths = module.paths;
  const originalRequire = mod.require.bind(mod);
  mod.require = (id) => id === './cart' ? loadTs('cart') : originalRequire(id);
  loaded.set(filename, mod);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, filename);
  return mod.exports;
}
const { validateCheckout } = loadTs('checkout');
const { readStoredCart, getCartDetails } = loadTs('cart');
const productId = 'f4000000-0000-4000-8000-000000000001';
const orderId = 'f4000000-0000-4000-8000-000000000002';
const input = () => ({ requestId: orderId, customer: { name: 'Test Customer', phone: '+977 980-000-0000', address: 'Test ward 1, test street', district: 'Kathmandu' }, items: [{ productId, quantity: 2 }] });

test('normalizes guest checkout and discards all browser price/identity claims', () => {
  const value = input();
  value.total_npr = 1;
  value.user_id = productId;
  value.payment_method = 'online';
  value.items[0].price_npr = 1;
  value.items[0].product_name = 'Spoofed';
  const result = validateCheckout(value);
  assert.equal(result.ok, true);
  assert.equal(result.value.customer.phone, '9800000000');
  assert.deepEqual(result.value.items, [{ productId, quantity: 2 }]);
  assert.deepEqual(Object.keys(result.value).sort(), ['customer', 'items', 'requestId']);
});

test('rejects malformed, empty, duplicate, fractional, negative and excessive carts', () => {
  for (const items of [null, {}, [], [{ productId, quantity: 0 }], [{ productId, quantity: -1 }], [{ productId, quantity: 1.5 }], [{ productId, quantity: 100 }], [{ productId, quantity: '2' }], [{ productId: 'invalid', quantity: 1 }], [{ productId, quantity: 1 }, { productId, quantity: 1 }], Array.from({ length: 51 }, () => ({ productId, quantity: 1 }))]) {
    assert.equal(validateCheckout({ ...input(), items }).ok, false);
  }
});

test('validates required delivery fields, phone and retry token on the server', () => {
  for (const patch of [{ name: '' }, { phone: '123' }, { address: '  ' }, { district: '' }, { name: 'x'.repeat(101) }, { address: 'a\u0000bcd' }]) {
    const value = input(); Object.assign(value.customer, patch);
    assert.equal(validateCheckout(value).ok, false);
  }
  assert.equal(validateCheckout({ ...input(), requestId: 'bad' }).ok, false);
  for (const value of [null, true, 'text', [], {}]) assert.equal(validateCheckout(value).ok, false);
});

test('recovers safely from corrupt storage and keeps only valid unique IDs and quantities', () => {
  for (const value of [null, '{broken', 'null', '[]', '{"version":2,"items":[]}']) assert.deepEqual(readStoredCart(value), []);
  assert.deepEqual(readStoredCart(JSON.stringify({ version: 1, items: [{ productId, quantity: 2, price_npr: 1 }, { productId, quantity: 8 }, { productId: 'bad', quantity: 1 }, { productId: orderId, quantity: -2 }] })), [{ productId, quantity: 2 }]);
});

test('cart display uses fresh catalog prices and identifies missing or insufficient stock', () => {
  const product = { id: productId, name: 'Tea', slug: 'tea', price_npr: 450, stock: 2, image_url: null };
  assert.equal(getCartDetails([{ productId, quantity: 2 }], [product]).total, 900);
  assert.equal(getCartDetails([{ productId, quantity: 2 }], [product]).unavailable, false);
  assert.equal(getCartDetails([{ productId, quantity: 3 }], [product]).unavailable, true);
  assert.equal(getCartDetails([{ productId, quantity: 1 }], []).unavailable, true);
});
