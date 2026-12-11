import { useCallback, useMemo, type PropsWithChildren } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import axiosInstance from "@/lib/axios-request";
import { QUERY_KEYS } from "@/lib/query-keys";
import { UrlConstants } from "@/constants/endpoints";
import { AuthContext } from "@/auth/context/auth-context";
import type { UserModel } from "@/lib/models";

// Cookie bata session verify garcha. 401 aayo bhane "logged out" (null).
async function fetchCurrentUser(): Promise<UserModel | null> {
  try {
    const res = await axiosInstance.get(UrlConstants.ME_URL);
    return res.data.data as UserModel;
  } catch (error) {
    if (error instanceof AxiosError && error.response?.status === 401) {
      return null;
    }
    throw error;
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: user, isLoading } = useQuery<UserModel | null>({
    queryKey: [QUERY_KEYS.CURRENT_USER],
    queryFn: fetchCurrentUser,
    staleTime: 5 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const login = useCallback(
    async (email: string, password: string): Promise<UserModel> => {
      const res = await axiosInstance.post(UrlConstants.LOGIN_URL, {
        email,
        password,
      });
      // Backend le { message, user } dincha, cookies automatic set hunchhan
      const user = res.data.user as UserModel;
      qc.setQueryData([QUERY_KEYS.CURRENT_USER], user);
      return user;
    },
    [qc],
  );

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      const res = await axiosInstance.post(UrlConstants.REGISTER_URL, {
        username,
        email,
        password,
      });
      return (res.data?.message as string) ?? "Registered successfully!";
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      const res = await axiosInstance.post(UrlConstants.LOGOUT_URL);
      toast.success(res.data?.message ?? "Logged out successfully");
    } catch (error) {
      const message =
        error instanceof AxiosError
          ? (error.response?.data?.message ?? error.message)
          : "Logout failed";
      toast.error(message);
    } finally {
      qc.clear();
      qc.setQueryData([QUERY_KEYS.CURRENT_USER], null);
      navigate("/login", { replace: true });
    }
  }, [qc, navigate]);

  const value = useMemo(
    () => ({
      user: user ?? undefined,
      isAuthenticated: !!user,
      isAdmin: user?.role === "ADMIN",
      loading: isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
