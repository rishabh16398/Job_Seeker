from fastapi import FastAPI, Query # <--- Import Query to handle lists
from fastapi.middleware.cors import CORSMiddleware
from jobspy import scrape_jobs
import pandas as pd
from datetime import datetime, timedelta

# Database imports
from database import SessionLocal, engine, Base
from models import Job
from pydantic import BaseModel
from sqlalchemy.orm import Session
from fastapi import Depends

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class JobCreate(BaseModel):
    title: str
    company: str
    location: str
    job_url: str
    site: str
    date_posted: str

@app.get("/")
def home():
    return {"message": "Job Tracker Backend is Ready"}

# --- UPDATED SEARCH ENDPOINT ---
@app.get("/search")
def search(
    term: str, 
    location: str = "Australia", 
    limit: int = 20,  # User controls this now
    # We use Query(None) to allow receiving a list like &sites=indeed&sites=linkedin
    sites: list[str] = Query(default=["indeed", "glassdoor", "google", "seek"]) 
):
    print(f"🔎 Searching for '{term}' in '{location}' on {sites} (Limit: {limit})")
    
    try:
        jobs = scrape_jobs(
            site_name=sites, # Use the user's selected sites
            search_term=term,
            location=location,
            results_wanted=limit, 
            country_indeed='australia',
            hours_old=72 
        )
        
        if jobs.empty:
            return {"found": 0, "jobs": []}

        # Date Filtering
        jobs["date_posted"] = pd.to_datetime(jobs["date_posted"]).dt.date
        today = datetime.now().date()
        yesterday = today - timedelta(days=1)
        fresh_jobs = jobs[jobs["date_posted"] >= yesterday]
        
        jobs_list = fresh_jobs.fillna("").to_dict(orient="records")
        return {"found": len(jobs_list), "jobs": jobs_list}

    except Exception as e:
        print(f"❌ Error: {e}")
        return {"found": 0, "jobs": [], "error": str(e)}

# (Keep your Save/Get endpoints exactly the same as before)
@app.post("/jobs")
def save_job(job: JobCreate, db: Session = Depends(get_db)):
    existing_job = db.query(Job).filter(Job.job_url == job.job_url).first()
    if existing_job:
        return {"message": "Job already saved!"}
    new_job = Job(title=job.title, company=job.company, location=job.location, job_url=job.job_url, site=job.site, date_posted=str(job.date_posted))
    db.add(new_job)
    db.commit()
    db.refresh(new_job)
    return {"message": "Job Saved!", "id": new_job.id}

@app.get("/saved-jobs")
def get_saved_jobs(db: Session = Depends(get_db)):
    return db.query(Job).all()