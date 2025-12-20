# Meeting Room Usage Analyzer

A modern web application for analyzing meeting room usage through Microsoft Graph API. Features a React frontend with real-time dashboards and a FastAPI backend.

## Features

- **Real-time Room Availability**: View current status of all meeting rooms
- **Usage Analytics**: Detailed statistics including utilization rates, peak hours, and trends
- **Interactive Dashboard**: Visual charts and graphs for data insights
- **Room Details**: Individual room information, schedules, and equipment
- **Demo Mode**: Works without Azure credentials using realistic demo data

## Architecture

```
├── backend/          # FastAPI Python backend
│   ├── app/
│   │   ├── main.py          # API endpoints
│   │   ├── config.py        # Configuration settings
│   │   ├── models.py        # Pydantic models
│   │   ├── graph_client.py  # Microsoft Graph API client
│   │   └── demo_data.py     # Demo data provider
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/         # React TypeScript frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── App.tsx          # Main application
│   │   ├── api.ts           # API client
│   │   └── types.ts         # TypeScript types
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml      # Production compose
└── docker-compose.dev.yml  # Development compose
```

## Quick Start

### Using Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd MeetingRoomUsageAnalyzer
   ```

2. **Run with Docker Compose**
   ```bash
   docker-compose up --build
   ```

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000

The application runs in **demo mode** by default with realistic sample data.

### Development Mode

For development with hot reload:

```bash
docker-compose -f docker-compose.dev.yml up --build
```

## Azure Configuration

To connect to real Microsoft Graph API data:

1. **Register an App in Azure AD**
   - Go to [Azure Portal](https://portal.azure.com) > Azure Active Directory > App registrations
   - Click "New registration"
   - Name your app and register

2. **Configure API Permissions**
   - Add the following Microsoft Graph **Application** permissions:
     - `Calendars.Read`
     - `Place.Read.All`
     - `User.Read.All` (optional, for organizer details)
   - Grant admin consent for the permissions

3. **Create Client Secret**
   - Go to Certificates & secrets
   - Create a new client secret
   - Copy the secret value immediately

4. **Set Environment Variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your Azure credentials:
   ```env
   AZURE_TENANT_ID=your-tenant-id
   AZURE_CLIENT_ID=your-client-id
   AZURE_CLIENT_SECRET=your-client-secret
   ```

5. **Restart the application**
   ```bash
   docker-compose down
   docker-compose up --build
   ```

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/rooms` | List all meeting rooms |
| `GET /api/rooms/{id}` | Get specific room details |
| `GET /api/rooms/{id}/schedule` | Get room schedule |
| `GET /api/rooms/{id}/availability` | Get current availability |
| `GET /api/rooms/{id}/stats` | Get usage statistics |
| `GET /api/rooms/{id}/daily-usage` | Get daily usage data |
| `GET /api/rooms/{id}/hourly-usage` | Get hourly distribution |
| `GET /api/availability` | Get all rooms availability |
| `GET /api/analytics/summary` | Get analytics summary |
| `GET /api/analytics/all-stats` | Get all rooms statistics |

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **MSAL** - Microsoft Authentication Library
- **httpx** - Async HTTP client
- **Pydantic** - Data validation
- **uvicorn** - ASGI server

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Recharts** - Charts and graphs
- **Lucide React** - Icons
- **Vite** - Build tool

### Infrastructure
- **Docker** - Containerization
- **nginx** - Frontend serving and reverse proxy

## Screenshots

The application includes:
- Dashboard with room status overview and utilization charts
- Room list with search and filter capabilities
- Analytics page with detailed statistics
- Individual room details with schedules

## License

MIT License
