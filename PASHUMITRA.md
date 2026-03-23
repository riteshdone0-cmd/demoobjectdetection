# PashuMitra – Smart Poultry Farming Platform

A modern, fully responsive long-scrolling website for **Indian poultry farmers**, built with React (Vite), React Router, Tailwind CSS, Framer Motion, Swiper.js, and Recharts.

## Theme & Colors

- **Brown** `#6B4226` – Primary brand
- **White** `#FFFFFF` – Backgrounds
- **Red** `#C62828` – CTAs, alerts
- **Light Yellow** `#FFF3CD` – Highlights
- **Earthy greens** – Success, nature, AgriTech

## Run the Project

```bash
npm install
npm run dev
```

Then open **http://localhost:5173**. You’ll see the **loading screen** (3 seconds), then the **homepage**.

## Build for Production

```bash
npm run build
npm run preview
```

## Website Structure

| # | Section / Page | Description |
|---|----------------|-------------|
| 1 | **Loading screen** | Full-screen “PashuMitra” + “Smart Poultry Farming Platform” + animated hen loader → auto-redirect to `/home` after 3s |
| 2 | **Home** | Hero slider (Swiper, 4 slides, 4s auto), Modules grid, About, Farmer Benefits |
| 3 | **Modules** | 8 cards: Farm Listing, Dealers, Community, Disease Alerts, Training, E-Commerce, Dashboard, Chatbot – each links to its route |
| 4 | **About** | Vision, Indian farmers, digital transformation + image-style block |
| 5 | **Farmer Benefits** | Icons + feature boxes (market access, alerts, training, analytics, community) |
| 6 | **Dashboard** | Protected-route concept; cards (Total Birds, Sales, Disease Reports, Growth) + Revenue (Area), Disease (Pie), Sales (Bar) with Recharts |
| 7 | **Chatbot** | Simple chat UI, user/bot bubbles, placeholder AI replies |
| 8 | **Footer** | Contact, social links, “Made for Indian Farmers 🇮🇳”, copyright |

## Routes

- `/` – Loading screen (then redirect to `/home`)
- `/home` – Homepage
- `/farm-listing` – Poultry Farm Listing
- `/dealers` – Dealer / Buyer Listing
- `/community` – Community Forum
- `/disease-alerts` – Disease Alerts & Outbreak
- `/training` – Training Institutes
- `/ecommerce` – Poultry E-Commerce
- `/dashboard` – Farmer Dashboard (charts)
- `/chatbot` – AI Chatbot

## Folder Structure

```
src/
├── components/
│   ├── Navbar.tsx
│   ├── Footer.tsx
│   ├── Loader.tsx
│   ├── HeroSlider.tsx
│   └── ModuleCard.tsx
├── pages/
│   ├── Home.tsx
│   ├── FarmListing.tsx
│   ├── DealerListing.tsx
│   ├── Community.tsx
│   ├── DiseaseAlerts.tsx
│   ├── Training.tsx
│   ├── Ecommerce.tsx
│   ├── Dashboard.tsx
│   └── Chatbot.tsx
├── App.tsx
├── main.tsx
└── index.css
```

## Animations

- **Loader**: Logo + subtitle fade-in, hen bounce, dots pulse.
- **Hero**: Fade effect, text slide-in, CTA button.
- **Modules**: Fade-in on scroll, card hover lift, “Open Module” hover.
- **Sections**: Framer Motion `whileInView` for About and Benefits.
- **Buttons**: `.btn-glow` hover in `index.css`.

## Dependencies

- **react-router-dom** – Routing
- **tailwindcss** – Styling (with `tailwind.config.js` and `postcss.config.js`)
- **framer-motion** – Animations
- **swiper** – Hero slider
- **recharts** – Dashboard charts

All set for a farmer-friendly, production-style AgriTech UI.
