# PG Manager 🏠

> **Being rewritten (December 2026)** as one Next.js app on Vercel, with several PGs per account, rent and payment tracking, and a daily meal count for the cook. See [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md) for progress and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the design. The Angular + Spring Boot app described below is kept on the `legacy-angular-spring` branch, and its folders stay in `main` until the rewrite is complete.

**A comprehensive web-based management system for Paying Guest accommodations**

[![Live Demo](https://img.shields.io/badge/Live-Demo-blue?style=for-the-badge&logo=render)](https://pgmanager.onrender.com)
[![Frontend](https://img.shields.io/badge/Frontend-Angular%2020-red?style=flat-square&logo=angular)](./pg-mgmt-frontend)
[![Backend](https://img.shields.io/badge/Backend-Spring%20Boot%203-green?style=flat-square&logo=spring)](./pg-mgmt-backend)
[![Database](https://img.shields.io/badge/Database-MongoDB-darkgreen?style=flat-square&logo=mongodb)](https://www.mongodb.com/)

> Streamline tenant management, room allocations, meal tracking, and financial operations with an intuitive admin dashboard and tenant self-service portal.

---

## ✨ Features

### 🔐 **Authentication & Security**
- Google OAuth 2.0 for both admins and tenants
- JWT-based session management
- Role-based access control (Admin vs Tenant views)

### 🎨 **User Experience**
- **Responsive Design** - Seamless mobile and desktop experience
- **Light/Dark Mode** - Automatic theme switching based on system preference
- **Progressive Web App** ready architecture

### 👨‍💼 **Admin Dashboard**
- **Home Overview** - Real-time statistics for occupancy, meal preferences, and due payments
- **Room Management** - Configure rooms, floors, capacity, and view allocations
- **Tenant Management** - Add/edit tenants, assign rooms, track renewal dates
- **Setup Portal** - Bulk room creation, capacity updates, room deletion
- **Analytics & Reports** - Historical charts for meal counts and bed allocations

### 👤 **Tenant Portal**
- **Profile Management** - Update contact info, meal preferences, continuous stay settings
- **Meal Status Toggle** - Mark unavailability for specific meals
- **Room Details** - View current room assignment and renewal information

### 📊 **Operational Features**
- Automatic payment due tracking with renewal date monitoring
- Daily meal preparation counts (Veg/Non-Veg/Total)
- Room capacity vs allocation tracking
- Scheduled snapshots for trend analysis

---

## 🖼️ Screenshots

<details>
<summary><strong>Click to view screenshots</strong></summary>

### Landing Page
<img src="assets/landing.png" alt="Landing Page" width="600">

### Admin Dashboard - Home
<img src="assets/admin-home.png" alt="Admin Home - Light Mode" width="600">
<img src="assets/admin-home-dark.png" alt="Admin Home - Dark Mode" width="600">

### Room & Tenant Management
<img src="assets/admin-rooms.png" alt="Rooms View" width="600">
<img src="assets/admin-tenants.png" alt="Tenants Management" width="600">

### Analytics
<img src="assets/admin-report.png" alt="Reports & Charts" width="600">

### Tenant Profile
<img src="assets/user-profile.png" alt="Tenant Self-Service Portal" width="600">

*Features: Meal status toggle for meal unavailability, continuous stay toggle for auto-renewal planning*

</details>

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    PG Manager Platform                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐      ┌──────────────┐     ┌─────────────┐ │
│  │   Angular    │◄────►│  Spring Boot │◄───►│   MongoDB   │ │
│  │   Frontend   │ REST │    Backend   │ JPA │   Database  │ │
│  │              │ API  │              │     │             │ │
│  └──────────────┘      └──────────────┘     └─────────────┘ │
│         │                      │                     │      │
│    Material UI          JWT + OAuth            Collections: │
│    Charts.js            Scheduler              - tenants    │
│    RxJS                 Actuator               - rooms      │
│                                                - admins     │
│                                                - stats      │
└─────────────────────────────────────────────────────────────┘
```

### Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Frontend** | Angular | 20.3 |
| | Angular Material | 20.2 |
| | Chart.js | 4.5 |
| | TypeScript | 5.9 |
| **Backend** | Spring Boot | 3.5 |
| | Java | 21 |
| | Spring Security | 3.5 |
| | MongoDB Driver | Latest |
| **Database** | MongoDB | 6+ |
| **Auth** | Google OAuth 2.0 | - |
| **Deployment** | Render.com | - |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18.19+ and npm 9+
- **Java** 21 (OpenJDK or Oracle JDK)
- **MongoDB** 6+ instance (local or [MongoDB Atlas](https://cloud.mongodb.com))
- **Google OAuth** client credentials

### Local Development

#### 1. Clone Repository
```bash
git clone https://github.com/harikiranvusirikala/pg-mgmt.git
cd pg-mgmt
```

#### 2. Setup Backend
```bash
cd pg-mgmt-backend

# Create application.yml (see backend README for template)
cp src/main/resources/application.yml.example src/main/resources/application.yml

# Configure MongoDB URI, JWT secret, Google OAuth client ID
# Edit application.yml with your credentials

# Run backend
./gradlew bootRun
# Backend will run on http://localhost:8080
```

#### 3. Setup Frontend
```bash
cd pg-mgmt-frontend

# Install dependencies
npm install

# Update environment.ts with backend URL and Google client ID
# src/environments/environment.ts

# Run development server
npm start
# Frontend will run on http://localhost:4200
```

#### 4. Access Application
- **Frontend:** http://localhost:4200
- **Backend API:** http://localhost:8080
- **Health Check:** http://localhost:8080/actuator/health

---

## 📦 Production Deployment

### Deploy to Render.com (Recommended)

This repository includes `render.yaml` for automated deployment via Render Blueprints.

#### Step 1: Fork Repository
```bash
# Fork this repository to your GitHub account
# Update render.yaml with your repository URL
```

#### Step 2: Configure Google OAuth
1. Visit [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing
3. Navigate to **APIs & Services** → **Credentials**
4. Create **OAuth 2.0 Client ID** (Web application)
5. Add authorized JavaScript origins:
   - Development: `http://localhost:4200`
   - Production: `https://your-app-name.onrender.com`
6. Copy the **Client ID**

#### Step 3: Setup MongoDB Atlas
1. Create account at [MongoDB Atlas](https://cloud.mongodb.com)
2. Create a new cluster (Free M0 tier available)
3. In **Database Access**, create a database user
4. In **Network Access**, whitelist Render IPs:
   - Go to your Render backend service (to be done after Step 5) → **Connect** tab
   - Copy the outbound IPs shown
   - Add them to MongoDB Network Access whitelist

<img src="assets/render-backend-ips.png" alt="Render Backend IPs" width="600">

5. Create database `pg_mgmt` with collections:
   - `admins`
   - `tenants`
   - `rooms`
   - `allocation_stats`
   - `meal_stats`

6. Get connection string: **Clusters** → **Connect** → **Connect your application**
   ```
   mongodb+srv://<username>:<password>@cluster.mongodb.net/pg_mgmt
   ```

#### Step 4: Update Frontend Configuration
Edit `pg-mgmt-frontend/src/environments/environment.prod.ts`:
```typescript
export const environment = {
  production: true,
  apiBaseUrl: 'https://your-backend-name.onrender.com',
  googleClientId: 'your-google-client-id.apps.googleusercontent.com',
};
```

#### Step 5: Deploy via Render Blueprint
1. Login to [Render.com](https://render.com)
2. Click **New** → **Blueprint**
3. Connect your forked GitHub repository
4. Render will auto-detect `render.yaml`
5. Set environment variables for backend:
   - `SPRING_DATA_MONGODB_URI`: MongoDB connection string
   - `JWT_SECRET`: Random 32+ character secret
   - `GOOGLE_OAUTH_CLIENT_ID`: Google OAuth client ID
   - `APP_CORS_ALLOWED_ORIGINS`: Frontend URL (e.g., `https://pgmanager.onrender.com`)

6. Deploy! Render will:
   - Build Angular frontend → static site
   - Build Spring Boot backend → Docker container
   - Deploy both with auto-scaling

#### Step 6: Keep Backend Alive (Optional)
Render free tier spins down after 15 minutes of inactivity. To prevent cold starts:

1. Sign up at [UptimeRobot](https://uptimerobot.com)
2. Create HTTP(s) monitor:
   - **URL:** `https://your-backend.onrender.com/actuator/health/liveness`
   - **Interval:** 10 minutes
3. Your backend will stay warm 24/7

---

## 📖 Documentation

- **Frontend README:** [pg-mgmt-frontend/README.md](./pg-mgmt-frontend/README.md)
- **Backend README:** [pg-mgmt-backend/README.md](./pg-mgmt-backend/README.md)
- **Actuator Monitoring:** [pg-mgmt-backend/ACTUATOR.md](./pg-mgmt-backend/ACTUATOR.md)

---

## 🎯 Use Cases

### Single PG Deployment (Current Architecture)
Perfect for individual PG owners managing one property.

### Multi-Tenant Deployment (Roadmap)
For property management companies handling multiple PGs:
- Shared codebase with organization isolation
- Subdomain routing (e.g., `sunshine.pgmanager.com`)
- Centralized billing and analytics

<!-- See the [Multi-Tenant Strategy Guide](#) for implementation details. -->

### Fork-Based Deployment
For clients needing:
- Complete data isolation
- Custom features
- Regulatory compliance (HIPAA, GDPR)
- White-label branding

**Steps:**
1. Fork this repository
2. Customize branding and features
3. Deploy separately with dedicated MongoDB
4. Sync updates from upstream as needed

---

## 🔐 Security

- **Authentication:** Google OAuth 2.0 with JWT tokens
- **Authorization:** Role-based access (Admin/Tenant separation)
- **Data Protection:** HTTPS in production, JWT secrets never committed
- **API Security:** CORS whitelist, rate limiting ready
- **Monitoring:** Spring Boot Actuator health checks + Prometheus metrics

### Security Best Practices
```yaml
# Never commit these secrets!
JWT_SECRET=<random-32-char-string>
MONGODB_URI=<connection-with-credentials>
GOOGLE_CLIENT_ID=<oauth-client-id>
```

Store secrets in:
- Render environment variables (production)
- `application.yml` (local, gitignored)
- Environment variables (CI/CD pipelines)

---

## 🧪 Testing

### Frontend
```bash
cd pg-mgmt-frontend
npm test              # Unit tests (Karma)
npm run build         # Production build validation
```

### Backend
```bash
cd pg-mgmt-backend
./gradlew test        # Unit & integration tests
./gradlew bootJar     # Package validation
```

---

## 🤝 Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 👨‍💻 Author

**Hari Kiran Vusirikala**

- GitHub: [@harikiranvusirikala](https://github.com/harikiranvusirikala)
- LinkedIn: [Connect with me](https://www.linkedin.com/in/hari-kiran-vusirikala/)

---

## 🙏 Acknowledgments

- [Angular Team](https://angular.io) for the amazing framework
- [Spring Boot](https://spring.io/projects/spring-boot) for robust backend capabilities
- [MongoDB](https://www.mongodb.com) for flexible NoSQL storage
- [Render.com](https://render.com) for seamless deployment
- [Material Design](https://material.angular.io) for beautiful UI components

---

## 📞 Support

Having issues? Check:

1. [Frontend README](./pg-mgmt-frontend/README.md) for setup help
2. [Backend README](./pg-mgmt-backend/README.md) for configuration guides
3. [GitHub Issues](https://github.com/harikiranvusirikala/pg-mgmt/issues) for bug reports
4. [Live Demo](https://pgmanager.onrender.com) to see it in action

---

<p align="center">Made with ❤️ for PG Managers everywhere</p>
