import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Home from '../app/(public)/page';

describe('Home page', () => {
  it('renders the public Project Universe landing', () => {
    render(<Home />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Every project has a story.' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/dedicated space for software projects/i)).toBeInTheDocument();
    expect(screen.getAllByText('Belles Rental Management').length).toBeGreaterThan(0);
  });
});
