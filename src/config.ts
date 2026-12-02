// Restaurant details shown on the public menu.
export const restaurant = {
  name: "Donburi Ramen Bar",
  address: "Calle Príncipe, 1, Gijón",
  /** Phone number as dialed, including country code. */
  phone: "+34 984 04 93 50",
  /** WhatsApp number (a mobile, different from the phone), including country code. */
  whatsapp: "+34 605 55 06 55",
  instagramHandle: "donburi_ramen_bar",
};

/** Copyright notice shown in the footer (CL1.3.5). */
export const copyright = {
  holder: "Donburi Ramen Bar",
  /** Year the illustrations and logo were first published. */
  since: 2026,
};

/** Digits only, as required by tel: and wa.me links. */
const digits = (number: string) => number.replace(/\D/g, "");

export const links = {
  phone: `tel:+${digits(restaurant.phone)}`,
  /** wa.me needs the full international number without "+" or spaces: 34605550655. */
  whatsapp: `https://wa.me/${digits(restaurant.whatsapp)}`,
  instagram: `https://www.instagram.com/${restaurant.instagramHandle}/`,
};
