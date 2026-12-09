/**
 * Seed for iconiq. Run with: npx tsx prisma/seed.ts
 * Wipes and recreates services, portfolio, courses + lessons, demo users.
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const db = new PrismaClient();

// ---------------------------------------------------------------- services
const services = [
  {
    slug: "fliers",
    name: "Fliers",
    description: "Event and promo fliers that get people through the door.",
    priceNgn: 8000,
    quoteOnRequest: false,
    imageUrl: "/images/portfolio/fliers.jpg",
    sort: 1,
  },
  {
    slug: "posters",
    name: "Posters",
    description: "Wall-ready posters for shows, launches and church programmes.",
    priceNgn: 10000,
    quoteOnRequest: false,
    imageUrl: "/images/portfolio/posters.jpg",
    sort: 2,
  },
  {
    slug: "business-cards",
    name: "Business cards",
    description: "Clean cards that get remembered — and kept.",
    priceNgn: 12000,
    quoteOnRequest: false,
    imageUrl: "/images/portfolio/business-cards.jpg",
    sort: 3,
  },
  {
    slug: "logos",
    name: "Logos",
    description: "Marks that hold up in every size, from WhatsApp dp to billboard.",
    priceNgn: 25000,
    quoteOnRequest: false,
    imageUrl: "/images/portfolio/logos.jpg",
    sort: 4,
  },
  {
    slug: "social-media-posts",
    name: "Social media posts",
    description: "3-post packs for Instagram and WhatsApp status.",
    priceNgn: 6000,
    quoteOnRequest: false,
    imageUrl: "/images/portfolio/social-media.jpg",
    sort: 5,
  },
  {
    slug: "banners",
    name: "Banners",
    description: "Outdoor and stage banners readable from across the street.",
    priceNgn: 15000,
    quoteOnRequest: false,
    imageUrl: "/images/portfolio/banners.jpg",
    sort: 6,
  },
  {
    slug: "invitations",
    name: "Invitations",
    description: "Wedding, church and party invites people actually reply to.",
    priceNgn: 8000,
    quoteOnRequest: false,
    imageUrl: "/images/portfolio/invitations.jpg",
    sort: 7,
  },
  {
    slug: "brochures",
    name: "Brochures",
    description: "Tri-fold and z-fold brochures that explain you at a glance.",
    priceNgn: 18000,
    quoteOnRequest: false,
    imageUrl: "/images/portfolio/brochures.jpg",
    sort: 8,
  },
];

// --------------------------------------------------------------- portfolio
const portfolio = [
  { title: "AfroFest Lagos flier series", type: "Fliers", imageUrl: "/images/portfolio/fliers.jpg", sort: 1 },
  { title: "Detty December homecoming poster", type: "Posters", imageUrl: "/images/portfolio/posters.jpg", sort: 2 },
  { title: "Wede & Ada wedding invite suite", type: "Invitations", imageUrl: "/images/portfolio/invitations.jpg", sort: 3 },
  { title: "Kudi Microfinance logo mark", type: "Logos", imageUrl: "/images/portfolio/logos.jpg", sort: 4 },
  { title: "NaijaFM 30-day social pack", type: "Social media posts", imageUrl: "/images/portfolio/social-media.jpg", sort: 5 },
  { title: "Grace Assembly crusade banner", type: "Banners", imageUrl: "/images/portfolio/banners.jpg", sort: 6 },
  { title: "Bella Kitchens business cards", type: "Business cards", imageUrl: "/images/portfolio/business-cards.jpg", sort: 7 },
  { title: "Sunrise Foods tri-fold brochure", type: "Brochures", imageUrl: "/images/portfolio/brochures.jpg", sort: 8 },
  { title: "Lagos Startup Week opening flier", type: "Fliers", imageUrl: "/images/portfolio/fliers.jpg", sort: 9 },
  { title: "Rumors lounge relaunch poster", type: "Posters", imageUrl: "/images/portfolio/posters.jpg", sort: 10 },
  // Real client work (added from the studio's design archive)
  { title: "Iconiq gradient wordmark", type: "Logos", imageUrl: "/images/portfolio/iconiq-gradient-wordmark.jpg", sort: 11 },
  { title: "Iconiq pen & bulb brand identity", type: "Logos", imageUrl: "/images/portfolio/iconiq-pen-bulb-brand.jpg", sort: 12 },
  { title: "Iconiq pen & bulb brand identity (alt)", type: "Logos", imageUrl: "/images/portfolio/iconiq-pen-bulb-brand-alt.jpg", sort: 13 },
  { title: "December Don Reach Again? flier", type: "Posters", imageUrl: "/images/portfolio/december-don-reach-again.jpg", sort: 14 },
  { title: "Brand identity services flier", type: "Posters", imageUrl: "/images/portfolio/brand-identity-services.jpg", sort: 15 },
  { title: "Aanuoluwapo congratulations card", type: "Posters", imageUrl: "/images/portfolio/aanuoluwapo-congratulations.jpg", sort: 16 },
  { title: "iPhone 17 Pro product poster", type: "Posters", imageUrl: "/images/portfolio/iphone-17-pro-poster.jpg", sort: 17 },
  { title: "iPhone 17 series product poster", type: "Posters", imageUrl: "/images/portfolio/iphone-17-series-poster.jpg", sort: 18 },
  { title: "EA Sports FC 26 cover concept", type: "Posters", imageUrl: "/images/portfolio/ea-fc-26-cover-concept.jpg", sort: 19 },
  { title: "Graduation card — Omotoso W. O.", type: "Posters", imageUrl: "/images/portfolio/graduation-omotoso.jpg", sort: 20 },
];

// ------------------------------------------------------------------ courses
type LessonSeed = {
  title: string;
  durationMin: number;
  isPreview?: boolean;
  body: string;
};

type CourseSeed = {
  slug: string;
  title: string;
  outcome: string;
  priceNgn: number;
  coverImage: string;
  sort: number;
  lessons: LessonSeed[];
};

const courses: CourseSeed[] = [
  {
    slug: "design-fundamentals",
    title: "Design Fundamentals: Canva & Figma",
    outcome:
      "Go from blank canvas to confident layouts. Learn the core rules every good design follows — hierarchy, type, colour, grids — then put them to work in Canva and Figma with a real client brief.",
    priceNgn: 15000,
    coverImage: "/images/covers/design-fundamentals.jpg",
    sort: 1,
    lessons: [
      {
        title: "What makes design good",
        durationMin: 12,
        isPreview: true,
        body: `Everyone can spot a bad flier, but few can say why it is bad. Good design comes down to a small set of rules: clear hierarchy, one message per piece, and restraint. When a design fails, it is almost always because all three were ignored at once.

Hierarchy means the eye knows what to read first, second and third. On a flier the order is almost always: event name, date and venue, then everything else. If a phone number is fighting with the headline for attention, the design is losing.

Restraint is what separates professional work from beginner work. Beginners add: more colours, more fonts, more boxes. Professionals remove until only what carries the message is left. In this course you learn the rules first so you can break them on purpose later.

Key points:
- Hierarchy: one thing must dominate every design
- One message per design — a flier is not a brochure
- Restraint: remove more than you add
- Train the eye before the software; you already judge design every day`,
      },
      {
        title: "Working with type",
        durationMin: 18,
        body: `Type does most of the work in graphic design — especially the fliers, posters and cards we make here in Lagos. A poster with great type and no images beats a poster with great images and weak type almost every time.

Start with two fonts, never more. Pair a display font (for the headline) with a workhorse sans-serif (for details). Contrast is the goal: big against small, bold against regular, uppercase against sentence case. Two similar fonts next to each other look like an accident.

Spacing is where type lives or dies. Tighten the space between letters in big headlines (tracking), give body text room to breathe (leading), and line everything up to one edge. In Canva and Figma, drag the spacing sliders until it feels tight, then back off a little.

Key points:
- Two fonts maximum: one display, one workhorse
- Create contrast with size, weight and case — never three similar fonts
- Tighten headline tracking; open up body leading
- Left-align most things; centre only when the layout is symmetrical`,
      },
      {
        title: "Colour and contrast",
        durationMin: 15,
        body: `Colour gets beginners into more trouble than anything else. The fix is a rule: pick one main colour, one accent, and keep everything else black, white or a neutral. A design with three colours and clear contrast always beats a rainbow with muddy text.

Contrast is measurable. Text must sit on a background it clearly fights with — dark on light or light on dark, never dark on mid. If you have ever squinted at a flier in the sun, you have met bad contrast. Print punishes it more than screens do.

For brand work, build the palette from the logo. Pull colours out of the mark itself, note their hex codes, and reuse exactly those values everywhere. Consistency is worth more than cleverness — a brand that repeats its colours looks established.

Key points:
- One main colour, one accent, neutrals for the rest
- Text needs strong contrast or it is unreadable — check it outdoors
- Pull brand palettes from the logo, not from mood boards
- Write hex codes down and reuse them every time`,
      },
      {
        title: "Layout grids",
        durationMin: 20,
        body: `Every layout that looks right is sitting on a grid, even when you cannot see it. A grid is just invisible columns and rows that decide where things go. Without one you are nudging boxes around forever; with one, decisions take seconds.

For fliers and posters, a simple 3-column or 6-column grid covers almost everything. Put the headline across several columns, the details in one, and the image wherever the grid leaves space. Margins come first: the space around the edge of the design is what makes the middle feel organised.

Learn to align ruthlessly. Everything that can sit on a grid line must. When two blocks sit close together they read as one group (proximity); when they are far apart, they read as separate. Group related info — date with venue, price with item — and separate unrelated info with space.

Key points:
- Margins first: edge space organises everything inside
- Use a 3- or 6-column grid for fliers and posters
- Align to grid lines; snap everything
- Proximity groups meaning: related info sits close, unrelated sits apart`,
      },
      {
        title: "Canva crash course",
        durationMin: 25,
        body: `Canva is the fastest way to go from idea to finished flier, and it is what most clients ask for when they want editable files. This lesson walks the interface end to end: creating a design at the right size, pages, templates, and the file types Canva gives you.

We build a real event flier together from a blank canvas. You set margins with guides, drop in a grid, choose two fonts, and build hierarchy deliberately. Then we customise a template — the trick is to change the structure first, the words second, the colours last.

Canva Pro features matter for client work: Brand Kits keep client colours and fonts one click away, and background remover saves hours on product photos. You can finish this entire course on the free plan, but I will show you what the paid tools buy you.

Key points:
- Start at the correct size: 1080 × 1080 for Instagram, A5/A4 for fliers
- Customise templates structure-first, colours last
- Guides plus grid give consistent layouts in half the time
- Brand Kit stores client colours and fonts for reuse`,
      },
      {
        title: "Figma basics",
        durationMin: 22,
        body: `Figma is free, runs in the browser, and is the professional tool for logos, brand kits and interfaces. Where Canva is templates, Figma is a blank page — which is exactly why learning it makes you a stronger designer.

We cover frames, shapes, text, components and auto layout — the five things that do 90% of the work. You will draw a simple logo mark with boolean operations (union, subtract), set up text styles, and turn a repeated element into a component you can reuse everywhere.

Figma shines for systems: one file holds the logo, colour styles, font styles and mockups together. When a client says "put the logo on a cap and a banner", you are done in minutes because everything lives in one place.

Key points:
- Frames are your artboards — set them to real print or screen sizes
- Boolean operations build clean logo marks from basic shapes
- Text and colour styles keep a brand consistent across files
- Components let you update one element everywhere at once`,
      },
      {
        title: "Exporting for print & web",
        durationMin: 14,
        body: `A design is not finished until it survives its destination. Print and web need different files, and delivering the wrong one is the most common beginner mistake — blurry banners, cropped posters, fliers that print with no bleed.

For print: export PDF (not PNG) when the printer accepts it, always ask for the exact size and whether they need bleed (usually 3–5 mm), and remember CMYK will look slightly duller than your screen. For big banners, design at half size — printers scale up cleanly.

For web and WhatsApp: JPG or PNG at the exact platform size, compressed until the file loads fast on mobile data. A 15 MB flier will not open on a client's phone — and if it does not open, it does not sell.

Key points:
- Print: PDF at exact size with 3–5 mm bleed
- Banners: design at half size; printers scale up
- Web: export at platform size, compress for mobile data
- Always deliver in the format the destination needs`,
      },
      {
        title: "Your first client brief",
        durationMin: 16,
        body: `Everything you have learned comes together in a real brief. A client writes: "I need a flier for my event on the 24th, it's a beach party, people should buy tickets." That sentence contains everything — audience, mood, message, action — if you know how to read it.

We turn the sentence into questions: Who is coming? What mood — luxury or street? What must the flier make people do? Then we sketch three thumbnail layouts before opening any software, pick one, and build it with the hierarchy, type and grid lessons.

We close with delivery and revisions. Send the preview as a small JPG or PDF, ask specific questions ("Should the price be bigger than the date?"), and collect one consolidated round of changes. Handle revisions calmly and clients come back.

Key points:
- Extract audience, mood, message and action from any brief
- Sketch three thumbnails before opening software
- Deliver previews small; collect one consolidated revision round
- A clear process is what creates repeat clients`,
      },
    ],
  },
  {
    slug: "poster-design-pro",
    title: "Poster & Flier Design Pro",
    outcome:
      "Design posters and fliers that stop people on the street and in WhatsApp statuses. Big-type hierarchy, composition, print production and a client process that survives event-season urgency.",
    priceNgn: 20000,
    coverImage: "/images/covers/poster-design-pro.jpg",
    sort: 2,
    lessons: [
      {
        title: "The anatomy of a poster that stops people",
        durationMin: 14,
        isPreview: true,
        body: `A poster has one job: stop a moving person and deliver one message in three seconds. On the street or in a WhatsApp status, nobody owes your design attention — the top layer of a poster must earn it.

Anatomy: a hook (the biggest words — event name or promise), the vital details (date, venue, price), and one focal point (image or type treatment). Everything else is optional. If you cannot point at the focal element of your poster, it does not have one.

We break down five real posters — two that work, three that do not — and mark the hook, details and focal point on each. Train this judgement and you will start seeing your own designs differently.

Key points:
- Three-second rule: hook, details, action
- One focal point per poster — no exceptions
- Details hierarchy: date and venue beat decoration
- Study real posters and mark their anatomy`,
      },
      {
        title: "Big type, small type: building hierarchy",
        durationMin: 18,
        body: `Poster type is scale. The headline should be so big it almost feels uncomfortable — then the details sit quietly under it. Beginners make headlines too small because big type looks bold on a small screen; print it at A3 and small type disappears.

The exercise: take a single event name and set it at 60% of the poster height. Everything else gets whatever space is left. It feels aggressive; it works. Then we layer: headline, supporting line, details block, footer with contact.

We also cover type as image — outlined text, stacked words filling a shape, type cropped by the frame. These treatments make a poster feel designed even with no photo at all, which is exactly what you need when the client sends no usable images.

Key points:
- Headline at 50–70% of poster height on event posters
- Details block: small, tidy, aligned in one column
- Type as image: outline, stack, crop — when there is no photo
- Never let decoration steal size from information`,
      },
      {
        title: "Composition and the rule of thirds",
        durationMin: 16,
        body: `Composition decides where the eye lands first. The simplest tool is the rule of thirds: divide the canvas into three columns and rows; put the focal point on or near an intersection. It is a starting rule, not a law — but follow it until you can feel balance.

We cover the classic poster compositions: bottom-heavy (type stacked over image), split (half image, half type), frame (type inside a border — very strong for afro-futurist looks), and diagonal. Each has a mood, and each matches a different brief.

Negative space is part of composition. A poster where every corner is filled reads as noise. Leave one large quiet area and the busy area next to it becomes twice as powerful. Space is not emptiness; it is contrast.

Key points:
- Rule of thirds for focal placement until intuition develops
- Four classic compositions: bottom-heavy, split, frame, diagonal
- Match composition to mood: frame feels premium, diagonal feels energetic
- One large quiet area makes the busy area stronger`,
      },
      {
        title: "Working with images and textures",
        durationMin: 15,
        body: `Most briefs arrive with one phone photo — sometimes great, often not. This lesson teaches you to judge an image in ten seconds: is the subject clear, is there headroom, will it survive being cut out or cropped dark?

Techniques that rescue weak photos: duotone (black plus one colour overlay), heavy crop to the interesting part, grain and texture overlays to hide noise, and cutting the subject out to rebuild the background with shapes and type.

We also build texture from scratch in Figma and Canva: noise, scan lines, halftone dots. Textures make flat digital work feel printed and physical — a huge edge for event posters that need to feel like they belong on a wall.

Key points:
- Judge photos fast: subject, headroom, cut-out survival
- Duotone and heavy crop rescue weak client photos
- Cut out the subject; rebuild the scene with shapes and type
- Grain and halftone overlays make designs feel printed, not digital`,
      },
      {
        title: "Designing a flier for print (bleeds, CMYK, sizes)",
        durationMin: 20,
        body: `Print has rules the screen never taught you. Get them wrong and your beautiful flier comes back with the edges trimmed off, text cut in half, or colours that do not match the preview.

We set up an A5 and an A4 flier at exact size with 3 mm bleed, keep all text 5 mm inside the trim line, and export a print PDF. Then we talk CMYK: screens show RGB, printers print CMYK, so deep blues and pure blacks shift. Design dark, check contrast, and never rely on neon.

Real production notes from Lagos printers: which file formats they want, why they ask for fonts converted to outlines, and how to name files so nothing gets lost between WhatsApp and the press.

Key points:
- A5/A4 setup with 3 mm bleed; text 5 mm inside the trim
- Export print as PDF; ask the printer for specs first
- CMYK shifts colours — design dark, verify contrast
- Convert fonts to outlines when the printer requests it`,
      },
      {
        title: "Social-size variants from one design",
        durationMin: 12,
        body: `Clients rarely buy one file anymore — they buy a flier and expect the WhatsApp status, the Instagram post and the story to appear with it. Smart designers deliver the set from one master design, and charge for it.

The method: design the master (A4), then derive — 1080 × 1080 square (re-centre the hierarchy), 1080 × 1920 story (stack everything), 1080 × 1350 portrait feed post. Keep the same hook and details; move them, never redesign them.

Speed tips: build once with a page per size in Canva, or use frames per size in Figma. Duplicate, resize, adjust the type scale — five minutes per variant once your master is tidy.

Key points:
- Master first, then variants — never design three from scratch
- Story = stack; square = re-centre; feed = trim the sides
- Same hook, same details, different geometry
- Deliver the set as a package and price it accordingly`,
      },
      {
        title: "Client briefs: from request to delivery",
        durationMin: 17,
        body: `Poster clients are the most urgent clients in design — events do not move. You will learn a fast brief process that survives WhatsApp voice notes: ask five questions, quote in one message, and get the deposit before the second revision.

We script the conversation: the five questions (event, date and venue, audience, mood words, must-include info), a price formula (base price + urgency + number of variants), and how to say no to "just one more change" politely.

The lesson ends with a full walkthrough of a real brief — from the first "how much for a flier?" to invoice, delivery and the follow-up message that gets the next booking.

Key points:
- Five questions before any sketch
- Price = base + urgency + variant count; deposit first
- One consolidated revision round, stated upfront
- Follow up after delivery — the next job lives there`,
      },
    ],
  },
  {
    slug: "brand-identity",
    title: "Brand Identity Starter: Logos & Cards",
    outcome:
      "Build complete identities for small businesses: concept sketching, vector logos, brand colour and type systems, business cards and a one-page brand guide — plus pricing and presentation.",
    priceNgn: 30000,
    coverImage: "/images/covers/brand-identity.jpg",
    sort: 3,
    lessons: [
      {
        title: "What a brand actually is",
        durationMin: 11,
        isPreview: true,
        body: `A logo is not a brand. A brand is what people say about a business when it is not in the room; the logo is only its signature. Small businesses pay for logos, but they need brands — and understanding this gets you better briefs and better fees.

We unpack the parts: the mark (logo), the voice (how it talks), the look (colour, type, imagery), and the behaviour (what it does consistently). Consistency across all four is what makes a small business look established.

As a designer, your deliverable is coherence. A client with a clear mark, repeated colours and consistent type across WhatsApp, Instagram and their shop sign looks ten times bigger than they are. That is what you are selling.

Key points:
- Logo = signature; brand = the whole reputation
- Four parts: mark, voice, look, behaviour
- Consistency is the real deliverable
- Sell coherence, not artwork`,
      },
      {
        title: "Logo types and when to use each",
        durationMin: 15,
        body: `Wordmarks, lettermarks, pictorial marks, abstract marks, mascots, combinations — each logo type solves a different problem. Choosing the wrong type is why some logos look great on a screen and die on a banner or an invoice stamp.

For small businesses, the combination mark (symbol + name) is usually right: it works as a WhatsApp profile picture, a stamp, a signboard and a lanyard. Pure wordmarks suit fashion and studios; abstract marks suit tech and finance.

We review six real brand logos and identify their type and why it works — from bank wordmarks to telecom pictorials — then place each type on a decision tree you can reuse in client conversations.

Key points:
- Six logo types, six different jobs
- Combination mark = safest default for small business
- Wordmark for fashion and studios; abstract for tech and finance
- Test the type against: dp, stamp, signboard, banner`,
      },
      {
        title: "Sketching logo concepts on paper",
        durationMin: 13,
        body: `Software is the worst place to have ideas. Paper is where concepts are cheap: a bad sketch costs ten seconds, a bad vector costs an hour. Every strong identity starts with pages of rough marks before a single artboard is opened.

We do guided sketching exercises: thumbnail sheets of 20 variations, forced combinations (letterform + object), and the "draw it in one line" trick that produces clean, ownable marks. No drawing skill needed — these are shapes, not illustrations.

You learn to pick the three strongest thumbnails and throw the rest away. Attachment to weak concepts is the beginner trap; volume plus ruthless selection is how professionals get quality.

Key points:
- Sketch 20 thumbnails before opening software
- Letterform + object combinations produce strong marks fast
- One-line drawing keeps marks clean and ownable
- Select the best three; delete the rest`,
      },
      {
        title: "Vectorising your sketches in Figma or Illustrator",
        durationMin: 22,
        body: `A sketch becomes a logo when it becomes clean geometry. We take a paper concept and rebuild it in vector: basic shapes, boolean operations, corner rounding, and the pen tool only where necessary.

You learn the grid-and-circle method — building marks from perfect circles and consistent stroke weights so the geometry feels intentional. Then we test the mark: at 16 pixels, in white, in black, stamped on a texture, printed badly.

Finally we prepare the files: SVG for the web, PNG exports at standard sizes, and a black plus a white version. A logo that only works in full colour on a white background is not finished.

Key points:
- Rebuild sketches with shapes and booleans, not the pen tool alone
- Circle-grid construction gives intentional geometry
- Test at 16 px, in one colour, on texture
- Deliver SVG + PNG set with black and white versions`,
      },
      {
        title: "Choosing brand colours and fonts",
        durationMin: 16,
        body: `Brand colour is a decision about meaning and repetition, not taste. One main colour, one accent, neutrals — the same palette rule from the fundamentals course, now applied to identities that must survive receipts, signage and packaging.

We build palettes from three starting points: the industry (finance wants trust colours, food wants appetite colours), the founder's story, and pure practicality (what prints well on cheap paper and reads on a sun-bleached signboard).

Fonts: one display for headlines, one workhorse for everything else, licensed for commercial use. We set up both as styles in Figma and write a simple rule ("display only on headlines; body never bold") that keeps any future designer consistent.

Key points:
- One main + one accent + neutrals, repeated everywhere
- Start from industry, story and print reality
- Two fonts with a written usage rule
- Record hex codes and keep them with the logo files`,
      },
      {
        title: "Designing a business card that gets kept",
        durationMin: 18,
        body: `Business cards work hard: they get handed over, tucked into wallets, pinned on noticeboards. The design must survive all three. Size (standard 89 × 54 mm or 85 × 55 mm), stock (350 gsm and above), and layout discipline come first.

We design a full card set front and back: front carries the mark and name with serious negative space; back carries the details in a clean column grid. You learn what to include, what to leave off, and how to make one card feel premium without foil or spot UV.

Print notes: 3 mm bleed, dark-on-light for readability, and why you should design the card before the letterhead — the card is the hardest test of a brand system in the smallest space.

Key points:
- Standard sizes: 89 × 54 mm or 85 × 55 mm, 3 mm bleed
- Front = mark + name + space; back = details on a grid
- Heavy stock sells the brand before the design does
- The card is the smallest, hardest brand test`,
      },
      {
        title: "Building a one-page brand guide",
        durationMin: 20,
        body: `A brand guide does not have to be a 60-page PDF nobody reads. A one-page guide — logo versions, clear space, colours with hex codes, two fonts with usage rules, and three do-nots — keeps every future design on brand.

We build the page in Figma: logo section (main, black, white, icon only), colour swatches with codes, type specimens, and misuse examples ("don't stretch", "don't recolour", "don't crowd"). It fits one A4 landscape and prints with the invoice.

Clients love this deliverable because it makes them feel like a real company — and it quietly makes you the designer they return to, because every future asset starts from your page.

Key points:
- One page: logo, colours, fonts, do-nots
- Clear space rules protect the mark
- Misuse examples prevent future damage
- Deliver as PDF; it markets you with every job`,
      },
      {
        title: "Presenting concepts to a client",
        durationMin: 14,
        body: `Presentation decides whether great work gets approved. Never send three logo options in a WhatsApp message and say "pick one" — clients pick the wrong one for the wrong reasons, and you spend three revisions fixing it.

The method: present one recommended concept, in context (on a profile picture, on a card, on a signboard), with a short rationale in the client's words ("this mark stays readable at small sizes because…"). Offer one alternative only if asked.

We script the presentation message, the follow-up call, and the handling of the classic reply: "my wife prefers option B." You learn to steer with questions instead of defending artwork — and to know when a revision is taste (accept) versus a system break (educate).

Key points:
- Present one concept, in context, with rationale
- Mockups on real surfaces sell better than flat logos
- Steer feedback with questions, not defence
- Taste revisions: accept. System breaks: explain.`,
      },
      {
        title: "Pricing and packaging identity work",
        durationMin: 15,
        body: `Identity work is the highest-value service most designers offer, and the most underpriced. We build a package structure: mark only, mark + card, full starter identity (mark, cards, social kit, one-page guide) — each with what is included and excluded.

Pricing psychology: quote in tiers, always offer three, and anchor with the middle tier. Deposits (50%) protect your time; a written scope ("two concepts, two revision rounds, files listed") protects the project.

We close with the handover: files (SVG, PNG set, PDF guide), a folder structure the client can actually find things in, and the upsell message that converts a finished identity into ongoing design retainers.

Key points:
- Three tiers: mark / mark + card / starter identity
- Anchor pricing with the middle tier
- 50% deposit; written scope with a file list
- A handover folder that is easy to find earns repeat business`,
      },
    ],
  },
];

// -------------------------------------------------------------------- main
async function main() {
  console.log("Seeding iconiq…");

  // Wipe in FK-safe order.
  await db.lessonProgress.deleteMany();
  await db.enrollment.deleteMany();
  await db.order.deleteMany();
  await db.session.deleteMany();
  await db.lesson.deleteMany();
  await db.course.deleteMany();
  await db.inquiry.deleteMany();
  await db.portfolioItem.deleteMany();
  await db.service.deleteMany();
  await db.user.deleteMany();

  // Users
  await db.user.create({
    data: {
      email: "admin@iconiq.design",
      name: "Shina (Admin)",
      passHash: hashPassword("iconiq-admin"),
      role: "ADMIN",
    },
  });
  await db.user.create({
    data: {
      email: "student@iconiq.design",
      name: "Ada Student",
      passHash: hashPassword("student123"),
      role: "USER",
    },
  });

  // Services
  for (const s of services) {
    await db.service.create({ data: s });
  }

  // Portfolio
  for (const p of portfolio) {
    await db.portfolioItem.create({ data: p });
  }

  // Courses + lessons
  for (const c of courses) {
    const course = await db.course.create({
      data: {
        slug: c.slug,
        title: c.title,
        outcome: c.outcome,
        priceNgn: c.priceNgn,
        coverImage: c.coverImage,
        published: true,
        sort: c.sort,
      },
    });
    let i = 1;
    for (const l of c.lessons) {
      await db.lesson.create({
        data: {
          courseId: course.id,
          title: l.title,
          durationMin: l.durationMin,
          isPreview: l.isPreview ?? false,
          body: l.body,
          sort: i++,
        },
      });
    }
  }

  console.log(
    `Done. ${services.length} services, ${portfolio.length} portfolio items, ${courses.length} courses (${courses.reduce((n, c) => n + c.lessons.length, 0)} lessons), 2 users.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
