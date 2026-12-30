"use server";

import { revalidatePath } from "next/cache";

import type { Refusal } from "@/lib/api/refusal";

import { apiGet, apiSend } from "@/lib/api/client";
import { refusalFrom } from "@/lib/api/refusal";

/** The operator's work: adding hosts, opening and closing their sites. */

export async function getHosts() {
  return apiGet<"/superadmin/hosts">("/superadmin/hosts", { authenticated: true });
}

async function change(path: string, method: "POST" | "PATCH", body: object): Promise<{ status: "ok" } | Refusal> {
  try {
    await apiSend(path, method, body);
    revalidatePath("/platform");
    return { status: "ok" };
  }
  catch (error) {
    return refusalFrom(error);
  }
}

export async function addHost(input: { name: string; subdomain: string }) {
  return change("/superadmin/hosts", "POST", input);
}

export async function setHostStatus(id: string, status: "active" | "suspended") {
  return change(`/superadmin/hosts/${encodeURIComponent(id)}/status`, "PATCH", { status });
}

export async function moveHost(id: string, subdomain: string) {
  return change(`/superadmin/hosts/${encodeURIComponent(id)}/address`, "PATCH", { subdomain });
}

/** @param paidUntil the last day paid for, or null for a host who is not charged */
export async function setPaidUntil(id: string, paidUntil: string | null) {
  return change(`/superadmin/hosts/${encodeURIComponent(id)}/paid-until`, "PATCH", { paidUntil });
}

export async function giveAccess(id: string, email: string) {
  return change(`/superadmin/hosts/${encodeURIComponent(id)}/staff`, "POST", { email });
}
