import { create } from "zustand";
import { authApi } from "@/lib/api";
import type { User } from "@/lib/api/types";
import {
  cleanupConflictingAuthData,
  getAuthSummary,
} from "@/utils/auth-cleanup";

export type UserRole = "admin" | "doctor" | "nurse";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
  two_fa_enabled: boolean;
  exp: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface TwoFACredentials {
  email: string;
  password: string;
  totpCode: string;
}

export interface LoginResult {
  success: boolean;
  requiresTwoFA?: boolean;
  error?: string;
}

interface AuthState {
  auth: {
    user: AuthUser | null;
    accessToken: string;

    // Actions
    setUser: (user: AuthUser | null) => void;
    setAccessToken: (token: string) => void;
    resetAccessToken: () => void;
    reset: () => void;
    login: (credentials: LoginCredentials) => Promise<LoginResult>;
    verifyTwoFA: (credentials: TwoFACredentials) => Promise<LoginResult>;
    logout: () => Promise<void>;

    // Utility methods
    isAuthenticated: () => boolean;
    hasRole: (role: UserRole) => boolean;
    hasAnyRole: (roles: UserRole[]) => boolean;
    loadStoredAuth: () => void;
  };
}

// Local storage keys
const AUTH_TOKEN_KEY = "healthcare_auth_token";
const AUTH_USER_KEY = "healthcare_auth_user";

// Storage utilities
const storeAuth = (token: string, user: AuthUser) => {
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } catch (error) {
    console.warn("Failed to store auth data:", error);
  }
};

const getStoredAuth = (): { token: string | null; user: AuthUser | null } => {
  try {
    console.log("Getting stored auth data...");
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    const userStr = localStorage.getItem(AUTH_USER_KEY);

    console.log("Raw localStorage data:", {
      hasToken: !!token,
      tokenPreview: token ? `${token.substring(0, 20)}...` : null,
      hasUserStr: !!userStr,
      userStr: userStr,
    });

    if (!token || !userStr) {
      console.log("Missing token or user string in localStorage");
      return { token: null, user: null };
    }

    const user = JSON.parse(userStr) as AuthUser;
    console.log("Parsed user data:", {
      id: user.id,
      email: user.email,
      role: user.role,
      exp: user.exp,
      expDate: user.exp ? new Date(user.exp).toISOString() : "N/A",
    });

    // Check if token is expired
    if (user.exp && Date.now() > user.exp) {
      console.log("Token is expired, clearing stored auth");
      console.log("Expiration check:", {
        exp: user.exp,
        expDate: new Date(user.exp).toISOString(),
        now: Date.now(),
        nowDate: new Date().toISOString(),
        isExpired: Date.now() > user.exp,
      });
      clearStoredAuth();
      return { token: null, user: null };
    }

    console.log("Returning valid stored auth data");
    return { token, user };
  } catch (error) {
    console.warn("Failed to load stored auth data:", error);
    clearStoredAuth();
    return { token: null, user: null };
  }
};

const clearStoredAuth = () => {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    // Use the cleanup utility to remove conflicting data
    cleanupConflictingAuthData();
  } catch (error) {
    console.warn("Failed to clear auth data:", error);
  }
};

// Convert API user to AuthUser
const convertApiUserToAuthUser = (
  apiUser: User,
  expiresIn = 3600
): AuthUser => ({
  id: apiUser.id,
  username: apiUser.username,
  email: apiUser.email,
  first_name: apiUser.first_name,
  last_name: apiUser.last_name,
  role: apiUser.role,
  is_active: apiUser.is_active,
  two_fa_enabled: apiUser.two_fa_enabled,
  exp: Date.now() + expiresIn * 1000, // Convert seconds to milliseconds
});

// Mock users for development fallback
const mockUsers = [
  {
    id: "1",
    username: "admin",
    email: "admin@healthcare.com",
    first_name: "Admin",
    last_name: "User",
    role: "admin" as UserRole,
    is_active: true,
    two_fa_enabled: false,
  },
  {
    id: "2",
    username: "doctor1",
    email: "doctor@healthcare.com",
    first_name: "Dr. John",
    last_name: "Smith",
    role: "doctor" as UserRole,
    is_active: true,
    two_fa_enabled: false,
  },
  {
    id: "3",
    username: "nurse1",
    email: "nurse@healthcare.com",
    first_name: "Jane",
    last_name: "Doe",
    role: "nurse" as UserRole,
    is_active: true,
    two_fa_enabled: false,
  },
];

export const useAuthStore = create<AuthState>()((set, get) => {
  // Load stored auth on initialization
  const { token: initToken, user: initUser } = getStoredAuth();

  return {
    auth: {
      user: initUser,
      accessToken: initToken || "",

      setUser: (user) =>
        set((state) => ({
          ...state,
          auth: { ...state.auth, user },
        })),

      setAccessToken: (accessToken) =>
        set((state) => ({
          ...state,
          auth: { ...state.auth, accessToken },
        })),

      resetAccessToken: () =>
        set((state) => {
          clearStoredAuth();
          return {
            ...state,
            auth: { ...state.auth, accessToken: "", user: null },
          };
        }),

      reset: () =>
        set((state) => {
          console.log("Auth store reset called");
          clearStoredAuth();
          return {
            ...state,
            auth: { ...state.auth, user: null, accessToken: "" },
          };
        }),

      login: async (credentials: LoginCredentials) => {
        try {
          const response = await authApi.login({
            username: credentials.email, // API expects username
            password: credentials.password,
          });

          if (response.totp_required) {
            // User has 2FA enabled - ask for TOTP code
            return { 
              success: false, 
              requiresTwoFA: true 
            };
          }

          if (response.access_token) {
            // Login successful - set the access token first so it's available for subsequent API calls
            get().auth.setAccessToken(response.access_token);

            // Get user data (now with proper authorization)
            const userData = await authApi.getCurrentUser();
            const authUser = convertApiUserToAuthUser(
              userData,
              response.expires_in
            );

            // Store auth data
            storeAuth(response.access_token, authUser);

            get().auth.setUser(authUser);

            return { success: true };
          }

          return { success: false, error: "No access token received" };
        } catch (error: any) {
          console.error("Login error:", error);

          // Fallback to mock authentication for development
          if (
            error.response?.status === undefined ||
            error.code === "ERR_NETWORK"
          ) {
            console.warn("Backend not available, using mock auth");

            const user = mockUsers.find(
              (u) =>
                (u.email === credentials.email ||
                  u.username === credentials.email) &&
                credentials.password === "password123"
            );

            if (user) {
              const authUser: AuthUser = {
                ...user,
                exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
              };

              const mockToken = `mock-jwt-token-${user.id}-${Date.now()}`;

              storeAuth(mockToken, authUser);
              get().auth.setUser(authUser);
              get().auth.setAccessToken(mockToken);

              return { success: true };
            }
          }

          // Handle other errors
          if (error.response?.status === 401) {
            return { success: false, error: "Invalid email or password" };
          }

          const errorMessage =
            error.response?.data?.detail ||
            error.message ||
            "Login failed. Please try again.";
          return { success: false, error: errorMessage };
        }
      },

      verifyTwoFA: async (credentials: TwoFACredentials) => {
        try {
          const response = await authApi.loginWith2FA({
            email: credentials.email,
            password: credentials.password,
            totp_code: credentials.totpCode,
          });

          if (response.access_token) {
            // Set the access token first so it's available for subsequent API calls
            get().auth.setAccessToken(response.access_token);

            // Get user data
            const userData = await authApi.getCurrentUser();
            const authUser = convertApiUserToAuthUser(
              userData,
              response.expires_in
            );

            // Store auth data
            storeAuth(response.access_token, authUser);

            get().auth.setUser(authUser);

            return { success: true };
          }

          return { success: false, error: "No access token received" };
        } catch (error: any) {
          console.error("2FA verification error:", error);

          if (error.response?.status === 401) {
            return { success: false, error: "Invalid credentials or 2FA code" };
          }

          const errorMessage =
            error.response?.data?.detail ||
            error.message ||
            "2FA verification failed. Please try again.";
          return { success: false, error: errorMessage };
        }
      },

      logout: async () => {
        try {
          // Call backend logout endpoint
          await authApi.logout();
        } catch (error) {
          console.warn("Backend logout failed:", error);
          // Continue with local logout anyway
        } finally {
          // Always clear local state
          get().auth.reset();
        }
      },

      isAuthenticated: () => {
        const state = get();
        const hasToken = !!state.auth.accessToken;
        const hasUser = !!state.auth.user;

        console.log("Checking authentication:", {
          hasToken,
          hasUser,
          user: state.auth.user?.email,
        });

        // If we don't have both token and user, not authenticated
        if (!hasToken || !hasUser) {
          console.log("Missing token or user data");
          return false;
        }

        // If we have both token and user, check expiration
        if (state.auth.user?.exp) {
          const isNotExpired = Date.now() < state.auth.user.exp;
          console.log("Token expiration check:", {
            exp: new Date(state.auth.user.exp).toISOString(),
            now: new Date().toISOString(),
            isNotExpired,
          });

          if (!isNotExpired) {
            console.log("Token expired, resetting auth");
            // Token expired, clean up
            get().auth.reset();
            return false;
          }
          return true;
        }

        // If we have token and user but no expiration, assume valid (for mock tokens)
        console.log("No expiration found, assuming valid (mock token)");
        return true;
      },

      hasRole: (role: UserRole) => {
        const state = get();
        return state.auth.user?.role === role;
      },

      hasAnyRole: (roles: UserRole[]) => {
        const state = get();
        return state.auth.user?.role
          ? roles.includes(state.auth.user.role)
          : false;
      },

      loadStoredAuth: () => {
        try {
          console.log("Loading stored auth data...");

          // Clean up any conflicting auth data first
          cleanupConflictingAuthData();

          const { token, user } = getStoredAuth();
          console.log("Stored auth data:", {
            hasToken: !!token,
            hasUser: !!user,
            userEmail: user?.email,
            userRole: user?.role,
            expiry: user?.exp ? new Date(user.exp).toISOString() : "N/A",
            isExpired: user?.exp ? Date.now() > user.exp : "N/A",
          });

          if (token && user) {
            // Check if token is not expired
            if (user.exp && Date.now() > user.exp) {
              console.log("Stored auth token is expired, clearing...");
              clearStoredAuth();
              return;
            }

            console.log("Loading valid stored auth for user:", {
              email: user.email,
              role: user.role,
              exp: new Date(user.exp).toISOString(),
            });

            get().auth.setUser(user);
            get().auth.setAccessToken(token);

            console.log("Auth loaded successfully. Current state:", {
              isAuthenticated: get().auth.isAuthenticated(),
              hasUser: !!get().auth.user,
              hasToken: !!get().auth.accessToken,
            });
          } else {
            console.log("No valid stored auth found");
            get().auth.reset();
          }

          console.log("Auth summary after load:", getAuthSummary());
        } catch (error) {
          console.error("Error loading stored auth:", error);
          get().auth.reset();
        }
      },
    },
  };
});

// Auto-load stored auth on store creation
useAuthStore.getState().auth.loadStoredAuth();

export const useAuth = () => useAuthStore((state) => state.auth);
