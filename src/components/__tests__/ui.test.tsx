import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import {EmptyState, ErrorState} from '@/components/ui';
import {ThemeProvider} from '@/theme/ThemeProvider';

async function renderWithTheme(element: React.ReactElement) {
  return render(<ThemeProvider>{element}</ThemeProvider>);
}

describe('shared states', () => {
  it('renders an empty state with actionable copy', async () => {
    const screen = await renderWithTheme(
      <EmptyState title="Sin lotes" message="Registra tu primer lote." />,
    );
    expect(screen.getByText('Sin lotes')).toBeTruthy();
    expect(screen.getByText('Registra tu primer lote.')).toBeTruthy();
  });

  it('retries an error state', async () => {
    const retry = jest.fn();
    const screen = await renderWithTheme(
      <ErrorState message="Servidor no disponible" onRetry={retry} />,
    );
    fireEvent.press(screen.getByText('Reintentar'));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
