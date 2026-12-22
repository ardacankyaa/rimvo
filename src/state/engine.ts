import { createAudioEngine } from '../audio/public';
import type { DeckSnapshot } from '../audio/types';
import { cancelAllGestures } from '../ui/gesture-registry';
export const engine = createAudioEngine({defaultPitchMode:'independent'});
export const subscribe = (listener: () => void) => engine.subscribe(listener);
export const getSnapshot = () => engine.getSnapshot();

/** A playing deck keeps playing, and must stay pausable, while its replacement loads. */
export function isDeckPlaying(deck: DeckSnapshot): boolean {
  return deck.status === 'playing' || (deck.status === 'loading' && deck.track !== null && engine.readPosition(deck.id).playing);
}
const onPageHide = (event: PageTransitionEvent) => {
  cancelAllGestures();
  if (event.persisted) void engine.suspend().catch(() => undefined);
  else void engine.dispose().catch(() => undefined);
};
window.addEventListener('pagehide', onPageHide);
if (import.meta.hot) import.meta.hot.dispose(() => {
  window.removeEventListener('pagehide', onPageHide);
  cancelAllGestures();
  void engine.dispose().catch(() => undefined);
});
