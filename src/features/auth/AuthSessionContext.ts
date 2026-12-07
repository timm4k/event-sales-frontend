import { createContext } from "react";

export const AuthSessionContext = createContext<{
  accessToken: string | null;
  restoring: boolean;
  email: string;
  setAccessToken: (token: string | null, email?: string) => void;
}>({
  accessToken: null,
  restoring: false,
  email: "",
  setAccessToken: () => {},
});
