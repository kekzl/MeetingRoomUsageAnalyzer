from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from enum import Enum


class RoomStatus(str, Enum):
    AVAILABLE = "available"
    BUSY = "busy"
    TENTATIVE = "tentative"
    OUT_OF_OFFICE = "outOfOffice"
    UNKNOWN = "unknown"


class MeetingRoom(BaseModel):
    """Represents a meeting room resource."""
    id: str
    name: str
    email: str
    capacity: Optional[int] = None
    building: Optional[str] = None
    floor: Optional[int] = None
    location: Optional[str] = None
    audio_device_name: Optional[str] = None
    video_device_name: Optional[str] = None
    display_device_name: Optional[str] = None


class Meeting(BaseModel):
    """Represents a scheduled meeting."""
    id: str
    subject: str
    start_time: datetime
    end_time: datetime
    organizer: Optional[str] = None
    attendee_count: int = 0
    is_all_day: bool = False
    room_id: str


class RoomAvailability(BaseModel):
    """Room availability status."""
    room_id: str
    room_name: str
    status: RoomStatus
    current_meeting: Optional[Meeting] = None
    next_meeting: Optional[Meeting] = None
    availability_view: str = ""


class UsageStats(BaseModel):
    """Usage statistics for a room."""
    room_id: str
    room_name: str
    total_meetings: int
    total_hours: float
    utilization_percentage: float
    average_meeting_duration: float
    peak_hours: list[int]
    busiest_day: Optional[str] = None


class DailyUsage(BaseModel):
    """Daily usage data for charts."""
    date: str
    total_meetings: int
    total_hours: float
    utilization_percentage: float


class HourlyUsage(BaseModel):
    """Hourly usage distribution."""
    hour: int
    meeting_count: int
    average_duration: float


class AnalyticsSummary(BaseModel):
    """Overall analytics summary."""
    total_rooms: int
    total_meetings: int
    average_utilization: float
    most_used_room: Optional[str] = None
    least_used_room: Optional[str] = None
    total_meeting_hours: float
    rooms_available_now: int
