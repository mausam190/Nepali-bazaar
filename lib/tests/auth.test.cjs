const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const filename = path.resolve(__dirname, '..', 'auth.ts');
const mod = new Module(filename, module);
mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, filename);
const { safeAuthDestination, validateAuthFields, authErrorMessage } = mod.exports;

test('allows only intended local destinations after login or confirmation', () => {
  for (const value of ['/', '/checkout', '/cart', '/account/orders', '/admin', '/admin/products', '/admin/orders']) assert.equal(safeAuthDestination(value), value);
  for (const value of [undefined, null, ['https://example.com'], 'https://example.com', '//example.com', '/\\example.com', '%2F%2Fexample.com', '/auth/logout', '/account/orders?next=//example.com']) assert.equal(safeAuthDestination(value), '/account/orders');
});

test('signup validates name, email and password without trimming the password', () => {
  const valid = { fullName: 'Test Customer', email: 'customer@example.com', password: 'strong password ' };
  assert.deepEqual(validateAuthFields('signup', valid), {});
  for (const [field, value] of [['fullName',''], ['fullName','x'.repeat(101)], ['email','invalid'], ['email','a b@example.com'], ['password','short'], ['password','x'.repeat(129)]]) assert(validateAuthFields('signup', { ...valid, [field]: value })[field]);
  assert.deepEqual(validateAuthFields('login', { fullName: '', email: valid.email, password: 'legacy' }), {});
});

test('auth messages are safe and explain confirmation and rate-limit failures', () => {
  assert.match(authErrorMessage('email_not_confirmed'), /Confirm your email/);
  assert.match(authErrorMessage('over_email_send_rate_limit'), /wait/);
  assert.equal(authErrorMessage('a secret upstream error'), 'We could not complete this request. Please try again.');
});
