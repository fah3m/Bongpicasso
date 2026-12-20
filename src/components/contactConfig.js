export const WHATSAPP_NUMBER = "447377892470"; // +44 7377 892470, digits only
export const INSTAGRAM_USERNAME = "bongpicasso.studios";

export const whatsappLink = (text) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

export const instagramLink = `https://ig.me/m/${INSTAGRAM_USERNAME}`;
