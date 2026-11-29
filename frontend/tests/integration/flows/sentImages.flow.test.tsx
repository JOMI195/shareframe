import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { HttpResponse, http as mswHttp } from 'msw';
import * as imageEndpoints from '@/assets/endpoints/api/imagesEndpoints';
import { renderRoute } from '@tests/helpers/renderRoute';
import { signedInState } from '@tests/helpers/preloadedState';
import { makeImage, makePage, makeSentImage, seedUser } from '@tests/fixtures';
import { apiUrl } from '@tests/mocks/apiUrl';
import { server, withSentImages } from '@tests/mocks';
import { clickSpeedDialAction } from '@tests/helpers/speedDial';
import { setSmallScreen } from '@tests/setup/vitest.setup';

const ME = seedUser.username;

const received = makeSentImage({
  id: 1,
  sender: 'bob',
  reciever: ME,
  image: makeImage({ id: 11, name: 'von-bob.jpg' }),
  expires_at: '2099-01-01T10:00:00Z',
});

const sentByMe = makeSentImage({
  id: 2,
  sender: ME,
  reciever: 'carol',
  image: makeImage({ id: 12, name: 'an-carol.jpg' }),
  expires_at: '2000-01-01T10:00:00Z',
});

const scheduled = makeSentImage({
  id: 3,
  sender: ME,
  reciever: 'carol',
  image: makeImage({ id: 13, name: 'geplant.jpg' }),
  status: 'scheduled',
  scheduled_for: '2099-01-01T10:00:00Z',
  expires_at: '2099-01-02T10:00:00Z',
});

const openActivity = async (sentImages = [received, sentByMe]) => {
  server.use(...withSentImages(sentImages));
  const view = renderRoute('/aktivitaeten/', { preloadedState: signedInState() });
  await screen.findByText(/geteilte/);
  return view;
};

/** Every query the page sends, in order. */
const recordQueries = () => {
  const urls: string[] = [];
  server.use(
    mswHttp.get(apiUrl(imageEndpoints.getSentImagesUrl()), ({ request }) => {
      urls.push(new URL(request.url).search);
      return HttpResponse.json(makePage([received, sentByMe]));
    }),
  );
  return urls;
};

const chooseOption = async (
  user: ReturnType<typeof renderRoute>['user'],
  label: string,
  option: string,
) => {
  // The selects are disabled while the list reloads after a filter change.
  await waitFor(() => expect(screen.getByLabelText(label)).not.toHaveClass('Mui-disabled'));
  await user.click(screen.getByLabelText(label));
  await user.click(await within(await screen.findByRole('listbox')).findByRole('option', { name: option }));
  // The menu keeps the rest of the page inert until its close transition ends.
  await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
};

describe('activity list', () => {
  it('shows how many shared photos there are', async () => {
    await openActivity();

    expect(await screen.findByText('2 geteilte Fotos')).toBeInTheDocument();
  });

  it('says so when there is no activity', async () => {
    await openActivity([]);

    expect(
      await screen.findByText('Noch keine gesendeten oder erhaltenen Fotos'),
    ).toBeInTheDocument();
  });

  it('offers to reset filters that match nothing', async () => {
    server.use(...withSentImages([]));
    const { user, store } = renderRoute('/aktivitaeten/', {
      preloadedState: signedInState({
        entities: { images: { sentImagesFilters: { status: 'active', shipping: 'all', sender: '', receiver: '' } } },
      }),
    });

    const emptyState = (await screen.findByText('Keine Aktivitäten zu diesen Filtern')).parentElement!;
    await user.click(within(emptyState).getByRole('button', { name: 'Filter zurücksetzen' }));

    expect(store.getState().entities.images.sentImagesFilters.status).toBe('all');
    expect(await screen.findByText('Noch keine gesendeten oder erhaltenen Fotos')).toBeInTheDocument();
  });

  it('shows the pictures of sender and receiver next to their names', async () => {
    await openActivity([
      { ...received, sender_avatar: '/media/avatars/bob.jpg', reciever_avatar: null },
      { ...sentByMe, sender_avatar: null, reciever_avatar: null },
    ]);

    expect(await screen.findByRole('img', { name: 'bob', hidden: true })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'carol', hidden: true })).not.toBeInTheDocument();
    expect(screen.getByText('C')).toBeInTheDocument();
  });
});

describe('a photo sent to several friends', () => {
  const toFriends = ['bob', 'carol', 'dave', 'erin'].map((reciever, index) =>
    makeSentImage({
      id: 20 + index,
      group: 20,
      sender: ME,
      reciever,
      image: makeImage({ id: 30, name: 'an-alle.jpg' }),
      expires_at: index === 0 ? '2000-01-01T10:00:00Z' : '2099-01-01T10:00:00Z',
    }),
  );
  const cards = () => document.querySelectorAll('.MuiImageListItem-root [role="button"]');

  it('shows one card with every receiver and their states', async () => {
    await openActivity([...toFriends, received]);

    expect(cards()).toHaveLength(2);
    const card = cards()[0] as HTMLElement;
    expect(card).toHaveAttribute('aria-expanded', 'false');
    expect(card).toHaveTextContent('bob, carol, dave, erin');
    expect(within(card).getByText('+2')).toBeInTheDocument();
    expect(within(card).getByText('3 aktiv')).toBeInTheDocument();
    expect(within(card).getByText('1 abgelaufen')).toBeInTheDocument();
  });

  it('opens into one card per receiver, each with its own preview', async () => {
    const { user } = await openActivity([...toFriends, received]);

    await user.click(cards()[0] as HTMLElement);

    expect(cards()).toHaveLength(6);
    expect(cards()[0]).toHaveAttribute('aria-expanded', 'true');
    await user.click(cards()[2] as HTMLElement);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('carol')).toBeInTheDocument();
  });

  it('closes again', async () => {
    const { user } = await openActivity(toFriends);

    await user.click(cards()[0] as HTMLElement);
    await user.click(cards()[0] as HTMLElement);

    expect(cards()).toHaveLength(1);
  });
});

describe('filters on a phone', () => {
  it('collapse into one button that counts the active filters', async () => {
    setSmallScreen(true);
    const { user } = await openActivity();
    const urls = recordQueries();

    expect(screen.queryByLabelText('Status')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    await user.click(await screen.findByLabelText('Status'));
    await user.click(await within(await screen.findByRole('listbox')).findByRole('option', { name: 'Abgelaufene' }));
    await user.click(screen.getByRole('button', { name: 'Filter anwenden' }));

    await waitFor(() => expect(urls[urls.length - 1]).toContain('status=expired'));
    // The page stays hidden from the accessibility tree until the dialog has faded out.
    expect(await screen.findByRole('button', { name: 'Filter (1 aktiv)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filter zurücksetzen' })).toBeInTheDocument();
  });

  it('keeps the page size on the page and out of the filter dialog', async () => {
    setSmallScreen(true);
    const { user } = await openActivity();
    const urls = recordQueries();

    await chooseOption(user, 'Fotos pro Seite', '20');
    await waitFor(() => expect(urls[urls.length - 1]).toContain('page_size=20'));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Filter' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByLabelText('Fotos pro Seite')).not.toBeInTheDocument();
  });
});

describe('filters on a wide screen', () => {
  it('shows every filter on the page and applies a sender at once', async () => {
    const { user } = await openActivity();
    const urls = recordQueries();

    expect(screen.getByLabelText('Status')).toBeInTheDocument();
    expect(screen.getByLabelText('Richtung')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mehr Filter/ })).not.toBeInTheDocument();

    await user.click(screen.getAllByRole('combobox')[2]);
    await user.click(within(await screen.findByRole('listbox')).getByRole('option', { name: 'Du' }));

    await waitFor(() => expect(urls[urls.length - 1]).toContain(`sender=${ME}`));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Filter zurücksetzen' })).toBeEnabled());
  });
});

describe('blurring on a phone', () => {
  // A display switch rather than a filter: on the page, acting at once.
  it('keeps the switch on the page and out of the filter dialog', async () => {
    setSmallScreen(true);
    const { user, store } = await openActivity();

    const blur = screen.getByRole('switch', { name: 'Fotos an dich verbergen' });
    expect(blur).toBeChecked();
    await user.click(blur);
    expect(store.getState().ui.sentImages.dialogs.filter.hideToYouFilter).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Filter' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('switch')).not.toBeInTheDocument();
  });
});

describe('server side filters', () => {
  it('asks for the first page with a page size', async () => {
    const urls = recordQueries();
    renderRoute('/aktivitaeten/', { preloadedState: signedInState() });

    await waitFor(() => expect(urls[0]).toContain('page=1'));
    expect(urls[0]).toContain('page_size=');
  });

  it('narrows the query to expired photos', async () => {
    const { user } = await openActivity();
    const urls = recordQueries();

    await chooseOption(user, 'Status', 'Abgelaufene');

    await waitFor(() => expect(urls[urls.length - 1]).toContain('status=expired'));
  });

  it('narrows the query to what I sent', async () => {
    const { user } = await openActivity();
    const urls = recordQueries();

    await chooseOption(user, 'Richtung', 'Von dir gesendete');

    await waitFor(() => expect(urls[urls.length - 1]).toContain('shipping=sentByYou'));
  });

  it('narrows the query to scheduled photos', async () => {
    const { user } = await openActivity();
    const urls = recordQueries();

    await chooseOption(user, 'Status', 'Geplante');

    await waitFor(() => expect(urls[urls.length - 1]).toContain('status=scheduled'));
  });

  it('asks for the chosen page size from the first page', async () => {
    const { user } = await openActivity();
    const urls = recordQueries();

    await chooseOption(user, 'Fotos pro Seite', '30');

    await waitFor(() => expect(urls[urls.length - 1]).toContain('page_size=30'));
    expect(urls[urls.length - 1]).toContain('page=1');
  });

  // "Alle Fotos" is a sentinel, not a value the backend understands.
  it('leaves the sentinel out of the query again', async () => {
    const { user } = await openActivity();
    const urls = recordQueries();

    await chooseOption(user, 'Status', 'Abgelaufene');
    await waitFor(() => expect(urls[urls.length - 1]).toContain('status=expired'));

    await chooseOption(user, 'Status', 'Alle Fotos');

    await waitFor(() => expect(urls[urls.length - 1]).not.toContain('status='));
  });
});

describe('deactivating a shared photo', () => {
  it('stops an active photo after confirming', async () => {
    const calls: string[] = [];
    server.use(
      mswHttp.post(apiUrl(imageEndpoints.getSentImagesDeactivateUrl(received.id)), () => {
        calls.push('deactivate');
        return HttpResponse.json({ ...received, expires_at: '2000-01-01T00:00:00Z' });
      }),
    );
    const { user } = await openActivity();

    await user.click(document.querySelectorAll('.MuiImageListItem-root [role="button"]')[0] as HTMLElement);
    await user.click(await screen.findByRole('button', { name: 'Foto deaktivieren' }));
    await user.click(await screen.findByRole('button', { name: 'Deaktivieren' }));

    await waitFor(() => expect(calls).toEqual(['deactivate']));
  });

  it('offers no actions menu for a photo that already expired', async () => {
    const { user } = await openActivity([sentByMe]);

    await user.click(document.querySelectorAll('.MuiImageListItem-root [role="button"]')[0] as HTMLElement);

    expect(await screen.findByRole('button', { name: 'Foto herunterladen' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aktionen' })).not.toBeInTheDocument();
  });
});

describe('a scheduled photo', () => {
  const openScheduled = async () => {
    const view = await openActivity([scheduled]);
    await view.user.click(document.querySelectorAll('.MuiImageListItem-root [role="button"]')[0] as HTMLElement);
    return view;
  };

  it('shows how long it will be displayed', async () => {
    await openScheduled();

    expect(await screen.findByText('Anzeigedauer')).toBeInTheDocument();
    expect(screen.getByText('1 Tag')).toBeInTheDocument();
  });

  it('is labelled as scheduled', async () => {
    await openActivity([scheduled]);

    expect(screen.getByText('Geplant')).toBeInTheDocument();
  });

  it('can be sent right away', async () => {
    const calls: string[] = [];
    server.use(
      mswHttp.post(apiUrl(imageEndpoints.getSentImagesSendNowUrl(scheduled.id)), () => {
        calls.push('send-now');
        return HttpResponse.json({ ...scheduled, status: 'sent', scheduled_for: null });
      }),
    );
    const { user } = await openScheduled();

    await clickSpeedDialAction(user, 'Jetzt senden');
    expect(calls).toEqual([]);
    await user.click(await screen.findByRole('button', { name: 'Jetzt senden' }));

    await waitFor(() => expect(calls).toEqual(['send-now']));
  });

  it('is removed from the list once it is not sent', async () => {
    const calls: string[] = [];
    server.use(
      mswHttp.post(apiUrl(imageEndpoints.getSentImagesCancelScheduledUrl(scheduled.id)), () => {
        calls.push('cancel');
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = await openScheduled();

    await user.click(await screen.findByRole('button', { name: 'Geplantes Senden abbrechen' }));
    await user.click(await screen.findByRole('button', { name: 'Sendung abbrechen' }));

    await waitFor(() => expect(calls).toEqual(['cancel']));
    await waitFor(() => expect(document.querySelectorAll('.MuiImageListItem-root')).toHaveLength(0));
  });

  it('offers no deactivation', async () => {
    const { user } = await openScheduled();
    await user.hover(await screen.findByRole('button', { name: 'Aktionen' }));

    await screen.findByText('Jetzt senden');
    expect(screen.queryByText('Foto deaktivieren')).not.toBeInTheDocument();
  });
});
