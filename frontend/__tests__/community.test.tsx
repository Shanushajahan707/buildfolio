import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProjectCommunity } from '../components/community/ProjectCommunity';
import type {
  PublicAppreciation,
  PublicDiscussionDetail,
  PublicDiscussionList,
  PublicFeedbackList,
} from '../types/community';

const SLUG = 'demo-project';

const feedbackList: PublicFeedbackList = {
  items: [
    {
      id: 'fb1',
      projectSlug: SLUG,
      category: 'feature-suggestion',
      title: 'Add dark mode',
      content: 'A dark theme would make late-night browsing easier on the eyes.',
      authorName: 'Night Owl',
      status: 'planned',
      adminResponse: 'Queued for the next theme pass.',
      adminResponseAt: '2026-12-01T00:00:00.000Z',
      voteCount: 3,
      viewerVoted: false,
      canVote: true,
      pinned: false,
      viewerIsAuthor: false,
      createdAt: '2026-11-30T00:00:00.000Z',
      updatedAt: '2026-11-30T00:00:00.000Z',
    },
  ],
  total: 1,
  page: 1,
  totalPages: 1,
};

const discussionList: PublicDiscussionList = {
  items: [
    {
      id: 'd1',
      projectSlug: SLUG,
      category: 'technical-question',
      title: 'How is filter state stored?',
      content: 'Does explore keep filters in the URL?',
      authorName: 'Curious Dev',
      pinned: false,
      locked: false,
      replyCount: 1,
      viewerIsAuthor: false,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ],
  total: 1,
  page: 1,
  totalPages: 1,
};

const discussionDetail: PublicDiscussionDetail = {
  ...discussionList.items[0],
  replies: [
    {
      id: 'r1',
      discussionId: 'd1',
      content: 'Yes — filters live in the URL so views are shareable.',
      authorName: 'Project Universe',
      isAdminReply: true,
      viewerIsAuthor: false,
      createdAt: '2026-12-02T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    },
  ],
};

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

function mockFetch(overrides: {
  appreciation?: PublicAppreciation;
  feedback?: PublicFeedbackList;
  discussions?: PublicDiscussionList;
} = {}) {
  const appreciation = overrides.appreciation ?? { count: 5, appreciated: false };
  const feedback = overrides.feedback ?? feedbackList;
  const discussions = overrides.discussions ?? discussionList;

  const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';

    if (url.includes('/appreciation') && method === 'GET') {
      return jsonResponse(appreciation);
    }
    if (url.includes('/appreciate') && method === 'POST') {
      return jsonResponse({ count: appreciation.count + 1, appreciated: true });
    }
    if (url.includes('/feedback') && method === 'GET') {
      return jsonResponse(feedback);
    }
    if (url.includes('/feedback/') && url.includes('/vote') && method === 'POST') {
      return jsonResponse({ voteCount: 4, viewerVoted: true });
    }
    if (url.includes('/feedback') && method === 'POST') {
      return jsonResponse({ id: 'fb-new', moderation: 'pending' }, 201);
    }
    if (url.includes('/discussions') && method === 'GET' && !url.includes('/d1')) {
      return jsonResponse(discussions);
    }
    if (url.includes('/discussions/d1') && method === 'GET') {
      return jsonResponse(discussionDetail);
    }
    if (url.includes('/discussions') && method === 'POST') {
      return jsonResponse({ id: 'd-new', moderation: 'pending' }, 201);
    }
    if (url.includes('/replies') && method === 'POST') {
      return jsonResponse({ id: 'r-new', moderation: 'pending' }, 201);
    }
    if (url.includes('/community/reports') && method === 'POST') {
      return jsonResponse({ id: 'rep1', duplicate: false }, 201);
    }
    return jsonResponse({ error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
  });

  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

describe('ProjectCommunity', () => {
  beforeEach(() => {
    mockFetch();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders the community section with approved feedback', async () => {
    render(<ProjectCommunity slug={SLUG} />);

    expect(screen.getByRole('heading', { name: 'Community' })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Add dark mode')).toBeInTheDocument();
    });
    expect(screen.getByText(/Night Owl/)).toBeInTheDocument();
    expect(screen.getByText('Queued for the next theme pass.')).toBeInTheDocument();
  });

  it('shows an empty state when there is no feedback', async () => {
    mockFetch({ feedback: { items: [], total: 0, page: 1, totalPages: 1 } });
    render(<ProjectCommunity slug={SLUG} />);

    await waitFor(() => {
      expect(screen.getByText(/No public feedback yet/)).toBeInTheDocument();
    });
  });

  it('validates the feedback form before submitting', async () => {
    render(<ProjectCommunity slug={SLUG} />);
    await waitFor(() => screen.getByText('Add dark mode'));

    fireEvent.click(screen.getByRole('button', { name: 'Share feedback' }));
    fireEvent.change(screen.getByPlaceholderText('Short summary'), {
      target: { value: 'ab' },
    });
    fireEvent.change(
      screen.getByPlaceholderText(/What happened\? What would you suggest/),
      { target: { value: 'This content is long enough to pass.' } },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submit feedback' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Title must be at least 3 characters.',
    );
  });

  it('submits feedback and shows a confirmation notice', async () => {
    const fetchMock = mockFetch();
    render(<ProjectCommunity slug={SLUG} />);
    await waitFor(() => screen.getByText('Add dark mode'));

    fireEvent.click(screen.getByRole('button', { name: 'Share feedback' }));
    fireEvent.change(screen.getByPlaceholderText('Short summary'), {
      target: { value: 'Improve keyboard navigation' },
    });
    fireEvent.change(
      screen.getByPlaceholderText(/What happened\? What would you suggest/),
      { target: { value: 'Please add keyboard shortcuts for common actions.' } },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submit feedback' }));

    await waitFor(() => {
      expect(
        screen.getByText(/your feedback was received and will appear after review/i),
      ).toBeInTheDocument();
    });
    expect(
      fetchMock.mock.calls.some(
        ([url, init]) =>
          String(url).includes('/feedback') && init?.method === 'POST',
      ),
    ).toBe(true);
  });

  it('toggles appreciation and reflects the new count', async () => {
    render(<ProjectCommunity slug={SLUG} />);

    const button = await screen.findByRole('button', { name: /Appreciate/ });
    await waitFor(() => expect(screen.getByText('5 appreciations')).toBeInTheDocument());

    fireEvent.click(button);
    await waitFor(() => {
      expect(screen.getByText('Appreciated')).toBeInTheDocument();
    });
  });

  it('expands a discussion to show replies', async () => {
    render(<ProjectCommunity slug={SLUG} />);

    fireEvent.click(screen.getByRole('tab', { name: 'Discussions' }));
    const title = await screen.findByText('How is filter state stored?');
    fireEvent.click(title);

    await waitFor(() => {
      expect(
        screen.getByText('Yes — filters live in the URL so views are shareable.'),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Maintainer/)).toBeInTheDocument();
  });

  it('registers a support vote on suggestions', async () => {
    mockFetch();
    render(<ProjectCommunity slug={SLUG} />);
    await waitFor(() => screen.getByText('Add dark mode'));

    fireEvent.click(screen.getByRole('button', { name: /^3$|Support|▲/ }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /4/ })).toBeInTheDocument();
    });
  });
});
