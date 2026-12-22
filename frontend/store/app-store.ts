import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { buildApiUrl } from "@/lib/api";

type LoginResponse = {
  ok?: boolean;
  access_token?: string;
  detail?: string;
};

type Credentials = { email: string; password: string };

type AppState = {
  loggedIn: boolean;
  isAdmin: boolean;
  accessToken: string | null;
  authHydrated: boolean;
  loggingIn: boolean;
  loginError: string | null;
  menuOpen: boolean;
  mailModalOpen: boolean;
  darkMode: boolean;
  searchQuery: string;
  dateValue: string;
  login: (credentials: Credentials) => Promise<boolean>;
  loginAdmin: (credentials: Credentials) => Promise<boolean>;
  logout: () => void;
  clearLoginError: () => void;
  toggleMenu: () => void;
  setMailModalOpen: (open: boolean) => void;
  toggleDarkMode: () => void;
  setSearchQuery: (query: string) => void;
  setDateValue: (value: string) => void;
};

/** Send credentials to a FastAPI login endpoint and store the approved session. */
async function requestLogin(
  path: "/login" | "/admin/login",
  credentials: Credentials,
  isAdmin: boolean,
  set: (partial: Partial<AppState>) => void
): Promise<boolean> {
  set({ loginError: null, loggingIn: true });
  try {
    const response = await fetch(buildApiUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });

    const data: LoginResponse = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok || !data.access_token) {
      set({
        loginError: data.detail || "아이디 또는 비밀번호를 확인해 주세요.",
      });
      return false;
    }

    set({
      loggedIn: true,
      isAdmin,
      accessToken: data.access_token,
      authHydrated: true,
      loginError: null,
    });
    return true;
  } catch {
    set({ loginError: "백엔드 서버에 연결할 수 없습니다." });
    return false;
  } finally {
    set({ loggingIn: false });
  }
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      loggedIn: false,
      isAdmin: false,
      accessToken: null,
      authHydrated: false,
      loggingIn: false,
      loginError: null,
      menuOpen: false,
      mailModalOpen: false,
      darkMode: true,
      searchQuery: "",
      dateValue: "",

      login: (credentials) => requestLogin("/login", credentials, false, set),
      loginAdmin: (credentials) => requestLogin("/admin/login", credentials, true, set),

      logout: () => set({ loggedIn: false, isAdmin: false, accessToken: null, loginError: null }),
      clearLoginError: () => set({ loginError: null }),
      toggleMenu: () => set((state) => ({ menuOpen: !state.menuOpen })),
      setMailModalOpen: (open) => set({ mailModalOpen: open }),
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setDateValue: (dateValue) => set({ dateValue }),
    }),
    {
      name: "tweek-auth",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        loggedIn: state.loggedIn,
        isAdmin: state.isAdmin,
        accessToken: state.accessToken,
      }),
      skipHydration: true,
      onRehydrateStorage: () => () => {
        useAppStore.setState({ authHydrated: true });
      },
    }
  )
);
