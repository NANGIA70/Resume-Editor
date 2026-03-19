/**
 * Tests for the editor tabs store (useEditorTabsStore).
 *
 * Covers: openTab, closeTab, setActiveTab, updateTabName,
 * duplicate prevention, active tab fallback on close, and edge cases.
 */

import { describe, it, expect, beforeEach } from 'vitest';

const { useEditorTabsStore } = await import(
  '@/lib/store/editor-tabs-store'
);

function getState() {
  return useEditorTabsStore.getState();
}

describe('EditorTabsStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    useEditorTabsStore.setState({ tabs: [], activeTabId: null });
  });

  describe('openTab', () => {
    it('adds a new tab and sets it as active', () => {
      getState().openTab('r1', 'My Resume');
      expect(getState().tabs).toHaveLength(1);
      expect(getState().tabs[0]).toEqual({ id: 'r1', name: 'My Resume' });
      expect(getState().activeTabId).toBe('r1');
    });

    it('does not duplicate a tab if already open, just activates it', () => {
      getState().openTab('r1', 'My Resume');
      getState().openTab('r2', 'Other Resume');
      expect(getState().activeTabId).toBe('r2');

      // Open r1 again - should not duplicate
      getState().openTab('r1', 'My Resume');
      expect(getState().tabs).toHaveLength(2);
      expect(getState().activeTabId).toBe('r1');
    });

    it('opens multiple tabs', () => {
      getState().openTab('r1', 'Resume 1');
      getState().openTab('r2', 'Resume 2');
      getState().openTab('r3', 'Resume 3');
      expect(getState().tabs).toHaveLength(3);
      expect(getState().activeTabId).toBe('r3');
    });
  });

  describe('closeTab', () => {
    it('removes the tab from the list', () => {
      getState().openTab('r1', 'Resume 1');
      getState().openTab('r2', 'Resume 2');
      getState().closeTab('r1');
      expect(getState().tabs).toHaveLength(1);
      expect(getState().tabs[0].id).toBe('r2');
    });

    it('activates the last remaining tab when closing the active tab', () => {
      getState().openTab('r1', 'Resume 1');
      getState().openTab('r2', 'Resume 2');
      getState().openTab('r3', 'Resume 3');
      // r3 is active, close it
      getState().closeTab('r3');
      expect(getState().activeTabId).toBe('r2'); // last remaining
    });

    it('sets activeTabId to null when closing the only tab', () => {
      getState().openTab('r1', 'My Resume');
      getState().closeTab('r1');
      expect(getState().tabs).toHaveLength(0);
      expect(getState().activeTabId).toBeNull();
    });

    it('does not change activeTabId when closing a non-active tab', () => {
      getState().openTab('r1', 'Resume 1');
      getState().openTab('r2', 'Resume 2');
      // r2 is active, close r1
      getState().closeTab('r1');
      expect(getState().activeTabId).toBe('r2');
    });
  });

  describe('setActiveTab', () => {
    it('changes the active tab', () => {
      getState().openTab('r1', 'Resume 1');
      getState().openTab('r2', 'Resume 2');
      getState().setActiveTab('r1');
      expect(getState().activeTabId).toBe('r1');
    });
  });

  describe('updateTabName', () => {
    it('updates the name of a tab', () => {
      getState().openTab('r1', 'Old Name');
      getState().updateTabName('r1', 'New Name');
      expect(getState().tabs[0].name).toBe('New Name');
    });

    it('does not modify other tabs', () => {
      getState().openTab('r1', 'Resume 1');
      getState().openTab('r2', 'Resume 2');
      getState().updateTabName('r1', 'Updated');
      expect(getState().tabs.find((t) => t.id === 'r2')?.name).toBe(
        'Resume 2'
      );
    });
  });
});
