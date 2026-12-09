# Openlane Driving School

Version 5 is a responsive website concept for a driving school serving Brisbane, Logan and the Gold Coast. The archive includes all HTML, CSS, JavaScript, photography, icons and font files. Opening the site requires no installation or internet connection. Links to Queensland Government resources open their official pages.

## Open the site

1. Extract the ZIP.
2. Open `index.html` in a current version of Chrome, Edge, Firefox or Safari.
3. Use the suburb finder to compare automatic and manual options, then choose a lesson. Use sample contact details such as `Taylor Smith`, `0400000000` and `taylor@example.com` to preview an enquiry.

For a static host or cPanel, upload `index.html` and the complete `assets` folder to the desired document root. The two Markdown documents are for the site owner.

## Try the animations

Open Driving demos and choose one of the four manoeuvres. The active scene plays when it is in view. A route trace, stage label and progress bar show where the car is in the sequence. Pause keeps the scene at its current point. Select Play to continue or Replay to restart. Scenes pause when scrolled out of view or when the tab is in the background. If your device requests reduced motion, the scenes start still and can be started individually.

## Make it your own

| To change | Where |
| --- | --- |
| Brand, page copy, FAQs and main navigation | `index.html` |
| Colours, layout and typography | `assets/site.css` |
| Parking, intersection, roundabout and kerbside illustrations | `index.html` and `assets/motion.js` |
| Prices, pick-up suburbs and enquiry endpoint | `assets/config.js` |
| Homepage photos and favicon | `assets/` |

Openlane, the pricing and the service areas are examples. Verify the business name, contact information, prices, coverage, terms and privacy information before accepting customer enquiries. The photographs are illustrative and should be replaced if the school wants to show its own fleet or instructors.

## Hook up enquiry delivery

The included form previews the enquiry locally and offers a downloadable text copy. To accept enquiries on your website, implement a private server-side form handler and set its path in `assets/config.js`. For example, set `enquiryEndpoint` to `"/api/enquiries"` when that route is available on the same origin.

The form sends a JSON POST. It expects an HTTP 2xx response with a JSON body of `{"ok": true}` after the request is received. The request uses these properties:

| Property | Value |
| --- | --- |
| `lesson` | `single`, `five`, `ten`, `mock`, `test-day` or `gift` |
| `transmission` | `automatic` or `manual` |
| `suburb` | Preferred pick-up suburb |
| `name`, `phone`, `email` | Contact fields |
| `notes` | Optional preferred time, date or test centre |

The handler should validate input server-side and protect contact data, apply appropriate anti-spam checks and send enquiries to your business inbox or booking system. A successful enquiry means the request was received. Confirm the lesson time separately with the customer.

## Assets

The photographs were generated for this design. The hero image is supplied in two sizes. Manrope and Instrument Serif are provided under their included SIL Open Font License notices.

See `REFERENCE-ANALYSIS.md` for the reference site audit and corresponding design decisions.
