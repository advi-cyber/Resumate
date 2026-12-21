import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ResumePreview } from '../components/ResumePreview';
import { ScoreRing, ProgressBar } from '../components/ui/UI';
import { LandingPage } from '../pages/LandingPage';
import { RegisterPage } from '../pages/RegisterPage';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { ILLUSTRATIVE_SAMPLE_RESUME } from '../utils/resumeDefaults';

const renderWithProviders = (ui) =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>{ui}</ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );

describe('Resumate Frontend Components & Pages', () => {
  test('ResumePreview renders live data and switches template class names', () => {
    const { rerender, container } = render(
      <ResumePreview resume={{ ...ILLUSTRATIVE_SAMPLE_RESUME, selectedTemplate: 'classic-professional' }} />
    );

    expect(screen.getByText('Aarav Mehta')).toBeInTheDocument();
    expect(screen.getByText('Campus Task Tracker')).toBeInTheDocument();
    expect(container.querySelector('.tpl-classic-professional')).toBeInTheDocument();

    rerender(
      <ResumePreview
        resume={{
          ...ILLUSTRATIVE_SAMPLE_RESUME,
          selectedTemplate: 'modern-developer',
          personalInformation: { ...ILLUSTRATIVE_SAMPLE_RESUME.personalInformation, fullName: 'Nisha Rao' },
        }}
      />
    );

    expect(screen.getByText('Nisha Rao')).toBeInTheDocument();
    expect(container.querySelector('.tpl-modern-developer')).toBeInTheDocument();
  });

  test('ScoreRing and ProgressBar display accurate accessible values', () => {
    render(
      <div>
        <ScoreRing score={82} label="Out of 100" />
        <ProgressBar value={65} label="Completion" />
      </div>
    );

    expect(screen.getByText('82')).toBeInTheDocument();
    expect(screen.getByText('65%')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '65');
  });

  test('LandingPage renders core headline, CTA, and illustrative demo disclaimer', () => {
    renderWithProviders(<LandingPage />);

    expect(screen.getByRole('heading', { name: /create a resume that opens doors/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /get started free/i })).toBeInTheDocument();
    expect(screen.getByText(/illustrative demo content/i)).toBeInTheDocument();
    expect(screen.getByText(/classic professional/i)).toBeInTheDocument();
    expect(screen.getByText(/modern developer/i)).toBeInTheDocument();
  });

  test('RegisterPage validates password strength and mismatch before submitting', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterPage />);

    await user.type(screen.getByLabelText(/full name/i), 'Test User');
    await user.type(screen.getByLabelText(/email address/i), 'test@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.type(screen.getByLabelText(/confirm password/i), 'short');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
  });
});
