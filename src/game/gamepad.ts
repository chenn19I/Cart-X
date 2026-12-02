import type { PlayableDimensionId, RacerInput } from './types';

export interface GamepadSnapshot extends RacerInput {
  connected: boolean;
  pauseJustPressed: boolean;
  overdriveJustPressed: boolean;
}

const DEADZONE = 0.14;

// Track per-pad edge state for button presses without allocating per frame
const prevButtons: Record<number, boolean[]> = {
  0: [],
  1: [],
};

function applyDeadzone(val: number): number {
  if (Math.abs(val) < DEADZONE) return 0;
  return (val - Math.sign(val) * DEADZONE) / (1 - DEADZONE);
}

export function getConnectedGamepadCount(): number {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return 0;
  const pads = navigator.getGamepads();
  let count = 0;
  for (let i = 0; i < pads.length; i++) {
    if (pads[i] && pads[i]!.connected) count++;
  }
  return count;
}

export function readGamepadInput(
  padIndex: number,
  votingCandidates: PlayableDimensionId[],
): GamepadSnapshot {
  const empty: GamepadSnapshot = {
    connected: false,
    throttle: 0,
    brake: 0,
    steer: 0,
    driftHeld: false,
    driftJustPressed: false,
    useItemJustPressed: false,
    overdriveJustPressed: false,
    voteChoice: null,
    voteCycleJustPressed: false,
    pauseJustPressed: false,
  };

  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return empty;
  }

  const pads = navigator.getGamepads();
  let pad: Gamepad | null = null;
  let seen = 0;
  for (let i = 0; i < pads.length; i++) {
    const candidate = pads[i];
    if (candidate && candidate.connected) {
      if (seen === padIndex) {
        pad = candidate;
        break;
      }
      seen++;
    }
  }

  if (!pad) {
    prevButtons[padIndex] = [];
    return empty;
  }

  const prev = prevButtons[padIndex] ?? (prevButtons[padIndex] = []);
  const btnDown = (idx: number) => Boolean(pad!.buttons[idx]?.pressed);
  const btnVal = (idx: number) => pad!.buttons[idx]?.value ?? 0;
  const justPressed = (idx: number) => btnDown(idx) && !prev[idx];

  const axisSteer = applyDeadzone(pad.axes[0] ?? 0);
  const dpadSteer = (btnDown(15) ? 1 : 0) - (btnDown(14) ? 1 : 0);
  const steer = Math.max(-1, Math.min(1, Math.abs(axisSteer) > 0.05 ? axisSteer : dpadSteer));

  const throttle = Math.max(btnVal(7), btnDown(0) ? 1 : 0);
  const brake = Math.max(btnVal(6), btnDown(1) ? 1 : 0);

  const driftHeld = btnDown(5) || btnDown(2);
  const driftJustPressed = justPressed(5) || justPressed(2);
  const useItemJustPressed = justPressed(3);
  const overdriveJustPressed = justPressed(4) || justPressed(10);
  const voteCycleJustPressed =
    votingCandidates.length > 0 && (justPressed(12) || justPressed(8));
  const pauseJustPressed = justPressed(9);

  for (let i = 0; i < pad.buttons.length; i++) {
    prev[i] = Boolean(pad.buttons[i]?.pressed);
  }

  return {
    connected: true,
    throttle,
    brake,
    steer,
    driftHeld,
    driftJustPressed,
    useItemJustPressed,
    overdriveJustPressed,
    voteChoice: null,
    voteCycleJustPressed,
    pauseJustPressed,
  };
}
