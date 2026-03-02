# Full Simplified Data Examination

**File:** `full-simplified-data.json`  
**Size:** 93.54 KB  
**Lines:** 3,888  
**Format:** Normalized Figma structure with deduplicated styles

---

## Structure Overview

```json
{
  "name": "Fashion E-commerce Website (Community)",
  "nodes": [/* pages */],
  "globalVars": {
    "styles": {/* deduplicated styles */}
  }
}
```

---

## Pages (4 CANVAS nodes)

### 1. `→ Template` (0:1)
**13 frames inside:**

| Frame | ID | Type | Key Sections |
|-------|-----|------|-------------|
| **Landing** | `4:181` | FRAME | Header + 9 Sections + Footer |
| **Navigation** | `6:368` | FRAME | 2 Sections + Overlay + Dropdown |
| **Search** | `6:552` | FRAME | Header + 2 Sections |
| **About** | `6:726` | FRAME | Header + 6 Sections + Footer |
| **Frame 25 (Stores)** | `253:1721` | FRAME | Stores page |
| **Blog** | `10:1163` | FRAME | Header + 4 Sections + Footer |
| **Blog Post** | `10:1405` | FRAME | Header + 8 Sections + Footer |
| **Listing** | `10:2275` | FRAME | Header + Section + Footer |
| **Product Detail** | `10:3394` | FRAME | Header + 4 Sections + Footer |
| **Cart** | `11:2105` | FRAME | Header + Section + Overlay + Cart panel |

**Design system frames:**
| Frame | ID | Purpose |
|-------|-----|---------|
| Typography | `11:2482` | Type scale |
| Color Palette | `11:2583` | Color tokens |
| Icons | `11:2879` | Icon library |

---

### 2. `❖ Component` (11:2457)
Contains the design system frames (Typography, Colors, Icons)

### 3. `★ License` (11:2644)
License page

### 4. `⚑ Cover` (11:2108)
Cover page

---

## Example: Landing Page Structure

```json
{
  "id": "4:181",
  "name": "Landing",
  "type": "FRAME",
  "layout": "layout_S2106Z",  // ← References globalVars.styles
  "fills": "white",           // ← References globalVars.styles
  "children": [
    {
      "id": "4:109",
      "name": "Header",
      "type": "INSTANCE",
      "componentId": "4:69",  // ← Component reference
      "layout": "layout_SCBF6M",
      "fills": "white"
    },
    {
      "id": "4:108",
      "name": "Section 01",
      "type": "FRAME",
      "layout": "layout_EGX88N",
      "fills": "fill_V0NOOW"
    },
    // ... 8 more sections ...
    {
      "id": "4:596",
      "name": "Footer",
      "type": "INSTANCE",
      "componentId": "4:595"
    }
  ]
}
```

---

## Example: Product Detail Page

```json
{
  "id": "10:3394",
  "name": "Product Detail",
  "type": "FRAME",
  "children": [
    {
      "id": "10:3273",
      "name": "Header",
      "type": "INSTANCE",
      "componentId": "4:69"  // ← Reuses Header component
    },
    {
      "id": "10:2939",
      "name": "Section 01",  // Product images & details
      "type": "FRAME"
    },
    {
      "id": "10:3083",
      "name": "Section 02",  // Tabs (Description, Details, etc.)
      "type": "FRAME"
    },
    {
      "id": "10:3249",
      "name": "Section 03",  // Reviews
      "type": "FRAME"
    },
    {
      "id": "10:3272",
      "name": "Section 04",  // Related products
      "type": "FRAME"
    },
    {
      "id": "10:3343",
      "name": "Footer",
      "type": "INSTANCE",
      "componentId": "4:595"  // ← Reuses Footer component
    }
  ]
}
```

---

## Example: Cart Page

```json
{
  "id": "11:2105",
  "name": "Cart",
  "type": "FRAME",
  "children": [
    {
      "id": "11:1921",
      "name": "Header",
      "type": "INSTANCE",
      "componentId": "4:69"
    },
    {
      "id": "12:2029",
      "name": "Section 01",  // Main page content
      "type": "FRAME"
    },
    {
      "id": "11:1920",
      "name": "overlay",  // Dark overlay
      "type": "RECTANGLE",
      "fills": "overlay"
    },
    {
      "id": "11:1919",
      "name": "cart",  // Side panel with cart items
      "type": "FRAME",
      "fills": "white"
    }
  ]
}
```

---

## Key Pattern: Component Reuse

**Header Component (`4:69`) used in:**
- Landing → `4:109`
- Search → `6:480`
- About → `6:554`
- Blog → `10:1039`
- Blog Post → `10:1300`
- Listing → `10:2151`
- Product Detail → `10:3273`
- Cart → `11:1921`

**Footer Component (`4:595`) used in:**
- Landing → `4:596`
- About → `6:675`
- Blog → `10:1109`
- Blog Post → `10:1354`
- Listing → `10:2224`
- Product Detail → `10:3343`

**Pattern:** Every main page reuses Header + Footer components!

---

## globalVars.styles Structure

Instead of repeating the same layout/color definitions everywhere, the simplified data uses **style IDs** that reference `globalVars.styles`:

```json
{
  "globalVars": {
    "styles": {
      "layout_S2106Z": {
        "layoutMode": "VERTICAL",
        "primaryAxisSizingMode": "AUTO",
        "counterAxisSizingMode": "FIXED",
        // ... full layout properties
      },
      "white": {
        "type": "SOLID",
        "color": { "r": 1, "g": 1, "b": 1 }
      },
      "fill_V0NOOW": {
        "type": "IMAGE",
        "imageRef": "..."
      }
      // ... hundreds more deduplicated styles
    }
  }
}
```

**Benefits:**
- Reduces file size from ~300KB to ~94KB
- Makes patterns visible (same layout used 5x = component candidate)
- LLM can easily identify reusable design tokens

---

## What This Tells the LLM

### Database Schema Inference

**From Landing page:**
- Hero section → Marketing content table
- Product grid → Products table
- Newsletter → Subscribers table

**From Product Detail:**
- Product info → Products table (name, price, description, images)
- Variants → ProductVariants table (size, color)
- Reviews → Reviews table (user, rating, text, date)

**From Cart:**
- Cart items → CartItems table (product, quantity, variant)
- Subtotal/Total → Order calculations

**From Blog:**
- Blog listing → Posts table (title, excerpt, image, date)
- Blog post → Posts table (full content, author)

### Component Registry

**Atomic components (from Icons page):**
- Icons: Search, User, Cart, Plus, Minus, Check, Stars, Arrows, etc.

**Molecular components:**
- Header (`4:69`)
- Footer (`4:595`)
- Logo (`3:100`)
- Tag/product (`10:1537`)
- Tag/price (`10:1547`)
- Quantity selector (`11:1817`)

**Organisms:**
- Product card (repeated pattern in Listing)
- Blog card (repeated pattern in Blog)
- Cart item (repeated in Cart panel)

### Route Mapping

| Route | Frame | Purpose |
|-------|-------|---------|
| `/` | Landing | Homepage |
| `/products` | Listing | Product catalog |
| `/products/:id` | Product Detail | Individual product |
| `/cart` | Cart | Shopping cart |
| `/blog` | Blog | Blog index |
| `/blog/:slug` | Blog Post | Individual post |
| `/about` | About | About page |
| `/search` | Search | Search results |
| `/stores` | Frame 25 | Store locator |

---

## File Organization

```
full-simplified-data.json (93.5 KB)
├─ name: "Fashion E-commerce Website"
├─ nodes: [4 pages]
│  ├─ → Template (13 frames) ← MAIN PAGES
│  │  ├─ Landing
│  │  ├─ Product Detail
│  │  ├─ Cart
│  │  ├─ Listing
│  │  ├─ Blog
│  │  ├─ Blog Post
│  │  ├─ About
│  │  ├─ Search
│  │  ├─ Navigation
│  │  ├─ Frame 25 (Stores)
│  │  ├─ Typography (design system)
│  │  ├─ Color Palette (design system)
│  │  └─ Icons (design system)
│  ├─ ❖ Component (design system)
│  ├─ ★ License
│  └─ ⚑ Cover
└─ globalVars
   └─ styles: { ... } ← Deduplicated style definitions
```

---

## Next: What Phase 1 Will Do

1. **Load this file** (93.5 KB fits easily in LLM context)
2. **Sample 10 frames** intelligently:
   - Priority 1: Landing, Product Detail, Cart (core e-commerce)
   - Priority 2: Listing, Blog, About (content pages)
   - Priority 3: Search, Navigation, Stores (utility pages)
   - Skip: Typography, Color Palette (already in styles.json)
3. **Fetch deep node data** for those 10 frames (10 API calls)
4. **Generate master plan** including:
   - Database schema (Products, Cart, Users, Orders, Blog)
   - Component hierarchy (Atoms → Molecules → Organisms)
   - Routes (`/`, `/products`, `/products/:id`, `/cart`, etc.)
   - Build order (Primitives first, then components, then pages)

---

## Summary

✅ **Breadth-first structure captured** (all 13 pages + metadata)  
✅ **Shallow depth** (3 levels: Page → Section → Element)  
✅ **Style deduplication** (94 KB instead of 300+ KB)  
✅ **Component references preserved** (Header/Footer reuse detected)  
✅ **Ready for intelligent sampling** (can pick 10 most representative)  

**Phase 0 Complete!** 🎉
