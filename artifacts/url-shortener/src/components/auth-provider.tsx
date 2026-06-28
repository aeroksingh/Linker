import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { User } from "@workspace/api-zod/src/generated/types/user";

interface AuthState {
  token: string | null;
  user: User | null;
}

interface AuthContextType extends AuthState {
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    token: localStorage.getItem("snip_token"),
    user: null, // We'll fetch this if we have a token but no user, but usually we set it on login
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setAuthTokenGetter(() => localStorage.getItem("snip_token"));
    
    // In a real app we might validate the token with /api/auth/me here
    // but for this task we'll assume token is valid or will fail on requests.
    // However, if we only have token, we don't have the user object unless we fetch it.
    // Let's rely on useGetMe from the app level, or just handle it if needed.
    // For simplicity, we just stop loading.
    setIsLoading(false);
  }, []);

  const login = (token: string, user: User) => {
    localStorage.setItem("snip_token", token);
    setState({ token, user });
  };

  const logout = () => {
    localStorage.removeItem("snip_token");
    setState({ token: null, user: null });
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
