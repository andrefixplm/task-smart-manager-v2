import { create } from "zustand";

interface UIState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  rightPanelOpen: boolean;
  setRightPanelOpen: (open: boolean) => void;
}

const KEY = "tsm.v2.ui";

function load(): Partial<UIState> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

function save(state: Pick<UIState, "sidebarCollapsed" | "rightPanelOpen">): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* noop */
  }
}

const initial = load();

export const useUIStore = create<UIState>((set, get) => ({
  sidebarCollapsed: initial.sidebarCollapsed ?? false,
  rightPanelOpen: initial.rightPanelOpen ?? false,
  toggleSidebar: () => {
    set({ sidebarCollapsed: !get().sidebarCollapsed });
    save({ sidebarCollapsed: get().sidebarCollapsed, rightPanelOpen: get().rightPanelOpen });
  },
  setRightPanelOpen: (open) => {
    set({ rightPanelOpen: open });
    save({ sidebarCollapsed: get().sidebarCollapsed, rightPanelOpen: open });
  },
}));
