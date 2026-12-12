export interface RaceInputActions {
  onToggleRun?: () => void;
  onSetSpeed?: (speed: 1 | 2 | 4 | 8 | 16) => void;
  onCycleCamera?: () => void;
  onToggleRenderMode?: () => void;
}

const SPEED_MAP: Record<string, 1 | 2 | 4 | 8 | 16> = {
  '1': 1,
  '2': 2,
  '3': 4,
  '4': 8,
  '5': 16,
};

function isEditableElement(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement
  );
}

export function handleTitleKeyboardShortcut(e: KeyboardEvent, onLaunch: () => void): void {
  if (isEditableElement(e.target)) return;
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    onLaunch();
  }
}

export function handleRaceKeyboardShortcut(e: KeyboardEvent, actions: RaceInputActions): void {
  if (isEditableElement(e.target)) return;
  if (e.key === ' ') {
    e.preventDefault();
    actions.onToggleRun?.();
    return;
  }
  const speed = SPEED_MAP[e.key];
  if (speed && actions.onSetSpeed) {
    e.preventDefault();
    actions.onSetSpeed(speed);
    return;
  }
  if (e.key === 'c' || e.key === 'C') {
    e.preventDefault();
    actions.onCycleCamera?.();
    return;
  }
  if (e.key === 'v' || e.key === 'V') {
    e.preventDefault();
    actions.onToggleRenderMode?.();
  }
}
