import { render, screen } from '@testing-library/react';
import { useQueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { QueryProvider } from './QueryProvider';

function QueryClientConsumer() {
  const queryClient = useQueryClient();
  return <p>Cache disponível: {String(Boolean(queryClient))}</p>;
}

describe('QueryProvider', () => {
  it('makes a query client available to its children', () => {
    render(
      <QueryProvider>
        <QueryClientConsumer />
      </QueryProvider>,
    );

    expect(screen.getByText('Cache disponível: true')).toBeInTheDocument();
  });
});
