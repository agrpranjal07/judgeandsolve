# Deployment Guide

## Current Production Architecture

```
┌─────────────────┐    ┌─────────────────────────────────────┐
│   Frontend      │    │        AWS EC2 Instance             │
│   (Vercel)      │────│  ┌─────────────┐ ┌─────────────────┐ │
│                 │    │  │ Express     │ │  Judge Service  │ │
│ judgeandsolve.  │    │  │ Server      │ │  (Port 4001)    │ │
│ me              │    │  │ (Port 4000) │ │                 │ │
└─────────────────┘    │  └─────────────┘ └─────────────────┘ │
                       │           │                         │
                       │    ┌─────────────┐                  │
                       │    │   Nginx     │                  │
                       │    │ Reverse     │                  │
                       │    │   Proxy     │                  │
                       │    └─────────────┘                  │
                       └─────────────────────────────────────┘
                                      │                      
                       ┌─────────────────┐              
                       │     NeonDB      │              
                       │   PostgreSQL    │              
                       │   (Managed)     │              
                       └─────────────────┘              
```

## Current Deployment Status

### ✅ **Working Components**
- **Frontend**: Deployed on Vercel with custom domain
- **Backend**: Single EC2 instance with Docker containers
- **Database**: NeonDB PostgreSQL (managed cloud database)
- **Container Registry**: AWS ECR for Docker images
- **Reverse Proxy**: Nginx for request routing
- **Queue System**: Redis + BullMQ running on EC2

### 🚧 **In Progress**
- **SSL Certificate**: Let's Encrypt integration
- **Environment Configuration**: Production vs development configs
- **Process Management**: PM2 for application monitoring
- **Basic Logging**: Winston for application logs

## Frontend Deployment (Current)

### Platform: Vercel
- **Domain**: judgeandsolve.me ✅
- **SSL**: Automatic HTTPS ✅ 
- **CDN**: Global edge network ✅
- **Build**: Automatic on git push ✅
- **Environment Variables**: Configured ✅

### Current Environment Configuration
```bash
# Production (Vercel)
NEXT_PUBLIC_API_BASE_URL=https://api.judgeandsolve.me/api/v1
NEXT_PUBLIC_ENVIRONMENT=production

# Development
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_ENVIRONMENT=development
```

## Backend Deployment (Current)

### Platform: AWS EC2 Single Instance
- **Instance Type**: t3.medium (2 vCPU, 4GB RAM)
- **Operating System**: Ubuntu 22.04 LTS
- **Container Runtime**: Docker + Docker Compose
- **Reverse Proxy**: Nginx
- **Process Manager**: PM2 (planned)
- **Container Registry**: AWS ECR

### Current Deployment Process

#### 1. Manual Deployment Steps
```bash
# 1. Build Docker images locally
docker build -t judgeandsolve-server ./server
docker build -t judgeandsolve-judge ./judge-service

# 2. Tag and push to ECR
aws ecr get-login-password --region ap-south-1 | docker login --username AWS --password-stdin your-account.dkr.ecr.ap-south-1.amazonaws.com

docker tag judgeandsolve-server:latest your-account.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-server:latest
docker tag judgeandsolve-judge:latest your-account.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-judge:latest

docker push your-account.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-server:latest  
docker push your-account.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-judge:latest

# 3. Deploy on EC2
ssh -i your-key.pem ubuntu@your-ec2-ip
docker pull your-account.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-server:latest
docker pull your-account.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-judge:latest
docker-compose up -d
```

#### 2. Current Server Configuration
```bash
# EC2 Instance Setup
- Ubuntu 22.04 LTS
- Docker & Docker Compose installed
- Nginx reverse proxy configured
- Security Group: HTTP (80), HTTPS (443), SSH (22)
- Redis server for BullMQ queue
```

#### 3. Production Environment Variables
```bash
# Server .env
NODE_ENV=production
PORT=4000
DATABASE_URL=your-neondb-connection-string
JWT_SECRET=your-production-jwt-secret
REDIS_URL=redis://localhost:6379

# Judge Service .env  
NODE_ENV=production
PORT=4001
```

## Future Production Enhancements

### Phase 1: Automation & CI/CD
```bash
# GitHub Actions workflow for:
- Automated testing on PR
- Docker image building  
- ECR deployment
- EC2 deployment automation
- Health checks and rollback
```

### Phase 2: Scalability & Reliability
```bash
# Infrastructure improvements:
- Application Load Balancer
- Auto Scaling Groups
- Multi-AZ deployment
- RDS for database (if needed)
- ElastiCache for Redis clustering
```

### Phase 3: Monitoring & Observability
```bash
# Advanced monitoring:
- AWS CloudWatch integration
- Sentry error tracking
- ELK stack for log aggregation
- Custom metrics and dashboards
- Automated alerts and notifications
```

# Create repositories
aws ecr create-repository --repository-name judgeandsolve-server
aws ecr create-repository --repository-name judgeandsolve-judge
```

### Docker Containerization

#### Build and Push Images
```bash
# Build server image
cd server
docker build -t judgeandsolve-server .
docker tag judgeandsolve-server:latest 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-server:latest
docker push 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-server:latest

# Build judge service image
cd ../judge-service
docker build -t judgeandsolve-judge .
docker tag judgeandsolve-judge:latest 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-judge:latest
docker push 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-judge:latest
```

#### Production docker-compose.yml
```yaml
version: '3.8'

services:
  server:
    image: 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-server:latest
    container_name: judgeandsolve-server
    ports:
      - "4000:4000"
    environment:
      - NODE_ENV=production
      - PORT=4000
      - DATABASE_URL=${DATABASE_URL}
      - JWT_SECRET=${JWT_SECRET}
      - REFRESH_SECRET=${REFRESH_SECRET}
      - CLIENT_URL=${CLIENT_URL}
      - JUDGE_SERVICE_URL=http://judge:4001
      - OAUTH_GITHUB_CLIENT_ID=${OAUTH_GITHUB_CLIENT_ID}
      - OAUTH_GITHUB_CLIENT_SECRET=${OAUTH_GITHUB_CLIENT_SECRET}
      - OAUTH_GOOGLE_CLIENT_ID=${OAUTH_GOOGLE_CLIENT_ID}
      - OAUTH_GOOGLE_CLIENT_SECRET=${OAUTH_GOOGLE_CLIENT_SECRET}
    restart: unless-stopped
    networks:
      - app-network

  judge:
    image: 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-judge:latest
    container_name: judgeandsolve-judge
    ports:
      - "4001:4001"
    environment:
      - NODE_ENV=production
      - PORT=4001
    restart: unless-stopped
    networks:
      - app-network

networks:
  app-network:
    driver: bridge
```

#### Environment Configuration (.env.prod)
```bash
# Server Configuration
NODE_ENV=production
PORT=4000
CLIENT_URL=https://judgeandsolve.me

# Database
DATABASE_URL=postgresql://user:password@host:5432/database

# JWT Secrets
JWT_SECRET=your-super-secure-jwt-secret-for-production
REFRESH_SECRET=your-super-secure-refresh-secret-for-production

# OAuth Credentials
OAUTH_GITHUB_CLIENT_ID=your-github-production-client-id
OAUTH_GITHUB_CLIENT_SECRET=your-github-production-client-secret
OAUTH_GOOGLE_CLIENT_ID=your-google-production-client-id
OAUTH_GOOGLE_CLIENT_SECRET=your-google-production-client-secret

# AI Service
GEMINI_API_KEY=your-gemini-api-key
```

### Nginx Configuration

#### SSL Setup with Let's Encrypt
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Get SSL certificates
sudo certbot --nginx -d api.judgeandsolve.me
```

#### Nginx Configuration (/etc/nginx/sites-available/judgeandsolve)
```nginx
# HTTP redirect to HTTPS
server {
    listen 80;
    server_name api.judgeandsolve.me;
    return 301 https://$server_name$request_uri;
}

# Main server configuration
server {
    listen 443 ssl http2;
    server_name api.judgeandsolve.me;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/api.judgeandsolve.me/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.judgeandsolve.me/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Main API proxy
    location / {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # CORS headers
        add_header Access-Control-Allow-Origin "https://judgeandsolve.me";
        add_header Access-Control-Allow-Credentials true;
        add_header Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS";
        add_header Access-Control-Allow-Headers "Authorization, Content-Type";
    }

    # Judge service proxy (internal)
    location /judge/ {
        proxy_pass http://localhost:4001/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health check endpoint
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }
}
```

#### Enable Nginx Configuration
```bash
sudo ln -s /etc/nginx/sites-available/judgeandsolve /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## Database Setup (NeonDB)

### Status: ✅ **CONFIGURED**
- **Provider**: NeonDB (Managed PostgreSQL)
- **Connection**: Automatic SSL
- **Backups**: Automated daily backups
- **Scaling**: Automatic connection pooling

### Connection Configuration
```bash
# Environment variable format
DATABASE_URL=postgresql://username:password@ep-hostname.region.aws.neon.tech/database?sslmode=require
```

## Deployment Process

### Automated Deployment Script
```bash
#!/bin/bash
# deploy.sh

set -e

echo "🚀 Starting deployment..."

# Pull latest images
echo "📥 Pulling latest images..."
docker pull 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-server:latest
docker pull 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-judge:latest

# Stop existing containers
echo "🛑 Stopping existing containers..."
docker-compose down

# Start new containers
echo "▶️ Starting new containers..."
docker-compose -f docker-compose.prod.yml up -d

# Health checks
echo "🏥 Running health checks..."
sleep 10
curl -f http://localhost:4000/health || exit 1
curl -f http://localhost:4001/health || exit 1

echo "✅ Deployment completed successfully!"
```

### GitHub Actions CI/CD (Optional)
```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ap-south-1

      - name: Build and push images
        run: |
          # Login to ECR
          aws ecr get-login-password | docker login --username AWS --password-stdin 471112932256.dkr.ecr.ap-south-1.amazonaws.com
          
          # Build and push server
          cd server
          docker build -t judgeandsolve-server .
          docker tag judgeandsolve-server:latest 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-server:latest
          docker push 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-server:latest
          
          # Build and push judge service
          cd ../judge-service
          docker build -t judgeandsolve-judge .
          docker tag judgeandsolve-judge:latest 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-judge:latest
          docker push 471112932256.dkr.ecr.ap-south-1.amazonaws.com/judgeandsolve-judge:latest

      - name: Deploy to EC2
        run: |
          # SSH and run deployment script
          ssh -o StrictHostKeyChecking=no -i ${{ secrets.EC2_SSH_KEY }} ubuntu@${{ secrets.EC2_HOST }} 'bash ~/deploy.sh'
```

## Monitoring & Maintenance

### Health Checks
```bash
# Application health
curl https://api.judgeandsolve.me/health

# Database connectivity
curl https://api.judgeandsolve.me/api/v1/health/db

# Judge service health
curl https://api.judgeandsolve.me/judge/health
```

### Log Management
```bash
# View application logs
docker-compose logs -f server
docker-compose logs -f judge

# System logs
sudo journalctl -f -u nginx
```

### SSL Certificate Renewal
```bash
# Auto-renewal (runs twice daily)
sudo systemctl enable certbot.timer

# Manual renewal
sudo certbot renew --dry-run
```

## Security Considerations

### Firewall Configuration
```bash
# UFW setup
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw enable
```

### Docker Security
- Run containers as non-root user
- Limit container resources
- Regular security updates for base images
- Network isolation between services

### Environment Security
- Store secrets in environment variables only
- Regular security patches for EC2 instance
- Restricted IAM permissions for AWS services
- Regular SSL certificate monitoring
