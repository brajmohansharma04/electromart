# ElectroMart Backend (Node.js & Express.js)

Simple and clean backend API for saving contact form messages to MongoDB.

## Features
- **Express.js Server**: Running on port `5000`
- **MongoDB & Mongoose**: Schemas and persistent storage
- **CORS Enabled**: Accepts requests from Next.js frontend (`http://localhost:3000`)
- **DNS Fallback**: Configured with Google DNS for smooth MongoDB Atlas SRV resolution on Windows

---

## Folder Structure
```
backend/
├── models/
│   └── Contact.js     # Mongoose Contact Schema (name, email, phone, subject, message)
├── .env              # Environment variables (PORT, MONGODB_URI)
├── .env.example      # Example environment config
├── package.json      # Dependencies (express, mongoose, cors, dotenv)
├── server.js         # Main Express API entry point
└── README.md
```

---

## Quick Start Guide

### 1. Configure MongoDB Connection in `.env`
Open `backend/.env` file:
- **Local MongoDB**:
  ```env
  PORT=5000
  MONGODB_URI=mongodb://127.0.0.1:27017/electromart
  ```
- **MongoDB Atlas (Cloud)**:
  ```env
  PORT=5000
  MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/electromart?retryWrites=true&w=majority
  ```

### 2. Start the Backend Server
In the terminal, run:
```bash
cd backend
node server.js
```
Or for auto-reloading during development:
```bash
npm run dev
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Health check & database connection status |
| `POST` | `/api/contact` | Save a new contact form message to MongoDB |
| `GET` | `/api/contact` | View all saved messages in MongoDB |

### Sample POST Request Body:
```json
{
  "name": "Aarav Mehta",
  "email": "aarav.mehta@example.com",
  "phone": "+91 98765 43210",
  "department": "General Inquiry",
  "subject": "Question about warranty",
  "message": "Hello, I would like to know how the 6-month pre-owned warranty works."
}
```
