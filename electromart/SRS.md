# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
# Project: ElectroMart – New & Used Electronics Marketplace

**Document Version:** 1.0  
**Project Type:** Frontend E-commerce Website  
**Framework:** Next.js  
**Language:** TypeScript  
**Styling:** Tailwind CSS  
**Status:** Development Planning

---

# 1. PROJECT OVERVIEW

## 1.1 Project Introduction

ElectroMart is a modern, premium and responsive electronics e-commerce website where users can explore new and pre-owned electronic products.

The platform will showcase products such as:

- Smartphones
- Earphones
- Headphones
- Smart Watches
- Data Cables
- Chargers
- Laptops
- Tablets
- Bluetooth Speakers
- Power Banks
- Gaming Accessories
- Computer Accessories

The website will provide a smooth shopping experience with product browsing, searching, filtering, product details, cart, wishlist and demo checkout functionality.

## 1.2 Main Objective

The main objective is to create a professional electronics marketplace with a natural, earthy and premium visual identity.

The website should:
- Look modern and professional.
- Be easy to navigate.
- Support new and used electronics.
- Display product information clearly.
- Have responsive layouts for all devices.
- Provide functional frontend interactions.
- Use reusable and maintainable components.

## 1.3 Project Scope

This project is strictly FRONTEND ONLY.

All product, customer, order and dashboard information will use static sample data.

No backend or database integration is required.

---

# 2. TECHNOLOGY STACK

| Technology | Purpose |
|---|---|
| Next.js App Router | Frontend framework |
| TypeScript | Programming language |
| Tailwind CSS | Styling |
| Lucide React | Icons |
| React Hooks | Frontend interactions |
| LocalStorage | Demo cart and wishlist persistence |
| Static TypeScript Data | Sample products and orders |

## 2.1 Technical Rules

- Use TypeScript only.
- All React components must use `.tsx`.
- Utility and data files must use `.ts`.
- Use Next.js App Router.
- Use Tailwind CSS for styling.
- Use reusable components.
- Use React Server Components by default.
- Add `"use client"` only when client-side interaction is required.
- Maintain strict TypeScript typing.
- Avoid unnecessary dependencies.

---

# 3. BRAND IDENTITY & COLOR SYSTEM

## 3.1 Brand Name

**ElectroMart**

Tagline:

"Smart Technology. Better Choices."

## 3.2 Design Philosophy

The website must follow a natural, earthy, warm and premium design language.

The design should feel:
- Natural
- Minimal
- Premium
- Elegant
- Trustworthy
- Clean
- Modern

Avoid overly bright, artificial or neon-looking designs.

## 3.3 Final Color Palette

Use ONLY the following primary brand colors and their subtle shades.

| Color Name | HEX Code | Usage |
|---|---|---|
| Warm Ivory | #F5F1E8 | Main background |
| Natural Beige | #E7DDCC | Secondary sections |
| Olive Green | #6B705C | Primary buttons and brand accents |
| Sage Green | #A3A380 | Secondary accents and badges |
| Terracotta | #A26745 | Offers and warm highlights |
| Coffee Brown | #3D342C | Headings, navbar and footer |
| Pure White | #FFFFFF | Product cards and forms |

## 3.4 Color Usage Rules

- Main background: Warm Ivory.
- Navbar and footer: Coffee Brown.
- Main buttons: Olive Green.
- Secondary sections: Natural Beige.
- Product cards: Pure White.
- Success and availability badges: Sage Green.
- Discount and promotional highlights: Terracotta.
- Main text: Coffee Brown.
- Secondary text: A readable muted brown-grey shade.

## 3.5 Strictly Prohibited Colors

DO NOT USE:

- Violet
- Purple
- Blue
- Sky Blue
- Navy Blue
- Neon colors
- Electric Blue
- Artificial gradient backgrounds using blue or violet

Do not introduce a new dominant color without approval.

## 3.6 Typography

Use clean and modern typography.

Recommended fonts:
- Inter
- Manrope
- DM Sans

Use clear font sizes, consistent font weights and proper line spacing.

---

# 4. WEBSITE LAYOUT

The website should have the following main layout:

1. Announcement Bar
2. Main Navbar
3. Page Content
4. Footer
5. Toast Notifications
6. Mobile Navigation

## 4.1 Announcement Bar

Display promotional messages such as:

"Discover Quality Electronics at Better Prices"

Include an optional close button.

## 4.2 Navbar

Navbar should include:

- ElectroMart logo
- Home
- All Products
- New Products
- Used Products
- Categories
- About Us
- Contact
- Search icon
- Wishlist icon
- Cart icon
- Account icon

Requirements:
- Responsive navigation.
- Mobile hamburger menu.
- Active navigation indicators.
- Sticky navbar when appropriate.
- Cart and wishlist item counts.

## 4.3 Footer

Footer should include:

- Brand logo and description.
- Quick links.
- Product categories.
- Customer support links.
- Contact information using sample content.
- Social media icons.
- Newsletter subscription UI.
- Copyright information.

---

# 5. WEBSITE PAGES & FUNCTIONAL REQUIREMENTS

## 5.1 Homepage

Route: `/`

Homepage must include:

1. Hero Section
2. Popular Categories
3. Featured Products
4. New Arrivals
5. Used Electronics
6. Best Deals
7. Trending Products
8. Why Choose ElectroMart
9. Customer Testimonials
10. Newsletter Section
11. Footer

### Hero Section

Display:
- Attractive heading.
- Short description.
- Shop Now button.
- Explore Used Products button.
- Professional electronics-related imagery.

### Categories Section

Display category cards with images and icons.

### Featured Products

Display product cards with:
- Product image
- Product name
- Brand
- Price
- Original price
- Discount
- Rating
- NEW or USED badge
- Wishlist button
- Add to Cart button
- View Details button

---

## 5.2 All Products Page

Route: `/products`

Features:
- Display all sample products.
- Product grid.
- Search products.
- Category filter.
- Brand filter.
- Price range filter.
- New and Used filter.
- Condition filter.
- Rating filter.
- Sorting options.
- Pagination or Load More.

Sorting options:
- Price: Low to High
- Price: High to Low
- Newest First
- Highest Rated
- Most Popular

---

## 5.3 Product Details Page

Route: `/products/[slug]`

Display:
- Product image gallery.
- Product name.
- Brand.
- Price.
- Original price.
- Discount.
- Rating and reviews.
- Product description.
- Specifications.
- Availability status.
- Quantity selector.
- Add to Cart.
- Buy Now.
- Add to Wishlist.
- Related Products.

For used products, also display:
- Product condition.
- Purchase year.
- Battery health, where applicable.
- Physical condition.
- Available accessories.
- Warranty information.
- Known defects.
- Inspection status.

---

## 5.4 Categories Page

Route: `/categories`

Display all product categories with:
- Category image.
- Category name.
- Short description.
- Product count.
- Explore Category button.

---

## 5.5 New Products Page

Route: `/new-products`

Display only new products.

Include:
- Product grid.
- Search.
- Filters.
- Sorting.
- New Arrival badges.

---

## 5.6 Used Products Page

Route: `/used-products`

Display only pre-owned products.

Used product condition levels:

- Like New
- Excellent
- Good
- Fair

Each product must clearly show its condition and known defects, if any.

Include:
- Condition filters.
- Brand filters.
- Price filters.
- Product details.
- Inspection information.

---

## 5.7 Search Page

Route: `/search`

Features:
- Search input.
- Search by product name.
- Search by brand.
- Search by category.
- Search results.
- No-results state.
- Clear search button.

Search should work with local sample product data.

---

## 5.8 Cart Page

Route: `/cart`

Features:
- Add products to cart.
- Remove products.
- Increase quantity.
- Decrease quantity.
- Display product price.
- Calculate subtotal.
- Calculate total.
- Display empty cart state.
- Continue Shopping button.
- Proceed to Checkout button.

Cart information should persist using LocalStorage.

---

## 5.9 Wishlist Page

Route: `/wishlist`

Features:
- Add products to wishlist.
- Remove products.
- Display saved products.
- Move product to cart.
- Empty wishlist state.

Wishlist should persist using LocalStorage.

---

## 5.10 Checkout Page

Route: `/checkout`

This is a DEMO checkout page only.

Display:
- Customer name.
- Email.
- Phone number.
- Shipping address.
- City.
- State.
- PIN code.
- Order summary.
- Subtotal.
- Shipping charges (sample calculation).
- Total amount.

Show a demo order confirmation screen after valid frontend form submission.

Do not create real orders or process actual payments.

---

## 5.11 Login Page

Route: `/login`

Display:
- Email field.
- Password field.
- Show/Hide Password.
- Remember Me checkbox.
- Login button.
- Link to Register.

Demo UI only.

No real authentication.

---

## 5.12 Register Page

Route: `/register`

Display:
- Full name.
- Email.
- Phone number.
- Password.
- Confirm password.
- Terms and Conditions checkbox.
- Register button.
- Link to Login.

Add frontend validation.

No real account creation.

---

## 5.13 My Account Page

Route: `/account`

Display sample user information:
- Profile information.
- Email.
- Phone.
- Saved address.
- Account overview.

This is a static demo account page.

---

## 5.14 My Orders Page

Route: `/account/orders`

Display sample order history:
- Order ID.
- Products.
- Order date.
- Total amount.
- Order status.
- View Details button.

Use static sample orders only.

---

## 5.15 About Us Page

Route: `/about`

Include:
- Brand introduction.
- Our Story.
- Our Mission.
- Our Vision.
- Why Choose ElectroMart.
- Quality and product inspection information.

---

## 5.16 Contact Page

Route: `/contact`

Display:
- Contact form.
- Name.
- Email.
- Subject.
- Message.
- Submit button.
- Contact information.
- Social links.

Show a frontend success message after valid submission.

Do not connect the form to a backend.

---

# 6. ADMIN DASHBOARD

Admin Dashboard is a frontend demonstration only.

## 6.1 Dashboard

Route: `/admin/dashboard`

Display:
- Total Products.
- Total Orders.
- Total Customers.
- Total Revenue.
- Recent Orders.
- Popular Products.
- Sales chart using sample data.
- Recent Activity.

All dashboard numbers must be clearly treated as sample/demo information.

## 6.2 Admin Products

Route: `/admin/products`

Features:
- Display products.
- Search products.
- Filter products.
- Add Product UI.
- Edit Product UI.
- Delete Product UI.
- Product status.

Use local demo state only.

## 6.3 Admin Orders

Route: `/admin/orders`

Display:
- Order ID.
- Customer.
- Date.
- Products.
- Amount.
- Status.

Allow demo status updates using frontend state.

## 6.4 Admin Customers

Route: `/admin/customers`

Display sample customer information.

Do not imply that this page contains real customer records.

---

# 7. PRODUCT DATA STRUCTURE

Create sample product data in:

`src/data/products.ts`

Every product should contain:

- id
- name
- slug
- brand
- category
- description
- price
- originalPrice
- discount
- images
- rating
- reviewCount
- productType
- condition
- stock
- specifications
- warranty
- isFeatured
- isNewArrival

For used products, include:
- purchaseYear
- batteryHealth
- physicalCondition
- accessories
- knownDefects
- inspectionStatus

Create at least 20 realistic sample products across different categories.

Use appropriate product images. Do not use unrelated or broken image URLs.

---

# 8. FRONTEND STATE MANAGEMENT

Use React Context or a lightweight state management solution if required.

Required frontend states:

1. Cart State
2. Wishlist State
3. Product State
4. Search State
5. Filter State
6. Demo Checkout State
7. Admin Demo State

## 8.1 LocalStorage

Use LocalStorage for:
- Cart items.
- Wishlist items.
- Optional demo preferences.

Important:
- Handle LocalStorage safely in client components.
- Avoid hydration errors.
- Do not access browser storage directly during server rendering.

---

# 9. RECOMMENDED PROJECT STRUCTURE

Use the existing project structure if it is already working. Inspect before creating or modifying files.

Recommended architecture:

```text
src/
│
├── app/
│   ├── (store)/
│   │   ├── page.tsx
│   │   ├── products/
│   │   ├── categories/
│   │   ├── new-products/
│   │   ├── used-products/
│   │   ├── search/
│   │   ├── cart/
│   │   ├── wishlist/
│   │   ├── checkout/
│   │   ├── about/
│   │   └── contact/
│   │
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   │
│   ├── (account)/
│   │   └── account/
│   │       ├── page.tsx
│   │       └── orders/
│   │
│   ├── (admin)/
│   │   └── admin/
│   │       ├── dashboard/
│   │       ├── products/
│   │       ├── orders/
│   │       └── customers/
│   │
│   ├── globals.css
│   ├── layout.tsx
│   └── not-found.tsx
│
├── components/
│   ├── common/
│   ├── layout/
│   ├── home/
│   ├── products/
│   ├── cart/
│   ├── wishlist/
│   ├── auth/
│   └── admin/
│
├── data/
│   ├── products.ts
│   ├── categories.ts
│   ├── reviews.ts
│   └── orders.ts
│
├── hooks/
│   ├── useCart.ts
│   ├── useWishlist.ts
│   └── useProducts.ts
│
├── providers/
│   └── StoreProvider.tsx
│
├── types/
│   ├── product.types.ts
│   ├── cart.types.ts
│   └── order.types.ts
│
├── utils/
│   ├── formatCurrency.ts
│   └── calculations.ts
│
└── config/
    └── site.ts

public/
├── images/
│   ├── products/
│   ├── categories/
│   ├── banners/
│   └── logo/
└── icons/
```

Route groups such as `(store)` and `(auth)` must not appear in the actual URL.

---

# 10. REUSABLE COMPONENTS

Create reusable components wherever appropriate:

- Navbar
- Footer
- AnnouncementBar
- MobileMenu
- ProductCard
- ProductGrid
- CategoryCard
- SearchBar
- FilterSidebar
- PriceRangeFilter
- RatingStars
- QuantitySelector
- CartDrawer
- WishlistButton
- Modal
- Toast
- EmptyState
- LoadingSkeleton
- Breadcrumb
- Pagination
- SectionHeading
- NewsletterForm
- AdminSidebar
- AdminHeader

Avoid duplicating the same UI code across multiple pages.

---

# 11. USER EXPERIENCE REQUIREMENTS

- Simple and clear navigation.
- Attractive product cards.
- Consistent spacing.
- Clear product prices.
- Easy-to-understand new and used labels.
- Clear used-product condition information.
- Smooth transitions.
- Useful empty states.
- Loading skeletons where appropriate.
- Confirmation messages for actions.
- Accessible form labels.
- Proper keyboard navigation.
- Readable color contrast.

All visible buttons must perform their advertised frontend action.

Do not create decorative buttons that do nothing.

---

# 12. RESPONSIVE DESIGN

The website must work on:

- Desktop
- Laptop
- Tablet
- Mobile

Requirements:
- Mobile-friendly navbar.
- Responsive product grid.
- Responsive admin sidebar.
- Responsive product details layout.
- Proper image sizing.
- No horizontal overflow.
- Touch-friendly buttons.
- Consistent mobile spacing.

---

# 13. PERFORMANCE & CODE QUALITY

- Use Next.js image optimization where appropriate.
- Use optimized and correctly sized images.
- Avoid unnecessary client components.
- Avoid unnecessary dependencies.
- Use clean component architecture.
- Use reusable TypeScript interfaces.
- Avoid `any` wherever possible.
- Handle missing product data.
- Prevent hydration errors.
- Keep components readable and maintainable.
- Ensure production build succeeds.

---

# 14. STRICTLY OUT OF SCOPE

The following features are NOT required:

1. Backend development.
2. MongoDB integration.
3. Database models.
4. API routes.
5. REST APIs.
6. Real user authentication.
7. JWT authentication.
8. Password hashing.
9. Real order creation.
10. Real payment gateway.
11. Razorpay integration.
12. Stripe integration.
13. Real customer management.
14. Real inventory management.
15. Real email notifications.
16. Real SMS notifications.
17. Server-side admin security.

Do not install or configure backend-related packages for this project.

This project must remain frontend only.

---

# 15. DEVELOPMENT PHASES

The complete project must be divided into the following 8 phases.

## PHASE 1 – PROJECT INSPECTION & SETUP

Tasks:
- Inspect the existing Next.js project.
- Understand the current folder structure.
- Check package.json.
- Check Next.js version.
- Check TypeScript configuration.
- Check Tailwind CSS configuration.
- Check existing dependencies.
- Identify existing errors.
- Prepare an implementation plan.

Important:
Do not modify or delete existing files during the initial inspection.

Deliverable:
Project inspection report and setup plan.

## PHASE 2 – DESIGN SYSTEM & GLOBAL LAYOUT

Tasks:
- Set up natural color variables.
- Configure typography.
- Create global styles.
- Create reusable buttons.
- Create reusable containers.
- Create Navbar.
- Create Footer.
- Create Announcement Bar.
- Create responsive mobile navigation.

Deliverable:
Complete global design system and layout.

## PHASE 3 – HOMEPAGE UI

Tasks:
- Build Hero Section.
- Build Categories Section.
- Build Featured Products.
- Build New Arrivals.
- Build Used Electronics.
- Build Best Deals.
- Build Trending Products.
- Build Why Choose Us.
- Build Testimonials.
- Build Newsletter Section.

Deliverable:
Complete responsive homepage.

## PHASE 4 – PRODUCTS & CATEGORIES

Tasks:
- Create TypeScript product data.
- Create category data.
- Build All Products Page.
- Build New Products Page.
- Build Used Products Page.
- Build Categories Page.
- Build Search Page.
- Build Product Details Page.
- Add search, filter and sorting functionality.

Deliverable:
Complete product browsing experience.

## PHASE 5 – CART & WISHLIST

Tasks:
- Implement Cart State.
- Implement Wishlist State.
- Add to Cart functionality.
- Remove from Cart.
- Update quantity.
- Calculate totals.
- Add to Wishlist.
- Remove from Wishlist.
- Save data to LocalStorage.

Deliverable:
Working frontend cart and wishlist.

## PHASE 6 – AUTHENTICATION & ACCOUNT UI

Tasks:
- Create Login Page.
- Create Register Page.
- Add frontend validation.
- Create My Account Page.
- Create My Orders Page.
- Add demo user information.

Deliverable:
Complete demo account experience.

## PHASE 7 – CHECKOUT & ADMIN DASHBOARD

Tasks:
- Create Checkout Page.
- Add frontend form validation.
- Create demo order confirmation.
- Create Admin Dashboard.
- Create Admin Products.
- Create Admin Orders.
- Create Admin Customers.
- Add sample charts and statistics.
- Add frontend-only demo interactions.

Deliverable:
Complete demo checkout and admin UI.

## PHASE 8 – TESTING & FINAL POLISH

Tasks:
- Test every page.
- Test every button.
- Test search.
- Test filters.
- Test cart.
- Test wishlist.
- Test LocalStorage.
- Test forms.
- Test responsive layouts.
- Fix TypeScript errors.
- Fix console errors.
- Run production build.
- Fix all blocking errors.

Deliverable:
Complete and polished frontend website.

---

# 16. ACCEPTANCE CRITERIA

The project will be considered complete when:

- All required pages are created.
- All pages follow the approved natural color palette.
- The website looks professional and consistent.
- New and used products are clearly separated.
- Product search works.
- Product filters work.
- Product sorting works.
- Cart functionality works.
- Wishlist functionality works.
- LocalStorage persistence works.
- Demo forms validate correctly.
- Demo checkout works.
- Admin dashboard displays sample information.
- All important buttons work.
- Desktop, tablet and mobile layouts work.
- No major TypeScript errors remain.
- No major console errors remain.
- Production build succeeds.
- No backend or database integration exists.

---

# 17. INSTRUCTIONS FOR ANTIGRAVITY AI

Follow these instructions strictly:

1. Read this entire SRS.md before starting development.
2. Inspect the existing project before making changes.
3. Do not delete existing working files.
4. Do not replace the entire project unnecessarily.
5. Use TypeScript only.
6. Follow the approved natural color palette.
7. Do not use blue, violet, purple or neon colors.
8. Build reusable components.
9. Follow the recommended architecture where suitable.
10. Keep the project frontend only.
11. Do not create backend APIs or database connections.
12. Do not add real authentication or payment processing.
13. Implement the project phase by phase.
14. Do not start all phases at once.
15. After completing each phase, provide a summary of files created and modified.
16. Explain what has been completed.
17. Run appropriate checks before marking a phase complete.
18. Wait for user approval before starting the next phase.
19. If an existing file conflicts with this SRS, explain the conflict before making destructive changes.
20. Do not claim that a feature works unless it has been tested.

## FIRST TASK

Start with PHASE 1 ONLY.

Inspect the existing project and provide:

- Current project structure.
- Existing framework and package versions.
- Existing dependencies.
- Current configuration.
- Existing errors, if any.
- Recommended implementation plan.

Do not make code changes during Phase 1 inspection.

Wait for user approval before starting Phase 2.

---

# END OF SRS DOCUMENT

**Project:** ElectroMart  
**Design Identity:** Natural, Earthy & Premium  
**Primary Colors:** Warm Ivory, Olive Green, Coffee Brown  
**Development:** Next.js + TypeScript + Tailwind CSS  
**Scope:** Frontend Only