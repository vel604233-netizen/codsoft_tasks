
import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("careerhub_user")) || null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(
    () => localStorage.getItem("careerhub_token") || null
  );

  const login = (userData) => {
    const receivedToken =
      userData.token || localStorage.getItem("careerhub_token");

    const { token: ignoredToken, ...userDetails } = userData;

    localStorage.setItem(
      "careerhub_user",
      JSON.stringify(userDetails)
    );

    if (receivedToken) {
      localStorage.setItem("careerhub_token", receivedToken);
      setToken(receivedToken);
    }

    setUser(userDetails);
  };

  const logout = () => {
    localStorage.removeItem("careerhub_user");
    localStorage.removeItem("careerhub_token");

    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
