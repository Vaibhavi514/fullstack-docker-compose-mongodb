# ☕ Coffee Cafe — Full-Stack Web App on Docker & AWS

A containerized full-stack café ordering application built with **HTML/CSS/JS + Nginx**, **Node.js (Express)**, and **MongoDB**, designed for **AWS EC2**, **Application Load Balancer (ALB)**, and **Auto Scaling Group (ASG)**.

---

## 📌 Table of Contents

- [Overview & Tech Stack](#-overview--tech-stack)
- [Architecture](#-architecture)
- [Features](#-features)
- [Project Structure](#-project-structure)
- [API Endpoints](#-api-endpoints)
- [Docker & Containerization](#-docker--containerization)
- [Run Locally](#-run-locally)
- [AWS Deployment Architecture (EC2 + ALB + ASG)](#-aws-deployment-architecture-ec2--alb--asg)
- [Cost Optimization](#-cost-optimization)
- [Assumptions & Design Decisions](#-assumptions--design-decisions)
- [Troubleshooting Guide](#-troubleshooting-guide)

---

## 🛠 Overview & Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | HTML5, CSS3, Vanilla JS | Lightweight ordering UI with live cart & validation |
| **Web Server / Proxy** | Nginx (`nginx:alpine`) | Serves static UI on port `80` and reverse-proxies `/api`, `/health`, `/docs` |
| **Backend API** | Node.js 20, Express | REST API, order calculation, DB seeding, interactive `/docs` |
| **Database** | MongoDB (`mongo:7`) + Mongoose | Persistent storage for menu items and customer orders |
| **Containerization** | Docker & Docker Compose | Multi-container orchestration with auto-restart on reboot |
| **Cloud Infrastructure** | AWS EC2, ALB, ASG | High-availability, CPU-based auto-scaling deployment |

---

## 🏗 Architecture

```text
Internet / User Browser
         │
         ▼  HTTP :80
┌─────────────────────────────────────────┐
│   AWS Application Load Balancer (ALB)   │
│   Health Check: GET /health (200 OK)    │
└────────────────────┬────────────────────┘
                     │
                     ▼  Target Group (:80)
┌──────────────────────────────────────────────────────────┐
│   AWS Auto Scaling Group (EC2 t2.micro / t3.micro)       │
│                                                          │
│   ┌──────────────────────────────────────────────────┐   │
│   │  coffee-cafe-frontend  (Nginx :80)               │   │
│   │   • Serves /, index.html, style.css, app.js      │   │
│   │   • Proxies /api/*, /health, /docs               │   │
│   └────────────────────────┬─────────────────────────┘   │
│                            │ Docker Bridge Network       │
│                            ▼                             │
│   ┌──────────────────────────────────────────────────┐   │
│   │  coffee-cafe-backend   (Node/Express :5000)      │   │
│   │   • Retry-enabled MongoDB connection             │   │
│   │   • Auto-seeds menu on first startup             │   │
│   └────────────────────────┬─────────────────────────┘   │
│                            │ mongodb://mongo:27017       │
│                            ▼                             │
│   ┌──────────────────────────────────────────────────┐   │
│   │  coffee-cafe-mongo     (MongoDB 7 :27017)        │   │
│   │   • Volume: mongo_data:/data/db                  │   │
│   │   • Healthcheck: mongosh ping                    │   │
│   └──────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

### Why Nginx Reverse Proxy?
- The browser only talks to **port `80`** (ALB or EC2 Public IP).
- `frontend/app.js` uses relative `/api` paths when served over HTTP, so it works seamlessly across `localhost`, an EC2 Public IP, an Elastic IP, an ALB DNS name, or a Route 53 domain **without hardcoding server IPs or hitting CORS issues**.

---

## ✨ Features

- **5-item Café Menu** automatically seeded into MongoDB (`menuitems` collection) on first startup:
  - ☕ Masala Chai — ₹60
  - 🥪 Paneer Sandwich — ₹120
  - 🥤 Cold Coffee — ₹150
  - 🍔 Veg Burger — ₹130
  - 🍫 Chocolate Brownie — ₹110
- **Interactive Cart & Order Flow:** Add/remove quantities, live subtotal & total calculation, customer name validation, and order confirmation modal with order ID.
- **Persistent MongoDB Storage:** All placed orders are stored in the `orders` collection with auto-incremented `orderId`, item breakdown, total, status, and timestamp.
- **Built-in API Docs (`/docs`):** Live interactive API explorer showing menu/order counts from MongoDB and **"Try it"** buttons.
- **Database-Aware Health Check (`/health`):** Returns HTTP `200` only when both Express and MongoDB are connected (HTTP `503` if MongoDB is disconnected), making it ideal for ALB Target Group health checks.

---

## 📁 Project Structure

```text
.
├── docker-compose.yml          # Orchestrates mongo, backend, and frontend containers
├── README.md
├── backend/
│   ├── Dockerfile              # Node 20 Alpine image exposing port 5000
│   ├── .dockerignore
│   ├── .env.example            # Environment variable template
│   ├── package.json
│   ├── package-lock.json
│   └── server.js               # Express API, Mongoose schemas, /health, /docs
└── frontend/
    ├── Dockerfile              # Nginx Alpine image exposing port 80
    ├── nginx.conf              # Static hosting + reverse proxy to backend:5000
    ├── index.html              # Café UI
    ├── style.css               # Responsive styling
    └── app.js                  # Cart state, API calls, UI hints
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/menu` | Fetch all menu items sorted by `id` |
| `POST` | `/api/orders` | Validate items, compute total server-side, and save order to MongoDB |
| `GET` | `/api/orders` | List all placed orders (newest first) |
| `GET` | `/health` | Service + MongoDB connection check (`200 ok` / `503 error`) |
| `GET` | `/docs` | Interactive HTML API documentation page |

### Example `POST /api/orders` Request
```json
{
  "customerName": "Vaibhav",
  "items": [
    { "id": 1, "quantity": 2 },
    { "id": 3, "quantity": 1 }
  ]
}
```

### Example `201 Created` Response
```json
{
  "success": true,
  "message": "Order placed!",
  "data": {
    "orderId": 1,
    "customerName": "Vaibhav",
    "items": [
      { "id": 1, "name": "Masala Chai", "price": 60, "emoji": "☕", "quantity": 2, "subtotal": 120 },
      { "id": 3, "name": "Cold Coffee", "price": 150, "emoji": "🥤", "quantity": 1, "subtotal": 150 }
    ],
    "total": 270,
    "status": "Received",
    "placedAt": "2026-12-01T12:00:00.000Z"
  }
}
```

---

## 🐳 Docker & Containerization

`docker-compose.yml` defines three services connected on a shared Docker bridge network:

1. **`mongo` (`coffee-cafe-mongo`)**
   - Uses official `mongo:7` image
   - Persists database files in named volume `mongo_data:/data/db`
   - Includes a `mongosh` healthcheck (`db.adminCommand('ping')`)
2. **`backend` (`coffee-cafe-backend`)**
   - Built from `backend/Dockerfile` (`node:20-alpine`)
   - Waits for `mongo` to pass its healthcheck (`condition: service_healthy`) and also includes a 3-second connection retry loop in `server.js`
   - Reads `MONGO_URI=mongodb://mongo:27017/coffeecafe`
3. **`frontend` (`coffee-cafe-frontend`)**
   - Built from `frontend/Dockerfile` (`nginx:alpine`)
   - Exposes port `80` and proxies `/api/`, `/health`, and `/docs` to `http://backend:5000`

### Auto-Start on Reboot
- Every service in `docker-compose.yml` is configured with `restart: always`.
- On EC2, enabling the Docker daemon with `sudo systemctl enable docker` ensures Docker starts on instance boot and automatically brings all 3 containers back up.

---

## 💻 Run Locally

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) and Docker Compose (`docker compose`)

### Start the Stack
```bash
git clone <your-repo-url>
cd <repo-folder>
docker compose up -d --build
```

### Verify
- **Web App:** `http://localhost`
- **API Docs:** `http://localhost/docs`
- **Health Check:** `http://localhost/health`
- **Container Status:** `docker compose ps`

### Inspect MongoDB Data
```bash
docker exec -it coffee-cafe-mongo mongosh coffeecafe --eval "db.orders.find().pretty()"
```

---

## ☁️ AWS Deployment Architecture (EC2 + ALB + ASG)

### 1. EC2 Setup (`t2.micro` / `t3.micro`)
Launch a Free-Tier eligible Ubuntu / Amazon Linux EC2 instance, then install Docker & Compose:

```bash
# Ubuntu example
sudo apt-get update -y
sudo apt-get install -y docker.io docker-compose-v2 git
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker ubuntu
```

*(Recommended on 1 GB RAM `t2.micro`/`t3.micro` instances)* Add 1 GB swap before building:
```bash
sudo fallocate -l 1G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

Clone and launch:
```bash
git clone <your-repo-url>
cd <repo-folder>
sudo docker compose up -d --build
```

### 2. Security Group Configuration
- **ALB Security Group:**
  - Inbound: `HTTP (80)` from `0.0.0.0/0`
- **EC2 Security Group:**
  - Inbound: `HTTP (80)` from **ALB Security Group** (or `0.0.0.0/0` for direct EC2 Public/Elastic IP testing)
  - Inbound: `SSH (22)` from **My IP** only
  - *Keep port `27017` closed publicly — access MongoDB via `docker exec` or an SSH tunnel.*

### 3. Application Load Balancer (ALB)
- **Listener:** HTTP `80` → forwards to Target Group
- **Target Group:** Instance target on port `80`
- **Health Check Path:** `/health` (verifies Nginx → Express → MongoDB end-to-end)

### 4. Auto Scaling Group (ASG)
- Create an **AMI** from the configured EC2 instance (with Docker enabled on boot and containers running with `restart: always`).
- Create a **Launch Template** using that AMI (`t2.micro` / `t3.micro`) and the EC2 Security Group.
- Create an **ASG** across at least 2 Availability Zones, attached to the ALB Target Group:
  - **Min:** `1` | **Desired:** `1` | **Max:** `2`
  - **Scaling Policy:** Target Tracking on **Average CPU Utilization** (e.g., `60%`)

---

## 💰 Cost Optimization

- **Free-Tier Compute:** Uses `t2.micro` / `t3.micro` instances.
- **Minimal Footprint:** Lightweight Alpine images (`node:20-alpine`, `nginx:alpine`) keep memory/disk usage low.
- **Single-Host Containerized DB:** Running MongoDB as a Docker container avoids separate managed DB charges for a demo/dev assignment.
- **Controlled Scaling:** ASG `Min = 1`, `Max = 2` with CPU target tracking prevents over-provisioning during idle traffic while still handling spikes.

---

## 📝 Assumptions & Design Decisions

1. **Database Choice (MongoDB):** Chosen over MySQL/InfluxDB because the café order payload is JSON-document structured and pairs naturally with Node.js/Mongoose.
2. **Database Scope in ASG:** MongoDB runs locally inside a Docker container with a named volume (`mongo_data`) on each EC2 instance for simplicity and cost optimization. In a multi-instance production ASG setup, instances would point `MONGO_URI` to a shared external database (such as MongoDB Atlas or a dedicated DB server) so orders remain consistent across all scaled instances.
3. **Server-Side Price Calculation:** The frontend sends only `{ id, quantity }`; the backend looks up authoritative prices in MongoDB to prevent client-side price tampering.
4. **Rebuilding After Code Updates:** Because Docker images bake application files at build time, updates pulled via `git pull` on EC2 require `docker compose up -d --build` to take effect.

---

## 🔧 Troubleshooting Guide

### 1. App Not Accessible in Browser
- **Check EC2 Security Group:** Ensure inbound rule allows **HTTP (`80`)** from `0.0.0.0/0` (on ALB) and from the ALB Security Group (on EC2).
- **Check Network ACLs & Route Tables:** Ensure subnets are public with an Internet Gateway (`0.0.0.0/0 -> igw-...`) for the ALB/public EC2.
- **Check Containers:** Run `docker compose ps` on EC2 to verify `coffee-cafe-frontend` and `coffee-cafe-backend` are `Up`.

### 2. Container Running, But Port Not Reachable
- **Check Port Binding:** Verify `docker compose ps` shows `0.0.0.0:80->80/tcp` and not only an internal container port.
- **Check Local Loopback on EC2:** Run `curl -I http://localhost` and `curl http://localhost/health` inside EC2.
  - If `curl` works on EC2 but fails from your browser, the issue is **AWS Security Group / NACL / Firewall**, not Docker.
  - If `curl` fails on EC2, inspect container logs with `docker compose logs -f frontend backend`.
- **Check OS Firewall:** If `ufw` is enabled on Ubuntu, allow port `80` (`sudo ufw allow 80`).

### 3. ALB Health Check Failures (`Unhealthy` Targets)
- **Wrong Health Check Path or Port:** Ensure Target Group checks port `80` on path `/health` (or `/`), and `frontend/nginx.conf` is proxying `/health` to `backend:5000/health`.
- **MongoDB Disconnected (`503` on `/health`):** Check `docker compose logs backend mongo`. If `coffee-cafe-mongo` failed to start (e.g., out of memory on `t2.micro` without swap), `/health` intentionally returns `503`, causing ALB to mark the target unhealthy.
- **Security Group Mismatch:** Ensure the EC2 Security Group allows port `80` traffic **from the ALB's Security Group**, not just from your personal IP.
- **Slow Cold Start:** Increase the Target Group health check **Grace Period** on ASG (e.g., `120–180s`) so Docker + MongoDB finish booting before ALB marks a new instance unhealthy.
