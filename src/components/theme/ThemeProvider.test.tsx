import { fireEvent, render, screen } from '@testing-library/react';
import { Text } from 'react-native';
import { describe, expect, it } from 'vitest';
import { Button } from '@/components/ui';
import { useTheme } from '@/hooks/useTheme';
import { ThemeProvider } from './ThemeProvider';

function ThemeProbe() {
  const { mode, theme, toggleTheme } = useTheme();
  return (
    <>
      <Text testID="theme-mode">{mode}</Text>
      <Text testID="theme-bg">{theme.colors.background}</Text>
      <Button onPress={toggleTheme} testID="toggle-theme">
        Toggle
      </Button>
    </>
  );
}

describe('ThemeProvider', () => {
  it('switches between light and dark theme tokens', () => {
    render(
      <ThemeProvider initialMode="light">
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('theme-mode').textContent).toBe('light');
    expect(screen.getByTestId('theme-bg').textContent).toBe('#FDFBFC');

    fireEvent.click(screen.getByTestId('toggle-theme'));

    expect(screen.getByTestId('theme-mode').textContent).toBe('dark');
    expect(screen.getByTestId('theme-bg').textContent).toBe('#140A0D');
  });
});
