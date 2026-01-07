from sqlalchemy import Column, Integer, String, Date
from database import Base

class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)
    company = Column(String)
    location = Column(String)
    job_url = Column(String, unique=True) # unique=True prevents duplicates
    site = Column(String)
    date_posted = Column(String)
    status = Column(String, default="saved") # "saved", "applied", "interviewing"