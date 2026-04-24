from fastapi import FastAPI, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from datetime import datetime, timedelta
from database import get_db, init_db
from models import Task
from schemas import TaskCreate, TaskUpdate, Task as TaskSchema, TaskList, Stats, DailyCompleted
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 初始化数据库
@app.on_event("startup")
def startup_event():
    init_db()

# 获取任务列表
@app.get("/tasks", response_model=TaskList)
def get_tasks(
    skip: int = 0,
    limit: int = 100,
    completed: bool = None,
    priority: str = None,
    tags: str = None,
    sort_by: str = "due_date",
    sort_order: str = "asc",
    db: Session = Depends(get_db)
):
    query = db.query(Task).filter(Task.deleted == False)
    
    # 筛选
    if completed is not None:
        query = query.filter(Task.completed == completed)
    if priority:
        query = query.filter(Task.priority == priority)
    if tags:
        tag_list = tags.split(",")
        for tag in tag_list:
            query = query.filter(Task.tags.contains(tag))
    
    # 排序
    if sort_by == "due_date":
        if sort_order == "asc":
            query = query.order_by(Task.due_date.asc())
        else:
            query = query.order_by(Task.due_date.desc())
    elif sort_by == "priority":
        priority_order = {"high": 0, "medium": 1, "low": 2}
        query = query.order_by(
            Task.priority.case(priority_order)
        )
    
    total = query.count()
    tasks = query.offset(skip).limit(limit).all()
    
    return {"items": tasks, "total": total}

# 创建任务
@app.post("/tasks", response_model=TaskSchema)
def create_task(task: TaskCreate, db: Session = Depends(get_db)):
    db_task = Task(**task.dict())
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

# 获取单个任务
@app.get("/tasks/{task_id}", response_model=TaskSchema)
def get_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id, Task.deleted == False).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

# 更新任务
@app.put("/tasks/{task_id}", response_model=TaskSchema)
def update_task(task_id: int, task: TaskUpdate, db: Session = Depends(get_db)):
    db_task = db.query(Task).filter(Task.id == task_id, Task.deleted == False).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    update_data = task.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_task, field, value)
    
    db.commit()
    db.refresh(db_task)
    return db_task

# 删除任务（软删除）
@app.delete("/tasks/{task_id}", response_model=TaskSchema)
def delete_task(task_id: int, db: Session = Depends(get_db)):
    db_task = db.query(Task).filter(Task.id == task_id, Task.deleted == False).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    db_task.deleted = True
    db.commit()
    db.refresh(db_task)
    return db_task

# 获取回收站任务
@app.get("/tasks/recycle", response_model=TaskList)
def get_recycle_tasks(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    query = db.query(Task).filter(Task.deleted == True)
    total = query.count()
    tasks = query.offset(skip).limit(limit).all()
    return {"items": tasks, "total": total}

# 恢复任务
@app.post("/tasks/{task_id}/restore", response_model=TaskSchema)
def restore_task(task_id: int, db: Session = Depends(get_db)):
    db_task = db.query(Task).filter(Task.id == task_id, Task.deleted == True).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found in recycle bin")
    
    db_task.deleted = False
    db.commit()
    db.refresh(db_task)
    return db_task

# 永久删除任务
@app.post("/tasks/{task_id}/permanent-delete")
def permanent_delete_task(task_id: int, db: Session = Depends(get_db)):
    db_task = db.query(Task).filter(Task.id == task_id, Task.deleted == True).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found in recycle bin")
    
    db.delete(db_task)
    db.commit()
    return {"message": "Task permanently deleted"}

# 获取任务统计
@app.get("/stats", response_model=Stats)
def get_stats(db: Session = Depends(get_db)):
    total = db.query(Task).filter(Task.deleted == False).count()
    completed = db.query(Task).filter(Task.deleted == False, Task.completed == True).count()
    pending = total - completed
    
    today = datetime.now().date()
    overdue = db.query(Task).filter(
        Task.deleted == False,
        Task.completed == False,
        Task.due_date < datetime.combine(today, datetime.min.time())
    ).count()
    
    return {
        "total": total,
        "completed": completed,
        "pending": pending,
        "overdue": overdue
    }

# 获取最近7天每天完成的任务数
@app.get("/stats/daily-completed", response_model=list[DailyCompleted])
def get_daily_completed(db: Session = Depends(get_db)):
    result = []
    today = datetime.now().date()
    
    for i in range(6, -1, -1):
        date = today - timedelta(days=i)
        start = datetime.combine(date, datetime.min.time())
        end = datetime.combine(date, datetime.max.time())
        
        count = db.query(Task).filter(
            Task.deleted == False,
            Task.completed == True,
            Task.updated_at >= start,
            Task.updated_at <= end
        ).count()
        
        result.append({
            "date": date.strftime("%Y-%m-%d"),
            "count": count
        })
    
    return result