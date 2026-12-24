/* Settings for the whole site. This is the first file to edit. */
window.VICANN = {};

VICANN.config = {
  name: "VicAnn Cafe",

  /* THE CHECKOUT SWITCH
     Empty  = demo. Orders, bookings and messages end on a sample confirmation
              and nothing is sent.
     Filled = live. They open in WhatsApp, already written, addressed to this
              number. Use the country code and digits only, e.g. "15551234567". */
  whatsappNumber: "233593827862",

  currency: { code: "USD", locale: "en-US" },

  /* Used for "open now", offers and pickup times. */
  timeZone: "Africa/Accra",

  /* 24-hour times, or null when closed. */
  hours: {
    monday: ["07:00", "20:00"],
    tuesday: ["07:00", "20:00"],
    wednesday: ["07:00", "20:00"],
    thursday: ["07:00", "20:00"],
    friday: ["07:00", "20:00"],
    saturday: ["07:00", "20:00"],
    sunday: null
  },

  address: ["123 Nikanika Station", "Adoato"],
  /* What Google Maps searches for. */
  mapQuery: "Adoato, Kumasi, Ghana",

  /* Left out of the site while empty. */
  email: "",
  social: { Instagram: "", Facebook: "", TikTok: "" },

  /* Minutes needed to prepare an order. */
  prepMinutes: 15,
  /* Largest table that can be requested online. */
  maxGuests: 8
};
