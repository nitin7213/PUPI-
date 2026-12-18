# PUPI storefront

A custom single-page storefront for PUPI (Protective Ultra-thin Patch Indicator) with Shopify as the commerce backend. Next.js 16, TypeScript, Tailwind CSS 4, Motion, three.js.

The homepage runs: hero, pack builder, creators, questions, then a footer with one thin line of policy links. There is no navigation bar.

Customers build their own pack: each strip of 12 patches gets its own size, shape and colour. A strip ships as 3 sheets of 4, the amount the PUPI case holds, and every pack comes with one case in a colour the customer picks (step 4 in the builder). The site palette and the hero patch follow the strip being designed; the patches drifting behind the whole site mix every strip in the pack. The box, the case and the logo keep their own colours.

The pack preview shows each strip as a bundle of sheets standing in a box in the case colour, with the pupi logo, plus the case closed and open (to show the mirror). The header and the box use the pupi logo (`components/ui/Logo.tsx`), traced from the brand artwork.

In the builder, a strip can be removed with the × on its chip while the pack has more than 3 strips. Options with the badge switched on in Admin → Pack & prices (10 mm, Heart and Pink to start) carry a "Bestseller" badge. On phones, a bar with the pack price and Add to cart stays at the bottom while someone is designing, and steps aside once the full buy box is on screen.

A patch-shaped button next to the cart switches between light and dark mode (its centre turns white in light mode, clear in dark). It follows the device setting until someone taps it, then remembers their choice.

Text on the site can't be selected or dragged, except in form fields and on the policy and contact pages, where people need to copy an address or email. To change that, edit the `user-select` rules at the top of `app/globals.css`.

The site runs in **demo mode** until Shopify credentials are added: everything works, but there is no price and checkout is switched off. Nothing in demo mode is real product data.

## Run it on your computer

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the shop and **http://localhost:3000/admin** for the admin. The first visit to /admin asks you to create the admin account. On your computer, settings and uploads are saved in the `.data` folder.

## The admin (/admin)

Everything about the shop is run from the admin, without touching code. Admins sign in from the shop's normal sign-in page (the person icon, or `/account`) and land in the admin; there's no separate admin login page. While signed in, the shop's header shows an "Admin" button, and every admin page has a Sign out button at the top. After 5 wrong passwords, sign-in pauses for 2 minutes, then 5, 10 and 15 after each further 5; a correct sign-in resets it.

| Page | What you do there |
| --- | --- |
| Overview | A launch checklist, and (with Shopify connected) sales for the last 30 days: revenue, orders, packs, strips, the most picked shapes, colours and sizes, and recent orders. |
| Shopify | Connect your store by pasting its address and keys, check the connection, and create the PUPI product in Shopify in one click, with every pack size priced. |
| Pack & prices | Sizes, shapes, colours (with a colour picker), case colours, patches per sheet in the order they show on the shop (Up and Down to reorder), Bestseller badges, "In stock" switches (out-of-stock options show greyed out), price per strip, pack discounts, fewest and most strips. Shows the price of every pack size. "Update prices in Shopify" copies them to Shopify. |
| Stock | Packs in stock for each pack size, or no stock tracking. (Individual sizes, shapes and colours are marked out of stock in Pack & prices.) |
| Coupons | Discount codes for the cart: % or ₹ off, minimum order, last day, on/off. Sent to Shopify once it's connected. |
| Banner | The offer shown in the header, with its coupon. |
| Creator program | Program on/off, the buyer's discount, the creator's commission and the minimum payout, all the wording of /creators, every creator's code with orders, sales, earnings, payouts (mark a payout request as paid), and collab requests. |
| Customers | Everyone who created an account: name, email, how they sign in, whether they want offers by email. Download as a spreadsheet. Switch on Google sign-in. |
| Creators | Photos, videos (uploaded to Shopify Files) or Instagram post and reel links for "Worn by creators", which moves as a looping belt. Creators are shown by name only; the shop doesn't link out to their profiles. |
| Questions | The FAQ. |
| Policies | Privacy, terms, shipping, returns. Optionally also updates Shopify's own policy pages shown at checkout. |
| Store details | Contact details, social links, delivery estimate, product facts, Google Analytics, and the "shop is live" switch. |
| Admins | Add or remove admins, change your password. |

Sales detail, refunds, shipping labels and customer records stay in Shopify's own admin; the Overview links there.

## Put it online (Vercel)

1. Push this folder to a GitHub repository and import it at vercel.com.
2. In the Vercel project, open **Storage** and add **Upstash Redis**. This is where the admin saves everything.
3. In **Settings → Environment Variables**, add `APP_SECRET` (a random value of 32+ characters; a password manager can make one) and `NEXT_PUBLIC_SITE_URL` (your web address).
4. Redeploy (Deployments → ⋯ → Redeploy) so the site picks these up.
5. Either start fresh: open `your-address/admin`, enter `APP_SECRET` as the setup key, and create your account. Or bring over what you set up on your computer (admins, test accounts, banner, everything from /admin): set `APP_SECRET` to the value in your `.data/app-secret` file (so saved API keys keep working), put the database's `KV_REST_API_URL` and `KV_REST_API_TOKEN` in a `.env.local` file in the project (Storage → the database → ".env.local" tab), then run `npm run copy-data`.
6. Follow the Overview checklist: connect Shopify, create the product, write policies, add contact details, then switch the shop live.

## Connecting Shopify

Do this from Admin → Shopify; the page explains each step. In short:

- **Storefront key** (prices, cart, checkout): add the Headless sales channel in Shopify, create a storefront, copy its private access token.
- **Admin key** (sales, stock, prices, uploads, policies): Settings → Apps and sales channels → Develop apps → create an app with the scopes listed on the page, install it, copy the Admin API token.

Keys are stored encrypted and never sent to the browser. Until a store is connected the shop runs in **demo mode**: prices come from Pack & prices and checkout is switched off.

### Customer accounts

Shoppers open their account from the person icon in the header (also at `/account`, or `/users`). Once signed in, the header and cart greet them with "Hi, name".

- **Create an account:** name, email and a password, then a 6-digit code emailed to them to confirm the address. Passwords need at least 8 characters with a capital letter, a small letter, a number and a special character; the form shows a live checklist. Or "Sign up with Google" once it's switched on.
- **Forgot password:** they get a 6-digit code by email and set a new password.
- Signed-in shoppers see their orders (once Shopify's admin key is connected), can opt in or out of offer emails, and can delete their account. Their email is passed to Shopify so checkout fills it in, and each new account is also added to your Shopify customers.

Codes work for 10 minutes and 5 tries; a new one can be sent after a minute, up to 5 an hour per email.

**Sending the codes** needs an email service, set up in Admin → Customers → "Emails for sign-up codes": Brevo (sends from an email address you verify with them) or Resend (sends from your own domain). Both have a free plan. Until it's set up:
- while testing on your computer (`npm run dev`), the code is shown on the page and printed in the terminal, marked "Test mode";
- on the live site, creating an account by email is unavailable (Google sign-in still works).

Accounts are kept with the site's other data (the `.data` folder on your computer, Redis when hosted), with passwords stored hashed.

**Addresses:** Shopify's checkout asks for the delivery address and keeps it on the order and the Shopify customer record. Shoppers who use Shop Pay at checkout get their addresses remembered by Shop Pay. The site's own account page doesn't store addresses.

### Creator program (/creators)

Three kinds of account: admins, shoppers, and creators. A shopper becomes a creator when they get a code on /creators: after signing in, they give their Instagram handle (and a UPI ID for payouts if they like) and get their own code, for example ANANYA10, plus a share link (`/?code=ANANYA10`) that puts the code in a visitor's cart. Buyers get the program's % off with it; the creator earns their commission % of each order. Their account page shows "Creator account" with what they've earned, been paid and can take out, and a button to request a payout once it reaches the minimum (₹1,000 to start). Orders and earnings come from Shopify orders that used the code, so they show once the store is live. Bigger creators send a collab request instead; it shows in Admin → Creator program.

### Offer banner

The offer pill in the middle of the shop's header (Admin → Banner). It takes no room of its own, so the first screen always fits and closing it moves nothing; phones show just the coupon. Each message can have a coupon code, shown as a tap-to-copy button, and a link. Switch messages on or off, reorder them, then Publish: new visitors see it at once and open pages update within about 20 seconds. The Banner page warns if a message's code isn't a live coupon in Admin → Coupons.

### Cookies

A cookie banner asks before anything non-essential is used. Necessary cookies (cart, sign-in, the choice itself) are always on. Google Analytics loads only with analytics consent; Instagram embeds only with social media consent. "Cookie settings" in the footer reopens the choice. Describe this in your privacy policy (its outline includes a Cookies section).

## How a custom pack reaches Shopify

A pack is sold as **one bundle**: 3 to 12 strips of 12 patches, each strip with its own size, shape and colour. It goes into the cart as a single line, not one line per strip.

"Create the PUPI product" in Admin → Shopify sets this up for you. What it makes, if you'd rather do it by hand (handle `pupi-custom-pack`):

- One option named **Strips**, with values `3` to `12`: ten variants.
- Each variant's **price** is the pack price for that many strips, and its **compare-at price** is strips x the single-strip price, from Admin → Pack & prices. The site shows Shopify's prices, the struck-through full price and the % off, and works out the "Add a strip" hint from them, so once connected Shopify is what customers pay. After changing prices in the admin, press "Update prices in Shopify".
- Stock is tracked for packs, not per design.

Each strip's design travels with the cart line as line-item properties (`Case`, `Strips`, `Patches`, `Sheets`, `Strip 1` … `Strip 12`), which show on the order in Shopify admin for whoever packs it. A hidden `_pack` property lets the site redraw the pack in the cart.

The server re-checks every pack before it touches the cart (`app/actions/cart.ts`): designs must be on sale in Pack & prices, and the variant for that strip count must exist and be in stock.

### Discount codes

Create codes in Admin → Coupons: a code, % off or ₹ off, an optional minimum order and last day, and an on/off switch. Shoppers type them in the cart and the discount shows straight away. Before Shopify is connected, the demo cart applies them itself. Once Shopify is connected (with the read/write discounts permission), publishing also creates or updates the same codes in Shopify, so checkout honours them; Shopify then checks each code, and codes that don't apply are rejected with a message.

### Delivery dates

The pincode check under the buy buttons validates a 6-digit Indian pincode and shows a delivery estimate.

- **Without a courier connected** it shows a date range from Admin → Store details → Delivery estimate (dispatch days plus transit days, optionally skipping Sundays).
- **With Shiprocket**, set `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD` (an API user from Shiprocket's settings) and `SHIPROCKET_PICKUP_PINCODE`. The check then asks Shiprocket which couriers serve that pincode and shows the earliest date, or says the pincode isn't served. If Shiprocket fails, it falls back to the estimate. This integration hasn't been tested against a live Shiprocket account yet.

## Deploy to Vercel

1. Push this folder to a Git repository and import it at vercel.com.
2. Add every variable from `.env.example` under Project Settings, Environment Variables. Set `NEXT_PUBLIC_SITE_URL` to the live URL.
3. Deploy. In Shopify, set the store's primary domain so checkout links back to the site.

## Before launch

Work through Admin → Overview. Placeholders show with a dashed outline and search engines are kept away until you switch "The shop is live" on in Store details. Two things the admin can't do for you:

- Replace the packaging illustration (`components/home/PackCase.tsx`) and match the 3D patch shapes and colours (`components/patch/kit.ts`, `lib/shapes.ts`) to the final product.
- Have the policies and product claims reviewed against your manufacturer's documentation and Indian cosmetics labelling rules. The copy makes no medical claims and says the indicator shows absorption, not healing.

## What's where

```
app/(site)/           the shop: home, policy pages, contact, account
app/admin/            the admin: sign-in, setup, and one page per section
app/admin/actions.ts  everything the admin saves, checked on the server
app/account/          shopper sign-in, sign-up and Google sign-in
app/actions/cart.ts   server actions: load cart, add, change quantity, buy now
pack.config.ts        starting pack options; the live ones come from the admin
lib/settings/         the admin's settings: types, defaults, loading and saving
lib/server/           storage (Redis or .data), encryption, passwords
lib/shopify/admin.ts  Shopify Admin API: product, prices, stock, sales, files, policies
lib/customers.ts      shopper accounts and their sessions
components/pack/      the pack being built: one state that drives builder, theme and cart
components/patch/     3D patch setup, pre-rendered sprites, floating patches, flat icons
components/home/      hero, pack builder, pack preview, creators, FAQ
components/cart/      cart state and drawer
lib/pack.ts           design rules, Shopify properties and variant matching
components/TabPresence.tsx   tab title and favicon change while the tab is in the background
lib/shopify/          Storefront API client, queries, demo fallback
lib/analytics.ts      one place for analytics events (GA4 names)
content/              editable copy: questions, creator posts, policies
site.config.ts        brand constants; store details come from the admin
components/consent/   cookie banner and consent-gated analytics
```

Analytics: set `NEXT_PUBLIC_GA_MEASUREMENT_ID` to load GA4. `view_item`, `add_to_cart`, `remove_from_cart`, `view_cart` and `begin_checkout` are sent from `lib/analytics.ts`. Shopify's own analytics cover checkout and orders.

## Performance

- **Floating patches are pre-rendered.** Each shape and colour is drawn once with three.js into small images (`components/patch/sprites.ts`), after the page is idle. After that only CSS transforms move them, and each one animates only while it is on screen (about 10 to 25 at a time, out of 100 or so down the page). Without WebGL they fall back to flat SVG shapes.
- **The hero patch draws on demand.** It renders a frame only while it is turning toward the cursor or scroll position, then stops. Its idle float is a CSS transform.
- **Below-the-fold work is deferred.** The builder loads as its own chunk. Creator videos load nothing until scrolled to, and play only while visible.
- **Images** from Shopify go through `next/image`, which resizes and serves modern formats.
- **Checkout is Shopify's hosted checkout**, on Shopify's servers, with none of this site's animation code.
- Reduced-motion settings switch the drifting, floating and theme fades off.

## Tested, and not yet tested

Checked in a production build at desktop and phone sizes, in light and dark mode: the shop (hero, pack builder, pricing, cart, discounts refused in demo mode, delivery estimate, creators, questions, policies, contact), and the whole admin without Shopify: first-time setup, sign in and out, wrong passwords, editing prices, colours, questions, creators (photo upload and Instagram link), policies and store details and seeing them on the shop at once, going live and back, adding admins, the cookie banner gating Instagram, and admin pages refusing visitors who aren't signed in.

Not tested, because they need real accounts: everything that talks to Shopify (storefront, the admin key, creating the product, price sync, stock, sales, file uploads, policy updates, customer sign-in), hosting with Redis on Vercel, and Shiprocket. After connecting a store, run Admin → Shopify → Check connection, create the product, and place a test order in Shopify's test payment mode before launch.
