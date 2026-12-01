import { withITAccess } from '@/lib/smki-api-access';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const runtime = 'nodejs';

const PASSWORD_STRONG_REGEX = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]).+$/;
const PROFILE_PASSWORD_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
const LIMIT_MESSAGE = 'Sorry, you have reached your limit; you can only change your password once a month.';

function fail(error: string, status: number, code?: string) {
  return Response.json({ error, ...(code ? { code } : {}) }, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

async function handlePOST(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return fail('Please log in to change your password.', 401, 'AUTH_REQUIRED');

  let body: { newPassword?: unknown; confirmPassword?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return fail('Request body must be valid JSON.', 400, 'INVALID_BODY');
  }

  const password = typeof body.newPassword === 'string' ? body.newPassword : '';
  const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
  if (!password) return fail('New password are required.', 400, 'NEW_PASSWORD_REQUIRED');
  const passwordForPolicy = password.trim();
  if (passwordForPolicy.length < 8) return fail('The password must be at least 8 characters long.', 400, 'PASSWORD_TOO_SHORT');
  if (passwordForPolicy.length > 15) return fail('Password cannot exceed 15 characters.', 400, 'PASSWORD_TOO_LONG');
  if (!PASSWORD_STRONG_REGEX.test(passwordForPolicy)) {
    return fail('The password must contain a combination of letters, numbers, and special characters.', 400, 'PASSWORD_WEAK');
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return fail('Password change service is unavailable. Please try again later.', 500);

  try {
    const authClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user || !user.email) return fail('Please log in to change your password.', 401, 'AUTH_REQUIRED');

    const admin = getSupabaseAdmin();
    const { data: register, error: registerError } = await admin
      .from('b2_register')
      .select('id, auth_user_id, email, password, is_active')
      .eq('id', user.id)
      .maybeSingle();
    if (registerError) {
      console.error('Profile password account lookup failed.', { code: registerError.code });
      return fail('Account could not be checked. Please try again.', 500, 'ACCOUNT_LOOKUP_FAILED');
    }
    if (
      !register
      || register.email?.trim().toLowerCase() !== user.email.trim().toLowerCase()
      || (register.auth_user_id && register.auth_user_id !== user.id)
    ) return fail('No matching PISD-B account was found for this login.', 404, 'REGISTER_NOT_FOUND');
    if (register.is_active === false) return fail('This account is inactive. Contact HR Admin.', 403, 'ACCOUNT_INACTIVE');
    if (register.password === password) {
      return fail('You used this password recently, Try a different password', 409, 'PASSWORD_REUSED');
    }
    if (!confirmPassword) return fail('Confirm password are required.', 400, 'CONFIRM_PASSWORD_REQUIRED');
    if (password !== confirmPassword) {
      return fail('The confirmed password does not match the new password.', 400, 'PASSWORD_MISMATCH');
    }

    const lastChanged = user.app_metadata?.profile_password_changed_at;
    if (typeof lastChanged === 'string') {
      const lastChangedAt = Date.parse(lastChanged);
      if (Number.isFinite(lastChangedAt) && Date.now() - lastChangedAt < PROFILE_PASSWORD_COOLDOWN_MS) {
        return fail(LIMIT_MESSAGE, 429, 'PROFILE_PASSWORD_MONTHLY_LIMIT');
      }
    }

    // This marker applies only to this profile-change endpoint; the face-reset flow doesn't check it.
    const previousAppMetadata = user.app_metadata ?? {};
    const changedAt = new Date().toISOString();
    const { error: markerError } = await admin.auth.admin.updateUserById(user.id, {
      app_metadata: { ...previousAppMetadata, profile_password_changed_at: changedAt },
    });
    if (markerError) {
      console.error('Profile password monthly marker could not be saved.');
      return fail('Password could not be updated. Please try again.', 500, 'PASSWORD_LIMIT_MARKER_FAILED');
    }

    const { data: updatedRegister, error: updateError } = await admin
      .from('b2_register')
      .update({ password })
      .eq('id', user.id)
      .select('id')
      .maybeSingle();
    if (updateError || !updatedRegister) {
      await admin.auth.admin.updateUserById(user.id, { app_metadata: previousAppMetadata });
      console.error('Profile password B2 update failed.', { code: updateError?.code });
      return fail('Password could not be updated. Please try again.', 500, 'PASSWORD_UPDATE_FAILED');
    }

    return Response.json({ ok: true }, {
      headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch {
    console.error('Profile password change service failed.');
    return fail('Password change service is unavailable. Please try again later.', 500, 'SERVICE_UNAVAILABLE');
  }
}

export const POST = withITAccess(handlePOST);
