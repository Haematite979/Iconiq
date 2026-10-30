// iconiq v6.3 — course materials vault builder
// Encrypts the real lesson materials with AES-256-GCM (WebCrypto-compatible params)
// so the app bundle ships ONLY ciphertext for paid content.
//   KDF   : PBKDF2-SHA256, 150k iterations (matches crypto.subtle.deriveKey)
//   Cipher: AES-256-GCM, 12-byte IV, additionalData = "iconiq.material.<courseId>"
//           (binds each ciphertext to its course id — swapping blobs fails auth)
// Output: scripts/vault_snippet.html  ->  <script>window.__IQ_VAULT__={...}</script>
import { webcrypto as crypto } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const PASS_SEGS = ['iq7-', 'm4t3rial', '::', 'vau1t', '-', '2026', '::', 'st0dio'];
const PASSPHRASE = PASS_SEGS.join('');
const ITER = 150000;

/* ================= PLAINTEXT MATERIALS (build-time only — never shipped readable) ============
   Structure per course: { lessons: [ { t, body:[p1,p2], pts:[...], res:[{n,k}] } ] }
   Lesson titles mirror the `curr` arrays in index.html; materials are keyed by index. */
const MATERIALS = {
'gd-master': { lessons: [
 {t:'Welcome & course roadmap',
  body:['This masterclass walks the full journey from blank canvas to portfolio-grade graphics. Eight modules build on each other: principles first, then colour and type, then applied workshops that end in a complete brand kit. Every module ships with the exact files used on screen, so you can open, poke and remix them.',
        'Set up your workspace before moving on: install a vector tool (Figma or Illustrator), create a folder called /iconiq-gd, and drop in the starter pack. The habit that matters most is small daily reps — thirty focused minutes beats a five-hour binge.'],
  pts:['Eight modules, each ending in a finished artefact for your portfolio','All project files live in the starter pack — keep them organised','Thirty minutes daily beats marathon sessions'],
  res:[{n:'Course roadmap & module map',k:'PDF'},{n:'Starter resource pack',k:'Pack'},{n:'Community critique space',k:'Links'}]},
 {t:'Design principles that stick',
  body:['Good layouts feel inevitable because five principles are quietly working: contrast, hierarchy, balance, proximity and whitespace. Contrast tells the eye where to land first; hierarchy ranks the message; proximity groups what belongs together; whitespace is the pause that makes all of it readable.',
        'Study the layout study file and label each principle you can find. Then break one on purpose — drop the contrast to minimum, or space everything evenly — and watch the design collapse. Feeling the collapse is how the principle becomes instinct rather than theory.'],
  pts:['Contrast and hierarchy decide reading order','Proximity groups related items — never space arbitrarily','Whitespace is a design element, not empty space'],
  res:[{n:'Principles cheat sheet',k:'PDF'},{n:'Layout study file',k:'Figma'}]},
 {t:'Colour theory in practice',
  body:['Forget memorising the wheel — build palettes from intent. Start with one brand word ("calm", "bold", "trust"), pick a base hue that carries it, then apply the 60-30-10 rule: sixty percent neutral surface, thirty percent supporting tone, ten percent accent that earns attention.',
        'Accessibility is non-negotiable: body text needs a 4.5:1 contrast ratio against its background. Use the palette builder to test your combos before they reach a real layout, and always preview the palette on a busy photo — real designs rarely sit on flat white.'],
  pts:['Start from a brand word, not the colour wheel','60-30-10 keeps palettes balanced and intentional','Test 4.5:1 body-text contrast before shipping'],
  res:[{n:'Interactive palette builder',k:'Figma'},{n:'Accessible contrast checklist',k:'PDF'}]},
 {t:'Typography & hierarchy',
  body:['Type carries ninety percent of interface and poster design. Pair one expressive display face with one workhorse text face — and stop there. Build a modular scale (1.25× is a safe start), keep line-height near 1.5 for body text, and hold measure between 45 and 75 characters per line.',
        'The fastest upgrade to any layout is deliberate size jumps. If two text levels feel too close, double the difference: 13px caption, 16px body, 28px headline reads instantly. The pairing sheet shows pairings that survive real projects and the ones that only look good in mockups.'],
  pts:['One display face + one workhorse face — no more','45–75 characters per line keeps reading comfortable','Make size jumps obvious: 13 → 16 → 28 beats 13 → 15 → 18'],
  res:[{n:'Type pairing sheet',k:'PDF'},{n:'Modular scale tokens',k:'Template'}]},
 {t:'Poster design workshop',
  body:['Work the full pipeline on a real brief: read it twice, underline the three nouns that matter, sketch eight thumbnails in ten minutes, then pick the strongest — never the prettiest sketch, the clearest one. Build it on a grid, set the headline first, and let everything else support it.',
        'The critique pass is where posters are won: step back two metres, squint, and ask "what do I read first, second, third?" If the order is wrong, fix hierarchy before touching colour. The workshop file includes the brief and a gridded starting artboard.'],
  pts:['Sketch eight thumbnails before opening a file','Headline first, support second, decoration last','Squint test: reading order must survive at two metres'],
  res:[{n:'Poster brief & constraints',k:'PDF'},{n:'Gridded poster artboard',k:'Figma'}]},
 {t:'Social media design sprint',
  body:['Social graphics die in the feed unless they win the first half-second. Design one strong master layout, then systemise it: same structure, swapped content, platform-correct sizes. Consistency across posts builds recognition faster than any single brilliant graphic.',
        'The size matrix covers every common placement. Set up your master file with one frame per size, shared styles linked, and export presets saved. The twelve story templates show how far a single master layout can stretch before it needs reinventing.'],
  pts:['One master layout, many sizes — build a system','Design for the half-second scroll, not the gallery view','Link shared styles so a colour change updates every size'],
  res:[{n:'Platform size matrix',k:'PDF'},{n:'12 story templates',k:'Template'}]},
 {t:'Brand kit capstone',
  body:['Assemble everything into a mini brand kit: logo suite (full, mark, monochrome), palette with usage ratios, the type pairing with scales, and three applications — a poster, a story graphic and a simple cover. This is the artefact clients actually judge you by.',
        'Keep the kit to one page per section. The discipline of forcing a whole identity onto four pages is what separates a kit from a folder of experiments. The capstone brief gives you the fictional client; the template gives you the structure.'],
  pts:['Logo suite, palette, type, three applications — nothing else','One page per section forces prioritisation','This capstone becomes portfolio piece number one'],
  res:[{n:'Brand kit template',k:'Figma'},{n:'Capstone brief — fictional client',k:'PDF'}]},
 {t:'Portfolio & next steps',
  body:['A portfolio is storytelling, not storage. Pick six to nine pieces maximum, and for each one write a three-part case line: the problem, your decision, the outcome. Curators and clients skim — the case line is what they read, so sharpen it before polishing images.',
        'Price your work by outcome, not hours, once you pass beginner jobs. The next-steps roadmap lays out three paths — studio employment, freelance, product design — with the specific skills each demands from here. Revisit the roadmap every quarter.'],
  pts:['Six to nine pieces, each with a problem-decision-outcome line','Case lines matter more than hero images','Re-audit the portfolio quarterly — retire the weakest piece'],
  res:[{n:'Case study outline',k:'PDF'},{n:'Portfolio curation checklist',k:'PDF'}]}
]},
'media-pro': { lessons: [
 {t:'Setup & workflow',
  body:['Professional editing starts before the first cut: consistent folder structure, sane project settings, and proxy media so the timeline stays fluid on any machine. The folder kit gives you one structure that scales from a 30-second ad to a 40-minute documentary.',
        'Media management is the habit that separates pros from hobbyists: rename clips meaningfully, bin by scene not by date, and back up before you ingest. An hour of organisation saves a week of "where is that shot".'],
  pts:['One folder structure for every project size','Proxies keep playback smooth — editing is thinking, not waiting','Bin by story role, never by import date'],
  res:[{n:'Folder structure kit',k:'Template'},{n:'Project settings cheat sheet',k:'PDF'}]},
 {t:'The art of the cut',
  body:['A cut is a sentence break. Cut on action — start the movement in the outgoing shot, finish it in the incoming one — and the audience never feels the seam. J-cuts and L-cuts let audio lead or trail picture, which is how conversations start feeling natural.',
        'Pacing is story-dependent: interviews breathe in long takes, promos punch in short ones. The rule that survives every genre: if a shot repeats information the audience already has, it is too long. The practice pack gives you raw footage to cut against.'],
  pts:['Cut on action to hide the seam','Audio leads picture more often than you think','A shot that repeats known information is too long'],
  res:[{n:'Practice footage pack',k:'Pack'},{n:'Cut points checklist',k:'PDF'}]},
 {t:'Transitions with taste',
  body:['The hard cut is the professional default — every flashier transition must justify itself. A match cut earns its place by connecting two shots through shape or motion; a dissolve signals time passing; a wipe almost never earns its place.',
        'Use the decision tree before reaching for the effects panel: what information does this transition add? If the answer is "variety", delete it. Restraint reads as confidence, and confident editors are the ones who get rehired.'],
  pts:['Default to the hard cut; upgrade only with a reason','Match cuts connect through shape or motion','Restraint reads as confidence'],
  res:[{n:'Tasteful transition pack',k:'Pack'},{n:'Transition decision tree',k:'PDF'}]},
 {t:'Colour grading essentials',
  body:['Grade in two passes: correction then look. Correction balances exposure and colour so every shot matches; the look is the creative layer you apply after — LUTs are shortcuts for the look, never a fix for bad correction.',
        'Trust scopes over eyes: the waveform tells the truth about exposure and the vectorscope about skin tone. Skin that sits along the skin-tone line looks healthy on every screen. The starter LUT pack includes three looks tuned for dialogue, product and lifestyle footage.'],
  pts:['Correct first, look second — never reversed','Scopes tell the truth; monitors flatter','Keep skin tone on the vectorscope line'],
  res:[{n:'Grading LUT starter pack',k:'Pack'},{n:'Scopes reference card',k:'PDF'}]},
 {t:'Motion graphics basics',
  body:['Motion design is easing more than animation: the difference between amateur and professional movement is almost always the curve. Start every move slow-in, slow-out, and keep durations under half a second for interface-like elements.',
        'Titles and lower thirds must serve readability — animate in fast, hold still long enough to read, exit clean. The template pack ships six title styles and four lower thirds built on these rules; reverse-engineer their keyframes to internalise the timing.'],
  pts:['Easing is the skill; movement is the output','Under half a second for UI-style moves','Titles: fast in, still hold, clean out'],
  res:[{n:'Title & lower-third templates',k:'Template'},{n:'Easing curve chart',k:'PDF'}]},
 {t:'Sound design & mixing',
  body:['Viewers forgive soft images; they never forgive muddy dialogue. Mix dialogue first, everything else around it: music ducked under speech, effects layered for texture, room tone filling the gaps so cuts never sound empty.',
        'Loudness targets keep your edit competitive across platforms: around -14 LUFS for social and streaming. The cheat sheet lists targets and true-peak ceilings per platform. The SFX starter library covers footsteps, whooshes, ambiences and UI ticks.'],
  pts:['Dialogue first — always','Duck music under speech, not the reverse','Aim near -14 LUFS for social platforms'],
  res:[{n:'SFX starter library',k:'Pack'},{n:'Loudness cheat sheet',k:'PDF'}]},
 {t:'Export & delivery',
  body:['Exporting is a spec game: the platform decides codec, bitrate and resolution, not your preferences. H.264 at the platform-recommended bitrate remains the safe default; ProRes or high-bitrate masters belong in your archive, not in the upload.',
        'Delivery is more than the file: captions burned or sidecar, correct filename convention, thumbnail, and a delivery checklist so nothing ships half-done. The platform matrix in the resources lists every common destination in one page.'],
  pts:['Match codec and bitrate to the destination platform','Keep a high-bitrate master for the archive','Captions and thumbnail are part of delivery, not extras'],
  res:[{n:'Export preset pack',k:'Template'},{n:'Platform delivery matrix',k:'PDF'}]},
 {t:'Real-project walkthrough',
  body:['Watch a complete 30-second ad come together from raw card to delivery: selects pass, radio cut against voiceover, picture polish, grade, mix, then export. The commentary explains every decision point — what got cut and, more importantly, why.',
        'Follow along with the same footage in the project pack. Your version will differ from mine by the second select — that is the point. Compare your radio cut to mine, note where the stories diverge, and bring the difference to the community thread.'],
  pts:['Selects → radio cut → picture → grade → mix → export','Every cut is a story decision, not a style choice','Compare your cut against the reference and defend the difference'],
  res:[{n:'Full project footage pack',k:'Pack'},{n:'Finished project file',k:'Template'}]}
]},
'uiux-boot': { lessons: [
 {t:'Thinking in problems',
  body:['Design begins before pixels: the skill is turning a vague request — "make the app engaging" — into a specific, testable problem. Write the request down, list the assumptions hiding inside it, and reframe it as a How-Might-We question with a measurable edge.',
        'Assumption mapping separates what you know, what you believe and what you are guessing. The riskiest guesses drive your research plan. This one habit — framing before solving — is what senior designers are actually paid for.'],
  pts:['Reframe requests as How-Might-We questions','Map assumptions: known, believed, guessed','The riskiest guess sets the research agenda'],
  res:[{n:'Problem framing worksheet',k:'PDF'},{n:'How-Might-We question bank',k:'Template'}]},
 {t:'Research shortcuts',
  body:['Five users expose roughly eighty percent of usability problems — you do not need a lab. Guerrilla testing in a café, five targeted interviews, or a shared-screen walkthrough of the current flow will surface the patterns that matter this week.',
        'Question craft decides data quality: ask about past behaviour, never hypothetical intent. "Walk me through the last time you…" beats "would you use…" every time. The interview script template structures a 20-minute session end to end.'],
  pts:['Five users surface the majority of usability issues','Ask about past behaviour, not future intent','20 structured minutes beat 60 loose ones'],
  res:[{n:'Interview script template',k:'Template'},{n:'Synthesis board',k:'Figma'}]},
 {t:'Flow mapping',
  body:['Flows are the skeleton of any product. Start with the task flow — the happy path in boxes — then widen it into a user flow with entry points, decisions and failure states. Most bad UX is a missing failure state, not a missing feature.',
        'Map edge cases deliberately: empty states, permission denied, offline, double-tap. Each one gets a box or an explicit "out of scope" note. The flow kit ships reusable shapes so your maps stay readable to engineers.'],
  pts:['Task flow first, user flow second','Failure states cause most real-world pain','Every edge case is mapped or explicitly deferred'],
  res:[{n:'Flow mapping kit',k:'Figma'},{n:'Flow symbols cheat sheet',k:'PDF'}]},
 {t:'Wireframing systems',
  body:['Wireframes answer structure questions with the cheapest possible ink: what exists, in what order, at what priority. Build from a consistent set of components — header, list, card, action bar — so iteration means rearranging, not redrawing.',
        'Annotate as you go: number each region and note intent beside the frame ("secondary action demoted"). Engineers read annotations, not minds. The wireframe kit mirrors the visual starter you will apply in the next lesson, so nothing needs redrawing.'],
  pts:['Structure questions deserve low-fidelity ink','Reuse components — iteration is rearrangement','Annotate intent next to every region'],
  res:[{n:'Wireframe component kit',k:'Figma'},{n:'Annotation examples',k:'PDF'}]},
 {t:'Visual design layers',
  body:['Visual design is applied in layers over structure: type scale first, then colour roles, then spacing, then states. A spacing system of 4/8/16/24/32 removes most layout arguments before they start — snap every margin and padding to the scale.',
        'Design all interactive states from day one: default, hover, active, disabled, loading. States are where products feel finished or fake. The starter tokens file carries the scale, palette roles and state colours ready to apply.'],
  pts:['Type → colour → spacing → states, in that order','Snap spacing to a 4/8 scale','Ship every state or the product feels unfinished'],
  res:[{n:'UI starter tokens',k:'Template'},{n:'Visual QA checklist',k:'PDF'}]},
 {t:'Prototype & test',
  body:['A clickable prototype answers questions a static screen cannot: does the order feel right, where do people hesitate, what do they tap that is not tappable. Wire the happy path plus the one failure state you mapped — nothing more.',
        'Test with the same discipline as research: task-based prompts, think-aloud, no rescue when they struggle. Note where five people hesitate the same way; that is your next iteration, not a feature request.'],
  pts:['Wire happy path plus one failure state','Task prompts, think-aloud, zero rescue','Shared hesitation is the iteration queue'],
  res:[{n:'Prototyping checklist',k:'PDF'},{n:'Usability test script',k:'Template'}]},
 {t:'Design systems',
  body:['A design system is a shared language, not a sticker sheet. Tokens (colour, type, spacing) feed components; components carry variants and states; documentation explains when to use what. Even a twelve-component system removes days of drift per quarter.',
        'Naming is the hardest part: names should describe role, not appearance ("surface-raised", not "light-grey-box"). The mini system in the resources is deliberately small — reverse-engineer its naming and variant logic, then extend it with two components of your own.'],
  pts:['Tokens → components → documentation, in order','Name by role, never by appearance','Small and consistent beats large and chaotic'],
  res:[{n:'Mini design system',k:'Figma'},{n:'Naming conventions guide',k:'PDF'}]},
 {t:'Case study assembly',
  body:['Hiring managers read case studies looking for judgement, not volume. Structure every case the same way: the problem in one sentence, the constraints, two or three key decisions with the evidence behind them, and the outcome — including what you would do differently now.',
        'Show process selectively: two flows, one screen evolution, one test insight. The rubric in the resources is the exact sheet used in the portfolio reviews — grade yourself honestly before anyone else does.'],
  pts:['Problem → constraints → decisions → outcome','Show judgement, not screens','Grade yourself against the rubric first'],
  res:[{n:'Case study outline',k:'PDF'},{n:'Portfolio review rubric',k:'PDF'}]}
]},
'web-found': { lessons: [
 {t:'How the web works',
  body:['Every page load is a conversation: your browser resolves a name to an address, asks a server over HTTP, receives HTML, CSS and JavaScript, and renders them into what you see. Understanding this round trip explains ninety percent of "why does it look broken" moments.',
        'The browser parses HTML into a tree, applies CSS to paint it, and executes JavaScript to make it alive — in that order, repeatedly. Keep the diagram pack beside you for the first weeks; the vocabulary pays off in every later lesson.'],
  pts:['Page load = resolve, request, receive, render','HTML is structure, CSS is presentation, JS is behaviour','The rendering tree explains most layout surprises'],
  res:[{n:'Annotated request-cycle diagrams',k:'PDF'},{n:'Web vocabulary glossary',k:'PDF'}]},
 {t:'HTML that means something',
  body:['Semantic HTML describes meaning, not appearance: a nav is a nav, an article is an article, a button is a button. Screen readers, search engines and future-you all read that meaning long after the styling has changed.',
        'Build the document outline first — one h1, logical heading levels, landmarks in place — then fill content. The accessibility wins come free when semantics come first, and retrofitting them later costs triple.'],
  pts:['Meaning over appearance, always','One h1 per page, logical heading order','Landmarks and semantics are free accessibility'],
  res:[{n:'Semantic HTML cheat sheet',k:'PDF'},{n:'Practice page starter',k:'Template'}]},
 {t:'CSS layout superpowers',
  body:['Modern layout is two tools: Flexbox for one-dimensional rows and columns, Grid for two-dimensional composition. Learn the box model cold — margin, border, padding, content — because every layout bug you will ever meet lives there.',
        'The drills file contains twelve broken layouts to fix; each teaches one specific failure mode. Do them before starting the project lessons, and layout stops being guesswork forever.'],
  pts:['Flexbox for one axis, Grid for two','Margin, border, padding, content — know it cold','Fix twelve drills and layout becomes deterministic'],
  res:[{n:'Layout drills file',k:'Template'},{n:'Flex vs Grid cheat sheet',k:'PDF'}]},
 {t:'Responsive & fluid design',
  body:['Design mobile-first: write the small-screen styles as the default, then add media queries as the screen grows. Fluid techniques — percentages, clamp(), flexible images — let one design breathe between breakpoints instead of snapping.',
        'clamp() gives you fluid type without JavaScript: a floor, a preferred value that scales with the viewport, and a ceiling. The responsive starter demonstrates the full pattern with three breakpoints you can strip apart.'],
  pts:['Mobile-first defaults, growing queries','clamp() = fluid type with a floor and ceiling','Test at the edges of breakpoints, not just at them'],
  res:[{n:'Breakpoints cheat sheet',k:'PDF'},{n:'Responsive starter file',k:'Template'}]},
 {t:'JavaScript fundamentals',
  body:['JavaScript is behaviour: values in variables, logic in functions, collections in arrays and objects. Master let/const, functions, arrays with map and filter, and object access — that toolkit runs the majority of everyday front-end code.',
        'Type the workbook exercises by hand; autocomplete is a memory-eroder at this stage. Small and daily wins again — twenty lines a day for two weeks beats a weekend copy-paste marathon.'],
  pts:['let/const, functions, arrays, objects — the core four','map and filter replace most loops','Type exercises by hand to build recall'],
  res:[{n:'JavaScript practice workbook',k:'PDF'},{n:'Browser sandbox file',k:'Template'}]},
 {t:'DOM & events',
  body:['The DOM is the live page as a tree your code can query and change. Select elements, listen for events, and update what the user sees — every interactive thing you have ever used on the web reduces to that loop.',
        'Event delegation — one listener on a parent handling clicks for many children — is the pattern this very app uses for every button. Learn it early and your code stays small no matter how many elements appear.'],
  pts:['Select → listen → update: the interaction loop','The DOM is a live tree, not the source file','Delegation: one parent listener, many children'],
  res:[{n:'Interaction snippets file',k:'Template'},{n:'Events & delegation cheat sheet',k:'PDF'}]},
 {t:'Project: landing page',
  body:['Build a complete landing page end to end: semantic structure, a hero that states the offer in one line, a features grid, social proof, and a call to action repeated where attention peaks. Mobile-first, fluid type, one accent colour doing all the pointing.',
        'Resist decoration until the content works: if the headline alone does not sell, no gradient will save it. The brief gives the product, the assets pack gives the images — your job is the structure, rhythm and polish.'],
  pts:['One-line hero, features grid, proof, repeated CTA','Content sells; decoration only supports','Mobile-first, then let it grow'],
  res:[{n:'Landing page brief',k:'PDF'},{n:'Assets pack',k:'Pack'}]},
 {t:'Project: web app',
  body:['Turn static pages into an app: hold state in a JavaScript object, render the interface from that state, and let events update state before re-rendering. This render-from-state loop is the same idea powering every framework you will later learn.',
        'Persist state to localStorage so a refresh does not wipe the user\u2019s work. The starter file gives you the skeleton and a list of bugs to fix in order — each fix teaches one concept with the training wheels off.'],
  pts:['State in an object, UI rendered from state','Events change state; render follows','localStorage survives the refresh'],
  res:[{n:'App starter with exercises',k:'Template'},{n:'Project brief',k:'PDF'}]},
 {t:'Deployment & next steps',
  body:['Shipping is the skill that turns exercises into evidence: put the site on real hosting, point a real URL at it, and run the performance pass — compress images, minify, check load on a slow connection. A deployed portfolio link outweighs a hundred local files.',
        'The roadmap lays out the fork ahead: deeper front-end (frameworks), or full-stack (APIs and databases). Either way, the fundamentals you just built — semantics, layout, state — are the parts that do not change.'],
  pts:['Deployed URL > local files, always','Run the performance pass before sharing','Frameworks change; fundamentals compound'],
  res:[{n:'Deployment checklist',k:'PDF'},{n:'Learning roadmap',k:'PDF'}]}
]},
'social-kit': { lessons: [
 {t:'Strategy in one page',
  body:['Everything downstream gets easier when your strategy fits one page: who the audience is, the promise you make them, the proof you can show, and the three content buckets that deliver it. If it needs two pages, it is not a strategy — it is a wish list.',
        'Fill the template for a real account this week, even a small one. The filled example shows the same template completed for a photography studio — copy its level of specificity, not its content.'],
  pts:['Audience, promise, proof, buckets — one page','Specificity is the whole game','A page that fits is a page that gets used'],
  res:[{n:'One-page strategy template',k:'Template'},{n:'Filled example — studio',k:'PDF'}]},
 {t:'Content pillars & calendar',
  body:['Content pillars are the three to five recurring themes your account owns. They kill the daily "what do I post" panic: pick the pillar, then the format, then the specific idea. Three pillars are plenty for a small brand.',
        'Batching wins: plan one week in ninety minutes, produce two weeks in one session. The calendar template runs on a weekly cadence with pillar tags, so gaps and overload become visible before they hurt.'],
  pts:['Three to five pillars, no more','Pillar → format → idea, in that order','Batch the plan, then batch the production'],
  res:[{n:'Weekly calendar template',k:'Template'},{n:'Pillar worksheet',k:'PDF'}]},
 {t:'Hooks & captions',
  body:['The hook is the first line and it has one job: earn the second line. Proven patterns include the contrarian take, the specific number, the mistake confession and the before-after. Rotate them; a single pattern goes stale fast.',
        'Captions carry structure: hook, story or value, then one clear call to action. One CTA per post — two CTAs are zero CTAs. The hooks bank gives you fifty openers you can adapt without sounding borrowed.'],
  pts:['The hook earns the second line','Rotate four hook patterns to stay fresh','One post, one CTA'],
  res:[{n:'50 openers hook bank',k:'PDF'},{n:'Caption formula sheet',k:'Template'}]},
 {t:'Designing thumb-stoppers',
  body:['Feed visuals compete with a moving thumb, so they need motion, contrast or a human face to arrest the scroll. Text on visuals must obey hierarchy: one message, readable at feed size — test by zooming your design to thumbnail scale.',
        'Templates make consistency cheap: build five master post designs and rotate content through them. The checklist audits any design in thirty seconds before it goes live.'],
  pts:['Motion, contrast or face — give the eye a reason to stop','One message per visual, readable at thumbnail size','Five rotating masters beat endless one-offs'],
  res:[{n:'Post template pack',k:'Template'},{n:'Pre-publish design checklist',k:'PDF'}]},
 {t:'Analytics that matter',
  body:['Track three numbers, ignore the rest: reach (are you getting in front of people), engagement rate (do they care) and conversion (do they act). Vanity metrics feel good and decide nothing.',
        'Run a fifteen-minute weekly review: best post, worst post, one hypothesis about why, one experiment for next week. Compounded over a quarter, that habit outperforms any growth hack you will scroll past.'],
  pts:['Reach, engagement rate, conversion — the core three','Fifteen-minute weekly review, every week','One experiment per week, reviewed honestly'],
  res:[{n:'KPI tracker template',k:'Template'},{n:'Weekly review agenda',k:'PDF'}]},
 {t:'Growth playbook',
  body:['Sustainable growth stacks three plays: collaborations that borrow audiences, repurposing that multiplies each idea across formats, and direct conversations that turn followers into clients. Paid reach amplifies what already works — it rarely rescues what does not.',
        'The 90-day plan sequences all three: month one fixes the foundation, month two adds collaborations, month three scales the best performer. The collab pitch script gets your first five partnerships moving this month.'],
  pts:['Collaborate, repurpose, converse — then amplify','Fix the foundation before paid spend','Ninety days of sequencing beats random hustle'],
  res:[{n:'90-day growth plan',k:'Template'},{n:'Collaboration pitch script',k:'PDF'}]}
]},
'brand-lab': { lessons: [
 {t:'Brand strategy first',
  body:['Identity fails when it decorates a fuzzy strategy. Before any sketch, answer three questions on the canvas: who exactly is this for, what promise do we make, and what proof backs it. Every visual choice later traces back to these answers.',
        'The strategy canvas forces the answers onto one sheet the client signs. That signature is your design contract — when feedback drifts to taste, you point back to strategy, and the conversation becomes professional again.'],
  pts:['Audience, promise, proof — before any sketch','The signed canvas is the design contract','Strategy converts taste arguments into criteria'],
  res:[{n:'Brand strategy canvas',k:'Template'},{n:'Client question script',k:'PDF'}]},
 {t:'Moodboards & direction',
  body:['Moodboards are curation, not collection: gather wide, then cut ruthlessly into three distinct visual territories, each with a name and a one-line rationale. Territories give the client a decision to make — alignment arrives before design starts.',
        'Present territories side by side and let the client choose one to push. The curation checklist keeps each board honest: cohesive inside, distinct from the others, traceable to the strategy.'],
  pts:['Three named territories, each with a rationale','Cohesive inside, distinct between boards','Client chooses before you design'],
  res:[{n:'Moodboard template',k:'Figma'},{n:'Curation checklist',k:'PDF'}]},
 {t:'Logo construction',
  body:['Construction is where craft shows: build marks on a grid, but correct for optics — circles overshoot lines, horizontal strokes thin out, curves need subtle fattening to feel balanced. The eye is the judge; the grid is only the scaffold.',
        'Design the logo system, not just the logo: full lockup, reduced mark, monochrome and one-colour versions, minimum sizes documented. A mark that only works at hero scale is a liability, not an identity.'],
  pts:['Grids scaffold; optics decide','Correct overshoot and stroke weight for the eye','A logo is a system: lockup, mark, mono, minimums'],
  res:[{n:'Logo grid construction file',k:'Figma'},{n:'Optical corrections guide',k:'PDF'}]},
 {t:'Type & colour systems',
  body:['Brand type needs roles, not just faces: a voice for headlines, a worker for body, rules for numerals and emphasis. Colour needs semantics: primary, support, neutrals, and a functional set for success, warning and error when the brand meets product.',
        'The palette matrix maps every colour to allowed backgrounds and pairings, with contrast ratios pre-computed. Hand a developer the matrix and the type starter and they can build without asking you a single question.'],
  pts:['Type roles and colour semantics, not just choices','Pre-compute contrast into the palette matrix','Systems answer questions before they are asked'],
  res:[{n:'Type system starter',k:'Template'},{n:'Palette & contrast matrix',k:'PDF'}]},
 {t:'Applications mockups',
  body:['Applications are the proof the system survives contact with reality: stationery, signage, social, packaging or merch — pick the three the client\u2019s customers actually touch. Realism in lighting, never noise in composition.',
        'The mockup checklist keeps presentations honest: consistent angle and light across shots, brand marks at true scale, and one lifestyle shot per surface. Two credible applications beat ten noisy ones.'],
  pts:['Mock the surfaces customers actually touch','Consistent light and angle across the set','Two credible beats ten noisy'],
  res:[{n:'Curated mockup pack',k:'Pack'},{n:'Mockup presentation checklist',k:'PDF'}]},
 {t:'Guideline documents',
  body:['Guidelines are instructions for people who were not in the room: structure them as identity fundamentals, then usage rules, then applications. Every rule earns its place by preventing a specific, plausible mistake — write the mistake down beside the rule.',
        'Do and don\u2019t pairs communicate faster than paragraphs of prose. The template ships a full structure with a sample chapter written out; adapt its tone — firm, brief, friendly — for your own documents.'],
  pts:['Fundamentals → usage rules → applications','Every rule names the mistake it prevents','Do/don\u2019t pairs beat paragraphs'],
  res:[{n:'Guidelines document template',k:'Template'},{n:'Sample chapter',k:'PDF'}]},
 {t:'Client presentation',
  body:['Present the identity as a story: here is the strategy you signed, here is the territory you chose, and here is how every element delivers both. Feedback framed against strategy stays workable; feedback framed against taste does not.',
        'Handle the wobble calmly: restate the goal, show the alternative you already tested, recommend one path. Then hand off properly — files named to convention, sources included, guidelines delivered — because the handoff is the last impression of the work.'],
  pts:['Present strategy → territory → execution, in order','Answer taste with the signed canvas','A clean handoff is part of the identity work'],
  res:[{n:'Presentation deck template',k:'Template'},{n:'Handoff checklist',k:'PDF'}]}
]}
};

/* ================= ENCRYPT ================= */
const enc = new TextEncoder();
function b64(buf){ return Buffer.from(buf).toString('base64'); }

async function sealAll(){
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(PASSPHRASE), 'PBKDF2', false, ['deriveKey']);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.deriveKey(
    { name:'PBKDF2', salt, iterations:ITER, hash:'SHA-256' },
    baseKey, { name:'AES-GCM', length:256 }, false, ['encrypt']
  );
  const d = {};
  for (const [id, mat] of Object.entries(MATERIALS)) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const pt = enc.encode(JSON.stringify(mat));
    const ct = await crypto.subtle.encrypt(
      { name:'AES-GCM', iv, additionalData: enc.encode('iconiq.material.' + id) },
      key, pt
    );
    d[id] = { i: b64(iv), c: b64(ct) };
    console.log(`sealed ${id}: ${pt.length}B plaintext -> ${ct.length}B ciphertext`);
  }
  // each segment is character-reversed (array order preserved) so the runtime
  // must reassemble: k.map(rev).join('') — light obfuscation, NOT real secrecy
  const k = PASS_SEGS.map(s => s.split('').reverse().join(''));
  return { v:1, it:ITER, salt: b64(salt), k, d };
}

/* ================= SELF-TEST: decrypt back with the runtime algorithm ================= */
async function selfTest(vault){
  const _rev = s => s.split('').reverse().join('');
  const pass = vault.k.map(_rev).join('');
  if (pass !== PASSPHRASE) throw new Error('passphrase reassembly FAILED');
  const _b64 = b64s => new Uint8Array(Buffer.from(b64s, 'base64'));
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name:'PBKDF2', salt:_b64(vault.salt), iterations:vault.it, hash:'SHA-256' },
    baseKey, { name:'AES-GCM', length:256 }, false, ['decrypt']
  );
  const EXPECT = { 'gd-master':8, 'media-pro':8, 'uiux-boot':8, 'web-found':9, 'social-kit':6, 'brand-lab':7 };
  for (const [id, blob] of Object.entries(vault.d)) {
    const raw = await crypto.subtle.decrypt(
      { name:'AES-GCM', iv:_b64(blob.i), additionalData: enc.encode('iconiq.material.' + id) },
      key, _b64(blob.c)
    );
    const mat = JSON.parse(new TextDecoder().decode(raw));
    if (mat.lessons.length !== EXPECT[id]) throw new Error(`${id}: expected ${EXPECT[id]} lessons, got ${mat.lessons.length}`);
    mat.lessons.forEach((l, idx) => {
      if (!l.t || !Array.isArray(l.body) || l.body.length < 2 || !Array.isArray(l.pts) || !Array.isArray(l.res))
        throw new Error(`${id}[${idx}] malformed lesson`);
    });
    console.log(`verified ${id}: ${mat.lessons.length} lessons OK`);
  }
}

const vault = await sealAll();
await selfTest(vault);
const snippet = '<script>window.__IQ_VAULT__=' + JSON.stringify(vault) + ';</script>';
writeFileSync('/home/z/my-project/scripts/vault_snippet.html', snippet, 'utf8');
console.log('\nPASS — vault_snippet.html written (' + snippet.length + ' chars)');
