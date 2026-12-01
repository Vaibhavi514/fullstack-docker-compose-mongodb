# ☕ Coffee Cafe's Cafe

A full-stack café ordering app using **Node.js (Express) + MongoDB + Nginx**, containerized with **Docker Compose** and ready for **AWS EC2 + ALB + Auto Scaling**.

---

## Project Structure

```
resto/
├── docker-compose.yml     # Runs MongoDB + Backend + Frontend (Nginx)
├── backend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── server.js          # Express API + Mongoose (MongoDB)
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── Dockerfile
    ├── nginx.conf         # Serves frontend & proxies /api, /health, /docs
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

## Running with Docker (Recommended — Local & EC2)

```bash
docker compose up -d --build
```

- **Frontend:** `http://localhost` (port 80)
- **Backend API:** `http://localhost:5000`
- **API Docs:** `http://localhost/docs` or `http://localhost:5000/docs`
- **Health Check:** `http://localhost/health`
- **MongoDB:** `localhost:27017` (persisted in Docker volume `mongo_data`)

All 3 containers use `restart: always`, so they start automatically when the system or EC2 instance reboots.

---

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/menu` | Get all menu items from MongoDB |
| POST | `/api/orders` | Place a new order (saved to MongoDB) |
| GET | `/api/orders` | List all placed orders |
| GET | `/health` | Health check (verifies MongoDB connection) |
| GET | `/docs` | Interactive API documentation |
