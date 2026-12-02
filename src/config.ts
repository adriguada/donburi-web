export const restaurant = {
  name: "Donburi Ramen Bar",
  address: "Calle Príncipe, 1, Gijón",
  phone: "+34 984 04 93 50",
  whatsapp: "+34 605 55 06 55",
  instagramHandle: "donburi_ramen_bar",
};

export const copyright = {
  holder: "Donburi Ramen Bar",
  since: 2026,
};

const digits = (number: string) => number.replace(/\D/g, "");

export const links = {
  phone: `tel:+${digits(restaurant.phone)}`,
  /** wa.me requires the international number without "+" or spaces. */
  whatsapp: `https://wa.me/${digits(restaurant.whatsapp)}`,
  instagram: `https://www.instagram.com/${restaurant.instagramHandle}/`,
};
