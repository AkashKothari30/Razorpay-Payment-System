# Razorpay Payment System

A full-stack course enrollment and payment application built using **Java, Spring Boot, Razorpay, Apache Kafka, and JavaScript**.

Users can explore available courses, enter their details, create payment orders, and complete payments securely through Razorpay Checkout.

## 🚀 Live Demo

- **Frontend:** https://razorpay-payment-system-ui.vercel.app/
- **Backend API:** https://razorpay-payment-system-bs0i.onrender.com
- **GitHub:** https://github.com/AkashKothari30/Razorpay-Payment-System

## ✨ Features

- Dynamic course listing through REST APIs.
- Student name and email collection.
- Razorpay payment order creation.
- Secure payment checkout integration.
- Server-side payment signature verification.
- Event-driven enrollment notification using Apache Kafka.
- Separate Payment and Notification services.
- Responsive frontend interface.
- Dockerfiles for backend services.
- Environment-based configuration for sensitive credentials.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Backend | Java 21, Spring Boot |
| Frontend | HTML, CSS, JavaScript |
| Payment Gateway | Razorpay |
| Messaging | Apache Kafka |
| Containerization | Docker |
| Deployment | Render, Vercel |
| Build Tool | Maven |
| Version Control | Git, GitHub |

## 🏗️ Project Architecture

```text
                Student
                   |
                   v
             Frontend UI
          (HTML, CSS, JS)
                   |
                   v
             PaymentService
             (Spring Boot)
                   |
          +--------+--------+
          |                 |
          v                 v
      Razorpay           Kafka
      Checkout             |
                            v
                   NotificationService
                     (Spring Boot)
                            |
                            v
                      Email Service
```

## 📂 Project Structure

```text
Razorpay-Payment-System/
│
├── PaymentService/
│   └── PaymentService/
│       ├── src/
│       ├── pom.xml
│       └── Dockerfile
│
├── NotificationService/
│   └── NotificationService/
│       ├── src/
│       ├── pom.xml
│       └── Dockerfile
│
├── UI (2)/
│   └── UI/
│       ├── index.html
│       ├── style.css
│       └── app.js
│
└── docker-compose.yml
```

## 🔗 Backend API Endpoints

Base URL:

`https://razorpay-payment-system-bs0i.onrender.com`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/courses` | Fetch available courses |
| GET | `/api/config` | Fetch public Razorpay configuration |
| POST | `/api/payments/orders` | Create payment order |
| POST | `/api/payments/verify` | Verify payment signature |

## ⚙️ Local Setup

### 1. Clone Repository

```bash
git clone https://github.com/AkashKothari30/Razorpay-Payment-System.git
cd Razorpay-Payment-System
```

### 2. Configure Environment Variables

Configure these variables in your local environment:

```properties
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
MAIL_USERNAME=your_email
MAIL_PASSWORD=your_email_app_password
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
CORS_ALLOWED_ORIGINS=http://localhost:5500
```

Never commit actual credentials or secret keys to GitHub.

### 3. Start Kafka

```bash
docker compose up -d
```

### 4. Run PaymentService

```bash
cd PaymentService/PaymentService
mvn spring-boot:run
```

### 5. Run NotificationService

Open another terminal:

```bash
cd NotificationService/NotificationService
mvn spring-boot:run
```

### 6. Run Frontend

Open `UI (2)/UI/index.html` using VS Code Live Server.

## ☁️ Deployment

- **Frontend:** Deployed on Vercel.
- **Payment Backend:** Deployed on Render.
- **Notification Service:** Dockerized; cloud deployment and notification delivery require separate configuration.
- **Payment Gateway:** Razorpay integration.

## 🔐 Security

- Payment signatures are verified on the backend.
- Razorpay secret credentials are stored using environment variables.
- Public Razorpay Key ID is used by the frontend checkout.
- Sensitive credentials must never be exposed in frontend code or GitHub.

## 👨‍💻 Author

**Akash Kothari**

- GitHub: https://github.com/AkashKothari30
- LinkedIn: https://www.linkedin.com/in/akash-kothari-94b1bb301/

---

*Built as a full-stack backend-focused project to demonstrate REST API development, payment gateway integration, event-driven architecture, and cloud deployment.*
