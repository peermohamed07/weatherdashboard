import { render, screen } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  global.fetch = jest.fn(() => new Promise(() => {}));
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('renders weather dashboard search controls', () => {
  render(<App />);

  expect(screen.getByRole('heading', { name: /weather dashboard/i })).toBeInTheDocument();
  expect(screen.getByLabelText(/search location/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /searching/i })).toBeInTheDocument();
});
