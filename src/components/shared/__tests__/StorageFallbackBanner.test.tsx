import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { StorageFallbackBanner } from '../StorageFallbackBanner';
import {
  _resetStorageStatusForTesting,
  _setStorageStatusForTesting,
} from '@/state/persistence';
import { StorageStatus } from '@/lib/storage/resilientStorage';

describe('StorageFallbackBanner', () => {
  beforeEach(() => {
    _resetStorageStatusForTesting();
  });

  afterEach(() => {
    _resetStorageStatusForTesting();
  });

  it('renders ErrorBlock with warning message when storage status is unavailable', () => {
    _setStorageStatusForTesting(StorageStatus.UNAVAILABLE, {
      message: 'IndexedDB not available in this environment',
    });

    render(<StorageFallbackBanner />);

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveClass('storage-fallback-banner');
    expect(screen.getByText(/can't save to this browser/i)).toBeInTheDocument();
    expect(screen.getByText(/export your data from Settings/i)).toBeInTheDocument();
    // The raw failure belongs in the log, not in the player's alert.
    expect(screen.queryByText(/IndexedDB/i)).not.toBeInTheDocument();
  });

  it('renders fallback warning when unavailable without a detailed notice message', () => {
    _setStorageStatusForTesting(StorageStatus.UNAVAILABLE, null);

    render(<StorageFallbackBanner />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(
      screen.getByText(
        "Narraitor can't save to this browser right now. Keep this tab open, and export your data from Settings so you don't lose your progress."
      )
    ).toBeInTheDocument();
  });

  it('tells a stale tab to reload', () => {
    _setStorageStatusForTesting(StorageStatus.STALE, null);

    render(<StorageFallbackBanner />);

    expect(screen.getByRole('alert')).toHaveTextContent(/another tab saved newer changes/i);
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
  });

  it('tells the player to reload when saved data could not be read', () => {
    _setStorageStatusForTesting(StorageStatus.UNREADABLE, null);

    render(<StorageFallbackBanner />);

    expect(screen.getByRole('alert')).toHaveTextContent(/couldn't read some of your saved data/i);
    // A backup made now would be missing whatever didn't load.
    expect(screen.queryByText(/export your data/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
  });

  it('reacts dynamically to storage status change events', () => {
    const { container } = render(<StorageFallbackBanner />);
    expect(container.firstChild).toBeNull();

    act(() => {
      _setStorageStatusForTesting(StorageStatus.UNAVAILABLE, {
        message: 'Quota exceeded',
      });
    });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/can't save to this browser/i)).toBeInTheDocument();

    act(() => {
      _setStorageStatusForTesting(null, null);
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
