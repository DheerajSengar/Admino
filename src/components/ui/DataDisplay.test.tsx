import { type LegacyColumnDef } from '@tanstack/react-table/legacy';
import { fireEvent, render, screen } from '@testing-library/react';
import { Text } from 'react-native';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/components/theme/ToastProvider';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
  Spinner,
  StatCard,
  StatusIndicator,
  Tabs,
  Tooltip,
} from '@/components/ui';
import { useToast } from '@/hooks/useToast';

interface SampleRow {
  id: string;
  name: string;
}

const columns: LegacyColumnDef<SampleRow, unknown>[] = [
  { accessorKey: 'id', header: 'ID', cell: (ctx) => ctx.getValue() },
  { accessorKey: 'name', header: 'Name', cell: (ctx) => ctx.getValue() },
];

function ToastHarness() {
  const { showToast } = useToast();
  return (
    <Button
      onPress={() => showToast({ title: 'Saved', message: 'Settings updated', variant: 'success' })}
      testID="trigger-toast"
    >
      Notify
    </Button>
  );
}

describe('Data Display, Feedback & Overlay UI Components', () => {
  it('renders DataTable rows, loading, empty, and error states', () => {
    const { rerender } = render(
      <DataTable
        data={[
          { id: '1', name: 'Row A' },
          { id: '2', name: 'Row B' },
        ]}
        columns={columns}
        testID="tbl"
      />,
    );

    expect(screen.getByText('Row A')).toBeTruthy();
    expect(screen.getByText('Row B')).toBeTruthy();

    rerender(<DataTable data={[]} columns={columns} loading testID="tbl" />);
    expect(screen.getByTestId('tbl-loading')).toBeTruthy();

    rerender(<DataTable data={[]} columns={columns} emptyTitle="Nothing here" testID="tbl" />);
    expect(screen.getByText('Nothing here')).toBeTruthy();

    rerender(<DataTable data={[]} columns={columns} error="Request failed" testID="tbl" />);
    expect(screen.getByText('Request failed')).toBeTruthy();
  });

  it('handles Pagination next/previous navigation', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination page={2} pageSize={10} total={35} onPageChange={onPageChange} testID="pg" />,
    );

    expect(screen.getByText('Showing 11–20 of 35')).toBeTruthy();
    expect(screen.getByText('Page 2 of 4')).toBeTruthy();

    fireEvent.click(screen.getByTestId('pg-prev'));
    expect(onPageChange).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByTestId('pg-next'));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('renders Badge, StatusIndicator, Avatar, Card, StatCard, Spinner, Skeleton, EmptyState, ErrorState', () => {
    const onRetry = vi.fn();
    render(
      <>
        <Badge variant="info">Beta</Badge>
        <StatusIndicator status="suspended" />
        <Avatar name="Ada Lovelace" testID="avatar" />
        <Card title="Summary" subtitle="Overview">
          <Text>Card body</Text>
        </Card>
        <StatCard label="Total" value={42} delta="+5%" deltaTone="positive" />
        <Spinner label="Loading..." />
        <Skeleton width={100} height={12} testID="skel" />
        <EmptyState title="Empty" />
        <ErrorState message="Network error" onRetry={onRetry} />
      </>,
    );

    expect(screen.getByText('Beta')).toBeTruthy();
    expect(screen.getByText('Suspended')).toBeTruthy();
    expect(screen.getByText('AL')).toBeTruthy();
    expect(screen.getByText('Card body')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
    expect(screen.getByText('Loading...')).toBeTruthy();
    expect(screen.getByTestId('skel')).toBeTruthy();
    expect(screen.getByText('Empty')).toBeTruthy();

    fireEvent.click(screen.getByText('Try again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('switches Tabs, opens ConfirmDialog, displays Tooltip, and triggers Toast', () => {
    const onTabChange = vi.fn();
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <ToastProvider>
        <Tabs
          activeKey="general"
          onChange={onTabChange}
          items={[
            { key: 'general', label: 'General' },
            { key: 'security', label: 'Security', count: 2 },
          ]}
        />
        <Tooltip content="Helpful tip" testID="tip">
          <Text>Hover me</Text>
        </Tooltip>
        <ConfirmDialog
          visible
          onClose={onClose}
          onConfirm={onConfirm}
          title="Confirm Action"
          message="Are you sure?"
          testID="confirm"
        />
        <ToastHarness />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByText('Security'));
    expect(onTabChange).toHaveBeenCalledWith('security');

    fireEvent.click(screen.getByTestId('confirm-confirm'));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('trigger-toast'));
    expect(screen.getByText('Saved')).toBeTruthy();
    expect(screen.getByText('Settings updated')).toBeTruthy();
  });
});
