# Ecommerce API with NestJS

A comprehensive ecommerce API built with NestJS following SOLID principles, featuring user management, product catalog, order processing, and admin functionality.

## 🚀 Features

- **User Management**: Registration, authentication, profile management
- **Product Catalog**: CRUD operations, search, filtering, categories
- **Order Management**: Order processing, status tracking, payment integration
- **Shopping Cart**: Add/remove items, quantity management
- **Review System**: Product reviews and ratings
- **Admin Panel**: Dashboard, analytics, bulk operations
- **Security**: JWT authentication, role-based access control, input validation
- **Documentation**: Swagger/OpenAPI documentation

## 🏗️ Architecture

This project follows SOLID principles:

- **Single Responsibility Principle (SRP)**: Each class has one reason to change
- **Open/Closed Principle (OCP)**: Open for extension, closed for modification
- **Liskov Substitution Principle (LSP)**: Subtypes are substitutable
- **Interface Segregation Principle (ISP)**: Clients depend only on interfaces they use
- **Dependency Inversion Principle (DIP)**: High-level modules don't depend on low-level modules

## 📁 Project Structure

```
src/
├── common/                 # Shared utilities and interfaces
│   ├── entities/          # Base entities
│   ├── interfaces/        # Repository and service interfaces
│   └── services/          # Common services (email, file, logger)
├── config/                # Configuration files
├── modules/               # Feature modules
│   ├── auth/             # Authentication and authorization
│   ├── users/            # User management
│   ├── products/         # Product catalog
│   ├── categories/       # Category management
│   ├── orders/           # Order processing
│   ├── reviews/          # Review system
│   ├── cart/             # Shopping cart
│   └── admin/            # Admin functionality
└── main.ts               # Application entry point
```

## 🛠️ Technologies

- **Framework**: NestJS
- **Database**: PostgreSQL with TypeORM
- **Authentication**: JWT with Passport
- **Validation**: class-validator
- **Documentation**: Swagger/OpenAPI
- **Testing**: Jest
- **Email**: Nodemailer
- **File Upload**: Multer
- **Logging**: Winston

## 📋 Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- Redis (optional, for caching)

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ecommerce-nestjs
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   ```bash
   cp env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   # Database
   DB_HOST=localhost
   DB_PORT=5432
   DB_USERNAME=postgres
   DB_PASSWORD=your_password
   DB_NAME=ecommerce

   # JWT
   JWT_SECRET=your-super-secret-jwt-key
   JWT_REFRESH_SECRET=your-super-secret-jwt-refresh-key

   # Email
   SMTP_HOST=smtp.gmail.com
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password
   ```

4. **Database Setup**
   ```bash
   # Create database
   createdb ecommerce

   # Run migrations (if using migrations)
   npm run migration:run
   ```

5. **Start the application**
   ```bash
   # Development
   npm run start:dev

   # Production
   npm run build
   npm run start:prod
   ```

## 📚 API Documentation

Once the application is running, you can access the Swagger documentation at:
```
http://localhost:3000/api/docs
```

## 🔐 Authentication

The API uses JWT-based authentication with the following endpoints:

- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/forgot-password` - Request password reset
- `POST /api/v1/auth/reset-password` - Reset password
- `GET /api/v1/auth/profile` - Get user profile

## 👥 User Roles

- **CUSTOMER**: Can browse products, place orders, write reviews
- **ADMIN**: Full access to all features, including admin panel
- **MODERATOR**: Can manage products and moderate reviews

## 🛍️ Core Features

### Products
- `GET /api/v1/products` - List products with pagination and filtering
- `GET /api/v1/products/:id` - Get product details
- `POST /api/v1/products` - Create product (Admin only)
- `PUT /api/v1/products/:id` - Update product (Admin only)
- `DELETE /api/v1/products/:id` - Delete product (Admin only)

### Categories
- `GET /api/v1/categories` - List categories
- `GET /api/v1/categories/tree` - Get category tree structure
- `POST /api/v1/categories` - Create category (Admin only)

### Orders
- `GET /api/v1/orders` - List orders (Admin only)
- `POST /api/v1/orders` - Create order
- `PUT /api/v1/orders/:id` - Update order status (Admin only)

### Cart
- `GET /api/v1/cart` - Get user cart
- `POST /api/v1/cart/items` - Add item to cart
- `PUT /api/v1/cart/items/:id` - Update cart item
- `DELETE /api/v1/cart/items/:id` - Remove item from cart

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 📦 Scripts

```bash
# Development
npm run start:dev          # Start in development mode
npm run start:debug        # Start in debug mode

# Production
npm run build              # Build the application
npm run start:prod         # Start in production mode

# Database
npm run migration:generate # Generate migration
npm run migration:run      # Run migrations
npm run migration:revert   # Revert last migration

# Code quality
npm run lint               # Run ESLint
npm run format             # Format code with Prettier
```

## 🔧 Configuration

### Database Configuration
The application uses TypeORM with PostgreSQL. Configure your database connection in the `.env` file.

### JWT Configuration
Set your JWT secrets and expiration times in the `.env` file:
```env
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

### Email Configuration
Configure SMTP settings for email notifications:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## 🚀 Deployment

### Docker Deployment
```bash
# Build Docker image
docker build -t ecommerce-api .

# Run container
docker run -p 3000:3000 ecommerce-api
```

### Environment Variables for Production
Make sure to set appropriate environment variables for production:
- Use strong JWT secrets
- Configure production database
- Set up proper email service
- Configure CORS origins
- Set up SSL certificates

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions, please open an issue in the repository.

## 🔄 Version History

- **v1.0.0**: Initial release with core ecommerce functionality
- Features: User management, product catalog, order processing, authentication

---

Built with ❤️ using NestJS and following SOLID principles. 