import type { TrackingEvent } from '@abtest/shared';
import { expect, test } from 'vitest';
import { behavior } from './behavior';

test('largura típica do movimento: mediana só do dispositivo visto', () => {
  const move = (vw: number, device = 'desktop') =>
    ({ type: 'move', device, variations: {}, points: [[0.5, 10]], vw }) as unknown as TrackingEvent;
  const evs = [move(1920), move(1280), move(1920), move(390, 'mobile')];
  expect(behavior(evs, {}).vw).toBe(1920);
  expect(behavior(evs, { device: 'mobile' }).vw).toBe(390);
  expect(behavior([], {}).vw).toBeUndefined();
});
