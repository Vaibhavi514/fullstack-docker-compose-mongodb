# ☕ Vaibhu's Cafe

A simple full-stack café ordering app — built for local dev now, ready for **AWS ECS + Database** later.

---

## Project Structure

```
resto/
├── backend/
│   ├── server.js          # Express API
│   ├── package.json
│   └── .env.example       # DB config template
└── frontend/
    ├── index.html
    ├── style.css
    └── app.js
```

## Menu

| # | Item | Price |
|---|------|-------|
| 1 | ☕ Masala Chai | ₹60 |
| 2 | 🥪 Paneer Sandwich | ₹120 |
| 3 | 🥤 Cold Coffee | ₹150 |
| 4 | 🍔 Veg Burger | ₹130 |
| 5 | 🍫 Chocolate Brownie | ₹110 |

---

## Running Locally

### 1. Start the Backend
```bash
cd backend
npm install
npm start          # → http://localhost:5000
```

### 2. Open the Frontend
Just open `frontend/index.html` in your browser — no build step needed.

---

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/menu` | Get all menu items |
| POST | `/api/orders` | Place a new order |
| GET | `/api/orders` | List all orders |
| GET | `/health` | Health check |

### POST /api/orders — Request Body
```json
{
  "customerName": "Vaibhav",
  "items": [
    { "id": 1, "quantity": 2 },
    { "id": 3, "quantity": 1 }
  ]
}
```

---

## AWS ECS Deployment (Future)

- Dockerize backend (`Dockerfile` → push to ECR → deploy to ECS)
- Serve frontend via S3 + CloudFront or Nginx container
- Replace in-memory `orders[]` with MongoDB Atlas / RDS (PostgreSQL/MySQL)
- Use `.env.example` as a template for ECS Task Definition environment variables
