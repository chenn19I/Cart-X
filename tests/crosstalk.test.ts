import { describe, expect, it } from 'vitest';
import { CHARACTER_LIST } from '../src/data/characters';
import { CrosstalkManager, type CrosstalkEventType } from '../src/game/crosstalk';

const EVENTS: CrosstalkEventType[] = [
  'race_start',
  'perfect_launch',
  'overtake',
  'overtaken',
  'overdrive',
  'stunt_chain',
  'item_hit',
  'got_hit',
  'mirror_reflect',
  'dimension_warp',
  'final_lap',
  'ability',
];

describe('CrossWorlds Crosstalk HUD System', () => {
  it('provides distinct voiced banter lines for every playable driver across all race events', () => {
    const cm = new CrosstalkManager();
    let clock = 10_000;

    for (const ch of CHARACTER_LIST) {
      for (const evt of EVENTS) {
        clock += 10_000;
        const msg = cm.trigger(evt, ch.id, {
          rivalId: 'bayu',
          rivalName: 'Bramwell',
          dimensionName: 'Crater (Heat)',
          nowMs: clock,
        });
        expect(msg, `Missing line for ${ch.id}/${evt}`).not.toBeNull();
        expect(msg!.line.length).toBeGreaterThan(8);
        expect(msg!.line).not.toContain('{rival}');
        expect(msg!.line).not.toContain('{dimension}');
      }
    }
  });

  it('enforces priority interrupts, cooldowns, expiration, and clear()', () => {
    const cm = new CrosstalkManager();
    const low = cm.trigger('ability', 'ratri', { nowMs: 1000 });
    expect(low).not.toBeNull();
    expect(cm.getActive(1500)?.tag).toBe('SIGNATURE');

    // Equal/lower priority within active window & global cooldown is skipped
    expect(cm.trigger('stunt_chain', 'ratri', { nowMs: 2000 })).toBeNull();

    // High-priority event interrupts active message cleanly
    const warp = cm.trigger('dimension_warp', 'ratri', {
      dimensionName: 'Glacier (Slip)',
      nowMs: 2200,
    });
    expect(warp).not.toBeNull();
    expect(warp!.mood).toBe('warp');
    expect(warp!.line).toContain('Glacier (Slip)');

    // Rival portrait attachment
    const ov = cm.trigger('overtake', 'tala', {
      rivalId: 'kirana',
      rivalName: 'Elowen',
      nowMs: 12000,
    });
    expect(ov?.rivalId).toBe('kirana');
    expect(ov?.line).toContain('Elowen');

    // Expires cleanly after TTL
    expect(cm.getActive(20000)).toBeNull();

    cm.trigger('final_lap', 'surya', { nowMs: 25000 });
    expect(cm.getActive(25500)).not.toBeNull();
    cm.clear();
    expect(cm.getActive(25500)).toBeNull();
  });
});
