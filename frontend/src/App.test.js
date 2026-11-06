import { render, screen } from '@testing-library/react';
import App from './App';
import { AuthProvider } from './context/AuthContext';

test('redirects an unauthenticated patient history visit to login', () => {
  localStorage.clear();
  window.history.replaceState({}, '', '/history');
  render(<AuthProvider><App /></AuthProvider>);
  expect(window.location.pathname).toBe('/login');
  expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
});
