import { createHash, randomBytes, randomInt } from "node:crypto";
import { AppError } from "@/lib/errors";

export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function secureShuffle<T>(items: readonly T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function makeDraw<T extends { id: string }>(participants: readonly T[]) {
  if (participants.length < 3) {
    throw new AppError("Add at least 3 people before drawing names.", 400);
  }
  if (participants.length > 100) {
    throw new AppError("A group can have at most 100 participants.", 400);
  }
  if (new Set(participants.map((person) => person.id)).size !== participants.length) {
    throw new AppError("The participant list could not be verified. Please refresh and try again.", 409);
  }

  while (true) {
    const recipients = secureShuffle(participants);
    if (participants.every((giver, index) => giver.id !== recipients[index].id)) {
      return participants.map((giver, index) => ({
        giver_id: giver.id,
        recipient_id: recipients[index].id,
      }));
    }
  }
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}
