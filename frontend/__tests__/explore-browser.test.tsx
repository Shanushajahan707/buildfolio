import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ExploreBrowser } from '../components/public/explore/ExploreBrowser';
import { temporaryProjects } from '../lib/project-fixtures';
import type { DiscoveryFacets, ExploreResult } from '../types/project';

let mockQueryString = '';

const pushStateSpy = jest.spyOn(window.history, 'pushState');
const replaceStateSpy = jest.spyOn(window.history, 'replaceState');

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/explore',
  useSearchParams: () => new URLSearchParams(mockQueryString),
}));

const facets: DiscoveryFacets = {
  technologies: [{ name: 'Angular', category: 'frontend', count: 2 }],
  categories: [{ category: 'client', count: 2 }],
  statuses: [{ status: 'live', count: 2 }],
  approaches: [{ approach: 'coded', count: 1 }],
  complexities: [{ complexity: 'moderate', count: 1 }],
  years: [{ year: 2026, count: 3 }],
};

function summary(index: number) {
  const project = temporaryProjects[index % temporaryProjects.length];
  return {
    id: project.id,
    slug: project.slug,
    title: project.title,
    tagline: project.tagline,
    shortDescription: project.shortDescription,
    category: project.category,
    status: project.status,
    technologies: project.technologies,
    accentColor: project.accentColor,
    isFeatured: project.isFeatured,
    displayOrder: project.displayOrder,
    publishedAt: project.publishedAt,
  };
}

function result(items = [summary(0), summary(1)]): ExploreResult {
  return { items, total: items.length, page: 1, limit: 12, totalPages: 1 };
}

function renderBrowser(overrides?: {
  query?: string;
  exploreResult?: ExploreResult | null;
}) {
  mockQueryString = overrides?.query ?? '';
  return render(
    <ExploreBrowser
      initialResult={overrides?.exploreResult === undefined ? result() : overrides.exploreResult}
      facets={facets}
    />,
  );
}

describe('ExploreBrowser', () => {
  beforeEach(() => {
    pushStateSpy.mockClear();
    replaceStateSpy.mockClear();
    mockQueryString = '';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => result([summary(2)]),
    }) as unknown as typeof fetch;
  });

  it('renders initial results without fetching', () => {
    renderBrowser();
    expect(screen.getByText(temporaryProjects[0].title)).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('shows active filter chips and clears them', () => {
    renderBrowser({ query: 'category=client&featured=true' });
    expect(
      screen.getByRole('button', { name: /client/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /featured/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText('Clear all'));
    expect(pushStateSpy).toHaveBeenCalledWith(null, '', '/explore');
  });

  it('navigates when a filter checkbox is toggled', () => {
    renderBrowser({ query: '' });
    fireEvent.click(screen.getByLabelText(/Angular/));
    expect(pushStateSpy).toHaveBeenCalled();
    const href = pushStateSpy.mock.calls[0][2] as string;
    expect(href).toContain('/explore?');
    expect(href).toContain('technology=Angular');
  });

  it('debounces search input into the URL', async () => {
    renderBrowser({ query: '' });
    const input = screen.getByPlaceholderText(/Try dashboard/);
    fireEvent.change(input, { target: { value: 'rental' } });
    await waitFor(
      () => {
        expect(replaceStateSpy).toHaveBeenCalled();
      },
      { timeout: 1500 },
    );
    const href = replaceStateSpy.mock.calls.at(-1)?.[2] as string;
    expect(href).toContain('q=rental');
  });

  it('shows the empty state when nothing matches', () => {
    renderBrowser({ exploreResult: result([]) });
    expect(screen.getByText('No projects match.')).toBeInTheDocument();
  });

  it('navigates with a cursor and appends the next page of results', async () => {
    (global.fetch as jest.Mock).mockReset().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [summary(2)],
        total: 3,
        page: 2,
        limit: 12,
        totalPages: 1,
        nextCursor: null,
      }),
    });
    const firstPage = { ...result([summary(0)]), nextCursor: 'cursor-1' };
    const { rerender } = render(
      <ExploreBrowser initialResult={firstPage} facets={facets} />,
    );

    fireEvent.click(screen.getByText('Load more projects'));
    await waitFor(() => {
      expect(pushStateSpy).toHaveBeenCalled();
    });
    const href = pushStateSpy.mock.calls.at(-1)?.[2] as string;
    expect(href).toContain('cursor=cursor-1');

    mockQueryString = 'cursor=cursor-1';
    rerender(<ExploreBrowser initialResult={firstPage} facets={facets} />);

    await waitFor(() => {
      expect(screen.getByText(temporaryProjects[2 % temporaryProjects.length].title)).toBeInTheDocument();
    });
    expect(screen.getByText(temporaryProjects[0].title)).toBeInTheDocument();
    expect(screen.queryByText('Load more projects')).not.toBeInTheDocument();
  });

  it('shows search suggestions and applies the selected project query', async () => {
    (global.fetch as jest.Mock).mockReset().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            slug: 'angular-field-ops',
            title: 'Angular Field Ops',
            tagline: 'Field operations dashboard.',
          },
        ],
      }),
    });
    renderBrowser({ query: '' });
    const input = screen.getByPlaceholderText(/Try dashboard/);
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'ang' } });

    await waitFor(
      () => {
        expect(screen.getByText('Angular Field Ops')).toBeInTheDocument();
      },
      { timeout: 1500 },
    );

    fireEvent.click(screen.getByText('Angular Field Ops'));
    await waitFor(() => {
      expect(pushStateSpy).toHaveBeenCalled();
    });
    const href = pushStateSpy.mock.calls.at(-1)?.[2] as string;
    expect(href).toContain('q=Angular');
  });

  it('shows an error state with retry when the API fails', async () => {
    (global.fetch as jest.Mock).mockReset().mockResolvedValue({ ok: false });
    renderBrowser({ query: 'q=zzz-no-match-fetch', exploreResult: null });
    await waitFor(() => {
      expect(screen.getByText('Could not load projects.')).toBeInTheDocument();
    });
    (global.fetch as jest.Mock).mockReset().mockResolvedValue({
      ok: true,
      json: async () => result([summary(3)]),
    });
    fireEvent.click(screen.getByText('Retry'));
    await waitFor(() => {
      expect(screen.getByText(temporaryProjects[3 % temporaryProjects.length].title)).toBeInTheDocument();
    });
  });
});
