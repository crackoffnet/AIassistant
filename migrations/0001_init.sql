CREATE TABLE IF NOT EXISTS users (
id TEXT PRIMARY KEY,
email TEXT NOT NULL UNIQUE,
name TEXT,
created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS resumes (
id TEXT PRIMARY KEY,
user_id TEXT,
original_filename TEXT NOT NULL,
r2_key TEXT NOT NULL,
parsed_text TEXT,
status TEXT NOT NULL DEFAULT 'uploaded',
created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS resume_scores (
id TEXT PRIMARY KEY,
resume_id TEXT NOT NULL,
overall_score INTEGER,
ats_score INTEGER,
clarity_score INTEGER,
keyword_score INTEGER,
experience_score INTEGER,
recommendations_json TEXT,
created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (resume_id) REFERENCES resumes(id)
);

CREATE TABLE IF NOT EXISTS job_searches (
id TEXT PRIMARY KEY,
user_id TEXT,
target_title TEXT,
location TEXT,
remote_preference TEXT,
filters_json TEXT,
created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS job_matches (
id TEXT PRIMARY KEY,
user_id TEXT,
job_search_id TEXT,
job_title TEXT NOT NULL,
company TEXT,
location TEXT,
apply_url TEXT,
source TEXT,
match_score INTEGER,
match_reasons_json TEXT,
missing_skills_json TEXT,
created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users(id),
FOREIGN KEY (job_search_id) REFERENCES job_searches(id)
);

CREATE TABLE IF NOT EXISTS applications (
id TEXT PRIMARY KEY,
user_id TEXT,
job_match_id TEXT,
status TEXT NOT NULL DEFAULT 'saved',
notes TEXT,
created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users(id),
FOREIGN KEY (job_match_id) REFERENCES job_matches(id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
id TEXT PRIMARY KEY,
user_id TEXT,
action TEXT NOT NULL,
metadata_json TEXT,
ip_hash TEXT,
created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
