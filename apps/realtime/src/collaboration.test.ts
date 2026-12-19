import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';

describe('Yjs collaboration state', () => {
  it('merges concurrent offline edits regardless of update delivery order', () => {
    const first = new Y.Doc();
    const second = new Y.Doc();
    const firstText = first.getText('description');
    const secondText = second.getText('description');
    const firstUpdates: Uint8Array[] = [];
    const secondUpdates: Uint8Array[] = [];
    first.on('update', (update) => firstUpdates.push(update));
    second.on('update', (update) => secondUpdates.push(update));

    firstText.insert(0, 'A');
    secondText.insert(0, 'B');
    firstUpdates.forEach((update) => Y.applyUpdate(second, update));
    secondUpdates.forEach((update) => Y.applyUpdate(first, update));

    expect(firstText.toString()).toBe(secondText.toString());
    expect([...firstText.toString()].sort()).toEqual(['A', 'B']);

    const recovered = new Y.Doc();
    Y.applyUpdate(recovered, Y.encodeStateAsUpdate(first));
    expect(recovered.getText('description').toString()).toBe(firstText.toString());

    first.destroy();
    second.destroy();
    recovered.destroy();
  });
});
