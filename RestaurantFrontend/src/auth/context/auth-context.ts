import type { UserModel } from "@/lib/models";
import { createContext, useContext } from "react";

export interface AuthContextType {
  user?: UserModel;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserModel>;
  register: (
    username: string,
    email: string,
    password: string,
  ) => Promise<string>;
  logout: () => Promise<void>;
}

const defaultContext: AuthContextType = {
  user: undefined,
  isAuthenticated: false,
  isAdmin: false,
  loading: true,
  login: async () => {
    throw new Error("useAuth must be used inside AuthProvider");
  },
  register: async () => "",
  logout: async () => {},
};

export const AuthContext = createContext<AuthContextType>(defaultContext);

export const useAuth = () => useContext(AuthContext);
