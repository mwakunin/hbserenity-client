"use server";

import { revalidatePath } from "next/cache";

import type { PostBody, PostResponse } from "@/lib/api/client";
import type { Refusal } from "@/lib/api/refusal";

import { apiGet, apiSend } from "@/lib/api/client";
import { refusalFrom } from "@/lib/api/refusal";

/**
 * A host's own settings: what guests see, how they are paid, who helps, and what
 * they pay us.
 *
 * The API checks everything, and its messages are written to be shown.
 */
export type SettingResult = { status: "ok" } | Refusal;

async function save(path: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: object): Promise<SettingResult> {
  try {
    await apiSend(path, method, body);
    // The name, contacts, logo and colour are on every page of the site.
    revalidatePath("/", "layout");
    return { status: "ok" };
  }
  catch (error) {
    return refusalFrom(error);
  }
}

export async function saveDetails(input: { name: string; phone: string; email: string }) {
  return save("/host", "PATCH", input);
}

/** @param colour empty for the design's own */
export async function saveColour(colour: string) {
  return save("/host", "PATCH", { brandColour: colour });
}

export async function getLogoUploadAuth(fileName: string) {
  const body: PostBody<"/host/logo/upload-auth"> = { fileName };
  return apiSend<PostResponse<"/host/logo/upload-auth">>("/host/logo/upload-auth", "POST", body);
}

export async function saveLogo(fileId: string) {
  return save("/host/logo", "PUT", { fileId });
}

export async function removeLogo() {
  return save("/host/logo", "DELETE");
}

/**
 * Moves the site. Nothing is revalidated: this address has just become the
 * former one, and the page goes to the new one itself.
 */
export async function moveSite(subdomain: string): Promise<SettingResult> {
  try {
    await apiSend("/host/address", "PUT", { subdomain });
    return { status: "ok" };
  }
  catch (error) {
    return refusalFrom(error);
  }
}

export async function getPlan() {
  return apiGet<"/host/plan">("/host/plan", { authenticated: true });
}

export type PlanPaymentResult = { status: "sent"; paymentId: string; message: string } | Refusal;

/** Sends the M-Pesa prompt. What came of it is in the plan's payments, later. */
export async function payPlan(input: { phoneNumber: string; months: number }): Promise<PlanPaymentResult> {
  try {
    const { paymentId, customerMessage } = await apiSend<{ paymentId: string; customerMessage: string }>(
      "/host/plan/payments",
      "POST",
      input,
    );
    return { status: "sent", paymentId, message: customerMessage };
  }
  catch (error) {
    return refusalFrom(error);
  }
}

export async function getMpesaSettings() {
  return apiGet<"/host/mpesa">("/host/mpesa", { authenticated: true });
}

export async function saveMpesaSettings(input: {
  shortcode: string;
  /** Empty for a paybill. */
  till: string;
  consumerKey: string;
  consumerSecret: string;
  passkey: string;
}) {
  return save("/host/mpesa", "PUT", input);
}

export async function getStaff() {
  return apiGet<"/staff">("/staff", { authenticated: true });
}

export async function addStaff(email: string) {
  return save("/staff", "POST", { email });
}

export async function setStaffAccess(id: string, isActive: boolean) {
  return save(`/staff/${encodeURIComponent(id)}`, "PATCH", { isActive });
}
