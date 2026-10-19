const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resetShopPassword } = require('../scripts/reset-shop-password.cjs');

function setup({ updateError = null, loginError = null, users } = {}) {
  const calls = [];
  const input = { email: ' Owner@Example.com ', password: 'Test password only! ', confirmation: 'Test password only! ' };
  const deps = {
    admin: { auth: { admin: {
      listUsers: async () => ({ data: { users: users ?? [{ id: 'owner', email: 'owner@example.com', email_confirmed_at: 'confirmed' }, { id: 'other', email: 'other@example.com', email_confirmed_at: 'confirmed' }] }, error: null }),
      updateUserById: async (id, attributes) => { calls.push({ action: 'update', id, attributes }); return { error: updateError }; },
    } } },
    auth: { auth: {
      signInWithPassword: async (values) => { calls.push({ action: 'login', values }); return { data: { user: { id: 'owner' } }, error: loginError }; },
      signOut: async (values) => { calls.push({ action: 'logout', values }); return { error: null }; },
    } },
  };
  return { calls, input, deps };
}

test('rejects short or mismatched passwords before accessing an account', async () => {
  for (const changed of [{ password: 'short', confirmation: 'short' }, { confirmation: 'different' }]) {
    const { calls, input, deps } = setup();
    await assert.rejects(resetShopPassword({ ...input, ...changed }, deps));
    assert.deepEqual(calls, []);
  }
});

test('updates only the matching account password, verifies it and closes only the verification session', async () => {
  const { calls, input, deps } = setup();
  assert.deepEqual(await resetShopPassword(input, deps), { verified: true, verificationSessionClosed: true });
  assert.deepEqual(calls, [
    { action: 'update', id: 'owner', attributes: { password: input.password } },
    { action: 'login', values: { email: 'owner@example.com', password: input.password } },
    { action: 'logout', values: { scope: 'local' } },
  ]);
});

test('does not change missing, ambiguous or unconfirmed accounts', async () => {
  for (const users of [[], [{ id: 'owner', email: 'owner@example.com' }], [{ id: 'one', email: 'owner@example.com' }, { id: 'two', email: 'owner@example.com' }]]) {
    const { calls, input, deps } = setup({ users });
    await assert.rejects(resetShopPassword(input, deps));
    assert.deepEqual(calls, []);
  }
});

test('distinguishes an unsuccessful update from a failed verification after the update', async () => {
  const failed = setup({ updateError: { code: 'weak_password', message: 'untrusted upstream content' } });
  await assert.rejects(resetShopPassword(failed.input, failed.deps), /Choose a stronger password/);
  assert.equal(failed.calls.length, 1);
  const unverified = setup({ loginError: { code: 'invalid_credentials' } });
  await assert.rejects(resetShopPassword(unverified.input, unverified.deps), /password was updated, but sign-in verification failed/);
});
