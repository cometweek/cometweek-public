import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { buildApiUrl } from "@/lib/api";

type LoginResponse = {
  ok?: boolean;
  must_change_password?: boolean;
  is_admin?: boolean;
  access_token?: string;
  detail?: unknown;
};

type Credentials = { email: string; password: string };

type AppState = {
  loggedIn: boolean;
  isAdmin: boolean;
  /** 백엔드가 작업장 팀원이 아니라고 답한 계정. 작업장 버튼을 숨길 때만 쓴다. */
  workplaceDenied: boolean;
  accessToken: string | null;
  authHydrated: boolean;
  loggingIn: boolean;
  loginError: string | null;
  /** 임시 비밀번호로 로그인해서 새 비밀번호를 정해야 하는 사람. 저장하지 않고 메모리에만 둔다. */
  pendingCredentials: Credentials | null;
  /** 아직 관리자 계정에 연결되지 않은 구글 증명서. 저장하지 않고 메모리에만 둔다. */
  pendingGoogleCredential: string | null;
  menuOpen: boolean;
  mailModalOpen: boolean;
  darkMode: boolean;
  searchQuery: string;
  dateValue: string;
  login: (credentials: Credentials) => Promise<boolean>;
  /** 구글이 준 증명서를 백엔드에 보내 멤버십 계정인지 확인받는다. */
  loginWithGoogle: (credential: string) => Promise<boolean>;
  loginAdmin: (credentials: Credentials) => Promise<boolean>;
  /** 구글이 준 증명서를 백엔드에 보내 관리자인지 확인받는다. */
  loginAdminWithGoogle: (credential: string) => Promise<boolean>;
  /** 처음 한 번, 관리자 비밀번호로 구글 계정을 연결하고 로그인한다. */
  linkAdminGoogle: (password: string) => Promise<boolean>;
  /** 새 비밀번호를 정하고 로그인을 마친다. */
  changePassword: (newPassword: string) => Promise<boolean>;
  logout: () => void;
  /** 같은 계정으로 열어 둔 다른 창(작업장 등)까지 함께 로그아웃한다. */
  logoutAllWindows: () => void;
  clearLoginError: () => void;
  toggleMenu: () => void;
  setMailModalOpen: (open: boolean) => void;
  toggleDarkMode: () => void;
  setSearchQuery: (query: string) => void;
  setDateValue: (value: string) => void;
};

/** Send credentials to a FastAPI login endpoint and store the approved session. */
async function requestLogin(
  path: "/login" | "/admin/login" | "/login/google" | "/admin/login/google" | "/login/password",
  body: Credentials | { credential: string; password?: string } | { email: string; current_password: string; new_password: string },
  isAdmin: boolean,
  set: (partial: Partial<AppState>) => void
): Promise<boolean> {
  set({ loginError: null, loggingIn: true });
  try {
    const response = await fetch(buildApiUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data: LoginResponse = await response.json().catch(() => ({}));
    if (response.ok && data.must_change_password && "email" in body && "password" in body) {
      set({ pendingCredentials: body });
      return false;
    }
    if (response.status === 409 && "credential" in body) {
      set({ pendingGoogleCredential: body.credential });
      return false;
    }
    if (!response.ok || !data.ok || !data.access_token) {
      set({
        loginError: typeof data.detail === "string" ? data.detail : "아이디 또는 비밀번호를 확인해 주세요.",
      });
      return false;
    }

    set({
      loggedIn: true,
      isAdmin: isAdmin || data.is_admin === true,
      workplaceDenied: false,
      accessToken: data.access_token,
      pendingCredentials: null,
      pendingGoogleCredential: null,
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

const LOGOUT_CHANNEL = "tweek-logout";

/** 토큰에 적힌 계정 id. 창끼리 같은 계정인지 비교할 때만 쓰고, 권한 확인은 백엔드가 한다. */
function getAccountId(accessToken: string | null): string | null {
  try {
    const payload = (accessToken ?? "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims: { sub?: string } = JSON.parse(atob(payload));
    return claims.sub ?? null;
  } catch {
    return null;
  }
}

/** 다른 창에서 같은 계정이 로그아웃하면 이 창도 로그아웃한다. 돌려준 함수를 부르면 그만 듣는다. */
export function listenForLogout(): () => void {
  const channel = new BroadcastChannel(LOGOUT_CHANNEL);
  channel.onmessage = (event: MessageEvent<string>) => {
    const { accessToken, logout } = useAppStore.getState();
    if (getAccountId(accessToken) === event.data) logout();
  };
  return () => channel.close();
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      loggedIn: false,
      isAdmin: false,
      workplaceDenied: false,
      accessToken: null,
      authHydrated: false,
      loggingIn: false,
      loginError: null,
      pendingCredentials: null,
      pendingGoogleCredential: null,
      menuOpen: false,
      mailModalOpen: false,
      darkMode: true,
      searchQuery: "",
      dateValue: "",

      login: (credentials) => requestLogin("/login", credentials, false, set),
      loginWithGoogle: (credential) => requestLogin("/login/google", { credential }, false, set),
      loginAdmin: (credentials) => requestLogin("/admin/login", credentials, true, set),
      loginAdminWithGoogle: (credential) => requestLogin("/admin/login/google", { credential }, true, set),
      linkAdminGoogle: async (password) => {
        const credential = get().pendingGoogleCredential;
        if (!credential) return false;
        return requestLogin("/admin/login/google", { credential, password }, true, set);
      },

      changePassword: async (newPassword) => {
        const pending = get().pendingCredentials;
        if (!pending) return false;
        const body = { email: pending.email, current_password: pending.password, new_password: newPassword };
        return requestLogin("/login/password", body, false, set);
      },

      logout: () =>
        set({
          loggedIn: false,
          isAdmin: false,
          workplaceDenied: false,
          accessToken: null,
          loginError: null,
          pendingCredentials: null,
          pendingGoogleCredential: null,
        }),
      logoutAllWindows: () => {
        const accountId = getAccountId(get().accessToken);
        if (accountId) {
          const channel = new BroadcastChannel(LOGOUT_CHANNEL);
          channel.postMessage(accountId);
          channel.close();
        }
        get().logout();
      },
      clearLoginError: () => set({ loginError: null, pendingGoogleCredential: null }),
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
        workplaceDenied: state.workplaceDenied,
        accessToken: state.accessToken,
      }),
      skipHydration: true,
      onRehydrateStorage: () => () => {
        useAppStore.setState({ authHydrated: true });
      },
    }
  )
);
