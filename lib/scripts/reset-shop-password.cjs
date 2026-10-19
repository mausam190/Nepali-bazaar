// Invoked by reset-shop-password.ps1. Credentials arrive through stdin only.
const fs = require('node:fs');
const path = require('node:path');

function validateInput(input) {
  if (!input || typeof input.email !== 'string' || !input.email.trim()) {
    throw new Error('An existing shop account email is required.');
  }
  if (typeof input.password !== 'string' || input.password.length < 8 || input.password.length > 128) {
    throw new Error('Use a password between 8 and 128 characters.');
  }
  if (input.password !== input.confirmation) throw new Error('The passwords do not match. Run the command again.');
}

async function resetShopPassword(input, { admin, auth }) {
  validateInput(input);
  const email = input.email.trim().toLowerCase();
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw new Error('Could not look up the shop account. Check connectivity and server configuration.');
  const matches = data.users.filter((user) => user.email?.toLowerCase() === email);
  if (matches.length !== 1) throw new Error('Could not uniquely identify that existing shop account. No password was changed.');
  const account = matches[0];
  if (!account.email_confirmed_at) throw new Error('Confirm the account email before resetting its password.');

  // Update only this user's password. Do not alter roles, confirmation or metadata.
  const updated = await admin.auth.admin.updateUserById(account.id, { password: input.password });
  if (updated.error) {
    throw new Error(updated.error.code === 'weak_password'
      ? 'Choose a stronger password with letters, numbers and symbols, then try again.'
      : 'The password could not be updated. Check connectivity and server configuration.');
  }
  const signedIn = await auth.auth.signInWithPassword({ email: account.email, password: input.password });
  if (signedIn.error || signedIn.data.user?.id !== account.id) {
    throw new Error('The password was updated, but sign-in verification failed. Try the new password on the shop login page.');
  }
  // Close only this verification session, leaving the user's other sessions alone.
  const signedOut = await auth.auth.signOut({ scope: 'local' });
  return { verified: true, verificationSessionClosed: !signedOut.error };
}

async function main() {
  let input;
  try { input = JSON.parse(Buffer.from(fs.readFileSync(0, 'utf8').trim(), 'base64').toString('utf8')); }
  catch { throw new Error('Run reset-shop-password.ps1 to enter the new password privately.'); }
  validateInput(input);
  const root = path.resolve(__dirname, '..', '..');
  require(path.join(root, 'node_modules', '@next', 'env')).loadEnvConfig(root);
  const { createClient } = require(path.join(root, 'node_modules', '@supabase', 'supabase-js'));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const serverKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !publicKey || !serverKey) throw new Error('The Supabase configuration in .env.local is incomplete.');
  const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
  const result = await resetShopPassword(input, {
    admin: createClient(url, serverKey, options),
    auth: createClient(url, publicKey, options),
  });
  console.log('Password updated. Sign-in with the new password was verified.');
  if (!result.verificationSessionClosed) console.log('The temporary verification session could not be closed. It will expire automatically.');
  console.log('Open http://localhost:3000/login?next=%2Fadmin and log in with your new password.');
}

module.exports = { validateInput, resetShopPassword };
if (require.main === module) {
  main().catch((error) => {
    // All expected errors above are deliberately safe; never print API responses,
    // submitted credentials, environment variables, or stack traces.
    const safeErrors = [
      'An existing shop account email is required.',
      'Use a password between 8 and 128 characters.',
      'The passwords do not match. Run the command again.',
      'Could not look up the shop account. Check connectivity and server configuration.',
      'Could not uniquely identify that existing shop account. No password was changed.',
      'Confirm the account email before resetting its password.',
      'Choose a stronger password with letters, numbers and symbols, then try again.',
      'The password could not be updated. Check connectivity and server configuration.',
      'The password was updated, but sign-in verification failed. Try the new password on the shop login page.',
      'Run reset-shop-password.ps1 to enter the new password privately.',
      'The Supabase configuration in .env.local is incomplete.',
    ];
    console.error(safeErrors.includes(error?.message) ? error.message : 'Password reset could not be completed. Check connectivity and try again.');
    process.exitCode = 1;
  });
}
