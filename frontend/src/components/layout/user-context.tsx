"use client";

import * as React from "react";

export type SessionUser = { name: string; email: string };

const UserContext = React.createContext<SessionUser>({ name: "", email: "" });

export const useUser = () => React.useContext(UserContext);

export function UserProvider({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}
