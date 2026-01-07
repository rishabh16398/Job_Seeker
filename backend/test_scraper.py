from jobspy import scrape_jobs
import pandas as pd

print("🚀 Starting the runner...")

# 1. The Command
jobs = scrape_jobs(
    site_name=["indeed"], 
    search_term="software engineer",
    location="Australia",
    results_wanted=10,
    country_indeed='australia' 
)

# 2. The Result
print(f"✅ Found {len(jobs)} jobs")

# 3. Show me the data
# We only print the Title and the Link to keep it clean
if not jobs.empty:
    for index, job in jobs.iterrows():
        print(f"\n🔹 Job: {job['title']}")
        print(f"   Link: {job['job_url']}")
else:
    print("⚠️ No jobs found.")