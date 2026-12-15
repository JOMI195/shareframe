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
    expect(screen.getByText('Noch nie verbunden')).toBeInTheDocument();
  });

  it('says when an offline frame was last active', async () => {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    await openFrames([makeFrame({ ...frame, last_seen: threeDaysAgo })]);

    expect(screen.getByText('Zuletzt aktiv vor 3 Tagen')).toBeInTheDocument();
  });

  it('lists every frame on one page', async () => {
    const many = Array.from({ length: 8 }, (_, index) =>
      makeFrame({ id: index + 1, public_serial_number: index === 0 ? SERIAL : `AAAA-BBBB-CCCC-000${index}` }),
    );
    await openFrames(many);

    expect(screen.getAllByRole('button', { name: 'Einstellungen öffnen' })).toHaveLength(8);
    expect(screen.queryByRole('navigation', { name: /pagination/i })).not.toBeInTheDocument();
  });

  it('explains once how the settings open', async () => {
    const { user } = await openFrames([frame, makeFrame({ id: 2, public_serial_number: 'AAAA-BBBB-CCCC-0002' })]);

    expect(screen.getAllByText(/nur, wenn du im selben WLAN bist/)).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Hilfe' }));
    const dialog = await screen.findByRole('dialog', { name: 'Hilfe zum Öffnen' });
    expect(within(dialog).getByText(/Geräte in der Nähe/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Verstanden' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('leads from the help dialog to the help page', async () => {
    const { user } = await openFrames([frame]);

    await user.click(screen.getByRole('button', { name: 'Hilfe' }));
    const dialog = await screen.findByRole('dialog', { name: 'Hilfe zum Öffnen' });
    await user.click(within(dialog).getByRole('button', { name: 'Zur Hilfe mit Anleitung' }));

    expect(await screen.findByRole('button', { name: 'Anleitung als PDF herunterladen' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('cannot open a frame that has not reported an address', async () => {
    await openFrames([makeFrame({ ...frame, local_ip_address: null })]);

    expect(screen.getByRole('button', { name: 'Einstellungen öffnen' })).toBeDisabled();
    expect(screen.getByText('Der Bilderrahmen hat noch keine Adresse gemeldet')).toBeInTheDocument();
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
    const { user, store } = await openFrames([makeFrame({ ...frame, local_ip_address: '192.168.1.50' })]);

    await user.click(screen.getByRole('button', { name: 'Einstellungen öffnen' }));

    expect(open).toHaveBeenCalledWith('', '_blank');
    await waitFor(() => expect(tab.location.href).toBe('http://192.168.1.50/auth/sign-in#otp=123456'));
    expect(tab.opener).toBeNull();
    expect(store.getState().ui.frames.snackbar.alert.message).toBe('Code erstellt und weitergeleitet');
  });

  it('still opens the frame when no code can be had', async () => {
    const { tab } = fakeTab();
    server.use(mswHttp.post(apiUrl(frameEndpoints.getObtainFrameOtpUrl(1)), () => new HttpResponse(null, { status: 503 })));
    const { user } = await openFrames([makeFrame({ ...frame, local_ip_address: '192.168.1.50' })]);

    await user.click(screen.getByRole('button', { name: 'Einstellungen öffnen' }));

    await waitFor(() => expect(tab.location.href).toBe('http://192.168.1.50'));
  });

  it('waits for the code before the button can be pressed again', async () => {
    fakeTab();
    let release = () => {};
    server.use(
      mswHttp.post(apiUrl(frameEndpoints.getObtainFrameOtpUrl(1)), async () => {
        await new Promise<void>((resolve) => { release = resolve; });
        return HttpResponse.json({ otp: '123456', expires_in_minutes: '10' });
      }),
    );
    const { user } = await openFrames([makeFrame({ ...frame, local_ip_address: '192.168.1.50' })]);
    const button = screen.getByRole('button', { name: 'Einstellungen öffnen' });

    await user.click(button);

    await waitFor(() => expect(button).toBeDisabled());
    release();
    await waitFor(() => expect(button).toBeEnabled());
  });
});

describe('opening a frame in a browser that guards the local network', () => {
  const SIGN_IN = 'http://192.168.1.50/auth/sign-in#otp=123456';
  const withIp = makeFrame({ ...frame, local_ip_address: '192.168.1.50' });

  const grantLocalNetwork = (state: PermissionState) => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: { query: vi.fn().mockResolvedValue({ state }) },
    });
  };

  afterEach(() => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'permissions', { configurable: true, value: undefined });
  });

  const fakeTab = () => {
    const tab = { opener: {} as unknown, location: { href: '' } };
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    return tab;
  };

  const failToOpen = async () => {
    const view = await openFrames([withIp]);
    await view.user.click(screen.getByRole('button', { name: 'Einstellungen öffnen' }));
    return { ...view, dialog: await screen.findByRole('dialog', { name: 'Bilderrahmen nicht erreichbar' }) };
  };

  it.each(['granted', 'prompt'] as const)('opens the frame right away when access is %s', async (state) => {
    grantLocalNetwork(state);
    const tab = fakeTab();
    const { user } = await openFrames([withIp]);

    await user.click(screen.getByRole('button', { name: 'Einstellungen öffnen' }));

    await waitFor(() => expect(tab.location.href).toBe(SIGN_IN));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('explains how to allow access when it was blocked', async () => {
    grantLocalNetwork('denied');
    const open = vi.spyOn(window, 'open');

    const { dialog } = await failToOpen();

    expect(within(dialog).getByText(/Website-Einstellungen/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Geräte in der Nähe/)).toBeInTheDocument();
    expect(open).not.toHaveBeenCalled();
  });

  it('still opens the frame on request', async () => {
    grantLocalNetwork('denied');
    const tab = fakeTab();
    const { user, dialog } = await failToOpen();

    await user.click(within(dialog).getByRole('button', { name: 'Trotzdem öffnen' }));

    await waitFor(() => expect(tab.location.href).toBe(SIGN_IN));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('opens the frame once access is allowed', async () => {
    grantLocalNetwork('denied');
    const tab = fakeTab();
    const { user, dialog } = await failToOpen();

    grantLocalNetwork('granted');
    await user.click(within(dialog).getByRole('button', { name: 'Erneut versuchen' }));

    await waitFor(() => expect(tab.location.href).toBe(SIGN_IN));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('says so when access is still blocked on retry', async () => {
    grantLocalNetwork('denied');
    const { user, store, dialog } = await failToOpen();

    await user.click(within(dialog).getByRole('button', { name: 'Erneut versuchen' }));

    await waitFor(() => expect(store.getState().ui.frames.snackbar.alert.message).toBe('Lokales Netzwerk ist noch blockiert'));
    expect(screen.getByRole('dialog', { name: 'Bilderrahmen nicht erreichbar' })).toBeInTheDocument();
  });

  it('opens in this tab when the popup is blocked', async () => {
    grantLocalNetwork('granted');
    vi.spyOn(window, 'open').mockReturnValue(null);
    const assign = vi.fn();
    const { href, origin } = window.location;
    vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, href, origin, assign });
    const { user } = await openFrames([withIp]);

    await user.click(screen.getByRole('button', { name: 'Einstellungen öffnen' }));

    await waitFor(() => expect(assign).toHaveBeenCalledWith(SIGN_IN));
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

describe('frame actions menu', () => {
  const openInfo = async (frames = [frame]) => {
    const view = await openFrames(frames);
    await view.user.click(screen.getByRole('button', { name: 'Weitere Aktionen' }));
    const items = await screen.findAllByRole('menuitem');
    expect(items[0]).toHaveTextContent('Info');
    await view.user.click(items[0]);
    return { ...view, dialog: await screen.findByRole('dialog', { name: 'Info' }) };
  };

  it('lists the info about the frame first', async () => {
    const { dialog } = await openInfo([makeFrame({ ...frame, local_ip_address: '192.168.1.50', version: '2.3.0' })]);

    expect(within(dialog).getByText(SERIAL)).toBeInTheDocument();
    expect(within(dialog).getByText('192.168.1.50')).toBeInTheDocument();
    expect(within(dialog).getByText('2.3.0')).toBeInTheDocument();
    expect(within(dialog).getByText('01.01.2026')).toBeInTheDocument();
  });

  it('leaves out what the frame has not reported yet', async () => {
    const { dialog } = await openInfo([makeFrame({ ...frame, last_seen: null, local_ip_address: null, version: null })]);

    expect(within(dialog).getByText('Noch nie verbunden')).toBeInTheDocument();
    expect(within(dialog).getByText('Noch nicht gemeldet')).toBeInTheDocument();
    expect(within(dialog).queryByText('Software-Version')).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Adresse kopieren' })).not.toBeInTheDocument();
  });

  it.each([
    ['Seriennummer kopieren', SERIAL, 'Seriennummer kopiert'],
    ['Adresse kopieren', '192.168.1.50', 'Adresse kopiert'],
  ])('copies via %s', async (button, value, message) => {
    const { user, store, dialog } = await openInfo([makeFrame({ ...frame, local_ip_address: '192.168.1.50' })]);
    // userEvent.setup() installs its own clipboard stub, so override it afterwards.
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });

    await user.click(within(dialog).getByRole('button', { name: button }));

    expect(writeText).toHaveBeenCalledWith(value);
    await waitFor(() => expect(store.getState().ui.frames.snackbar.alert.message).toBe(message));
  });

  it('shows the one-time code dialog for the frame', async () => {
    const { user, store } = await openFrames();

    await user.click(screen.getByRole('button', { name: 'Weitere Aktionen' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Einmal-Code anzeigen' }));

    expect(store.getState().ui.frames.dialogs.requestOTP).toEqual({ open: true, frameId: 1 });
  });
});

describe('unregistering a frame', () => {
  const askToRemove = async (user: ReturnType<typeof renderRoute>['user']) => {
    await user.click(await screen.findByRole('button', { name: 'Weitere Aktionen' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Entfernen' }));
  };

  it('asks first and then releases the frame', async () => {
    const bodies: Record<string, unknown>[] = [];
    server.use(
      mswHttp.post(apiUrl(frameEndpoints.getUnregisterFrameUrl()), async ({ request }) => {
        bodies.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json(frame);
      }),
    );
    const { user } = await openFrames();

    await askToRemove(user);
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

    await askToRemove(user);
    await user.click(screen.getByRole('button', { name: 'Abbrechen' }));

    expect(calls).toHaveLength(0);
    expect(screen.getByText(SERIAL)).toBeInTheDocument();
  });
});
