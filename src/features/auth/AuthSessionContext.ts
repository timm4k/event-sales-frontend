import { createContext } from "react";

export const AuthSessionContext = createContext<{
  accessToken: string | null;
  setAccessToken: (token: string | null) => void;
}>({ accessToken: null, setAccessToken: () => {} });
