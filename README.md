<div align="center">

# ⚡ TurfX

**Book sports turfs, join tournaments and run your game, all in one place.**

A responsive turf booking platform for athletes, venue partners and admins, built with React 19 and Tailwind CSS.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/) [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/) [![Framer Motion](https://img.shields.io/badge/Framer_Motion-12-0055FF?style=for-the-badge&logo=framer&logoColor=white)](https://www.framer.com/motion/) [![Leaflet](https://img.shields.io/badge/Maps-Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/) [![Razorpay](https://img.shields.io/badge/Payments-Razorpay-0C2451?style=for-the-badge&logo=razorpay&logoColor=white)](https://razorpay.com/) [![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

[Features](#-features) • [Screenshots](#-screenshots) • [Getting started](#-getting-started) • [Project structure](#-project-structure) • [Backend repo](https://github.com/SafdarAliRajpura/Mern-Backend)

<br/>

<img src="docs/demo.gif" alt="TurfX demo: browse venues, book a weekend slot, plan tactics in the Playbook, then run a coin toss and auto-balance teams in the Draft Room" width="100%"/>

<sub>Venue discovery → slot booking with weekend pricing → Tactical Playbook → Draft Room coin toss and 1-click team balance</sub>

</div>

---

## 📖 Overview

TurfX connects athletes with sports venues. Players find a turf, pick a court and time, pay securely with Razorpay and get a QR entry pass. Venue partners list turfs, run their day from a schedule and a gate scanner, host knockout tournaments and track revenue, and admins keep the platform healthy. Beyond booking, the **Arena Pro** suite adds a tactics board, a match score ledger and a live captains' draft room for game day. The whole site works in **light and dark mode** and on phones.

> This is the web client. The REST API lives in **[Mern-Backend](https://github.com/SafdarAliRajpura/Mern-Backend)**.

## ✨ Features

### 🏃 For athletes
- **Interactive 3D home**: a particle hero that morphs between a football, a cricket bat, a badminton racket and a trophy. Drag to spin, click to burst, and jump straight to venues for that sport
- **Discover venues** in a grid, a split list-and-map view or a full map. Price pins cluster as you zoom out, and you can sort by price, rating or distance and get directions to any turf
- **Book in seconds**: browse the venue's photo gallery, pick a court, date and slot, see weekend and peak-hour pricing in a sticky summary, and pay with Razorpay
- **Live availability**: taken and past slots are blocked, and your slot is held for 15 minutes while you pay
- **My Bookings as match tickets**: upcoming and past games with venue photos, kick-off, court and price. Flip a confirmed ticket to show its QR entry pass, or download it as a PDF
- **Cancel with a clear refund**: see exactly what you'll get back before you confirm (a full refund up to 24 hours before the slot, half after that), and the refund goes back through Razorpay
- **Forgot your password?** Get a reset link by email and choose a new one
- **Player card profile**: a collectible card styled by your skill tier, with an overall rating earned from XP, a holographic tilt and career stats on the back, plus a Rookie-to-Legend career path and a badge cabinet
- **Tournaments**: a featured event with a live countdown to the registration deadline, slots-filled meters and a knockout bracket preview showing registered squads, open slots and byes
- **Live brackets**: once the draw is made, the bracket animates in with scores, winners moving on and the champion. Your team is marked "You", your next match is highlighted, and a card tells you who you play next (or how far you got). Cards show when an event is Live and who won it, and notifications open the bracket directly
- **Light and dark mode**: switch from the header with a floodlight animation; your choice is remembered
- **Squad builder**: register in three steps (team, roster, review) with starters and subs, captain auto-fill and checks at every step, then pay the entry fee with Razorpay
- **Community**: a Hall of Fame podium of player cards in each player's tier colours, discussions with topic filters and shareable links, and local meetups

### 🎯 Arena Pro
- **Tactical Playbook**: drag-and-drop formations for football and box cricket, with movement arrows, undo/redo and lineup cards
- **Score Ledger**: record match scores for football, cricket and racket sports, track career stats and share match posters
- **Draft Room**: a 3D coin toss, snake or alternate captain drafts with a turn clock, and one-click auto-balanced teams

### 🏢 For venue partners
- **Today-first dashboard**: today's bookings and earnings, who's arriving next and any no-shows
- **Analytics** over 30 days, 90 days, 12 months or all time: revenue and payout, occupancy, a busy-hours heatmap and per-venue and per-court figures, compared with the period before. Export to **CSV** or print a clean **PDF** report
- Add turfs with multiple courts, operating slots, galleries, and weekend or peak pricing. Photos are shrunk in the browser before upload
- **Day schedule**: a court-by-time grid for each venue, where you add walk-ins, block slots and mark players as arrived
- **Bookings**: search and filter every booking; cancelling one asks for a reason and refunds the player in full
- **Gate scanner** built for phones: scan the QR pass with the camera or type the pass code, and see today's arrivals
- **Tournaments**: host events, view rosters, cancel with refunds, and run a **knockout bracket**: make the draw (random or seeded by hand, with a live preview), tap a match to enter its score, pick who went through on a tie, and crown the champion
- The partner panel works on phones, with a slide-out menu and search

### 🛡️ For admins
- Approve new venue listings and partner applications
- Monitor every booking, user and tournament across the platform
- Suspend venues, ban users and answer contact inquiries

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.jpg" alt="Home page with a 3D particle football"/><p align="center"><b>Home</b>: interactive 3D particle hero</p></td>
    <td width="50%"><img src="docs/screenshots/venues.jpg" alt="Venues list beside a map with price pins"/><p align="center"><b>Venues</b>: split list and map with price pins</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/booking.jpg" alt="Booking page with photo gallery and booking summary"/><p align="center"><b>Booking</b>: gallery, slot picker and live summary</p></td>
    <td width="50%"><img src="docs/screenshots/player-card.jpg" alt="Profile with a holographic player card and career path"/><p align="center"><b>Profile</b>: player card and career path</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/match-tickets.jpg" alt="My Bookings with a ticket flipped to its QR entry pass"/><p align="center"><b>My Bookings</b>: flip tickets with QR entry passes</p></td>
    <td width="50%"><img src="docs/screenshots/tournaments.jpg" alt="Tournaments page with a featured event, registration countdown and slots meter"/><p align="center"><b>Tournaments</b>: featured event and live countdown</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/bracket.jpg" alt="Knockout bracket preview from the round of 16 to the champion"/><p align="center"><b>Bracket preview</b>: the road to the final</p></td>
    <td width="50%"><img src="docs/screenshots/squad-builder.jpg" alt="Squad builder roster step with starters and a sub"/><p align="center"><b>Squad builder</b>: team, roster and review</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/community.jpg" alt="Community Hall of Fame podium with tier-coloured player cards"/><p align="center"><b>Community</b>: Hall of Fame podium</p></td>
    <td width="50%"><img src="docs/screenshots/draft-room.png" alt="Draft room"/><p align="center"><b>Draft Room</b>: coin toss and captains' draft</p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/tactic-board.png" alt="Tactical playbook"/><p align="center"><b>Tactical Playbook</b>: plan formations</p></td>
    <td width="50%"><img src="docs/screenshots/login.png" alt="Login"/><p align="center"><b>Sign in</b>: athletes, partners and admins</p></td>
  </tr>
</table>

## 🧰 Tech stack

| Category | Technologies |
|---|---|
| UI | React 19, React Router 7, Tailwind CSS 3, Lucide icons |
| Motion | Framer Motion, CSS 3D transforms |
| 3D | three.js, React Three Fiber, a custom GLSL particle shader |
| Data | Axios with a shared API client, React Context |
| Maps | Leaflet / React Leaflet (OpenStreetMap) with custom price-pin clustering |
| Charts | Recharts |
| Payments | Razorpay Checkout |
| Tickets and QR | qrcode.react, react-zxing (scanner), jsPDF, html2canvas |
| Theming | Tailwind colours mapped to CSS variables, switched by `data-theme` on `<html>` |
| Tooling | Create React App, PostCSS, Autoprefixer |

### Design patterns

The Arena Pro features use classic design patterns to keep the game logic modular:

| Pattern | Where |
|---|---|
| **Strategy + Factory** | Sport-specific scoring (`features/scorecard/patterns`), draft modes and formation presets |
| **State** | Draft room flow: setup → coin toss → drafting → complete (`features/draft/patterns`) |
| **Memento** | Undo/redo on the tactics board (`features/tactics/patterns`) |

### Light and dark mode

The site was designed dark-first, so its classes say `bg-slate-950`, `text-white` and so on. Instead of writing a light version of every class, `tailwind.config.js` points those colours at CSS variables that change with the theme: the slate greys flip, white and black swap, and bright accents get a little darker so they stay readable on white. `pure-white` and `pure-black` never change, and anything inside a `keep-dark` element (text over photos, 3D scenes, QR codes) always uses the dark colours. The site starts in dark mode; `context/ThemeContext.jsx` switches the theme and remembers the choice.

### Performance

The heavy visuals only load where they are used, so the main bundle stays at about 140 kB gzipped:

- **3D hero**: three.js is downloaded only on desktop, once the page is idle. Phones, tablets, browsers without WebGL and people who prefer reduced motion get a lightweight fallback instead.
- **Maps**: Leaflet loads only when you open the Split or Map view, so the default venue grid never downloads it.
- **Motion effects**: card tilt and count-up numbers use plain CSS and `requestAnimationFrame`, and respect reduced-motion settings.

## 🚀 Getting started

### Prerequisites

- **Node.js 18+** and npm
- The **[TurfX API](https://github.com/SafdarAliRajpura/Mern-Backend)** running locally or deployed

### Installation

```bash
git clone https://github.com/SafdarAliRajpura/Responsive-Turf-Booking-Site.git
cd Responsive-Turf-Booking-Site
npm install
npm start            # http://localhost:3000
```

### Environment variables

Create a `.env` file in the project root:

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
```

| Variable | Description |
|---|---|
| `REACT_APP_API_URL` | Base URL of the TurfX API, including `/api` (defaults to `http://localhost:5000/api`) |
| `REACT_APP_RAZORPAY_KEY_ID` | Razorpay **key ID** (public). Never put the key secret in the frontend |

### Scripts

| Command | Description |
|---|---|
| `npm start` | Start the development server with hot reload |
| `npm run build` | Create an optimised production build in `build/` |
| `npm test` | Run tests in watch mode |

## 📁 Project structure

```
src/
├── assets/              # Images and static media
├── components/
│   ├── common/          # Header, footer, shared layout
│   ├── fx/              # Tilt cards, count-up numbers, on-demand 3D loader
│   └── ui/              # Toasts and reusable UI pieces
├── context/             # Notifications and the light/dark theme
├── features/
│   ├── admin/           # Admin dashboard, venues, users, bookings, inquiries
│   ├── partner/         # Partner dashboard, turfs, schedule, bookings, gate scanner, analytics, bracket manager
│   ├── auth/            # Login and registration
│   ├── home/            # 3D particle hero (three.js / React Three Fiber)
│   ├── venues/          # Venue map with price pins and clustering
│   ├── booking/         # Booking page: gallery, court, date and slot pickers, summary, ticket
│   ├── bookings/        # Flip match tickets for My Bookings
│   ├── profile/         # Player card and skill tiers
│   ├── tournaments/     # Countdown, slots meter, bracket preview and the live bracket
│   ├── community/       # Leaderboard podium and discussion cards
│   ├── draft/           # Draft Room (State and Strategy patterns)
│   ├── scorecard/       # Score Ledger (Strategy and Factory patterns)
│   └── tactics/         # Tactical Playbook (Strategy and Memento patterns)
├── pages/               # Home, venues, booking, tournaments, community, profile
├── utils/               # API client, booking price helpers, photo compression
└── config.js            # API base URL configuration
```

## ☁️ Deployment

The app is set up for **Vercel** (`vercel.json`):

1. Import the repository into Vercel (framework preset: Create React App).
2. Add `REACT_APP_API_URL` (your deployed API, ending in `/api`) and `REACT_APP_RAZORPAY_KEY_ID` under **Project settings → Environment variables**.
3. Deploy. Every push to `main` triggers a new production build.

## 🔗 Related

- **[Mern-Backend](https://github.com/SafdarAliRajpura/Mern-Backend)**: the Express and MongoDB API behind TurfX

---

<div align="center">

Built by **[Safdar Ali Rajpura](https://github.com/SafdarAliRajpura)**

</div>
