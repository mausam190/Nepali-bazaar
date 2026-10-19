const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const filename = path.resolve(__dirname, '..', 'admin.ts');
const mod = new Module(filename, module);
mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, filename);
const { validateProduct, isOrderStatus, imageFileError, MAX_IMAGE_BYTES } = mod.exports;
const valid = { category_id: '3c93256b-ab85-4a76-aed0-01e570970801', name: 'Cotton T-shirt', slug: 'cotton-t-shirt', description: 'Everyday cotton T-shirt.', price_npr: '1250', stock: '12', image_url: '', is_active: true };

test('normalizes product form values and only returns editable product fields', () => {
  const { value, errors } = validateProduct({ ...valid, name: ' Cotton T-shirt ', is_admin: true, id: 'untrusted', created_at: 'untrusted' });
  assert.deepEqual(errors, {});
  assert.equal(value.name, 'Cotton T-shirt');
  assert.equal(value.price_npr, 1250);
  assert.equal(value.stock, 12);
  assert.equal(value.image_url, null);
  assert.equal(value.is_admin, undefined);
  assert.equal(value.id, undefined);
  assert.equal(value.created_at, undefined);
});

test('rejects malformed, fractional, negative and overflowing prices and stock', () => {
  for (const field of ['price_npr', 'stock']) {
    for (const value of ['', ' ', '-1', '1.5', '1e3', true, null, [], {}, NaN, Infinity, -1, 1.5, 2147483648]) {
      assert.ok(validateProduct({ ...valid, [field]: value }).errors[field], field + ': ' + String(value));
    }
    assert.ok(validateProduct({ ...valid, [field]: 0 }).value);
  }
});

test('validates required product fields, slugs, image URLs and explicit activity', () => {
  for (const [field, value] of [['name','x'], ['name','a'.repeat(161)], ['category_id','missing'], ['slug','Bad Slug'], ['slug','a--b'], ['slug','../admin'], ['slug',''], ['description','a'.repeat(5001)], ['is_active','true'], ['image_url','javascript:alert(1)'], ['image_url','http://example.com/a.png'], ['image_url','https://name:password@example.com/a.png']]) {
    assert.ok(validateProduct({ ...valid, [field]: value }).errors[field]);
  }
  for (const input of [null, [], 0, 'invalid']) assert.equal(validateProduct(input).value, undefined);
  assert.ok(validateProduct({ ...valid, image_url: 'https://example.com/product.png', is_active: false }).value);
});

test('accepts only supported order statuses and bounded raster image uploads', () => {
  for (const status of ['pending','confirmed','shipped','delivered','cancelled']) assert.equal(isOrderStatus(status), true);
  for (const status of ['paid','refunded','CONFIRMED','',null,{},['pending']]) assert.equal(isOrderStatus(status), false);
  for (const type of ['image/png','image/jpeg','image/webp']) assert.equal(imageFileError({ size: MAX_IMAGE_BYTES, type }), null);
  for (const file of [{ size: 0, type: 'image/png' }, { size: MAX_IMAGE_BYTES + 1, type: 'image/jpeg' }, { size: 50, type: 'image/svg+xml' }, { size: 50, type: 'text/html' }, { size: 50, type: 'toString' }]) assert.ok(imageFileError(file));
});
