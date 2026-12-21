import { useMemo, useSyncExternalStore } from 'react';

import {
  BackgroundPresets,
  DEFAULT_BACKGROUND_ID,
  MAX_CUSTOM_BACKGROUNDS,
  toBackgroundTheme,
  type BackgroundTheme,
  type CustomBackground,
} from '@/constants/backgrounds';
import { loadBackgroundPrefs, saveBackgroundPrefs, type BackgroundPrefs } from '@/utils/backgroundStorage';

/*
 * Store nhỏ dùng chung (useSyncExternalStore) thay vì Context: không cần bọc Provider ở _layout,
 * màn nào gọi hook cũng nhận cùng một lựa chọn. Áp dụng toàn app sau này chỉ cần gọi hook ở màn đó.
 */
let state: BackgroundPrefs = { selectedId: DEFAULT_BACKGROUND_ID, customs: [] };
let loadStarted = false;
// Người dùng đã đổi trước khi đọc xong dữ liệu cũ thì không ghi đè lựa chọn mới.
let changedBeforeLoad = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function update(next: BackgroundPrefs) {
  changedBeforeLoad = true;
  state = next;
  emit();
  void saveBackgroundPrefs(next);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loadStarted) {
    loadStarted = true;
    void loadBackgroundPrefs().then((saved) => {
      if (saved === null || changedBeforeLoad) return;
      state = saved;
      emit();
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

function select(id: string) {
  update({ ...state, selectedId: id });
}

/** Thêm phông tự tạo và chọn luôn. Trả về false nếu đã đủ số lượng. */
function addCustom(top: string, bottom: string): boolean {
  if (state.customs.length >= MAX_CUSTOM_BACKGROUNDS) return false;
  const custom: CustomBackground = { id: `custom-${Date.now()}`, top, bottom };
  update({ selectedId: custom.id, customs: [...state.customs, custom] });
  return true;
}

function removeCustom(id: string) {
  update({
    selectedId: state.selectedId === id ? DEFAULT_BACKGROUND_ID : state.selectedId,
    customs: state.customs.filter((custom) => custom.id !== id),
  });
}

export function useBackgroundTheme() {
  const prefs = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const themes = useMemo<BackgroundTheme[]>(
    () => [...BackgroundPresets, ...prefs.customs.map(toBackgroundTheme)],
    [prefs.customs],
  );
  const theme = themes.find((item) => item.id === prefs.selectedId) ?? BackgroundPresets[0];

  return {
    theme,
    themes,
    canAddCustom: prefs.customs.length < MAX_CUSTOM_BACKGROUNDS,
    select,
    addCustom,
    removeCustom,
  };
}
