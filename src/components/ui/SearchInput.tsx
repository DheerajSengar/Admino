import { Search, X } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { Input, type InputProps } from '@/components/ui/Input';
import { useTheme } from '@/hooks/useTheme';

export interface SearchInputProps extends Omit<InputProps, 'leftIcon' | 'rightIcon'> {
  value: string;
  onChangeText: (text: string) => void;
  onClear?: () => void;
}

export function SearchInput({
  value,
  onChangeText,
  onClear,
  placeholder = 'Search...',
  accessibilityLabel = 'Search',
  testID,
  ...rest
}: SearchInputProps) {
  const { theme } = useTheme();
  const { colors } = theme;

  const handleClear = () => {
    onChangeText('');
    onClear?.();
  };

  return (
    <Input
      {...rest}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      leftIcon={<Search size={16} color={colors.textMuted} />}
      rightIcon={
        value.length > 0 ? (
          <Pressable
            onPress={handleClear}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            testID={testID ? `${testID}-clear` : 'search-clear'}
          >
            <X size={16} color={colors.textMuted} />
          </Pressable>
        ) : undefined
      }
    />
  );
}
