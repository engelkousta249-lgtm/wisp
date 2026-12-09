"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { repo } from "@/lib/db";
import { bookingWithGroup, canCustomerCancel } from "@/lib/booking";
import { sendCancellationEmails } from "@/lib/email";
import { notifyAdmins } from "@/lib/push";

/** Customer cancellation (POST from the confirmation page, never a GET link). Cancels the whole group. */
export async function cancelByToken(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!/^[\w-]{16,64}$/.test(token)) redirect("/");
  const all = await bookingWithGroup(token);
  const live = all.filter((b) => b.status === "confirmed");
  if (!all.length) redirect("/");
  // The group's first time decides the online cut-off.
  if (!live.length || !live.every((b) => canCustomerCancel(b))) redirect(`/akyrosi/${token}?err=late`);
  const b = all.find((x) => x.cancelToken === token)!;
  const cancelled = b.groupId ? await repo().cancelGroup(b.groupId) : [await repo().cancelBooking(b.id)].filter((x) => x !== null);
  if (cancelled.length) {
    after(() => notifyAdmins(cancelled, "cancelled"));
    await sendCancellationEmails(cancelled, "customer");
  }
  redirect(`/akyrosi/${token}?ok=1`);
}
