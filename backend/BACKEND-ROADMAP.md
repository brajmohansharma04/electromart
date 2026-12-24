# ELECTROMART – COMPLETE BACKEND DEVELOPMENT ROADMAP
## Master Plan – Phase 9
### Full-Stack E-Commerce + MongoDB + Contact System

**Project:** ElectroMart  
**Frontend:** Next.js, TypeScript, Tailwind CSS  
**Backend:** Next.js App Router, REST API  
**Database:** MongoDB Atlas  
**ODM:** Mongoose  
**Architecture:** Modular, scalable and secure

---

# 1. MAIN PROJECT OBJECTIVE

Convert the existing ElectroMart project into a complete, functional, database-driven e-commerce application.

The project must use real MongoDB data instead of demo accounts, hardcoded products, static orders and mock customer records.

The existing Phase 1–8 implementation must be preserved.

### Existing important work

1. Contact form has already been connected to MongoDB.
2. Contact submissions have previously been saved to the database.
3. Product catalog contains 22 existing products.
4. Frontend and admin UI have already been developed.
5. Existing natural earthy color palette must remain unchanged.

**Important:** Contact functionality must be inspected, tested, corrected and improved. Do not assume that it is already completely correct.

---

# 2. FINAL PROJECT ARCHITECTURE

Proposed structure:

```text
src/
│
├── app/
│   └── api/
│       ├── auth/
│       │   ├── register/
│       │   ├── login/
│       │   ├── logout/
│       │   └── me/
│       │
│       ├── users/
│       │   └── [id]/
│       │
│       ├── products/
│       │   ├── route.ts
│       │   └── [id]/
│       │
│       ├── categories/
│       │   ├── route.ts
│       │   └── [id]/
│       │
│       ├── orders/
│       │   ├── route.ts
│       │   └── [id]/
│       │
│       ├── contacts/
│       │   ├── route.ts
│       │   └── [id]/
│       │
│       └── admin/
│           └── dashboard/
│               └── route.ts
│
├── lib/
│   ├── mongodb.ts
│   ├── auth.ts
│   ├── password.ts
│   └── validations.ts
│
├── models/
│   ├── User.ts
│   ├── Product.ts
│   ├── Category.ts
│   ├── Order.ts
│   └── Contact.ts
│
├── services/
│   ├── user.service.ts
│   ├── product.service.ts
│   ├── category.service.ts
│   ├── order.service.ts
│   └── contact.service.ts
│
├── middleware/
│   └── auth.middleware.ts
│
└── types/
    ├── user.types.ts
    ├── product.types.ts
    ├── category.types.ts
    ├── order.types.ts
    └── contact.types.ts
```

This is a proposed architecture, not an instruction to blindly move existing files.

Antigravity must inspect the actual project and reuse existing files wherever appropriate.

Do not create duplicate models, APIs or MongoDB connections.

---

# 3. MONGODB DATABASE STRUCTURE

Use one MongoDB database named `electromart`, subject to inspection of the existing database configuration.

Create logically separate collections:

| Collection | Purpose |
|---|---|
| users | Registration and customer accounts |
| products | All product information |
| categories | Product categories |
| orders | Customer orders |
| contacts | Contact form submissions |

Each collection must have a properly designed Mongoose model.

Important:
- Separate model files must be maintained.
- Actual records must be stored in MongoDB collections.
- Preserve existing Contact records.
- Never delete real customer information.

---

# 4. PHASE-WISE DEVELOPMENT PLAN

## PHASE 9.1 – COMPLETE PROJECT INSPECTION & PLANNING

Tasks:

1. Inspect the entire project structure.
2. Read complete SRS.md and AGENTS.md.
3. Inspect all Phase 1–8 features.
4. Inspect existing MongoDB configuration.
5. Inspect the existing Contact form UI.
6. Inspect Contact API routes.
7. Inspect Contact Mongoose model/schema.
8. Inspect Contact database records if accessible.
9. Identify existing demo accounts.
10. Identify all hardcoded products and mock data.
11. Inspect all 22 product records.
12. Identify existing authentication and admin functionality.
13. Prepare a complete backend implementation plan.

Contact-specific inspection:

- Check how form data is submitted.
- Check the API endpoint.
- Check MongoDB connection usage.
- Check required fields.
- Check validation.
- Check success and error responses.
- Identify any existing bugs.

Deliverables:

- Full inspection report.
- Contact system audit report.
- Database architecture plan.
- List of files to create and modify.
- Risk assessment.

**Rules:**
- No code changes.
- No file deletion.
- No database modification.
- Stop and wait for approval.

## PHASE 9.2 – MONGODB CONNECTION & ENVIRONMENT CONFIGURATION

Tasks:

1. Inspect the existing MongoDB Atlas connection.
2. Verify the MongoDB URI.
3. Verify database name and connection.
4. Inspect `.env.local`.
5. Verify environment variables.
6. Configure a centralized MongoDB connection.
7. Implement connection caching for Next.js.
8. Add proper connection error handling.
9. Verify connection reliability.
10. Check that Contact API can use the same connection.

Deliverables:

- Verified MongoDB connection.
- Centralized connection utility.
- Environment configuration report.
- Database health verification.

Rules:

- Do not expose database credentials.
- Do not create duplicate connection files.
- Preserve existing Contact implementation.

## PHASE 9.3 – DATABASE MODELS & SCHEMAS

Create and organize separate database models.

### A. User Model

Fields:

- name
- email
- password
- phone
- address
- role
- isActive
- timestamps

### B. Product Model

Fields:

- name
- slug
- description
- brand
- price
- discount
- images
- category
- condition
- specifications
- stock
- availability
- timestamps

### C. Category Model

Fields:

- name
- slug
- description
- image
- isActive
- timestamps

### D. Order Model

Fields:

- orderId
- user
- items
- shippingAddress
- subtotal
- discount
- deliveryCharge
- totalAmount
- paymentMethod
- paymentStatus
- orderStatus
- timestamps

### E. Contact Model

Inspect the existing Contact schema first.

Preserve its existing fields and stored data.

Improve validation only after understanding the existing implementation.

Potential fields, if appropriate to the existing form:

- name
- email
- phone
- subject
- message
- status
- timestamps

Do not replace the existing schema blindly.

Deliverables:

- All required Mongoose models.
- TypeScript interfaces.
- Schema validation.
- Proper indexes and relationships.

## PHASE 9.4 – CONTACT FORM AUDIT, REPAIR & DATABASE INTEGRATION

This phase is mandatory.

The Contact form already has a MongoDB integration. Inspect it carefully and make it reliable.

### A. Frontend Inspection

Inspect:

- Contact page UI.
- All form fields.
- Required field validation.
- Email validation.
- Phone validation, if applicable.
- Submit button.
- Loading state.
- Success notification.
- Error notification.
- Duplicate submission prevention.

### B. API Inspection

Inspect:

- Existing Contact API route.
- Request method.
- Request body.
- Response structure.
- Error handling.
- Input validation.
- MongoDB connection.
- Database insertion.

### C. Database Inspection

Verify:

- Correct MongoDB database.
- Correct Contact collection.
- Contact document structure.
- Existing contact records.
- Created timestamps.
- Duplicate submissions.
- Required fields.

### D. Repair & Improvement

Implement only the changes required after inspection.

Requirements:

1. Contact form must submit successfully.
2. API must validate incoming data.
3. Valid contact messages must save to MongoDB.
4. Invalid submissions must return proper errors.
5. Frontend must display success and error messages.
6. Submit button must show loading state.
7. Prevent accidental repeated submissions.
8. Handle MongoDB connection failures safely.
9. Do not expose database credentials.
10. Preserve existing Contact UI and design.

### E. Testing

Test:

- Valid submission.
- Empty fields.
- Invalid email.
- Invalid phone, if applicable.
- Repeated submission.
- Database unavailable.
- Successful database insertion.
- Verify saved records in MongoDB Atlas.

Deliverables:

- Contact audit report.
- Repaired Contact implementation.
- Updated files list.
- Actual API test results.
- Database verification.

**Important:** Do not delete any existing contact records. Do not recreate the Contact system unnecessarily.

## PHASE 9.5 – USER AUTHENTICATION SYSTEM

Implement real user authentication.

Features:

1. Registration.
2. Duplicate email prevention.
3. Password hashing using bcrypt.
4. Login.
5. Password comparison.
6. JWT authentication.
7. Secure HTTP-only cookie.
8. Logout.
9. Current user endpoint.
10. Protected user routes.
11. User profile retrieval.
12. Profile updates.

Security:

- Never save plain-text passwords.
- Never expose password hashes.
- Validate all user input.
- Protect private routes.
- Use secure cookie configuration.

Deliverables:

- Registration API.
- Login API.
- Logout API.
- Session verification.
- Authentication test report.

## PHASE 9.6 – PRODUCT DATABASE & 22 PRODUCT MIGRATION

This phase must preserve all existing product information.

Tasks:

1. Inspect all 22 static product records.
2. Prepare a safe migration script.
3. Migrate existing products to MongoDB.
4. Preserve product names.
5. Preserve descriptions.
6. Preserve images and image paths.
7. Preserve prices and discounts.
8. Preserve brands.
9. Preserve categories.
10. Preserve product specifications.
11. Preserve product slugs.
12. Preserve New and Used conditions.
13. Prevent duplicate migration.
14. Verify database product count.

### Product APIs

- GET all products.
- GET product by ID.
- GET product by slug.
- POST new product.
- PUT update product.
- DELETE product.
- Search products.
- Filter products.
- Sort products.
- Pagination.

Important:

- Back up existing product data.
- Do not delete static records until migration is verified.
- Do not insert duplicate products.
- Do not lose product images.

Deliverables:

- Product model.
- Product APIs.
- Migration script.
- Verified product records.

## PHASE 9.7 – CATEGORY DATABASE & MANAGEMENT

Tasks:

1. Store categories in MongoDB.
2. Fetch categories.
3. Create categories.
4. Update categories.
5. Delete categories safely.
6. Connect products with category records.
7. Implement category filtering.
8. Validate category references.

Deliverables:

- Category model.
- Category APIs.
- Database verification.

## PHASE 9.8 – ORDER & CHECKOUT BACKEND

Tasks:

1. Create real customer orders.
2. Connect orders with registered users.
3. Save ordered products.
4. Save product quantities.
5. Calculate prices on the server.
6. Validate product availability.
7. Validate stock.
8. Generate unique order IDs.
9. Save shipping details.
10. Save payment method.
11. Maintain order status.
12. Maintain payment status.
13. Implement customer order history.
14. Implement order detail retrieval.
15. Update inventory safely.
16. Handle failed order creation.

Payment rules:

- Cash on Delivery can be supported.
- Demo payment selection may remain simulated.
- Do not integrate real payment gateways without approval.
- Never mark simulated payments as real successful payments.

Deliverables:

- Order APIs.
- Checkout backend.
- Order history.
- Stock validation.
- Order testing report.

## PHASE 9.9 – ADMIN BACKEND & AUTHORIZATION

Tasks:

1. Implement customer/admin roles.
2. Set up secure initial admin provisioning.
3. Protect admin APIs.
4. Verify admin permissions on the server.
5. Connect product management.
6. Connect order management.
7. Connect customer management.
8. Provide actual dashboard statistics.
9. Provide inventory information.
10. Implement safe administrative operations.

Admin capabilities:

- View products.
- Add products.
- Edit products.
- Delete products.
- View orders.
- Update order statuses.
- View customers.
- View actual sales statistics.
- View inventory.

Security:

- Never trust frontend role values.
- Customers must not access admin APIs.
- Do not create a publicly accessible admin registration endpoint.

Deliverables:

- Admin authorization.
- Protected admin APIs.
- Dashboard data APIs.
- Permission testing.

## PHASE 9.10 – FRONTEND & DATABASE INTEGRATION

Connect all existing frontend pages to real backend APIs.

### Storefront

- Homepage.
- Featured Products.
- All Products.
- Product Details.
- New Products.
- Used Products.
- Categories.
- Search.

### Authentication

- Registration.
- Login.
- Logout.
- User session.
- Account profile.

### Customer

- Account page.
- Order history.
- Order details.

### Admin

- Dashboard.
- Products management.
- Orders management.
- Customers management.

### Contact

- Connect to the repaired existing Contact API.
- Verify successful database submission.
- Preserve existing Contact UI.

Requirements:

- Remove hardcoded demo data from active functionality.
- Add loading states.
- Add empty states.
- Add proper error handling.
- Add success notifications.
- Preserve all existing responsive designs.
- Do not redesign working pages unnecessarily.

## PHASE 9.11 – DEMO DATA REMOVAL & DATABASE CLEANUP

Tasks:

1. Remove demo login credentials.
2. Remove sampleUser.
3. Remove fake authentication responses.
4. Remove hardcoded customer accounts.
5. Remove sample orders.
6. Remove active static product data.
7. Replace mock admin statistics.
8. Replace fake API responses.
9. Verify real database data is displayed everywhere.

Important:

- Identify demo records before deleting them.
- Never delete genuine customer records.
- Never delete genuine orders.
- Never delete Contact submissions.
- Back up data before cleanup.
- Remove demo functionality only after real functionality has been verified.
- Do not remove product migration backups prematurely.

## PHASE 9.12 – SECURITY, VALIDATION & ERROR HANDLING

Tasks:

1. Validate all API requests.
2. Protect authentication routes.
3. Verify admin authorization.
4. Protect private user information.
5. Prevent password exposure.
6. Validate order totals on the server.
7. Validate product stock.
8. Handle invalid MongoDB IDs.
9. Handle duplicate records.
10. Protect environment variables.
11. Add suitable rate limiting.
12. Prevent unauthorized data modifications.
13. Handle MongoDB failures.
14. Ensure proper HTTP response codes.
15. Avoid exposing sensitive error details.

Deliverables:

- Security review.
- Validation report.
- Error handling report.
- Resolved security issues.

## PHASE 9.13 – COMPLETE TESTING & FINAL VERIFICATION

### A. Code Testing

Run:

- TypeScript checks.
- ESLint.
- Production build.

### B. MongoDB Testing

Verify:

- Database connection.
- Users collection.
- Products collection.
- Categories collection.
- Orders collection.
- Existing Contacts collection.

### C. Contact Testing

Verify:

- Contact form UI.
- API endpoint.
- Valid submission.
- Invalid submission.
- MongoDB insertion.
- Error handling.
- Saved contact records.

### D. Authentication Testing

Verify:

- Registration.
- Duplicate registration.
- Correct login.
- Incorrect login.
- Logout.
- Protected routes.
- Admin permissions.

### E. Product Testing

Verify:

- All 22 products migrated.
- Product listing.
- Product details.
- Product search.
- Product filtering.
- Add product.
- Update product.
- Delete product.

### F. Order Testing

Verify:

- Checkout.
- Order creation.
- Stock validation.
- Order history.
- Order details.
- Admin order status updates.

### G. Final Frontend Verification

Verify:

- Homepage.
- Products.
- Categories.
- Search.
- Login.
- Register.
- Account.
- Checkout.
- Admin.
- About.
- Contact.
- 404 page.

Verify that all existing Phase 1–8 functionality remains operational.

Deliverables:

- Complete test report.
- Actual results.
- Failed tests and fixes.
- Remaining issues.
- Final backend architecture.

---

# 5. GLOBAL RULES FOR EVERY PHASE

These rules are compulsory.

1. Never delete existing working Phase 1–8 code.
2. Never reset the project.
3. Never overwrite working components without inspection.
4. Never recreate existing MongoDB functionality unnecessarily.
5. Inspect Contact before modifying its implementation.
6. Preserve all existing Contact records.
7. Never lose the existing 22 products.
8. Back up important data before migration.
9. Never store plain-text passwords.
10. Never expose MongoDB credentials.
11. Use TypeScript and maintain clean architecture.
12. Preserve the approved natural earthy color palette.
13. Maintain responsive layouts.
14. Never invent test results.
15. Explain technical progress in simple Hindi.
16. Modify only files relevant to the current phase.
17. If an unexpected issue occurs, stop and report it before making unrelated changes.

---

# 6. PHASE EXECUTION RULES

This document is the MASTER ROADMAP.

Antigravity must follow these instructions:

- Do not execute all phases at once.
- Execute only the phase explicitly requested.
- Inspect existing code before modifying it.
- Complete the current phase independently.
- Report created files.
- Report modified files.
- Report deleted files, if any, with reasons.
- Provide actual testing results.
- Mention unresolved issues.
- Wait for explicit approval before starting the next phase.

Do not automatically proceed to the next phase.

If an earlier phase has a problem, report it and request approval before making unrelated changes.

---

# 7. FINAL PROJECT GOAL

The final ElectroMart application must have:

- Real user registration and login.
- Secure authentication.
- Separate MongoDB user records.
- Separate MongoDB product records.
- Separate MongoDB category records.
- Separate MongoDB order records.
- Properly functioning Contact database integration.
- All 22 original products migrated.
- Real customer order history.
- Real admin dashboard statistics.
- Product and inventory management.
- Secure admin authorization.
- No fake active demo accounts.
- No fake active product or order data.
- Fully connected frontend and backend.

**END OF ELECTROMART BACKEND MASTER ROADMAP**