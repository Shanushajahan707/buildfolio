import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Home from '../app/(public)/page';

describe('Home page', () => {
  it('renders the Project Universe foundation', () => {
    render(<Home />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Project Universe' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/dedicated world for software projects/i)).toBeInTheDocument();
  });
});
