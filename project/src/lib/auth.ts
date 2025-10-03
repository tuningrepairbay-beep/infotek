import { supabase } from './supabase';
import type { User } from './supabase';
import { generateDeviceFingerprint } from './fingerprint';

export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function login(username: string, password: string): Promise<User | null> {
  const hashedPassword = await hashPassword(password);

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('username', username)
    .eq('password', hashedPassword)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  if (data.trial_expires_at && new Date(data.trial_expires_at) < new Date()) {
    await supabase
      .from('users')
      .update({ is_blocked: true })
      .eq('id', data.id);

    throw new Error('Trial period has expired. Account has been blocked.');
  }

  if (data.is_blocked) {
    throw new Error('Account has been blocked. Please contact an administrator.');
  }

  await supabase.rpc('set_user_context', { user_id: data.id });

  const userAgent = navigator.userAgent;
  const deviceFingerprint = await generateDeviceFingerprint();
  const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-session`;

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId: data.id,
        userAgent: userAgent,
        deviceFingerprint: deviceFingerprint
      })
    });

    const result = await response.json();

    if (result.conflict) {
      throw new Error('Another session is already active on a different device. Only one active session is allowed.');
    }

    console.log('Session creation response:', result);
  } catch (err) {
    console.error('Error creating session:', err);
    throw err;
  }

  return data;
}

export async function createUser(username: string, password: string, isAdmin: boolean = false): Promise<User | null> {
  const hashedPassword = await hashPassword(password);

  const { data, error } = await supabase
    .from('users')
    .insert({
      username,
      password: hashedPassword,
      is_admin: isAdmin
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating user:', error);
    return null;
  }

  return data;
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<boolean> {
  const currentHashedPassword = await hashPassword(currentPassword);

  const { data: user, error: verifyError } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .eq('password', currentHashedPassword)
    .maybeSingle();

  if (verifyError || !user) {
    throw new Error('Current password is incorrect');
  }

  const newHashedPassword = await hashPassword(newPassword);

  const { error: updateError } = await supabase
    .from('users')
    .update({ password: newHashedPassword })
    .eq('id', userId);

  if (updateError) {
    console.error('Error updating password:', updateError);
    return false;
  }

  return true;
}
