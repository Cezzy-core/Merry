import "server-only";
import { Resend } from "resend";
import { escapeHtml } from "@/lib/security";

function resend() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not configured.");
  }
  return new Resend(process.env.RESEND_API_KEY);
}

function sender() {
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM is not configured.");
  return from;
}

export async function sendEmail(to: string, subject: string, html: string) {
  const { error } = await resend().emails.send({ from: sender(), to, subject, html });
  if (error) throw new Error(`Email delivery failed: ${error.message}`);
}

export async function sendManagementEmail(name: string, email: string, link: string) {
  await sendEmail(
    email,
    "Your Secret Santa group is ready to manage",
    `<p>Hi ${escapeHtml(name)},</p><p>Your group is ready! Keep this private management link safe:</p><p><a href="${escapeHtml(link)}">Manage your Secret Santa group</a></p><p>Anyone with this link can manage your group, so please don't share it.</p>`,
  );
}

export async function sendParticipantLinkEmail(
  name: string,
  email: string,
  groupName: string,
  link: string,
) {
  await sendEmail(
    email,
    `Your Secret Santa link for ${groupName}`,
    `<p>Hi ${escapeHtml(name)},</p><p>You're in for ${escapeHtml(groupName)}! Keep this private link safe; it belongs just to you:</p><p><a href="${escapeHtml(link)}">Open your Secret Santa page</a></p>`,
  );
}

export async function sendMatchReadyEmail(name: string, email: string, groupName: string, link: string) {
  await sendEmail(
    email,
    `Your Secret Santa match is ready`,
    `<p>Hi ${escapeHtml(name)},</p><p>The Secret Santa draw for ${escapeHtml(groupName)} is ready! Open your private page to see your match.</p><p><a href="${escapeHtml(link)}">Tap to open your gift</a></p><p>No match details are included in this email, so your secret stays safe.</p>`,
  );
}
