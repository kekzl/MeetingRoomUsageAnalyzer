from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta
from typing import Optional

from .config import get_settings
from .graph_client import get_graph_client
from .models import (
    MeetingRoom, Meeting, RoomAvailability,
    UsageStats, DailyUsage, HourlyUsage, AnalyticsSummary
)
from .demo_data import DemoDataProvider

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="Analyze meeting room usage using Microsoft Graph API",
    version="1.0.0"
)

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def is_demo_mode() -> bool:
    """Check if running in demo mode (no Azure credentials)."""
    return not all([
        settings.azure_tenant_id,
        settings.azure_client_id,
        settings.azure_client_secret
    ])


@app.get("/")
async def root():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "app": settings.app_name,
        "demo_mode": is_demo_mode()
    }


@app.get("/api/rooms", response_model=list[MeetingRoom])
async def get_rooms():
    """Get all meeting rooms."""
    if is_demo_mode():
        return DemoDataProvider.get_rooms()

    try:
        client = get_graph_client()
        return await client.get_rooms()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/rooms/{room_id}", response_model=MeetingRoom)
async def get_room(room_id: str):
    """Get a specific meeting room by ID."""
    if is_demo_mode():
        rooms = DemoDataProvider.get_rooms()
        room = next((r for r in rooms if r.id == room_id), None)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")
        return room

    try:
        client = get_graph_client()
        rooms = await client.get_rooms()
        room = next((r for r in rooms if r.id == room_id), None)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")
        return room
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/rooms/{room_id}/schedule", response_model=list[Meeting])
async def get_room_schedule(
    room_id: str,
    start: Optional[str] = Query(None, description="Start date (ISO format)"),
    end: Optional[str] = Query(None, description="End date (ISO format)")
):
    """Get schedule for a specific room."""
    start_time = datetime.fromisoformat(start) if start else datetime.utcnow()
    end_time = datetime.fromisoformat(end) if end else start_time + timedelta(days=7)

    if is_demo_mode():
        return DemoDataProvider.get_schedule(room_id, start_time, end_time)

    try:
        client = get_graph_client()
        rooms = await client.get_rooms()
        room = next((r for r in rooms if r.id == room_id), None)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        return await client.get_room_schedule(room.email, start_time, end_time)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/rooms/{room_id}/availability", response_model=RoomAvailability)
async def get_room_availability(room_id: str):
    """Get current availability status for a room."""
    if is_demo_mode():
        return DemoDataProvider.get_availability(room_id)

    try:
        client = get_graph_client()
        rooms = await client.get_rooms()
        room = next((r for r in rooms if r.id == room_id), None)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        return await client.get_room_availability(room)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/availability", response_model=list[RoomAvailability])
async def get_all_availability():
    """Get availability status for all rooms."""
    if is_demo_mode():
        rooms = DemoDataProvider.get_rooms()
        return [DemoDataProvider.get_availability(r.id) for r in rooms]

    try:
        client = get_graph_client()
        rooms = await client.get_rooms()

        availabilities = []
        for room in rooms:
            try:
                availability = await client.get_room_availability(room)
                availabilities.append(availability)
            except Exception:
                continue

        return availabilities
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/rooms/{room_id}/stats", response_model=UsageStats)
async def get_room_stats(
    room_id: str,
    start: Optional[str] = Query(None, description="Start date (ISO format)"),
    end: Optional[str] = Query(None, description="End date (ISO format)")
):
    """Get usage statistics for a room."""
    start_date = datetime.fromisoformat(start) if start else datetime.utcnow() - timedelta(days=30)
    end_date = datetime.fromisoformat(end) if end else datetime.utcnow()

    if is_demo_mode():
        return DemoDataProvider.get_stats(room_id, start_date, end_date)

    try:
        client = get_graph_client()
        rooms = await client.get_rooms()
        room = next((r for r in rooms if r.id == room_id), None)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        return await client.get_room_usage_stats(room, start_date, end_date)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/rooms/{room_id}/daily-usage", response_model=list[DailyUsage])
async def get_room_daily_usage(
    room_id: str,
    start: Optional[str] = Query(None, description="Start date (ISO format)"),
    end: Optional[str] = Query(None, description="End date (ISO format)")
):
    """Get daily usage breakdown for charts."""
    start_date = datetime.fromisoformat(start) if start else datetime.utcnow() - timedelta(days=30)
    end_date = datetime.fromisoformat(end) if end else datetime.utcnow()

    if is_demo_mode():
        return DemoDataProvider.get_daily_usage(room_id, start_date, end_date)

    try:
        client = get_graph_client()
        rooms = await client.get_rooms()
        room = next((r for r in rooms if r.id == room_id), None)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        return await client.get_daily_usage(room, start_date, end_date)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/rooms/{room_id}/hourly-usage", response_model=list[HourlyUsage])
async def get_room_hourly_usage(
    room_id: str,
    start: Optional[str] = Query(None, description="Start date (ISO format)"),
    end: Optional[str] = Query(None, description="End date (ISO format)")
):
    """Get hourly usage distribution."""
    start_date = datetime.fromisoformat(start) if start else datetime.utcnow() - timedelta(days=30)
    end_date = datetime.fromisoformat(end) if end else datetime.utcnow()

    if is_demo_mode():
        return DemoDataProvider.get_hourly_usage(room_id)

    try:
        client = get_graph_client()
        rooms = await client.get_rooms()
        room = next((r for r in rooms if r.id == room_id), None)
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        return await client.get_hourly_usage(room, start_date, end_date)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/analytics/summary", response_model=AnalyticsSummary)
async def get_analytics_summary(
    start: Optional[str] = Query(None, description="Start date (ISO format)"),
    end: Optional[str] = Query(None, description="End date (ISO format)")
):
    """Get overall analytics summary."""
    start_date = datetime.fromisoformat(start) if start else datetime.utcnow() - timedelta(days=30)
    end_date = datetime.fromisoformat(end) if end else datetime.utcnow()

    if is_demo_mode():
        return DemoDataProvider.get_analytics_summary()

    try:
        client = get_graph_client()
        return await client.get_analytics_summary(start_date, end_date)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/analytics/all-stats", response_model=list[UsageStats])
async def get_all_room_stats(
    start: Optional[str] = Query(None, description="Start date (ISO format)"),
    end: Optional[str] = Query(None, description="End date (ISO format)")
):
    """Get usage statistics for all rooms."""
    start_date = datetime.fromisoformat(start) if start else datetime.utcnow() - timedelta(days=30)
    end_date = datetime.fromisoformat(end) if end else datetime.utcnow()

    if is_demo_mode():
        rooms = DemoDataProvider.get_rooms()
        return [DemoDataProvider.get_stats(r.id, start_date, end_date) for r in rooms]

    try:
        client = get_graph_client()
        rooms = await client.get_rooms()

        stats = []
        for room in rooms:
            try:
                room_stats = await client.get_room_usage_stats(room, start_date, end_date)
                stats.append(room_stats)
            except Exception:
                continue

        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
