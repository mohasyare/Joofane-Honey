# Joofane-Honey
web developer and designer


A worldwide online store for pure honey, honeycomb and gift boxes, in the same design as the Joofane store.

## Features
- **Storefront:** dark navy hero slider, categories with product pictures, best sellers, honey section, "Why our honey" story, worldwide shipping list, trust badges, dark footer with location and payment methods.
- **Honey-only products with real pictures:** Sidr honey (1 kg and 500 g), Qasil, Black seed honey, honeycomb frame, gift box, wholesale 10 kg tin, plus 4 services. Replace them with your own photos any time.
- **Delivery:** store pick-up, motorbike, car, truck and **international courier**, each with its own fee. Customers anywhere in the world can order; every country and its regions are listed.
- **Order tracking:** order placed → confirmed → packed → on the way (driver, vehicle, plate) → delivered.
- **Payments:** EVC Plus, ZAAD, Sahal, WAAFI (SMS reference), cash on delivery, and cards through Stripe, Flutterwave and Paystack.
- **Wholesale and weekly delivery:** hotels, shops and restaurants send a request; the store replies with a price and schedule; the customer accepts.
- **Store dashboard:** sales, orders, products with photo upload, wholesale quotes, delivery and payment settings.
- **Extras:** AI helper in English and Somali, calendar with reminders, world clock, recently viewed, saved items, view counts, visitor counter, dark mode, and an installable app that works offline.

## Try the demo
Open `public/index.html` through a web server. On the sign-in page, try it as **Customer**, **Store manager** or **Owner (admin)**.

## Go live (separate Firebase project recommended, e.g. `joofane-honey`)
1. Create the Firebase project and paste its web config into `public/js/config.js`. Fill in the store phone, email and WhatsApp in the same file.
2. Turn on Email/Password and Google sign-in.
3. Sign up, then set your `users/<uid>` role to `admin` in Firestore.
4. Open **Account → Store dashboard → Set up store** and enter the address, delivery fees, countries and payment numbers. Copy the new store's ID into `APP.storeId` in `config.js`.
5. Add your products and photos in the dashboard.
6. Payments and AI: set the secrets as described in `functions/index.js`, then run `cd functions && npm install && cd .. && firebase deploy`. Functions need the Firebase Blaze plan.

The security rules, server payment checks and offline support are the same as in the Joofane marketplace.

**Shipping food abroad:** honey and other food sent internationally must follow the rules of the destination country (labels, permits). Check with your courier before shipping.
