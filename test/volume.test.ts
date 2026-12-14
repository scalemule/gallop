import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GallopPlayerCore } from '../src/core/GallopPlayerCore';

let player: GallopPlayerCore;
function mount(muted = false) {
  const host = document.body.appendChild(document.createElement('div'));
  player = new GallopPlayerCore(host, { muted, analytics: { enabled: false } });
  const button = host.querySelector<HTMLButtonElement>('.gallop-volume button')!;
  const video = host.querySelector('video')!;
  return { button, video };
}

// jsdom has no layout engine. Only the unrelated settings menu observes size.
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
});

afterEach(() => {
  player?.destroy();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe('Gallop volume controls', () => {
  it('restores a positive gain on one tap when the volume slider was at zero', () => {
    const { button, video } = mount();
    player.volume = 0.35;
    player.volume = 0;
    video.dispatchEvent(new Event('volumechange'));
    expect(button.getAttribute('aria-label')).toBe('Unmute');
    button.click();
    expect(video.volume).toBeCloseTo(0.35);
    expect(video.muted).toBe(false);
    video.dispatchEvent(new Event('volumechange'));
    expect(button.getAttribute('aria-label')).toBe('Mute');
    button.click();
    expect(video.muted).toBe(true);
    expect(video.volume).toBeCloseTo(0.35);
  });

  it('starts with the actual mute state and recovers a muted zero-volume player', () => {
    const { button, video } = mount(true);
    expect(button.getAttribute('aria-label')).toBe('Unmute');
    expect(video.muted).toBe(true);
    player.volume = 0;
    button.click();
    expect(video.muted).toBe(false);
    expect(video.volume).toBeGreaterThan(0);
  });

  it('restores sound via the keyboard without starting a paused video', () => {
    const { button, video } = mount();
    button.focus();
    player.volume = 0;
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
    expect(video.muted).toBe(false);
    expect(video.volume).toBeGreaterThan(0);
    expect(video.paused).toBe(true);
  });
});
