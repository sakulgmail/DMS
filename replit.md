# Document Management System

## Overview

This is a Document Management System (DMS) built as a full-stack web application designed to manage scanned PDF documents with an electronic filing cabinet approach. The system allows users to browse, view, and organize documents stored on Windows drives using a tagging-based metadata system. Documents follow a specific naming convention (ddmmyyyyhhmmss.pdf) representing the scan timestamp, and the system provides comprehensive tagging capabilities for better organization and searchability.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18+ with TypeScript using Vite as the build tool
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **File Upload**: Uppy integration for handling file uploads with progress tracking

### Backend Architecture
- **Runtime**: Node.js with Express.js REST API
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Session Management**: Express sessions with PostgreSQL session store
- **File Storage**: Object storage integration (Google Cloud Storage with ACL policies)
- **Build System**: esbuild for production builds

### Data Storage Solutions
- **Primary Database**: PostgreSQL for metadata and document information
- **Database Schema**: 
  - Users table with authentication data
  - Documents table with comprehensive metadata fields (department, owner, client, subject, dates, data classification)
  - Support for array-based tagging system
- **File Storage**: Object storage with ACL-based access control
- **Session Storage**: PostgreSQL-backed session management

### Authentication and Authorization
- **Session-based Authentication**: Traditional server-side sessions
- **Object-level Permissions**: ACL (Access Control List) system for fine-grained file access
- **Role-based Access**: Support for different user roles and group-based permissions

### API Design
- **RESTful Endpoints**: Standard REST API patterns
- **File Upload Flow**: Multi-step process with presigned URLs for direct-to-storage uploads
- **Error Handling**: Structured error responses with proper HTTP status codes
- **Request Validation**: Zod schema validation for type safety

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **PostgreSQL**: Primary database engine (version compatible with Drizzle ORM)

### Cloud Storage
- **Google Cloud Storage**: Object storage for document files
- **Replit Object Storage**: Alternative storage solution with sidecar integration

### UI and Styling
- **Radix UI**: Comprehensive primitive component library
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library for consistent iconography

### Development Tools
- **Vite**: Fast build tool and development server
- **TypeScript**: Type safety across the entire application
- **Drizzle Kit**: Database migration and schema management
- **PostCSS**: CSS processing with Tailwind integration

### File Handling
- **Uppy**: Advanced file upload library with dashboard UI
- **AWS S3 Plugin**: For handling presigned URL uploads
- **File Type Validation**: Support for PDF, JPG, and PNG formats only

### Form Management
- **React Hook Form**: Efficient form handling with minimal re-renders
- **Hookform Resolvers**: Integration with Zod for form validation

### Utility Libraries
- **date-fns**: Date manipulation and formatting
- **clsx/cn**: Conditional CSS class management
- **nanoid**: Unique ID generation for various entities