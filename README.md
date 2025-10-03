# JudgeAndSolve 🚀

> A modern online judge platform for coding problems with clean architecture and microservice design.

[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.18-green?logo=express)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue?logo=postgresql)](https://www.postgresql.org/)

## 🌟 **Live Demo**
- **Frontend**: [judgeandsolve.me](https://judgeandsolve.me) ✅
- **API**: Backend infrastructure deployed, configuration in progress 🚧

---

## ✨ **Features**

### ✅ **Production Ready**
- **Complete Authentication** - JWT, OAuth (GitHub/Google), role-based access
- **Problem Management** - CRUD operations with difficulty levels and tagging
- **Code Execution** - Isolated microservice supporting Python, C++, JavaScript  
- **Clean Architecture** - Repository pattern with service layer separation
- **Modern Frontend** - Next.js 14 with Tailwind CSS and Monaco Editor
- **Cloud Database** - PostgreSQL on NeonDB with optimized schema

### 🔄 **In Development** 
- **AI Code Reviews** - Google Gemini integration (infrastructure ready)
- **Real-time Updates** - WebSocket implementation planned
- **Advanced Analytics** - Enhanced user statistics and platform insights

---

## 🏗️ **Architecture**

```
Frontend (Vercel) → AWS EC2 (Express + Judge Service) → NeonDB PostgreSQL
                                ↓
                        Redis Queue (BullMQ)
```

**Design Patterns**: Repository Pattern, Clean Architecture, Microservices  
**Security**: JWT Authentication, Input Validation, SQL Injection Protection  
**Current Deployment**: Single EC2 Instance + Vercel, Container Ready for Scaling

---

## 📚 **Documentation**

| Document | Description |
|----------|------------|
| [**🚀 Development Setup**](docs/DEVELOPMENT.md) | Local development environment guide |
| [**🏗️ Architecture Guide**](docs/ARCHITECTURE.md) | Clean architecture and design patterns |
| [**📖 API Documentation**](docs/API.md) | Complete API reference with examples |
| [**🚢 Deployment Guide**](docs/DEPLOYMENT.md) | Production deployment on AWS + Vercel |
| [**📊 Current Status**](docs/STATUS.md) | Project progress and completion status |

---

## 🚀 **Quick Start**

```bash
# Clone repository
git clone https://github.com/agrpranjal07/judgeandsolve.git
cd judgeandsolve

# Install dependencies
cd client && npm install
cd ../server && npm install  
cd ../judge-service && npm install

# Setup environment (see docs/DEVELOPMENT.md for details)
cp client/sample.env client/.env
cp server/sample.env server/.env

# Start development servers
npm run dev:all  # or start each service individually
```

**Access**: Frontend at `http://localhost:3000`, API at `http://localhost:4000`

---

## 🛠️ **Tech Stack**

### **Frontend**
Next.js 14 • TypeScript • Tailwind CSS • Shadcn/ui • Zustand • Monaco Editor

### **Backend**  
Express.js • TypeScript • Clean Architecture • Repository Pattern • JWT Auth • Zod Validation

### **Database**
PostgreSQL • Sequelize ORM • NeonDB (Cloud) • 9 Tables with Relationships

### **Infrastructure**
Docker • AWS EC2 • AWS ECR • Vercel • Nginx • NeonDB • Redis

### **Supported Languages**
Python 3 • C++ (g++) • JavaScript (Node.js)

---

## 📈 **Project Status**

**Overall Completion**: 85% ✅  
**Production Ready**: Core functionality complete  
**Active Development**: AI features and advanced analytics

### **What's Working**
- ✅ User authentication and authorization
- ✅ Problem browsing and submission
- ✅ Code execution and testing  
- ✅ Admin dashboard and user management
- ✅ Responsive UI with modern design

### **What's Next**
- 🔄 CI/CD Pipeline with GitHub Actions
- 🔄 Auto-scaling and Load Balancing
- 🔄 Advanced Monitoring and Observability
- 🔄 AI-powered code reviews
- 🔄 Real-time submission updates  
- 🔄 Performance optimization

---

## 👥 **Contributing**

We welcome contributions! Please see our [Development Guide](docs/DEVELOPMENT.md) for setup instructions.

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Follow the architecture patterns** described in [Architecture Guide](docs/ARCHITECTURE.md)
4. **Submit a pull request** with clear description

---

## 📄 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🤝 **Support**

- **📧 Email**: [pranjal@example.com](mailto:pranjal@example.com)  
- **🐛 Issues**: [GitHub Issues](https://github.com/agrpranjal07/judgeandsolve/issues)
- **💬 Discussions**: [GitHub Discussions](https://github.com/agrpranjal07/judgeandsolve/discussions)

---

<div align="center">

**Built with ❤️ for the coding community**

[⭐ Star this repo](https://github.com/agrpranjal07/judgeandsolve) • [🍴 Fork it](https://github.com/agrpranjal07/judgeandsolve/fork) • [📖 Read the docs](docs/)

</div>
