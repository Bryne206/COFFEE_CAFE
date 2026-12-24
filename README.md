# VicAnn Cafe

A static website for VicAnn Cafe, in plain HTML, CSS and JavaScript, with no build step or framework. A small database holds the admin accounts and what the owner changes on the site.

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
| Products, promos, news and Our story photos | The **Website** section of the admin page |
| Sizes, milks and extras | `js/menu-data.js` |
| Quotes, home page line-up, help answers | `js/content.js` |
| Colors and layout | `css/style.css` (colors are at the top), and `css/admin.css` for the admin page |

The menu, offers, news and gallery in `js/menu-data.js` and `js/content.js` are the starting point. They show until the owner saves that list in the admin page, and to first-time visitors when the database cannot be reached. Saving the promos or news removes their "sample" note. For the quotes, set `VICANN.sample.quotes` to `false`.

Offers apply themselves in the cart during the days and hours set for them, in the cafe's time zone.

## Admin page

No page shows a link to it: tap the logo in the footer five times quickly, or open `admin.html`. It asks for a username and password.

There is one owner. Under **Accounts**, only the owner can add or remove staff and reset their passwords. Everyone can change their own password. **Website** is for the owner only: add, edit or remove products, promos, news and photos, and the public pages change straight away. Photos are made smaller before they are sent. Ten wrong passwords in a row lock an account for 15 minutes.

**Signing out:** the **Sign out** button is at the bottom of the side bar, and at the top on a phone. An hour without use signs you out by itself. **Sign out other devices**, under Accounts, ends every other sign-in. The owner also sees **Recent activity** there: who signed in, wrong passwords, and changes to staff or the website.

**First owner account, or a lost owner password:** open the `vicann-cafe` project in the [Neon console](https://console.neon.tech), go to Tables, then `setup_codes`, and copy the code. On the sign-in screen choose **I have a setup code**. Each code works once. To make another, run this in Neon's SQL Editor:

    insert into setup_codes default values;

The accounts live in that Neon database. `server/schema.sql` creates the tables, and `server/index.mjs` checks every request. It runs as a Neon Function with the slug `admin`, and a change to it has to be deployed there, separately from the site:

    neon functions deploy admin --src server/index.mjs

The orders and charts are still samples, made up from the menu and opening hours. **Clear data**, under Orders, empties them in that browser, and **Restore data** brings them back. `js/admin-data.js` explains the shape real orders need. Serve real orders from `server/index.mjs`, so that they are only sent to people who are signed in.

## Security

- `vercel.json` sends the browser rules for every page: only this site's own scripts run, and no other site can put these pages in a frame. Scripts therefore live in `js/`, never inside the HTML. A new outside service (a font, a map, analytics) has to be added to `Content-Security-Policy` there first.
- `server/index.mjs` checks who is asking on every request, stores passwords only as salted scrypt hashes, and gives the same answer for a wrong name, a wrong password and a locked account.
- Never put a password, a setup code or the database address in this repository. It is public.

## Pages

`index.html`, `menu.html`, `offers.html`, `story.html`, `visit.html` and `checkout.html`. The header and footer are shared, in `js/layout.js`.

## Credits

- Typeface: [Geist](https://vercel.com/font), SIL Open Font License (`fonts/LICENSE-Geist.txt`).
- Menu photos: Unsplash, under the Unsplash License. The cut-out drinks, logo, cafe interior and latte photo come from the earlier versions of this site.
