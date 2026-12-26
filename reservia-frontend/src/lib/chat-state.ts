import "server-only";
import { cacheLife } from "next/cache";
import { callApi } from "./api/client";

export async function isChatOn() {
  "use cache";
  cacheLife("minutes");

  return (await callApi<{ isOn: boolean }>("/chat")).data.isOn;
}
