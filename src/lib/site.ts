/** Site-wide contact + link config (B/W brand "iconiq."). */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "2348012345678";
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@iconiq.design";

export function whatsappLink(text: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function emailLink(subject: string, body: string): string {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Build the prefilled inquiry summary used for both WhatsApp and email. */
export function inquiryMessage(input: {
  name: string;
  types: string[];
  brief: string;
  deadline?: string;
  budget?: string;
  contact: string;
}): string {
  const lines = [
    `Hello Shina! I'm ${input.name} and I need a design.`,
    ``,
    `Design type${input.types.length > 1 ? "s" : ""}: ${input.types.join(", ")}`,
    `Project brief: ${input.brief}`,
    input.deadline ? `Deadline: ${input.deadline}` : null,
    input.budget ? `Budget: ${input.budget}` : null,
    `Best contact: ${input.contact}`,
    ``,
    `Sent from iconiq.design`,
  ].filter((l): l is string => l !== null);
  return lines.join("\n");
}

export const SITE_TITLE = "iconiq. — Design services & courses by Shina";
export const SITE_DESCRIPTION =
  "Hire Shina for fliers, posters, cards and more — then learn the craft with iconiq design courses. Black-and-white design from Lagos, Nigeria.";
