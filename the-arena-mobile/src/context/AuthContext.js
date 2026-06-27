import React, { createContext, useContext, useState } from "react";
import { setToken, clearToken } from "../services/api";

const AuthContext = createContext({
  user: null,
  token: null,
  signIn: () => {},
  signOut: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setTokenState] = useState(null);

  function signIn(tokenValue, userData) {
    setTokenState(tokenValue);
    setUser(userData);
    setToken(tokenValue);
  }

  function signOut() {
    setTokenState(null);
    setUser(null);
    clearToken();
  }

  function updateUser(userData) {
    setUser(userData);
  }

  return (
    <AuthContext.Provider value={{ user, token, signIn, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
