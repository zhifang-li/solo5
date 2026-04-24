from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    priority: str
    due_date: Optional[datetime] = None
    tags: Optional[str] = None
    completed: bool = False

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[datetime] = None
    tags: Optional[str] = None
    completed: Optional[bool] = None

class Task(TaskBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    deleted: bool
    
    class Config:
        from_attributes = True

class TaskList(BaseModel):
    items: List[Task]
    total: int

class Stats(BaseModel):
    total: int
    completed: int
    pending: int
    overdue: int

class DailyCompleted(BaseModel):
    date: str
    count: int