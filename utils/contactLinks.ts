/**
 * Numbers and addresses that other people typed. Only a number to dial or an address to write
 * to gets through: a network code such as *170# or an email already filled in does not.
 */

/** Dials the first number given, whatever spaces or dashes it was saved with. */
export const phoneHref = (phone: string) => `tel:${phone.split(/[/,;]/)[0].replace(/[^\d+]/g, "")}`;

export const mailHref = (email: string) => `mailto:${email.trim().split(/[?&,\s]/)[0]}`;
