CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Doctor',
  totp_secret TEXT,
  totp_enabled BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS patients (
  id SERIAL PRIMARY KEY,
  patient_name TEXT NOT NULL,
  age INTEGER,
  gender TEXT,
  weight REAL,
  height REAL,
  temperature REAL,
  heart_rate INTEGER,
  blood_pressure TEXT,
  oxygen_saturation REAL,
  pregnancy_status TEXT,
  symptoms TEXT NOT NULL,
  diagnosis TEXT,
  risk_level TEXT,
  recommendation TEXT,
  summary TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
