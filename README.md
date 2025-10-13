# PG Manager 🏠

**A comprehensive web-based management system for Paying Guest accommodations**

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
- [Material Design](https://material.angular.io) for beautiful UI components

---

## 📞 Support

Having issues? Check:

1. [Frontend README](./pg-mgmt-frontend/README.md) for setup help
2. [Backend README](./pg-mgmt-backend/README.md) for configuration guides
3. [GitHub Issues](https://github.com/harikiranvusirikala/pg-mgmt/issues) for bug reports

---

<p align="center">Made with ❤️ for PG Managers everywhere</p>
