import { KeyRound } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { AppShell } from '@/components/layout/AppShell';
import { Button, Card, Input } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import { ApiClientError } from '@/repositories/httpClient';
import { authApi } from '@/services/apiServices';

const setupSchema = z.object({
  token: z.string().trim().min(20, 'Valid invitation token is required'),
  password: z
    .string()
    .min(12, 'Password must be at least 12 characters')
    .regex(/[A-Z]/, 'Must include an uppercase letter')
    .regex(/[a-z]/, 'Must include a lowercase letter')
    .regex(/[0-9]/, 'Must include a number'),
});

type SetupFormValues = z.infer<typeof setupSchema>;

export function SetupAccountScreen() {
  useDocumentTitle('Account Setup');
  const { theme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const { colors, spacing, typography } = theme;

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SetupFormValues>({
    defaultValues: { token: '', password: '' },
  });

  const onSubmit = async (raw: SetupFormValues) => {
    setServerError(null);
    const parsed = setupSchema.safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        setError(issue.path[0] as keyof SetupFormValues, { message: issue.message });
      }
      return;
    }

    try {
      await authApi.setup(parsed.data);
      showToast({
        title: 'Account activated',
        message: 'You can now sign in with your password.',
        variant: 'success',
      });
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : 'Setup failed');
    }
  };

  return (
    <AppShell>
      <View style={styles.center} testID="screen-setup">
        <View style={styles.cardWrap}>
          <Card
            title="Complete Admin Setup"
            subtitle="Activate your invited administrator account"
            headerAction={<KeyRound size={22} color={colors.primary} />}
            elevated
          >
            <View style={{ gap: spacing.md }}>
              {serverError && (
                <Text style={{ color: colors.danger, fontSize: typography.sm.fontSize }}>
                  {serverError}
                </Text>
              )}

              <Controller
                control={control}
                name="token"
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="Invitation Token"
                    required
                    value={value}
                    onChangeText={onChange}
                    placeholder="Paste your setup token"
                    error={errors.token?.message}
                    testID="setup-token"
                  />
                )}
              />

              <Controller
                control={control}
                name="password"
                render={({ field: { value, onChange } }) => (
                  <Input
                    label="New Password"
                    required
                    value={value}
                    onChangeText={onChange}
                    placeholder="Minimum 12 chars, upper/lower/number"
                    secureTextEntry
                    error={errors.password?.message}
                    testID="setup-password"
                  />
                )}
              />

              <Button
                fullWidth
                loading={isSubmitting}
                onPress={() => void handleSubmit(onSubmit)()}
                testID="setup-submit"
              >
                Activate Account
              </Button>

              <Pressable onPress={() => navigate(ROUTES.LOGIN)}>
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: typography.xs.fontSize,
                    textAlign: 'center',
                  }}
                >
                  Back to Sign In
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
