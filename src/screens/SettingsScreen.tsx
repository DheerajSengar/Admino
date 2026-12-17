import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { z } from 'zod';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import { Badge, Button, Card, Input, RadioGroup, Spinner } from '@/components/ui';
import { useProfileMutations, useProfileQuery } from '@/hooks/useAdminQueries';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTheme } from '@/hooks/useTheme';
import { useToast } from '@/hooks/useToast';
import type { ThemeMode } from '@/theme/tokens';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters'),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(12, 'Password must be at least 12 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function SettingsScreen() {
  useDocumentTitle('Settings');
  const { mode, setTheme, theme } = useTheme();
  const { showToast } = useToast();

  const profileQuery = useProfileQuery();
  const mutations = useProfileMutations();

  const [fullNameDraft, setFullNameDraft] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});

  const fullName = fullNameDraft ?? profileQuery.data?.fullName ?? '';

  const handleSaveProfile = async () => {
    const parsed = profileSchema.safeParse({ fullName });
    if (!parsed.success) {
      setNameError(parsed.error.issues[0]?.message);
      return;
    }
    setNameError(undefined);
    try {
      await mutations.updateProfile.mutateAsync(parsed.data.fullName);
      setFullNameDraft(null);
      showToast({ title: 'Profile updated', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Update failed',
        message: err instanceof Error ? err.message : 'Unable to update profile',
        variant: 'error',
      });
    }
  };

  const handleChangePassword = async () => {
    const parsed = passwordSchema.safeParse({ currentPassword, newPassword, confirmPassword });
    if (!parsed.success) {
      const nextErrors: typeof passwordErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof typeof passwordErrors | undefined;
        if (field && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setPasswordErrors(nextErrors);
      return;
    }
    setPasswordErrors({});
    try {
      await mutations.changePassword.mutateAsync({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast({
        title: 'Password changed',
        message: 'Active sessions have been rotated.',
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Password change failed',
        message: err instanceof Error ? err.message : 'Unable to update password',
        variant: 'error',
      });
    }
  };

  const passwordToggle = (
    <Pressable
      onPress={() => setShowPasswords((prev) => !prev)}
      accessibilityRole="button"
      accessibilityLabel={showPasswords ? 'Hide passwords' : 'Show passwords'}
      style={{ padding: 2, cursor: 'pointer' } as Record<string, unknown>}
    >
      {showPasswords ? (
        <EyeOff size={16} color={theme.colors.textMuted} />
      ) : (
        <Eye size={16} color={theme.colors.textMuted} />
      )}
    </Pressable>
  );

  return (
    <PageContainer>
      <View testID="screen-settings" style={{ gap: theme.spacing.lg }}>
        <PageHeader
          title="Settings"
          subtitle="Manage your administrator profile, password, and interface preferences."
        />

        {profileQuery.isLoading ? (
          <Spinner label="Loading profile..." />
        ) : (
          <Card
            title="Administrator Profile"
            subtitle={profileQuery.data?.email}
            headerAction={<Badge variant="primary">{profileQuery.data?.roles.join(', ')}</Badge>}
          >
            <View style={{ gap: theme.spacing.md, maxWidth: 440 }}>
              <Input
                label="Full Name"
                required
                value={fullName}
                onChangeText={(val) => {
                  setFullNameDraft(val);
                  if (nameError) setNameError(undefined);
                }}
                error={nameError}
              />
              <Button
                size="sm"
                loading={mutations.updateProfile.isPending}
                onPress={() => void handleSaveProfile()}
              >
                Save Profile
              </Button>
            </View>
          </Card>
        )}

        <Card
          title="Change Password"
          subtitle="Requires 12+ characters with mixed case and numbers"
        >
          <View style={{ gap: theme.spacing.md, maxWidth: 440 }}>
            <Input
              label="Current Password"
              required
              secureTextEntry={!showPasswords}
              value={currentPassword}
              onChangeText={(val) => {
                setCurrentPassword(val);
                if (passwordErrors.currentPassword) {
                  setPasswordErrors((prev) => ({ ...prev, currentPassword: undefined }));
                }
              }}
              rightIcon={passwordToggle}
              error={passwordErrors.currentPassword}
            />
            <Input
              label="New Password"
              required
              secureTextEntry={!showPasswords}
              value={newPassword}
              onChangeText={(val) => {
                setNewPassword(val);
                if (passwordErrors.newPassword) {
                  setPasswordErrors((prev) => ({ ...prev, newPassword: undefined }));
                }
              }}
              rightIcon={passwordToggle}
              error={passwordErrors.newPassword}
            />
            <Input
              label="Confirm New Password"
              required
              secureTextEntry={!showPasswords}
              value={confirmPassword}
              onChangeText={(val) => {
                setConfirmPassword(val);
                if (passwordErrors.confirmPassword) {
                  setPasswordErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }
              }}
              rightIcon={passwordToggle}
              error={passwordErrors.confirmPassword}
            />
            <Button
              size="sm"
              loading={mutations.changePassword.isPending}
              onPress={() => void handleChangePassword()}
            >
              Update Password
            </Button>
          </View>
        </Card>

        <Card title="Appearance" subtitle="Choose light or dark interface theme">
          <RadioGroup
            value={mode}
            onChange={(next) => setTheme(next as ThemeMode)}
            direction="horizontal"
            options={[
              { label: 'Light Mode', value: 'light' },
              { label: 'Dark Mode', value: 'dark' },
            ]}
          />
          <Text style={{ color: theme.colors.textMuted, marginTop: theme.spacing.sm }}>
            Theme preference is persisted locally in your browser.
          </Text>
        </Card>
      </View>
    </PageContainer>
  );
}
