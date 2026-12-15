# Owner Instructions

Use this guide to maintain JRW Woodshop from the GitHub website. You do not need to install software to replace existing images.

Vue storefront with an automatic, hover-to-pause carousel. This is the portable GitHub/Vercel version of the JRW Woodshop site.

**Checkout is a demo.** No payments are collected and no orders are sent. Prices are placeholders. A CMS and live commerce backend have not been connected.

## Where to find everything

```text
images/
  products/       Clean product photos used in the shopping collection
  carousel/       Original promotional images used in the top slideshow
  branding/       JRW logo used in the header, maker section, and footer
content/
  products.json   Product names, prices, descriptions, and photo filenames
  carousel.json   Slideshow image filenames, order, and rotation speed
assets/           Website code and Vue runtime; routine image edits do not go here
index.html        Page layout and website copy
vercel.json       Hosting configuration
```

## Replace a photo without editing code

1. Open the appropriate folder on GitHub: `images/products`, `images/carousel`, or `images/branding`.
2. Choose **Add file → Upload files**.
3. Upload your replacement using the **exact same filename and extension** as the existing image.
4. Commit the change. If Vercel is connected, it will automatically deploy the update.
5. Wait for the Vercel deployment to finish, then refresh the site.

The product and carousel images are separate. Replacing a product photo does not replace the top slideshow image.

Use JPG or PNG files. Resize large photographs to roughly 1600–2000 pixels on the long side before uploading. Product PNGs may have a transparent background. Do not upload customer information or private files: this repository is public.

## Product prices and details

Open `content/products.json`, choose the pencil icon, and change the existing values. Prices are numbers in US dollars (for example `500`, without a dollar sign). Keep commas and quotation marks in place. The `placeholder` value controls the placeholder-price label; keep it `true` until the owner confirms pricing.

To add a product, upload its photo and add an entry to the `products` list using the existing entries as a template. Give it a unique numeric `id`. The current category choices are `Furniture` and `Instruments`.

This is a file-based editing workflow, not a drag-and-drop product dashboard. A CMS or commerce admin can replace it later.

## Carousel

Upload slideshow images to `images/carousel/`. Existing slides are:

- `epoxy-river-table.jpg`
- `lap-steel-guitar.jpg`

To change the order, add a slide, or use a different filename, edit `content/carousel.json`. Each slide has a `name`, `src` (image path), and `alt` (short accessible description). `intervalMs: 6000` means six seconds per slide. Rotation pauses while the pointer is over the carousel.

Uploading an additional image alone does not automatically add a slide; it must also be listed in `carousel.json`.

## Deploy to Vercel

1. In Vercel, add a new project and import `mmcgraw73/jrw`.
2. Use the **Other** framework preset and repository root (`./`).
3. No installation or build command is required. The output directory is `.`. These settings are declared in `vercel.json`.
4. Deploy, then connect the desired domain in Vercel's project settings.

No environment variables are needed for this demo. Never put payment secret keys in browser JavaScript or this repository.

## Local preview

From this directory, run:

```sh
python3 -m http.server 4173
```

Open http://localhost:4173. Use an HTTP server rather than opening `index.html` directly, because the site loads JSON content.

## Before accepting purchases

Connect a real commerce backend/payment checkout, replace placeholder pricing, confirm stock and fulfillment rules, and add the shop's policies and contact information.
