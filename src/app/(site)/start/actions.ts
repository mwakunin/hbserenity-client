"use server";

import type { Refusal } from "@/lib/api/refusal";

import { apiSend } from "@/lib/api/client";
import { refusalFrom } from "@/lib/api/refusal";

export type OpenResult = { status: "ok"; subdomain: string } | Refusal;

/** Opens a site for the person signed in, with them in charge of it. */
export async function openSite(input: { name: string; subdomain: string }): Promise<OpenResult> {
  try {
    const { subdomain } = await apiSend<{ subdomain: string }>("/hosts", "POST", input);
    return { status: "ok", subdomain };
  }
  catch (error) {
    return refusalFrom(error);
  }
}
