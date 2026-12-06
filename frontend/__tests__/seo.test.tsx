import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import {
  jsonLdString,
  pageMetadata,
  projectJsonLd,
  projectMetadata,
  siteJsonLd,
  technologyMetadata,
} from '../lib/seo';
import { MetadataPreview } from '../components/admin/seo/MetadataPreview';
import { SeoIssueList } from '../components/admin/seo/SeoIssueList';
import type { PublicProject } from '../types/project';
import type { SeoIssue } from '../types/admin';

const project: PublicProject = {
  id: 'p1',
  slug: 'belles-rental',
  title: 'Belles Rental',
  tagline: 'Rental ops without the chaos.',
  shortDescription: 'Inventory and bookings.',
  fullDescription: 'A deeper description of the project.',
  category: 'client',
  status: 'live',
  technologies: [{ name: 'Angular', category: 'frontend' }],
  accentColor: '#5eead4',
  isFeatured: true,
  displayOrder: 1,
  publishedAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
  links: [],
  sections: [],
  story: null,
  answers: [],
  theme: null,
};

describe('projectMetadata', () => {
  it('generates fallbacks when no seo overrides exist', () => {
    const metadata = projectMetadata(project);
    expect(metadata.title).toEqual({
      absolute: 'Belles Rental — Project Universe',
    });
    expect(metadata.description).toBe('Rental ops without the chaos.');
    expect(metadata.alternates?.canonical).toContain('/projects/belles-rental');
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(metadata.openGraph?.images).toBeDefined();
  });

  it('honors custom seo overrides including noindex', () => {
    const metadata = projectMetadata({
      ...project,
      seo: {
        title: 'Custom Title',
        description: 'Custom description.',
        canonicalUrl: 'https://example.com/custom',
        robotsIndex: false,
        robotsFollow: false,
        openGraph: {
          title: 'OG Title',
          description: 'OG desc',
          image: 'https://cdn.example.com/og.png',
          url: 'https://example.com/custom',
          type: 'article',
          siteName: 'Project Universe',
        },
        twitter: {
          card: 'summary_large_image',
          title: 'Tweet Title',
          description: 'Tweet desc',
          image: 'https://cdn.example.com/tw.png',
        },
        keywords: ['rental'],
        imageAltText: 'Dashboard screenshot',
        structuredDataEnabled: true,
      },
    });
    expect(metadata.title).toEqual({ absolute: 'Custom Title' });
    expect(metadata.alternates?.canonical).toBe('https://example.com/custom');
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.openGraph?.title).toBe('OG Title');
    expect((metadata.twitter as { card?: string } | undefined)?.card).toBe(
      'summary_large_image',
    );
  });
});

describe('projectJsonLd', () => {
  it('emits WebPage, BreadcrumbList, and CreativeWork without invented fields', () => {
    const schemas = projectJsonLd(project);
    expect(schemas).toHaveLength(3);
    const types = schemas.map((s) => s['@type']);
    expect(types).toEqual(['WebPage', 'BreadcrumbList', 'CreativeWork']);

    const creativeWork = schemas[2] as Record<string, unknown>;
    expect(creativeWork).not.toHaveProperty('aggregateRating');
    expect(creativeWork).not.toHaveProperty('offers');
    expect(creativeWork).not.toHaveProperty('review');
  });

  it('returns no schemas when structured data is disabled', () => {
    const schemas = projectJsonLd({
      ...project,
      seo: {
        ...resolvedSeoStub(),
        structuredDataEnabled: false,
      },
    });
    expect(schemas).toEqual([]);
  });
});

function resolvedSeoStub() {
  return {
    title: 'T',
    description: 'D',
    canonicalUrl: 'https://example.com/p',
    robotsIndex: true,
    robotsFollow: true,
    openGraph: {
      title: 'T',
      description: 'D',
      image: null,
      url: 'https://example.com/p',
      type: 'article' as const,
      siteName: 'Project Universe',
    },
    twitter: {
      card: 'summary' as const,
      title: 'T',
      description: 'D',
      image: null,
    },
    keywords: [],
    imageAltText: null,
    structuredDataEnabled: true,
  };
}

describe('jsonLdString', () => {
  it('escapes angle brackets to prevent script breakout', () => {
    const output = jsonLdString({ name: '</script><script>alert(1)</script>' });
    expect(output).not.toContain('</script>');
    expect(output).toContain('\\u003c');
    expect(JSON.parse(output)).toEqual({
      name: '</script><script>alert(1)</script>',
    });
  });
});

describe('siteJsonLd', () => {
  it('emits WebSite and Person nodes', () => {
    const data = siteJsonLd() as { '@graph': { '@type': string }[] };
    const types = data['@graph'].map((node) => node['@type']);
    expect(types).toEqual(['WebSite', 'Person']);
  });
});

describe('pageMetadata / technologyMetadata', () => {
  it('sets canonical and index robots for public pages', () => {
    const metadata = pageMetadata({
      title: 'Explore',
      description: 'Discover projects.',
      path: '/explore',
    });
    expect(metadata.alternates?.canonical).toContain('/explore');
    expect(metadata.robots).toBeUndefined();
  });

  it('marks filtered pages noindex', () => {
    const metadata = pageMetadata({
      title: 'Explore',
      description: 'x',
      path: '/explore',
      noindex: true,
    });
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it('builds technology page metadata with counts', () => {
    const metadata = technologyMetadata({
      name: 'Angular',
      count: 3,
      canonical: '/explore/technology/Angular',
    });
    expect(metadata.description).toContain('3 projects');
    expect(metadata.alternates?.canonical).toContain(
      '/explore/technology/Angular',
    );
  });
});

describe('MetadataPreview', () => {
  it('renders SERP and social previews as text', () => {
    render(
      <MetadataPreview
        title="My Project Title"
        description="A description of the project."
        canonical="https://example.com/projects/x"
        image="https://cdn.example.com/og.png"
      />,
    );
    expect(screen.getByText('Search result preview')).toBeInTheDocument();
    expect(screen.getByText('Social share preview')).toBeInTheDocument();
    expect(screen.getAllByText('My Project Title').length).toBeGreaterThan(0);
  });

  it('shows a placeholder when no image is provided', () => {
    render(
      <MetadataPreview title="T" description="D" image={null} />,
    );
    expect(screen.getByText(/No image/)).toBeInTheDocument();
  });
});

describe('SeoIssueList', () => {
  const issues: SeoIssue[] = [
    {
      id: 'a',
      severity: 'suggestion',
      category: 'metadata',
      message: 'Minor note',
      recommendation: 'Fix it.',
      autofix: true,
      suggestion: 'Do the thing',
    },
    {
      id: 'b',
      severity: 'critical',
      category: 'content',
      message: 'Missing technologies',
      recommendation: 'Add technologies.',
      autofix: false,
    },
    {
      id: 'c',
      severity: 'warning',
      category: 'social',
      message: 'No OG image',
      recommendation: 'Add an image.',
      autofix: false,
    },
  ];

  it('renders issues sorted by severity with autofix markers', () => {
    render(<SeoIssueList issues={issues} />);
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Missing technologies');
    expect(items[1]).toHaveTextContent('No OG image');
    expect(items[2]).toHaveTextContent('Minor note');
    expect(screen.getByText('auto-fixable')).toBeInTheDocument();
    expect(screen.getByText(/Suggestion: Do the thing/)).toBeInTheDocument();
  });

  it('renders an empty state', () => {
    render(<SeoIssueList issues={[]} />);
    expect(screen.getByText(/No SEO issues found/)).toBeInTheDocument();
  });
});
