import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { HttpResponse, http as mswHttp } from 'msw';
import * as frameEndpoints from '@/assets/endpoints/api/framesEndpoints';
import { renderRoute } from '@tests/helpers/renderRoute';
import { signedInState } from '@tests/helpers/preloadedState';
import { desktopViewport, floatingButton } from '@tests/helpers/viewport';
import { makeFrame } from '@tests/fixtures';
import { apiUrl } from '@tests/mocks/apiUrl';
import { server, withFrames } from '@tests/mocks';

const SERIAL = 'EOJ8-WXBV-Y86U-3LL3';

const frame = makeFrame({ id: 1, public_serial_number: SERIAL, last_seen: new Date().toISOString() });

const openFrames = async (frames = [frame]) => {
  server.use(...withFrames(frames));
  const view = renderRoute('/bilderrahmen/', { preloadedState: signedInState() });
  if (frames.length > 0) await screen.findByText(SERIAL);
  return view;
};

describe('frame list', () => {
  it('lists the registered frames with their connection state', async () => {
    await openFrames();

    expect(await screen.findByText(SERIAL)).toBeInTheDocument();
    expect(screen.getByText('Online')).toBeInTheDocument();
  });

  it('marks a frame that has not reported in as offline', async () => {
    await openFrames([makeFrame({ id: 2, public_serial_number: SERIAL, last_seen: null })]);

    expect(await screen.findByText('Offline')).toBeInTheDocument();
  });

  it('says so when no frame is registered and offers to add one', async () => {
    const { user, store } = await openFrames([]);

    expect(await screen.findByText('Noch kein Bilderrahmen hinzugefügt')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ersten Bilderrahmen hinzufügen' }));

    expect(store.getState().ui.frames.dialogs.register.open).toBe(true);
  });

  it('offers a retry when the list could not be loaded', async () => {
    let fail = true;
    server.use(
      mswHttp.get(apiUrl(frameEndpoints.getFramesUrl()), () =>
        fail ? HttpResponse.json({}, { status: 500 }) : HttpResponse.json([frame]),
      ),
    );
    const { user } = renderRoute('/bilderrahmen/', { preloadedState: signedInState() });
    const retry = await screen.findByRole('button', { name: 'Erneut versuchen' });

    fail = false;
    await user.click(retry);

    expect(await screen.findByText(SERIAL)).toBeInTheDocument();
  });

  // frames.tsx refetches on window focus so a frame paired elsewhere shows up.
  it('refetches when the window regains focus', async () => {
    let calls = 0;
    server.use(
      mswHttp.get(apiUrl(frameEndpoints.getFramesUrl()), () => {
        calls += 1;
        return HttpResponse.json([frame]);
      }),
    );
    renderRoute('/bilderrahmen/', { preloadedState: signedInState() });
    await waitFor(() => expect(calls).toBe(1));

    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 31 * 1000);
    window.dispatchEvent(new Event('focus'));

    await waitFor(() => expect(calls).toBe(2));
  });

  it('does not refetch on a quick refocus', async () => {
    let calls = 0;
    server.use(
      mswHttp.get(apiUrl(frameEndpoints.getFramesUrl()), () => {
        calls += 1;
        return HttpResponse.json([frame]);
      }),
    );
    renderRoute('/bilderrahmen/', { preloadedState: signedInState() });
    await screen.findByText(frame.public_serial_number);

    window.dispatchEvent(new Event('focus'));

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(calls).toBe(1);
  });
});

describe('opening the settings of a frame', () => {
  // The tab opens on the click, before the code arrives, so no popup blocker stops it.
  const fakeTab = () => {
    const tab = { opener: {} as unknown, location: { href: '' } };
    const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    return { tab, open };
  };

  it('opens the frame signed in with a fresh one-time code', async () => {
    const { tab, open } = fakeTab();
    const { user } = await openFrames([makeFrame({ ...frame, local_ip_address: '192.168.1.50' })]);

    await user.click(screen.getByRole('button', { name: 'Öffnen' }));

    expect(open).toHaveBeenCalledWith('', '_blank');
    await waitFor(() => expect(tab.location.href).toBe('http://192.168.1.50/auth/sign-in#otp=123456'));
    expect(tab.opener).toBeNull();
  });

  it('still opens the frame when no code can be had', async () => {
    const { tab } = fakeTab();
    server.use(mswHttp.post(apiUrl(frameEndpoints.getObtainFrameOtpUrl(1)), () => new HttpResponse(null, { status: 503 })));
    const { user } = await openFrames([makeFrame({ ...frame, local_ip_address: '192.168.1.50' })]);

    await user.click(screen.getByRole('button', { name: 'Öffnen' }));

    await waitFor(() => expect(tab.location.href).toBe('http://192.168.1.50'));
  });
});

describe('opening a frame in a browser that guards the local network', () => {
  const FRAME_URL = 'http://192.168.1.50/';
  const reachable = makeFrame({ ...frame, local_ip_address: '192.168.1.50' });

  const grantLocalNetwork = (state: PermissionState) => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: { query: vi.fn().mockResolvedValue({ state }) },
    });
  };

  const frameAnswers = (answers: boolean) =>
    server.use(mswHttp.get(FRAME_URL, () => (answers ? new HttpResponse(null) : HttpResponse.error())));

  afterEach(() => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: undefined });
  });

  const fakeTab = () => {
    const tab = { opener: {} as unknown, location: { href: '' } };
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    return tab;
  };

  const unreachableIcon = () => screen.queryByRole('button', { name: 'Bilderrahmen nicht erreichbar' });

  const failToOpen = async () => {
    const view = await openFrames([reachable]);
    await view.user.click(screen.getByRole('button', { name: 'Öffnen' }));
    await view.user.click(await screen.findByRole('button', { name: 'Bilderrahmen nicht erreichbar' }));
    return { ...view, dialog: await screen.findByRole('dialog') };
  };

  it('opens the frame once it answers', async () => {
    grantLocalNetwork('granted');
    frameAnswers(true);
    const tab = fakeTab();
    const { user } = await openFrames([reachable]);

    await user.click(screen.getByRole('button', { name: 'Öffnen' }));

    await waitFor(() => expect(tab.location.href).toBe('http://192.168.1.50/auth/sign-in#otp=123456'));
    expect(unreachableIcon()).not.toBeInTheDocument();
  });

  it('marks the frame instead of opening a dead tab', async () => {
    grantLocalNetwork('prompt');
    frameAnswers(false);
    const open = vi.spyOn(window, 'open');
    const { user } = await openFrames([reachable]);

    await user.click(screen.getByRole('button', { name: 'Öffnen' }));

    expect(await screen.findByRole('button', { name: 'Bilderrahmen nicht erreichbar' })).toBeInTheDocument();
    expect(open).not.toHaveBeenCalled();
  });

  it('explains how to reach the frame from the mark', async () => {
    grantLocalNetwork('prompt');
    frameAnswers(false);

    const { dialog } = await failToOpen();

    expect(within(dialog).getByText(/Geräte in der Nähe/)).toBeInTheDocument();
    expect(within(dialog).queryByText(/Website-Einstellungen/)).not.toBeInTheDocument();
  });

  it('still opens the frame on request', async () => {
    grantLocalNetwork('prompt');
    frameAnswers(false);
    const tab = fakeTab();
    const { user, dialog } = await failToOpen();

    await user.click(within(dialog).getByRole('button', { name: 'Trotzdem öffnen' }));

    await waitFor(() => expect(tab.location.href).toBe('http://192.168.1.50/auth/sign-in#otp=123456'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('opens the frame when a check succeeds again', async () => {
    grantLocalNetwork('prompt');
    frameAnswers(false);
    const tab = fakeTab();
    const { user, dialog } = await failToOpen();

    frameAnswers(true);
    await user.click(within(dialog).getByRole('button', { name: 'Erneut prüfen' }));

    await waitFor(() => expect(tab.location.href).toBe('http://192.168.1.50/auth/sign-in#otp=123456'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(unreachableIcon()).not.toBeInTheDocument();
  });

  it('points to the site setting when local network access was blocked', async () => {
    grantLocalNetwork('denied');
    const open = vi.spyOn(window, 'open');

    const { dialog } = await failToOpen();

    expect(within(dialog).getByText(/Website-Einstellungen/)).toBeInTheDocument();
    expect(open).not.toHaveBeenCalled();
  });

  it('opens in this tab when the popup is blocked after the check', async () => {
    grantLocalNetwork('granted');
    frameAnswers(true);
    vi.spyOn(window, 'open').mockReturnValue(null);
    const assign = vi.fn();
    const { href, origin } = window.location;
    vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, href, origin, assign });
    const { user } = await openFrames([reachable]);

    await user.click(screen.getByRole('button', { name: 'Öffnen' }));

    await waitFor(() => expect(assign).toHaveBeenCalledWith('http://192.168.1.50/auth/sign-in#otp=123456'));
  });
});

describe('registering a frame', () => {
  const openDialog = async (user: ReturnType<typeof renderRoute>['user']) => {
    await user.click(screen.getByRole('button', { name: /Bilderrahmen hinzufügen/ }));
    return screen.findByRole('textbox', { name: 'Code' });
  };

  it('offers the register button inline on desktop', async () => {
    desktopViewport();
    const { user } = await openFrames();

    expect(floatingButton()).toBeNull();
    expect(await openDialog(user)).toBeInTheDocument();
  });

  it('asks only for the code the frame shows', async () => {
    const { user } = await openFrames();

    await openDialog(user);

    expect(screen.queryByRole('textbox', { name: 'Seriennummer' })).not.toBeInTheDocument();
  });

  it('registers the code that was typed and closes', async () => {
    const bodies: Record<string, unknown>[] = [];
    server.use(
      ...withFrames([]),
      mswHttp.post(apiUrl(frameEndpoints.getRegisterFrameUrl()), async ({ request }) => {
        bodies.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json(frame);
      }),
    );
    const { user, store } = renderRoute('/bilderrahmen/', { preloadedState: signedInState() });

    const field = await openDialog(user);
    await user.type(field, 'k7m2qx9p');
    await user.click(screen.getByRole('button', { name: 'Hinzufügen' }));

    await waitFor(() => expect(bodies).toEqual([{ claim_code: 'K7M2-QX9P' }]));
    await waitFor(() => expect(store.getState().ui.frames.dialogs.register.open).toBe(false));
  });

  it('opens prefilled from the link on the frame', async () => {
    server.use(...withFrames([]));
    const { store } = renderRoute('/bilderrahmen/?code=k7m2qx9p', { preloadedState: signedInState() });

    expect(await screen.findByRole('textbox', { name: 'Code' })).toHaveValue('K7M2-QX9P');
    expect(store.getState().ui.frames.dialogs.register.open).toBe(true);
  });

  it('insists on the code format', async () => {
    const calls: string[] = [];
    server.use(
      mswHttp.post(apiUrl(frameEndpoints.getRegisterFrameUrl()), () => {
        calls.push('called');
        return HttpResponse.json(frame);
      }),
    );
    const { user } = await openFrames();

    const field = await openDialog(user);
    await user.type(field, 'ABC');
    await user.click(screen.getByRole('button', { name: 'Hinzufügen' }));

    expect(await screen.findByText('Der Code muss das Format K7M2-QX9P haben')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('stays open when no frame shows the code', async () => {
    server.use(
      ...withFrames([]),
      mswHttp.post(apiUrl(frameEndpoints.getRegisterFrameUrl()), () =>
        HttpResponse.json({ detail: 'No frame shows this code.', code: 'frame_unavailable' }, { status: 404 }),
      ),
    );
    const { user, store } = renderRoute('/bilderrahmen/', { preloadedState: signedInState() });

    const field = await openDialog(user);
    await user.type(field, 'K7M2QX9P');
    await user.click(screen.getByRole('button', { name: 'Hinzufügen' }));

    await waitFor(() => expect(store.getState().ui.frames.snackbar.alert.severity).toBe('error'));
    expect(store.getState().ui.frames.dialogs.register.open).toBe(true);
  });

  it('closes from the header without a separate cancel button', async () => {
    const { user, store } = await openFrames();

    await openDialog(user);
    expect(screen.queryByRole('button', { name: 'Abbrechen' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Schließen' }));

    expect(store.getState().ui.frames.dialogs.register.open).toBe(false);
  });
});

describe('unregistering a frame', () => {
  it('asks first and then releases the frame', async () => {
    const bodies: Record<string, unknown>[] = [];
    server.use(
      mswHttp.post(apiUrl(frameEndpoints.getUnregisterFrameUrl()), async ({ request }) => {
        bodies.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json(frame);
      }),
    );
    const { user } = await openFrames();

    await user.click(await screen.findByRole('button', { name: 'Bilderrahmen entfernen' }));
    expect(
      await screen.findByText('Um ihn wieder hinzuzufügen, starte den Bilderrahmen neu. Er zeigt dann einen Code an.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Entfernen' }));

    await waitFor(() => expect(bodies).toEqual([{ public_serial_number: SERIAL }]));
  });

  it('keeps the frame when the confirmation is cancelled', async () => {
    const calls: string[] = [];
    server.use(
      mswHttp.post(apiUrl(frameEndpoints.getUnregisterFrameUrl()), () => {
        calls.push('called');
        return HttpResponse.json(frame);
      }),
    );
    const { user } = await openFrames();

    await user.click(await screen.findByRole('button', { name: 'Bilderrahmen entfernen' }));
    await user.click(screen.getByRole('button', { name: 'Abbrechen' }));

    expect(calls).toHaveLength(0);
    expect(screen.getByText(SERIAL)).toBeInTheDocument();
  });
});
