import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Building2,
  BarChart3,
  Calendar,
  RefreshCw
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import RoomsList from './components/RoomsList';
import Analytics from './components/Analytics';
import RoomDetail from './components/RoomDetail';
import type { MeetingRoom } from './types';

type View = 'dashboard' | 'rooms' | 'analytics' | 'room-detail';

function App() {
  const [view, setView] = useState<View>('dashboard');
  const [selectedRoom, setSelectedRoom] = useState<MeetingRoom | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRoomSelect = (room: MeetingRoom) => {
    setSelectedRoom(room);
    setView('room-detail');
  };

  const handleBack = () => {
    setView('rooms');
    setSelectedRoom(null);
  };

  const handleRefresh = () => {
    setRefreshKey(k => k + 1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-primary-600 p-2 rounded-lg">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Meeting Room Analyzer
                </h1>
                <p className="text-sm text-gray-500">
                  Microsoft Graph API Integration
                </p>
              </div>
            </div>
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-6">
          {/* Sidebar Navigation */}
          <nav className="w-56 flex-shrink-0">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-2">
              <NavItem
                icon={<LayoutDashboard className="w-5 h-5" />}
                label="Dashboard"
                active={view === 'dashboard'}
                onClick={() => setView('dashboard')}
              />
              <NavItem
                icon={<Building2 className="w-5 h-5" />}
                label="Meeting Rooms"
                active={view === 'rooms' || view === 'room-detail'}
                onClick={() => setView('rooms')}
              />
              <NavItem
                icon={<BarChart3 className="w-5 h-5" />}
                label="Analytics"
                active={view === 'analytics'}
                onClick={() => setView('analytics')}
              />
            </div>
          </nav>

          {/* Main Content */}
          <main className="flex-1 min-w-0">
            {view === 'dashboard' && (
              <Dashboard key={refreshKey} onRoomSelect={handleRoomSelect} />
            )}
            {view === 'rooms' && (
              <RoomsList key={refreshKey} onRoomSelect={handleRoomSelect} />
            )}
            {view === 'analytics' && (
              <Analytics key={refreshKey} />
            )}
            {view === 'room-detail' && selectedRoom && (
              <RoomDetail
                key={refreshKey}
                room={selectedRoom}
                onBack={handleBack}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}

function NavItem({ icon, label, active, onClick }: NavItemProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
        active
          ? 'bg-primary-50 text-primary-700'
          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}

export default App;
