# VicAnn Cafe

A static website for VicAnn Cafe, in plain HTML, CSS and JavaScript, with no build step or framework. Only the admin page uses a database, for its accounts.

## Run it

Open `index.html` in a browser. To try the install-as-an-app feature, serve the folder instead:

    python3 -m http.server

Any static host works (Vercel, Netlify, GitHub Pages). Upload the folder as it is. The admin sign-in also needs `/api/` sent to the server, which `vercel.json` does on Vercel.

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

No page shows a link to it: tap the logo in the footer five times quickly, or open `admin.html`. It asks for a username and password.

There is one owner. Under **Accounts**, only the owner can add or remove staff and reset their passwords. Everyone can change their own password. Ten wrong passwords in a row lock an account for 15 minutes.

**First owner account, or a lost owner password:** open the `vicann-cafe` project in the [Neon console](https://console.neon.tech), go to Tables, then `setup_codes`, and copy the code. On the sign-in screen choose **I have a setup code**. Each code works once. To make another, run this in Neon's SQL Editor:

    insert into setup_codes default values;

The accounts live in that Neon database. `server/schema.sql` creates the tables, and `server/index.mjs` checks every request. It runs as a Neon Function with the slug `admin`, and a change to it has to be deployed there, separately from the site:

    neon functions deploy admin --src server/index.mjs

The orders and charts are still samples, made up from the menu and opening hours. **Clear data**, under Orders, empties them in that browser, and **Restore data** brings them back. `js/admin-data.js` explains the shape real orders need. Serve real orders from `server/index.mjs`, so that they are only sent to people who are signed in.

## Pages

`index.html`, `menu.html`, `offers.html`, `story.html`, `visit.html` and `checkout.html`. The header and footer are shared, in `js/layout.js`.

## Credits

- Typeface: [Geist](https://vercel.com/font), SIL Open Font License (`fonts/LICENSE-Geist.txt`).
- Menu photos: Unsplash, under the Unsplash License. The cut-out drinks, logo, cafe interior and latte photo come from the earlier versions of this site.
