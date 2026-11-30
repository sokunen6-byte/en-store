import useAuthStore from "../store/authStore";

/**
 * Convenient hook wrapper around authStore
 */
export default function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const logout = useAuthStore((s) => s.logout);

  return {
    user,
    isAuthenticated,
    login,
    register,
    logout,
  };
}
