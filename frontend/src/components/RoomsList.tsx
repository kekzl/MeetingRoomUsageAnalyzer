import { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  MapPin,
  Video,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { api } from '../api';
import type { MeetingRoom, RoomAvailability } from '../types';

interface RoomsListProps {
  onRoomSelect: (room: MeetingRoom) => void;
}

export default function RoomsList({ onRoomSelect }: RoomsListProps) {
  const [rooms, setRooms] = useState<MeetingRoom[]>([]);
  const [availability, setAvailability] = useState<Map<string, RoomAvailability>>(new Map());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [roomsData, availabilityData] = await Promise.all([
          api.getRooms(),
          api.getAllAvailability()
        ]);
        setRooms(roomsData);

        const availMap = new Map<string, RoomAvailability>();
        availabilityData.forEach(a => availMap.set(a.room_id, a));
        setAvailability(availMap);
      } catch (error) {
        console.error('Failed to fetch rooms:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredRooms = rooms.filter(room => {
    const matchesSearch = room.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.building?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      room.location?.toLowerCase().includes(searchQuery.toLowerCase());

    if (filterStatus === 'all') return matchesSearch;

    const roomAvailability = availability.get(room.id);
    return matchesSearch && roomAvailability?.status === filterStatus;
  });

  if (loading) {
    return <LoadingState />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Meeting Rooms</h2>
        <p className="text-gray-500 mt-1">
          {rooms.length} rooms available in your organization
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search rooms..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
        >
          <option value="all">All Status</option>
          <option value="available">Available</option>
          <option value="busy">In Use</option>
          <option value="tentative">Tentative</option>
        </select>
      </div>

      {/* Rooms Grid */}
      {filteredRooms.length === 0 ? (
        <div className="card text-center py-12">
          <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No rooms found</h3>
          <p className="text-gray-500">Try adjusting your search or filter criteria</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRooms.map(room => (
            <RoomCard
              key={room.id}
              room={room}
              availability={availability.get(room.id)}
              onClick={() => onRoomSelect(room)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface RoomCardProps {
  room: MeetingRoom;
  availability?: RoomAvailability;
  onClick: () => void;
}

function RoomCard({ room, availability, onClick }: RoomCardProps) {
  const status = availability?.status ?? 'unknown';

  const statusConfig = {
    available: {
      icon: <CheckCircle className="w-5 h-5" />,
      text: 'Available',
      classes: 'bg-green-100 text-green-700'
    },
    busy: {
      icon: <XCircle className="w-5 h-5" />,
      text: 'In Use',
      classes: 'bg-red-100 text-red-700'
    },
    tentative: {
      icon: <AlertCircle className="w-5 h-5" />,
      text: 'Tentative',
      classes: 'bg-yellow-100 text-yellow-700'
    },
    unknown: {
      icon: <AlertCircle className="w-5 h-5" />,
      text: 'Unknown',
      classes: 'bg-gray-100 text-gray-700'
    }
  };

  const config = statusConfig[status as keyof typeof statusConfig] ?? statusConfig.unknown;

  return (
    <button
      onClick={onClick}
      className="card hover:shadow-md transition-shadow text-left w-full"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary-100 p-2 rounded-lg">
            <Building2 className="w-5 h-5 text-primary-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{room.name}</h3>
            {room.email && (
              <p className="text-xs text-gray-400">{room.email}</p>
            )}
          </div>
        </div>
        <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.classes}`}>
          {config.icon}
          {config.text}
        </span>
      </div>

      <div className="space-y-2 text-sm">
        {room.capacity && (
          <div className="flex items-center gap-2 text-gray-600">
            <Users className="w-4 h-4 text-gray-400" />
            <span>Capacity: {room.capacity}</span>
          </div>
        )}
        {(room.building || room.floor) && (
          <div className="flex items-center gap-2 text-gray-600">
            <MapPin className="w-4 h-4 text-gray-400" />
            <span>
              {[room.building, room.floor && `Floor ${room.floor}`]
                .filter(Boolean)
                .join(', ')}
            </span>
          </div>
        )}
        {room.video_device_name && (
          <div className="flex items-center gap-2 text-gray-600">
            <Video className="w-4 h-4 text-gray-400" />
            <span className="truncate">{room.video_device_name}</span>
          </div>
        )}
      </div>

      {availability?.current_meeting && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <p className="text-xs text-gray-500 mb-1">Current Meeting</p>
          <p className="text-sm font-medium text-gray-700 truncate">
            {availability.current_meeting.subject}
          </p>
          <p className="text-xs text-gray-400">
            Until {new Date(availability.current_meeting.end_time).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        </div>
      )}

      {!availability?.current_meeting && availability?.next_meeting && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <p className="text-xs text-gray-500 mb-1">Next Meeting</p>
          <p className="text-sm font-medium text-gray-700 truncate">
            {availability.next_meeting.subject}
          </p>
          <p className="text-xs text-gray-400">
            At {new Date(availability.next_meeting.start_time).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        </div>
      )}
    </button>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
        <p className="text-gray-500">Loading rooms...</p>
      </div>
    </div>
  );
}
