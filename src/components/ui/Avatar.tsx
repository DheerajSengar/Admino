import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';

export interface AvatarProps {
  name?: string;
  uri?: string;
  size?: AvatarSize;
  testID?: string;
}

const SIZE_MAP: Record<AvatarSize, { box: number; font: number }> = {
  xs: { box: 24, font: 10 },
  sm: { box: 32, font: 12 },
  md: { box: 40, font: 14 },
  lg: { box: 52, font: 18 },
};

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ name, uri, size = 'md', testID }: AvatarProps) {
  const { theme } = useTheme();
  const { colors, radii, fontWeights } = theme;
  const [imageFailed, setImageFailed] = useState(false);

  const dims = SIZE_MAP[size];
  const showImage = Boolean(uri) && !imageFailed;

  return (
    <View
      testID={testID}
      accessibilityLabel={name ?? 'Avatar'}
      style={[
        styles.container,
        {
          width: dims.box,
          height: dims.box,
          borderRadius: radii.full,
          backgroundColor: colors.primarySubtle,
          borderColor: colors.border,
        },
      ]}
    >
      {showImage && uri ? (
        <Image
          source={{ uri }}
          onError={() => setImageFailed(true)}
          accessibilityLabel={name ?? 'User avatar'}
          style={{
            width: dims.box,
            height: dims.box,
            borderRadius: radii.full,
          }}
        />
      ) : (
        <Text
          style={{
            color: colors.primary,
            fontSize: dims.font,
            fontWeight: fontWeights.semibold,
          }}
        >
          {getInitials(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
  },
});
