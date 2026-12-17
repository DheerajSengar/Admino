import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button, Checkbox, Input, RadioGroup, SearchInput, Select } from '@/components/ui';

describe('Form & Input UI Components', () => {
  it('renders Button and handles onPress unless disabled or loading', () => {
    const onPress = vi.fn();
    const { rerender } = render(
      <Button onPress={onPress} testID="btn">
        Save
      </Button>,
    );

    fireEvent.click(screen.getByTestId('btn'));
    expect(onPress).toHaveBeenCalledTimes(1);

    rerender(
      <Button onPress={onPress} disabled testID="btn">
        Save
      </Button>,
    );
    fireEvent.click(screen.getByTestId('btn'));
    expect(onPress).toHaveBeenCalledTimes(1);

    rerender(
      <Button onPress={onPress} loading testID="btn">
        Save
      </Button>,
    );
    expect(screen.getByTestId('btn-spinner')).toBeTruthy();
  });

  it('renders Input with label, helper text, and error state', () => {
    const onChangeText = vi.fn();
    render(
      <Input
        label="Email"
        required
        placeholder="admin@example.com"
        error="Invalid email"
        onChangeText={onChangeText}
        testID="email-input"
      />,
    );

    expect(screen.getByText('Invalid email')).toBeTruthy();
    fireEvent.change(screen.getByTestId('email-input'), { target: { value: 'a@b.com' } });
    expect(onChangeText).toHaveBeenCalledWith('a@b.com');
  });

  it('clears SearchInput when clear button is pressed', () => {
    function SearchHarness() {
      const [q, setQ] = useState('initial');
      return <SearchInput value={q} onChangeText={setQ} testID="search" />;
    }

    render(<SearchHarness />);
    expect((screen.getByTestId('search') as HTMLInputElement).value).toBe('initial');

    fireEvent.click(screen.getByTestId('search-clear'));
    expect((screen.getByTestId('search') as HTMLInputElement).value).toBe('');
  });

  it('selects an option in Select dropdown', () => {
    const onChange = vi.fn();
    render(
      <Select
        label="Role"
        value="ADMIN"
        onChange={onChange}
        options={[
          { label: 'Super Admin', value: 'SUPER_ADMIN' },
          { label: 'Admin', value: 'ADMIN' },
          { label: 'Moderator', value: 'MODERATOR' },
        ]}
        testID="role-select"
      />,
    );

    fireEvent.click(screen.getByTestId('role-select'));
    fireEvent.click(screen.getByText('Moderator'));
    expect(onChange).toHaveBeenCalledWith('MODERATOR');
  });

  it('toggles Checkbox and selects RadioGroup option', () => {
    const onCheck = vi.fn();
    const onRadio = vi.fn();
    render(
      <>
        <Checkbox checked={false} onChange={onCheck} label="Accept terms" testID="chk" />
        <RadioGroup
          value="light"
          onChange={onRadio}
          options={[
            { label: 'Light', value: 'light' },
            { label: 'Dark', value: 'dark' },
          ]}
        />
      </>,
    );

    fireEvent.click(screen.getByTestId('chk'));
    expect(onCheck).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByText('Dark'));
    expect(onRadio).toHaveBeenCalledWith('dark');
  });
});
