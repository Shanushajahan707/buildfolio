import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { ProjectExplorer } from '../components/public/ProjectExplorer';
import { temporaryProjects } from '../lib/project-fixtures';
import type { PublicProjectSummary } from '../types/project';

const projects: PublicProjectSummary[] = temporaryProjects.map(
  ({
    id,
    slug,
    title,
    tagline,
    shortDescription,
    category,
    status,
    technologies,
    accentColor,
    isFeatured,
    displayOrder,
    publishedAt,
  }) => ({
    id,
    slug,
    title,
    tagline,
    shortDescription,
    category,
    status,
    technologies,
    accentColor,
    isFeatured,
    displayOrder,
    publishedAt,
  }),
);

describe('ProjectExplorer', () => {
  it('filters projects by search query', () => {
    render(<ProjectExplorer projects={projects} />);

    fireEvent.change(screen.getByLabelText(/search projects/i), {
      target: { value: 'belles' },
    });

    expect(screen.getByText('Belles Rental Management')).toBeInTheDocument();
    expect(screen.getByText('Belles Avenue')).toBeInTheDocument();
    expect(screen.queryByText('Weather App')).not.toBeInTheDocument();
  });

  it('shows an empty state and resets filters', () => {
    render(<ProjectExplorer projects={projects} />);

    fireEvent.change(screen.getByLabelText(/search projects/i), {
      target: { value: 'no-such-project-xyz' },
    });

    expect(screen.getByText('No projects match.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /reset filters/i }));

    expect(screen.getByText('Belles Rental Management')).toBeInTheDocument();
    expect(screen.getByText('Weather App')).toBeInTheDocument();
  });
});
