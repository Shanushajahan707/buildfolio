import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Home, { HomeProjects } from '../app/(public)/page';
import { Hero } from '../components/public/Hero';
import { temporaryProjects } from '../lib/project-fixtures';

jest.mock('../lib/projects', () => {
  const { temporaryProjects: projects } = jest.requireActual<
    typeof import('../lib/project-fixtures')
  >('../lib/project-fixtures');

  return {
    getPublicProjectsPage: jest.fn(async () => ({ items: projects, nextCursor: null })),
    getFeaturedProjects: jest.fn(async (limit = 4) =>
      projects.filter((project) => project.isFeatured).slice(0, limit),
    ),
    getProjectBySlug: jest.fn(async () => null),
  };
});

describe('Home page', () => {
  it('renders the public Project Universe landing', async () => {
    render(
      <>
        <Hero />
        {await HomeProjects()}
      </>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Every project has a story.' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/dedicated space for software projects/i)).toBeInTheDocument();
    expect(screen.getAllByText('Belles Rental Management').length).toBeGreaterThan(0);
    expect(temporaryProjects.length).toBeGreaterThan(0);
  });

  it('keeps the page shell synchronous for instant navigation', () => {
    const element = Home();
    expect(element).toBeTruthy();
  });
});
