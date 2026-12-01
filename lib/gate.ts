import { connection } from "next/server";
import { cookies } from "next/headers";
import { GATE_COOKIE, accessToken, gateOff } from "./gate-core";

export async function hasAccess() {
  await connection();
  if (gateOff()) return true;
  const v = (await cookies()).get(GATE_COOKIE)?.value;
  return !!v && v === (await accessToken());
}