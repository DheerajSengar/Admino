import { AlertCircle, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AppShell } from '@/components/layout/AppShell';
import { Button, Card, Input } from '@/components/ui';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTheme } from '@/hooks/useTheme';
import { ApiClientError } from '@/repositories/httpClient';

const loginFormSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export function LoginScreen() {
  useDocumentTitle('Sign In');
  const { theme } = useTheme();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const { colors, radii, spacing, typography, fontWeights } = theme;
  const fromPath = (location.state as { from?: string } | null)?.from ?? ROUTES.DASHBOARD;

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (raw: LoginFormValues) => {
    setServerError(null);
    const parsed = loginFormSchema.safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof LoginFormValues;
        setError(field, { message: issue.message });
      }
      return;
    }

    try {
      await login(parsed.data.email, parsed.data.password);
      navigate(fromPath, { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to reach authentication server');
      }
    }
  };

  return (
    <AppShell>
      <View style={styles.center} testID="screen-login">
        <View style={styles.cardWrap}>
          <Card
            title={`Welcome to ${env.appName}`}
            subtitle="Sign in to access your administrator workspace"
            headerAction={
              <View
                style={{
                  backgroundColor: colors.primarySubtle,
                  borderRadius: radii.md,
                  padding: spacing.sm,
                }}
              >
                <ShieldCheck size={22} color={colors.primary} />
              </View>
            }
            elevated
          >
            <View style={{ gap: spacing.md }}>
              {serverError && (
                <View
                  testID="login-error"
                  accessibilityRole="alert"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    backgroundColor: colors.dangerSubtle,
                    borderColor: colors.danger,
                    borderWidth: 1,
                    borderRadius: radii.md,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                  }}
                >
                  <AlertCircle size={16} color={colors.danger} />
                  <Text
                    style={{
                      color: colors.danger,
                      fontSize: typography.sm.fontSize,
                      fontWeight: fontWeights.medium,
                      flex: 1,
                    }}
                  >
                    {serverError}
                  </Text>
                </View>
              )}

              <Controller
                control={control}
                name="email"
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="Email"
                    required
                    value={value}
                    onChangeText={onChange}
                    placeholder="admin@company.com"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    leftIcon={<Mail size={16} color={colors.textMuted} />}
                    error={errors.email?.message}
                    testID="login-email"
                  />
                )}
              />

              <Controller
                control={control}
                name="password"
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="Password"
                    required
                    value={value}
                    onChangeText={onChange}
                    placeholder="Enter your password"
                    secureTextEntry={!showPassword}
                    onSubmitEditing={() => void handleSubmit(onSubmit)()}
                    leftIcon={<Lock size={16} color={colors.textMuted} />}
                    rightIcon={
                      <Pressable
                        onPress={() => setShowPassword((prev) => !prev)}
                        accessibilityRole="button"
                        accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                        style={{ padding: 2, cursor: 'pointer' } as Record<string, unknown>}
                      >
                        {showPassword ? (
                          <EyeOff size={16} color={colors.textMuted} />
                        ) : (
                          <Eye size={16} color={colors.textMuted} />
                        )}
                      </Pressable>
                    }
                    error={errors.password?.message}
                    testID="login-password"
                  />
                )}
              />

              <Button
                fullWidth
                loading={isSubmitting}
                onPress={() => void handleSubmit(onSubmit)()}
                testID="login-submit"
              >
                Sign In
              </Button>

              <Pressable onPress={() => navigate(ROUTES.SETUP)}>
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: typography.xs.fontSize,
                    textAlign: 'center',
                  }}
                >
                  Have an invitation token? Complete account setup
                </Text>
              </Pressable>
            </View>
          </Card>
        </View>
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardWrap: {
    width: '100%',
    maxWidth: 440,
  },
});
