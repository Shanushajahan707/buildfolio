import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import { ApiConnectionIndicator } from '../components/public/ApiConnectionIndicator';

const fetchMock = jest.fn();
const originalFetch = globalThis.fetch;

beforeEach(() => {
  jest.useFakeTimers();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: false } as Response);
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
  jest.useRealTimers();
  globalThis.fetch = originalFetch;
});

describe('ApiConnectionIndicator', () => {
  it('keeps retrying quietly before showing the unavailable state', async () => {
    render(<ApiConnectionIndicator />);

    await act(async () => {});

    expect(screen.getByText('Reconnecting API')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();

    await act(async () => {
      jest.advanceTimersByTime(119_000);
    });

    expect(screen.getByText('Reconnecting API')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();

    await act(async () => {
      jest.advanceTimersByTime(1_000);
    });

    expect(screen.getByText('API unavailable')).toBeInTheDocument();
    expect(screen.getByText('Still unable to reach the API.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('keeps checking until the API reconnects', async () => {
    render(<ApiConnectionIndicator />);

    await act(async () => {});

    expect(screen.getByText('Reconnecting API')).toBeInTheDocument();

    fetchMock.mockResolvedValue({ ok: true } as Response);

    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });

    expect(screen.getByText('API connected')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
