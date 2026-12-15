import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { renderRoute } from '@tests/helpers/renderRoute';
import { signedInState } from '@tests/helpers/preloadedState';
import { apiUrl, server } from '@tests/mocks';
import { getManualUrl } from '@/assets/endpoints/api/manualEndpoints';

describe('help page', () => {
  it('downloads the manual only when the button is pressed', async () => {
    let requests = 0;
    server.use(
      http.get(apiUrl(getManualUrl()), () => {
        requests += 1;
        return new HttpResponse(new Blob(['%PDF-1.7']), { headers: { 'Content-Type': 'application/pdf' } });
      }),
    );
    renderRoute('/hilfe/', { preloadedState: signedInState() });

    const button = await screen.findByRole('button', { name: 'Anleitung als PDF herunterladen' });
    expect(requests).toBe(0);

    await userEvent.click(button);

    await waitFor(() => expect(requests).toBe(1));
    expect(URL.createObjectURL).toHaveBeenCalled();
  });

  it('shows an error when the manual cannot be loaded', async () => {
    server.use(http.get(apiUrl(getManualUrl()), () => new HttpResponse(null, { status: 404 })));
    renderRoute('/hilfe/', { preloadedState: signedInState() });

    await userEvent.click(await screen.findByRole('button', { name: 'Anleitung als PDF herunterladen' }));

    expect(await screen.findByText('Die Anleitung konnte nicht geladen werden.')).toBeInTheDocument();
  });
});
