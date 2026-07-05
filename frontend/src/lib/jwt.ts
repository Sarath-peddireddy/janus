import type { Role } from "../api/types";

export interface DecodedToken {
  sub: string;
  role: Role;
  exp: number;
}

export function decodeJwt(token: string): DecodedToken {
  const payload = token.split(".")[1];
  const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(json) as DecodedToken;
}
