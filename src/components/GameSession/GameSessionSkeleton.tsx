'use client';

import React from 'react';
import { LoadingSkeleton } from '@/components/ui/LoadingState/LoadingState';
import { clsx } from 'clsx';
import { HudCloseButton } from './HudCloseButton';

interface GameSessionSkeletonProps {
  className?: string;
  /** Adds the HUD Close control, for a wait the player may want to leave. */
  onBack?: () => void;
}

export const GameSessionSkeleton: React.FC<GameSessionSkeletonProps> = ({
  className = '',
  onBack,
}) => {
  return (
    <div
      data-testid="game-session-skeleton"
      className={clsx("manuscript-skeleton-viewport", className)}
    >
      {/* Floating HUD Skeleton */}
      <div className="manuscript-skeleton-header">
        <div className="manuscript-skeleton-avatar manuscript-skeleton-pulse" />
        {onBack ? (
          <div className="manuscript-ds3-controls manuscript-skeleton-controls">
            <HudCloseButton onBack={onBack} />
          </div>
        ) : (
          <div className="manuscript-skeleton-avatar manuscript-skeleton-pulse" />
        )}
      </div>

      {/* Main Narrative Stage Skeleton */}
      <main className="manuscript-skeleton-body">
        <div className="manuscript-skeleton-content">
          <div className="manuscript-skeleton-paragraph">
            <LoadingSkeleton
              skeletonLines={6}
            />
          </div>
          <div className="manuscript-skeleton-paragraph">
            <LoadingSkeleton
              skeletonLines={4}
            />
          </div>
        </div>
      </main>

      {/* Docked Action Rail Skeleton */}
      <div className="manuscript-skeleton-footer">
        <div className="manuscript-skeleton-footer-content">
          <div className="manuscript-skeleton-prompt manuscript-skeleton-pulse" />
          <div className="manuscript-skeleton-choice-grid">
            {[1, 2, 3].map((i) => (
              <div key={i} className="manuscript-skeleton-choice manuscript-skeleton-pulse" />
            ))}
          </div>
          <div className="manuscript-skeleton-input manuscript-skeleton-pulse" />
        </div>
      </div>
    </div>
  );
};
