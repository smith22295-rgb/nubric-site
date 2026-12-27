# Nubric website design brief

## The studio

Nubric is an independent web and software studio in Venice, Florida. The public homepage opens on an illuminated pixel and pulls back to a working laptop on a walnut desk. Its headline is “Your vision, pixel by pixel.” Visitors can switch the project on the laptop, open its portfolio entry, browse services or get in touch. On phones the opening fills the viewport. When it ends or is skipped, the studio photograph sits above the headline and project picker. Keep the opening skippable, replayable and still by default when a visitor prefers reduced motion.

Use warm paper (#f7f4ee), dark ink (#20231f), muted supporting text (#52574e), and rust (#a54120). Preserve the original orange Nubric mark. Set copy and controls in locally hosted Instrument Sans, with Georgia italic for the editorial accent. Let the real websites, the studio photograph and the family portrait carry the imagery.

## Navigation and work

The studio, portfolio, services, about and contact views each have a normal HTML address. The Services link and adjacent dropdown work on desktop and mobile. Service guides, project case studies, the existing interactive demos, service areas and app support should be reachable by ordinary links.

The portfolio uses a reflective cover-flow carousel with visible arrows, touch and keyboard support. Selecting another screenshot changes the reflection as well. Without JavaScript, visitors can follow each project link. Keep the Yonder Maps lettering animation aligned with its image on the laptop.

Lead the homepage with starting prices and a link to Services. “Explore the work” opens the carousel and the laptop’s “View project” opens the selected case study directly. Named package links take visitors to the inquiry form with their choice selected. A sized shop inquiry also carries the launch product count.

Individual project pages use the studio masthead and footer, an italic accent in the project name and a dark frame around the original screenshots. On desktop, each feature explanation sits beside its screenshot. On phones, the screenshot comes first. Link back to the project's own selection in the Work carousel.

## Interaction details

- Keep the intro controls compact. The visible pill is 28px tall with a 44px touch area. Show the timeline during playback. Use line icons for arrows so phones render them consistently.
- Follow the studio desk with a short explanation of working with Adam and direct links to services by customer goal. Keep package prices aligned with the service guides.
- On Custom Tools & AI, give every example a visible place on one page. Use a vertical picker beside the demo on desktop, a four-column picker on tablets and three columns on phones. Include a direct way back to the choices and a next example button on smaller screens. Preserve selections when switching between examples.
- Show what the business would receive. Label sample pricing and scripted chat clearly. Carry only the selected tool name into the inquiry. Check the finished engraving, quantity pricing, minimum charge, all patio combinations, chat handoff and keyboard navigation.

## Commercial and publishing details

- Websites start at $299, $499 and $699. Shopify tiers are $699, $999, $1,699 and $2,499.
- Show Business Launch as starting at $699. Keep the first-year domain and mailbox breakdown in the individual quote, off the public page. The underlying payment terms are unchanged.
- Introduce iOS work in Services with HourMark. Keep support, privacy, terms and account-deletion pages for both apps at their existing URLs.
- The About page leads with the studio, client work and what customers can expect. Use a small solo portrait to introduce Adam, the project lead. Keep the Harmony testimonial attributed.
- Link to Panic Rev Studios quietly at the end of About. Lead with the studio and its approach to riding simulation. Feature BRAAP below with its official logo, an in-game capture and a direct PlayBRAAP.com link. Keep generated dirt-bike imagery out of this page.
- Preserve consent-controlled analytics, the protected inquiry forms and their confirmation page. Footer links should include privacy choices and the understated Nubric credit.
- Keep production assets for the cinematic pages in `assets/pixel/`. Existing demos and detailed reference pages retain their dedicated assets.

## Panic Rev Studios

Use the original white and electric cyan (#00e5ff) Race Ink mark on near-black (#020608), Instrument Sans for text and Barlow Condensed Black Italic for the statement and riding controls. Keep the wordmark centered over the wireframe terrain. The entrance fills the screen, with the throttle above the instrument row on phones. The studio story and game sit within a 1350px column with generous section breaks. Keep the trip down the track optional, sound off by default and a stationary view for reduced motion. Scrolling, the Studio and BRAAP shortcuts, and the return to About work without taking the ride.

## Release checks

Before publishing, run `python _ops/security/verify.py`, inspect mobile and desktop pages, and verify navigation, the opening, portfolio selections, pricing and form validation. New indexable routes need their own canonical address and an entry in `sitemap.xml`.
