# Ecommerce API Documentation

## Overview
This document outlines the structure of a comprehensive ecommerce API built with NestJS following SOLID principles. The API provides full CRUD operations for managing products, users, orders, categories, and reviews.

## Architecture Principles (SOLID)

### 1. Single Responsibility Principle (SRP)
- Each service handles one specific domain
- Controllers only handle HTTP requests/responses
- DTOs handle data transfer validation
- Entities handle data persistence

### 2. Open/Closed Principle (OCP)
- Services are open for extension through interfaces
- New payment methods can be added without modifying existing code
- Repository pattern allows for different data sources

### 3. Liskov Substitution Principle (LSP)
- All repository implementations are interchangeable
- Payment service implementations can be swapped
- Base entity classes can be extended

### 4. Interface Segregation Principle (ISP)
- Specific interfaces for different operations
- Separate DTOs for different use cases
- Focused service interfaces

### 5. Dependency Inversion Principle (DIP)
- High-level modules depend on abstractions
- Dependency injection throughout the application
- Repository interfaces instead of concrete implementations

## Data Models

### 1. User Entity
```typescript
interface User {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: Address;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

enum UserRole {
  CUSTOMER = 'customer',
  ADMIN = 'admin',
  MODERATOR = 'moderator'
}
```

### 2. Product Entity
```typescript
interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  salePrice?: number;
  sku: string;
  stockQuantity: number;
  categoryId: string;
  images: string[];
  specifications: Record<string, any>;
  isActive: boolean;
  averageRating: number;
  totalReviews: number;
  createdAt: Date;
  updatedAt: Date;
}
```

### 3. Category Entity
```typescript
interface Category {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  image?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### 4. Order Entity
```typescript
interface Order {
  id: string;
  userId: string;
  orderNumber: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  shippingCost: number;
  total: number;
  shippingAddress: Address;
  billingAddress: Address;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  total: number;
}

enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded'
}

enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded'
}

enum PaymentMethod {
  CREDIT_CARD = 'credit_card',
  DEBIT_CARD = 'debit_card',
  PAYPAL = 'paypal',
  BANK_TRANSFER = 'bank_transfer'
}
```

### 5. Review Entity
```typescript
interface Review {
  id: string;
  userId: string;
  productId: string;
  rating: number;
  title: string;
  comment: string;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### 6. Cart Entity
```typescript
interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  total: number;
  createdAt: Date;
  updatedAt: Date;
}

interface CartItem {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  total: number;
}
```

## API Endpoints

### Authentication Endpoints
```
POST   /auth/register          - Register new user
POST   /auth/login             - User login
POST   /auth/logout            - User logout
POST   /auth/refresh           - Refresh access token
POST   /auth/forgot-password   - Request password reset
POST   /auth/reset-password    - Reset password
GET    /auth/profile           - Get user profile
PUT    /auth/profile           - Update user profile
```

### User Management Endpoints
```
GET    /users                  - Get all users (Admin only)
GET    /users/:id              - Get user by ID
PUT    /users/:id              - Update user
DELETE /users/:id              - Delete user
GET    /users/:id/orders       - Get user orders
```

### Product Endpoints
```
GET    /products               - Get all products (with pagination, filtering, sorting)
GET    /products/:id           - Get product by ID
POST   /products               - Create product (Admin only)
PUT    /products/:id           - Update product (Admin only)
DELETE /products/:id           - Delete product (Admin only)
GET    /products/search        - Search products
GET    /products/featured      - Get featured products
GET    /products/:id/reviews   - Get product reviews
```

### Category Endpoints
```
GET    /categories             - Get all categories
GET    /categories/:id         - Get category by ID
POST   /categories             - Create category (Admin only)
PUT    /categories/:id         - Update category (Admin only)
DELETE /categories/:id         - Delete category (Admin only)
GET    /categories/:id/products - Get products by category
```

### Order Endpoints
```
GET    /orders                 - Get all orders (Admin only)
GET    /orders/:id             - Get order by ID
POST   /orders                 - Create order
PUT    /orders/:id             - Update order status (Admin only)
DELETE /orders/:id             - Cancel order
GET    /orders/user/:userId    - Get user orders
POST   /orders/:id/confirm     - Confirm order
POST   /orders/:id/ship        - Mark order as shipped
POST   /orders/:id/deliver     - Mark order as delivered
```

### Review Endpoints
```
GET    /reviews                - Get all reviews
GET    /reviews/:id            - Get review by ID
POST   /reviews                - Create review
PUT    /reviews/:id            - Update review
DELETE /reviews/:id            - Delete review
GET    /reviews/product/:productId - Get reviews by product
```

### Cart Endpoints
```
GET    /cart                   - Get user cart
POST   /cart/items             - Add item to cart
PUT    /cart/items/:id         - Update cart item
DELETE /cart/items/:id         - Remove item from cart
DELETE /cart                   - Clear cart
POST   /cart/checkout          - Checkout cart
```

### Admin Endpoints
```
GET    /admin/dashboard        - Get admin dashboard stats
GET    /admin/analytics        - Get analytics data
POST   /admin/products/bulk    - Bulk create products
PUT    /admin/orders/bulk      - Bulk update orders
```

## Service Layer Structure

### Core Services
1. **UserService** - User management and authentication
2. **ProductService** - Product CRUD operations
3. **CategoryService** - Category management
4. **OrderService** - Order processing and management
5. **ReviewService** - Review management
6. **CartService** - Shopping cart operations
7. **PaymentService** - Payment processing (interface)
8. **EmailService** - Email notifications
9. **FileService** - File upload and management

### Repository Layer
1. **UserRepository** - User data access
2. **ProductRepository** - Product data access
3. **CategoryRepository** - Category data access
4. **OrderRepository** - Order data access
5. **ReviewRepository** - Review data access
6. **CartRepository** - Cart data access

### DTOs (Data Transfer Objects)
1. **CreateUserDto** - User registration
2. **UpdateUserDto** - User profile updates
3. **CreateProductDto** - Product creation
4. **UpdateProductDto** - Product updates
5. **CreateOrderDto** - Order creation
6. **UpdateOrderDto** - Order updates
7. **CreateReviewDto** - Review creation
8. **CartItemDto** - Cart item operations

## Security Features
- JWT-based authentication
- Role-based access control (RBAC)
- Password hashing with bcrypt
- Input validation with class-validator
- Rate limiting
- CORS configuration
- Helmet for security headers

## Database Schema
- PostgreSQL as primary database
- Redis for caching and sessions
- MongoDB for analytics (optional)

## Testing Strategy
- Unit tests for services
- Integration tests for controllers
- E2E tests for critical flows
- Mock repositories for testing

## Deployment
- Docker containerization
- Environment-based configuration
- Health check endpoints
- Logging with Winston
- Monitoring with Prometheus/Grafana

## Performance Considerations
- Database indexing
- Query optimization
- Caching strategies
- Pagination for large datasets
- Image optimization
- CDN integration for static assets 