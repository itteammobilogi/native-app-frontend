import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  forgotPassword,
  isEmail,
  isValidMobile,
  loginWithPassword,
  register,
  resetPassword,
  sendLoginOtp,
  verifyForgotOtp,
  verifyLoginOtp,
  verifyRegisterOtp,
  type LoginResponse,
} from '@/core/api/auth';
import { errorMessage } from '@/core/api/client';
import { useAuth } from '@/core/auth/AuthContext';
import { Button, IconButton, tap } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Glass } from '@/ui/Glass';
import { Input } from '@/ui/Input';
import { LogoLockup } from '@/ui/Logo';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { radius, usePalette } from '@/ui/theme';
import { useToast } from '@/ui/Toast';

type Mode = 'signup' | 'otp' | 'password' | 'forgot';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { completeLogin } = useAuth();
  const { next, mode: initialMode } = useLocalSearchParams<{ next?: string; mode?: string }>();
  const [mode, setMode] = useState<Mode>(initialMode === 'signup' ? 'signup' : 'otp');
  // Set when the OTP tab finds the number unregistered: sign-up opens with it filled in.
  const [signupMobile, setSignupMobile] = useState('');

  const toSignup = (mobile: string) => {
    setSignupMobile(mobile);
    setMode('signup');
    toast('This number is not registered yet. Create your account to continue.', 'info');
  };

  const finish = async (res: LoginResponse) => {
    await completeLogin(res);
    // A deactivated account can still sign in, but only to restore itself.
    if (res.account_status === 'deactivated') {
      toast('This account is scheduled for deletion. Restore it to continue.', 'info');
      return router.replace('/delete-account');
    }
    // Older OTP sign-ups saved only the mobile number: ask for the name now.
    if (!res.user?.name?.trim()) {
      toast('Add your name to finish setting up your account.', 'info');
      return router.replace('/profile-edit');
    }
    toast(res.isNewUser ? 'Welcome to ZillyBuy!' : `Welcome back${res.user?.name ? `, ${res.user.name.split(' ')[0]}` : ''}!`, 'success');
    if (next) router.replace(next as Href);
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 24, flexGrow: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <IconButton icon="close" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          </View>

          <View style={{ alignItems: 'center', marginTop: 12, marginBottom: 28, gap: 12 }}>
            <LogoLockup height={40} style={{ marginBottom: 8 }} />
            <Text variant="display">
              {mode === 'forgot' ? 'Reset password' : mode === 'signup' ? 'Create account' : 'Login'}
            </Text>
            <Text tone="muted" style={{ textAlign: 'center' }}>
              {mode === 'forgot'
                ? "We'll send an OTP to your registered mobile."
                : mode === 'signup'
                  ? 'Sign up once, then login with your mobile and password.'
                  : 'Shop from thousands of sellers on ONDC.'}
            </Text>
          </View>

          {mode !== 'forgot' && (
            <Segmented value={mode === 'signup' ? 'signup' : 'login'} onChange={(v) => setMode(v === 'signup' ? 'signup' : 'otp')} />
          )}

          {(mode === 'otp' || mode === 'password') && (
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 16 }}>
              <Chip label="Mobile OTP" active={mode === 'otp'} onPress={() => setMode('otp')} />
              <Chip label="Password" active={mode === 'password'} onPress={() => setMode('password')} />
            </View>
          )}

          <Glass radius={radius.xl} style={{ padding: 20, gap: 16 }}>
            {mode === 'signup' && (
              <SignupForm key={signupMobile} initialMobile={signupMobile} onDone={finish} onLogin={() => setMode('otp')} />
            )}
            {mode === 'otp' && <OtpForm onDone={finish} onNotRegistered={toSignup} />}
            {mode === 'password' && <PasswordForm onDone={finish} onForgot={() => setMode('forgot')} />}
            {mode === 'forgot' && <ForgotForm onDone={() => setMode('password')} />}
          </Glass>

          {mode !== 'forgot' && (
            <Text tone="muted" style={{ textAlign: 'center', marginTop: 16 }}>
              {mode === 'signup' ? 'Already have an account? ' : 'New to ZillyBuy? '}
              <Text
                tone="primary"
                style={{ fontWeight: '700' }}
                onPress={() => setMode(mode === 'signup' ? 'otp' : 'signup')}
                suppressHighlighting>
                {mode === 'signup' ? 'Login' : 'Create an account'}
              </Text>
            </Text>
          )}

          {mode === 'forgot' && (
            <Button title="Back to login" variant="ghost" onPress={() => setMode('password')} style={{ marginTop: 8 }} />
          )}

          <View style={{ flex: 1 }} />
          <Text variant="caption" tone="faint" style={{ textAlign: 'center', marginTop: 24 }}>
            By continuing you agree to ZillyBuy’s Terms of Use and Privacy Policy.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

// Create account (left) | Login (right).
function Segmented({ value, onChange }: { value: 'signup' | 'login'; onChange: (v: 'signup' | 'login') => void }) {
  const t = usePalette();
  const items = [
    { key: 'signup', label: 'Create account' },
    { key: 'login', label: 'Login' },
  ] as const;
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        padding: 4,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: t.glassBorder,
        backgroundColor: t.glassFill,
        marginBottom: 16,
      }}>
      {items.map((it) => {
        const active = value === it.key;
        return (
          <Pressable
            key={it.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (active) return;
              tap();
              onChange(it.key);
            }}
            style={{
              flex: 1,
              height: 40,
              borderRadius: radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? t.primary : 'transparent',
            }}>
            <Text variant="label" style={{ fontWeight: '700', color: active ? '#FFFFFF' : t.text }}>
              {it.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function useCountdown() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);
  return [left, setLeft] as const;
}

// OTP login for registered numbers only. An unknown number gets no SMS and is
// sent to Create account instead, so no mobile-only accounts get created.
function OtpForm({
  onDone,
  onNotRegistered,
}: {
  onDone: (r: LoginResponse) => Promise<void>;
  onNotRegistered: (mobile: string) => void;
}) {
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [left, setLeft] = useCountdown();

  // The server only answers once the SMS gateway has (several seconds), so the
  // OTP box opens straight away and the request finishes in the background.
  // On failure it closes again with the error under the number.
  const send = async () => {
    if (!isValidMobile(mobile)) return setError('Enter a valid 10-digit mobile number');
    setError('');
    setSent(true);
    setSending(true);
    // Resend waits a minute so the SMS has time to arrive (the server's own
    // cooldown is 30 s, so it never refuses a resend at this point). The OTP
    // itself stays valid for 10 minutes.
    setLeft(60);
    try {
      await sendLoginOtp(mobile);
    } catch (e: any) {
      const msg = errorMessage(e);
      // 429: an OTP is already on its way, so keep the box open.
      if (e?.response?.status !== 429) {
        setSent(false);
        setLeft(0);
      }
      if (e?.response?.status === 400 && /not found/i.test(msg)) {
        setError('');
        return onNotRegistered(mobile);
      }
      setError(msg);
    } finally {
      setSending(false);
    }
  };

  const verify = async () => {
    if (!/^\d{6}$/.test(otp)) return setError('Enter the 6-digit OTP');
    setBusy(true);
    setError('');
    try {
      await onDone(await verifyLoginOtp(mobile, otp));
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <>
      <Input
        label="Mobile number"
        prefix="+91"
        icon="call-outline"
        keyboardType="phone-pad"
        maxLength={10}
        value={mobile}
        onChangeText={(v) => {
          setMobile(v.replace(/\D/g, ''));
          if (sent) setSent(false);
        }}
        placeholder="10-digit number"
        autoComplete="tel"
        textContentType="telephoneNumber"
        error={!sent ? error : undefined}
      />
      {sent && (
        <Input
          label="OTP"
          icon="keypad-outline"
          keyboardType="number-pad"
          maxLength={6}
          value={otp}
          onChangeText={(v) => setOtp(v.replace(/\D/g, ''))}
          placeholder="6-digit code"
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          autoFocus
          error={error}
          onSubmitEditing={verify}
        />
      )}
      {sent ? (
        <>
          <Button title="Verify & continue" onPress={verify} loading={busy} />
          <Button
            title={sending ? 'Sending OTP…' : left > 0 ? `Resend OTP in ${left}s` : 'Resend OTP'}
            variant="ghost"
            size="md"
            disabled={sending || left > 0 || busy}
            onPress={send}
          />
        </>
      ) : (
        <Button title="Get OTP" onPress={send} loading={busy} />
      )}
    </>
  );
}

type SignupFields = { name: string; email: string; mobile: string; password: string; confirm: string };

// Same flow as the website's /auth/SignUp: register → OTP on the mobile →
// verify → sign in with the new password (the verify call returns no token).
function SignupForm({
  initialMobile = '',
  onDone,
  onLogin,
}: {
  initialMobile?: string;
  onDone: (r: LoginResponse) => Promise<void>;
  onLogin: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState<SignupFields>({ name: '', email: '', mobile: initialMobile, password: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof SignupFields, string>>>({});
  const [userId, setUserId] = useState<number | null>(null);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [exists, setExists] = useState(false);
  const [left, setLeft] = useCountdown();

  const set = (k: keyof SignupFields) => (v: string) => {
    setForm((f) => ({ ...f, [k]: k === 'mobile' ? v.replace(/\D/g, '') : v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
    setError('');
    setExists(false);
  };

  // Same rules as the website's sign-up form.
  const validate = () => {
    const e: Partial<Record<keyof SignupFields, string>> = {};
    if (form.name.trim().length < 2) e.name = 'Enter your full name';
    if (!isEmail(form.email)) e.email = 'Enter a valid email';
    if (!isValidMobile(form.mobile)) e.mobile = 'Enter a valid 10-digit mobile number';
    if (form.password.length < 6) e.password = 'Use at least 6 characters';
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match';
    setErrors(e);
    return !Object.keys(e).length;
  };

  // Also used for resend: the server sends a fresh OTP for an unverified account.
  const sendOtp = async () => {
    setBusy(true);
    setError('');
    try {
      const r = await register({ name: form.name.trim(), email: form.email.trim(), mobile: form.mobile, password: form.password });
      setUserId(r.data.user_id);
      setLeft(60);
      toast('OTP sent to your mobile', 'success');
    } catch (e) {
      const msg = errorMessage(e);
      setExists(/already exists/i.test(msg));
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    if (validate()) sendOtp();
  };

  const verify = async () => {
    if (!userId) return;
    if (!/^\d{6}$/.test(otp)) return setError('Enter the 6-digit OTP');
    setBusy(true);
    setError('');
    try {
      await verifyRegisterOtp(userId, otp);
    } catch (e) {
      setError(errorMessage(e));
      return setBusy(false);
    }
    try {
      const res = await loginWithPassword(form.mobile, form.password);
      await onDone({ ...res, isNewUser: true });
    } catch {
      // Verified, but an earlier unfinished sign-up may hold another password.
      toast('Account verified. Please login to continue.', 'success');
      setBusy(false);
      onLogin();
    }
  };

  if (userId) {
    return (
      <>
        <Text tone="muted">
          Enter the 6-digit OTP sent to +91 {form.mobile}.{' '}
          <Text
            tone="primary"
            style={{ fontWeight: '700' }}
            onPress={() => {
              setUserId(null);
              setOtp('');
              setError('');
            }}
            suppressHighlighting>
            Change
          </Text>
        </Text>
        <Input
          label="OTP"
          icon="keypad-outline"
          keyboardType="number-pad"
          maxLength={6}
          value={otp}
          onChangeText={(v) => setOtp(v.replace(/\D/g, ''))}
          placeholder="6-digit code"
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          autoFocus
          error={error}
          onSubmitEditing={verify}
        />
        <Button title="Verify & create account" onPress={verify} loading={busy} />
        <Button
          title={left > 0 ? `Resend OTP in ${left}s` : 'Resend OTP'}
          variant="ghost"
          size="md"
          disabled={left > 0 || busy}
          onPress={sendOtp}
        />
      </>
    );
  }

  return (
    <>
      <Input label="Full name" icon="person-outline" value={form.name} onChangeText={set('name')} error={errors.name} autoComplete="name" />
      <Input
        label="Email"
        icon="mail-outline"
        keyboardType="email-address"
        autoCapitalize="none"
        value={form.email}
        onChangeText={set('email')}
        error={errors.email}
        autoComplete="email"
      />
      <Input
        label="Mobile number"
        prefix="+91"
        icon="call-outline"
        keyboardType="phone-pad"
        maxLength={10}
        value={form.mobile}
        onChangeText={set('mobile')}
        placeholder="10-digit number"
        error={errors.mobile}
        autoComplete="tel"
        textContentType="telephoneNumber"
      />
      <Input
        label="Password"
        icon="lock-closed-outline"
        secure
        value={form.password}
        onChangeText={set('password')}
        placeholder="At least 6 characters"
        error={errors.password}
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <Input
        label="Confirm password"
        icon="lock-closed-outline"
        secure
        value={form.confirm}
        onChangeText={set('confirm')}
        error={errors.confirm}
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={submit}
      />
      {!!error && (
        <Text tone="danger" variant="caption">
          {error}
          {exists && (
            <Text tone="primary" variant="caption" style={{ fontWeight: '700' }} onPress={onLogin} suppressHighlighting>
              {'  '}Login instead
            </Text>
          )}
        </Text>
      )}
      <Button title="Create account" onPress={submit} loading={busy} />
    </>
  );
}

function PasswordForm({ onDone, onForgot }: { onDone: (r: LoginResponse) => Promise<void>; onForgot: () => void }) {
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!isEmail(id) && !isValidMobile(id)) return setError('Enter your mobile number or email');
    if (!password) return setError('Enter your password');
    setBusy(true);
    setError('');
    try {
      await onDone(await loginWithPassword(id, password));
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <>
      <Input
        label="Mobile or email"
        icon="person-outline"
        autoCapitalize="none"
        keyboardType="email-address"
        value={id}
        onChangeText={setId}
        placeholder="Mobile number or email"
        autoComplete="username"
      />
      <Input
        label="Password"
        icon="lock-closed-outline"
        secure
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
        autoComplete="current-password"
        error={error}
        onSubmitEditing={submit}
      />
      <Text variant="label" tone="primary" onPress={onForgot} style={{ alignSelf: 'flex-end' }} suppressHighlighting>
        Forgot password?
      </Text>
      <Button title="Login" onPress={submit} loading={busy} />
    </>
  );
}

function ForgotForm({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const [step, setStep] = useState<'mobile' | 'otp' | 'password'>('mobile');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (step === 'mobile') {
    return (
      <>
        <Input
          label="Registered mobile"
          prefix="+91"
          keyboardType="phone-pad"
          maxLength={10}
          value={mobile}
          onChangeText={(v) => setMobile(v.replace(/\D/g, ''))}
          error={error}
        />
        <Button
          title="Send OTP"
          loading={busy}
          onPress={() =>
            isValidMobile(mobile)
              ? run(async () => {
                  await forgotPassword(mobile);
                  setStep('otp');
                })
              : setError('Enter a valid 10-digit mobile number')
          }
        />
      </>
    );
  }
  if (step === 'otp') {
    return (
      <>
        <Input
          label="OTP"
          keyboardType="number-pad"
          maxLength={6}
          value={otp}
          onChangeText={(v) => setOtp(v.replace(/\D/g, ''))}
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          autoFocus
          error={error}
        />
        <Button
          title="Verify OTP"
          loading={busy}
          onPress={() =>
            run(async () => {
              const r = await verifyForgotOtp(otp);
              setToken(r.reset_token);
              setStep('password');
            })
          }
        />
      </>
    );
  }
  return (
    <>
      <Input label="New password" secure value={password} onChangeText={setPassword} autoFocus error={error} autoComplete="new-password" />
      <Button
        title="Update password"
        loading={busy}
        onPress={() =>
          password.length < 6
            ? setError('Use at least 6 characters')
            : run(async () => {
                await resetPassword(token, password);
                toast('Password updated. Please login.', 'success');
                onDone();
              })
        }
      />
    </>
  );
}
