import httpx
from datetime import datetime, timedelta
from typing import Optional
from cachetools import TTLCache
import msal

from .config import get_settings
from .models import (
    MeetingRoom, Meeting, RoomAvailability, RoomStatus,
    UsageStats, DailyUsage, HourlyUsage, AnalyticsSummary
)


class GraphAPIClient:
    """Microsoft Graph API client for meeting room data."""

    def __init__(self):
        self.settings = get_settings()
        self._token_cache = TTLCache(maxsize=1, ttl=3500)  # Token valid for ~1 hour
        self._data_cache = TTLCache(maxsize=100, ttl=self.settings.cache_ttl)
        self._msal_app: Optional[msal.ConfidentialClientApplication] = None

    @property
    def msal_app(self) -> msal.ConfidentialClientApplication:
        """Get or create MSAL application instance."""
        if self._msal_app is None:
            self._msal_app = msal.ConfidentialClientApplication(
                client_id=self.settings.azure_client_id,
                client_credential=self.settings.azure_client_secret,
                authority=f"https://login.microsoftonline.com/{self.settings.azure_tenant_id}"
            )
        return self._msal_app

    async def _get_access_token(self) -> str:
        """Get access token using client credentials flow."""
        cache_key = "access_token"
        if cache_key in self._token_cache:
            return self._token_cache[cache_key]

        result = self.msal_app.acquire_token_for_client(
            scopes=[self.settings.graph_api_scope]
        )

        if "access_token" in result:
            self._token_cache[cache_key] = result["access_token"]
            return result["access_token"]

        raise Exception(f"Failed to acquire token: {result.get('error_description', 'Unknown error')}")

    async def _make_request(self, endpoint: str, method: str = "GET", data: dict = None) -> dict:
        """Make authenticated request to Graph API."""
        token = await self._get_access_token()

        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }

        url = f"{self.settings.graph_api_base_url}{endpoint}"

        async with httpx.AsyncClient() as client:
            if method == "GET":
                response = await client.get(url, headers=headers)
            elif method == "POST":
                response = await client.post(url, headers=headers, json=data)
            else:
                raise ValueError(f"Unsupported HTTP method: {method}")

            response.raise_for_status()
            return response.json()

    async def get_rooms(self) -> list[MeetingRoom]:
        """Get all meeting rooms from the organization."""
        cache_key = "rooms_list"
        if cache_key in self._data_cache:
            return self._data_cache[cache_key]

        # Get room lists first
        room_lists_data = await self._make_request("/places/microsoft.graph.roomList")

        rooms = []
        for room_list in room_lists_data.get("value", []):
            # Get rooms in each room list
            rooms_data = await self._make_request(f"/places/{room_list['id']}/microsoft.graph.roomList/rooms")

            for room in rooms_data.get("value", []):
                rooms.append(MeetingRoom(
                    id=room["id"],
                    name=room.get("displayName", "Unknown"),
                    email=room.get("emailAddress", ""),
                    capacity=room.get("capacity"),
                    building=room.get("building"),
                    floor=room.get("floorNumber"),
                    location=room.get("address", {}).get("city"),
                    audio_device_name=room.get("audioDeviceName"),
                    video_device_name=room.get("videoDeviceName"),
                    display_device_name=room.get("displayDeviceName")
                ))

        # Also try direct rooms query
        try:
            direct_rooms = await self._make_request("/places/microsoft.graph.room")
            for room in direct_rooms.get("value", []):
                if not any(r.id == room["id"] for r in rooms):
                    rooms.append(MeetingRoom(
                        id=room["id"],
                        name=room.get("displayName", "Unknown"),
                        email=room.get("emailAddress", ""),
                        capacity=room.get("capacity"),
                        building=room.get("building"),
                        floor=room.get("floorNumber"),
                        location=room.get("address", {}).get("city"),
                        audio_device_name=room.get("audioDeviceName"),
                        video_device_name=room.get("videoDeviceName"),
                        display_device_name=room.get("displayDeviceName")
                    ))
        except Exception:
            pass  # Direct query might not be available

        self._data_cache[cache_key] = rooms
        return rooms

    async def get_room_schedule(
        self,
        room_email: str,
        start_time: datetime,
        end_time: datetime
    ) -> list[Meeting]:
        """Get schedule for a specific room."""
        data = {
            "schedules": [room_email],
            "startTime": {
                "dateTime": start_time.isoformat(),
                "timeZone": "UTC"
            },
            "endTime": {
                "dateTime": end_time.isoformat(),
                "timeZone": "UTC"
            },
            "availabilityViewInterval": 30
        }

        response = await self._make_request("/me/calendar/getSchedule", method="POST", data=data)

        meetings = []
        for schedule in response.get("value", []):
            for item in schedule.get("scheduleItems", []):
                meetings.append(Meeting(
                    id=item.get("id", f"{room_email}_{item['start']['dateTime']}"),
                    subject=item.get("subject", "Busy"),
                    start_time=datetime.fromisoformat(item["start"]["dateTime"].replace("Z", "+00:00")),
                    end_time=datetime.fromisoformat(item["end"]["dateTime"].replace("Z", "+00:00")),
                    organizer=item.get("organizer", {}).get("emailAddress", {}).get("name"),
                    attendee_count=len(item.get("attendees", [])),
                    is_all_day=item.get("isAllDay", False),
                    room_id=room_email
                ))

        return meetings

    async def get_room_availability(self, room: MeetingRoom) -> RoomAvailability:
        """Get current availability status for a room."""
        now = datetime.utcnow()
        end_of_day = now.replace(hour=23, minute=59, second=59)

        try:
            meetings = await self.get_room_schedule(room.email, now, end_of_day)
        except Exception:
            return RoomAvailability(
                room_id=room.id,
                room_name=room.name,
                status=RoomStatus.UNKNOWN
            )

        current_meeting = None
        next_meeting = None
        status = RoomStatus.AVAILABLE

        for meeting in sorted(meetings, key=lambda m: m.start_time):
            if meeting.start_time <= now <= meeting.end_time:
                current_meeting = meeting
                status = RoomStatus.BUSY
            elif meeting.start_time > now and next_meeting is None:
                next_meeting = meeting
                break

        return RoomAvailability(
            room_id=room.id,
            room_name=room.name,
            status=status,
            current_meeting=current_meeting,
            next_meeting=next_meeting
        )

    async def get_room_usage_stats(
        self,
        room: MeetingRoom,
        start_date: datetime,
        end_date: datetime,
        work_hours_start: int = 9,
        work_hours_end: int = 18
    ) -> UsageStats:
        """Calculate usage statistics for a room."""
        meetings = await self.get_room_schedule(room.email, start_date, end_date)

        total_hours = 0.0
        hour_counts = [0] * 24
        day_counts = {"Monday": 0, "Tuesday": 0, "Wednesday": 0,
                      "Thursday": 0, "Friday": 0, "Saturday": 0, "Sunday": 0}

        for meeting in meetings:
            duration = (meeting.end_time - meeting.start_time).total_seconds() / 3600
            total_hours += duration

            hour = meeting.start_time.hour
            hour_counts[hour] += 1

            day_name = meeting.start_time.strftime("%A")
            day_counts[day_name] += 1

        # Calculate work hours in the period
        total_work_days = sum(1 for i in range((end_date - start_date).days + 1)
                             if (start_date + timedelta(days=i)).weekday() < 5)
        total_work_hours = total_work_days * (work_hours_end - work_hours_start)

        utilization = (total_hours / total_work_hours * 100) if total_work_hours > 0 else 0
        avg_duration = total_hours / len(meetings) if meetings else 0

        # Find peak hours (top 3)
        peak_hours = sorted(range(24), key=lambda h: hour_counts[h], reverse=True)[:3]

        # Find busiest day
        busiest_day = max(day_counts.items(), key=lambda x: x[1])[0] if any(day_counts.values()) else None

        return UsageStats(
            room_id=room.id,
            room_name=room.name,
            total_meetings=len(meetings),
            total_hours=round(total_hours, 2),
            utilization_percentage=round(utilization, 2),
            average_meeting_duration=round(avg_duration, 2),
            peak_hours=peak_hours,
            busiest_day=busiest_day
        )

    async def get_daily_usage(
        self,
        room: MeetingRoom,
        start_date: datetime,
        end_date: datetime
    ) -> list[DailyUsage]:
        """Get daily usage breakdown for charts."""
        meetings = await self.get_room_schedule(room.email, start_date, end_date)

        daily_data = {}
        current = start_date
        while current <= end_date:
            date_str = current.strftime("%Y-%m-%d")
            daily_data[date_str] = {"meetings": 0, "hours": 0.0}
            current += timedelta(days=1)

        for meeting in meetings:
            date_str = meeting.start_time.strftime("%Y-%m-%d")
            if date_str in daily_data:
                daily_data[date_str]["meetings"] += 1
                duration = (meeting.end_time - meeting.start_time).total_seconds() / 3600
                daily_data[date_str]["hours"] += duration

        result = []
        for date_str, data in sorted(daily_data.items()):
            utilization = (data["hours"] / 9 * 100) if data["hours"] > 0 else 0  # 9 work hours
            result.append(DailyUsage(
                date=date_str,
                total_meetings=data["meetings"],
                total_hours=round(data["hours"], 2),
                utilization_percentage=round(min(utilization, 100), 2)
            ))

        return result

    async def get_hourly_usage(
        self,
        room: MeetingRoom,
        start_date: datetime,
        end_date: datetime
    ) -> list[HourlyUsage]:
        """Get hourly usage distribution."""
        meetings = await self.get_room_schedule(room.email, start_date, end_date)

        hourly_data = {h: {"count": 0, "total_duration": 0.0} for h in range(24)}

        for meeting in meetings:
            hour = meeting.start_time.hour
            duration = (meeting.end_time - meeting.start_time).total_seconds() / 3600
            hourly_data[hour]["count"] += 1
            hourly_data[hour]["total_duration"] += duration

        return [
            HourlyUsage(
                hour=hour,
                meeting_count=data["count"],
                average_duration=round(data["total_duration"] / data["count"], 2) if data["count"] > 0 else 0
            )
            for hour, data in hourly_data.items()
        ]

    async def get_analytics_summary(
        self,
        start_date: datetime,
        end_date: datetime
    ) -> AnalyticsSummary:
        """Get overall analytics summary."""
        rooms = await self.get_rooms()

        if not rooms:
            return AnalyticsSummary(
                total_rooms=0,
                total_meetings=0,
                average_utilization=0,
                total_meeting_hours=0,
                rooms_available_now=0
            )

        all_stats = []
        rooms_available = 0

        for room in rooms:
            try:
                stats = await self.get_room_usage_stats(room, start_date, end_date)
                all_stats.append(stats)

                availability = await self.get_room_availability(room)
                if availability.status == RoomStatus.AVAILABLE:
                    rooms_available += 1
            except Exception:
                continue

        if not all_stats:
            return AnalyticsSummary(
                total_rooms=len(rooms),
                total_meetings=0,
                average_utilization=0,
                total_meeting_hours=0,
                rooms_available_now=rooms_available
            )

        total_meetings = sum(s.total_meetings for s in all_stats)
        total_hours = sum(s.total_hours for s in all_stats)
        avg_utilization = sum(s.utilization_percentage for s in all_stats) / len(all_stats)

        most_used = max(all_stats, key=lambda s: s.utilization_percentage)
        least_used = min(all_stats, key=lambda s: s.utilization_percentage)

        return AnalyticsSummary(
            total_rooms=len(rooms),
            total_meetings=total_meetings,
            average_utilization=round(avg_utilization, 2),
            most_used_room=most_used.room_name,
            least_used_room=least_used.room_name,
            total_meeting_hours=round(total_hours, 2),
            rooms_available_now=rooms_available
        )


# Global client instance
_graph_client: Optional[GraphAPIClient] = None


def get_graph_client() -> GraphAPIClient:
    """Get or create Graph API client instance."""
    global _graph_client
    if _graph_client is None:
        _graph_client = GraphAPIClient()
    return _graph_client
