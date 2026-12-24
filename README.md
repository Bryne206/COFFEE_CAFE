# VicAnn Cafe

A static website for VicAnn Cafe, in plain HTML, CSS and JavaScript. There is no database, build step or framework.

## Run it

Open `index.html` in a browser. To try the install-as-an-app feature, serve the folder instead:

    python3 -m http.server

Any static host works (Vercel, Netlify, GitHub Pages). Upload the folder as it is.

## Orders on WhatsApp

Orders, bookings and messages open in WhatsApp, already written, addressed to the number in `js/config.js`:

    whatsappNumber: "233593827862"   // country code and digits only

Checkout, table booking, the message form and the help button all use it. Clear it to go back to a demo checkout, where nothing is sent.

## Change the content

| To change | Edit |
| --- | --- |
| WhatsApp number, hours, address, map, currency, social links | `js/config.js` |
| Menu items, prices, sizes, milks and extras | `js/menu-data.js` |
| Offers, news, quotes, gallery, home page line-up, help answers | `js/content.js` |
| Colors and layout | `css/style.css` (colors are at the top), and `css/admin.css` for the admin page |

Offers, news and quotes are samples. After replacing them, set the matching value in `VICANN.sample` to `false` to remove the "sample" notes.

Offers apply themselves in the cart during the days and hours set for them, in the cafe's time zone.

## Admin page

Open `admin.html`. The side bar has an overview, products, busy hours and orders. No page shows a link to it: tap the logo in the footer five times quickly to get there. That only hides the way in, since the address still opens for anyone. It has no login, because everything on it is sample data made up from the menu and opening hours. **Clear data**, under Orders, empties the page in that browser, and **Restore data** brings the samples back.

Real numbers need somewhere to save orders and a login to protect them. `js/admin-data.js` explains the shape the page expects.

## Pages

`index.html`, `menu.html`, `offers.html`, `story.html`, `visit.html` and `checkout.html`. The header and footer are shared, in `js/layout.js`.

## Credits

- Typeface: [Geist](https://vercel.com/font), SIL Open Font License (`fonts/LICENSE-Geist.txt`).
- Menu photos: Unsplash, under the Unsplash License. The cut-out drinks, logo, cafe interior and latte photo come from the earlier versions of this site.
