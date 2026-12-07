-- Fitness Home Gym Management System — Supabase PostgreSQL Schema
-- Run this script once in your Supabase SQL Editor (Project: chllmjzcpuebehyhonmf)

-- 1. Trainers Roster Table
CREATE TABLE IF NOT EXISTS public.trainers (
  trainer_id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  blood_group TEXT NOT NULL CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  shift_start TEXT NOT NULL DEFAULT '06:00',
  shift_end TEXT NOT NULL DEFAULT '14:00',
  max_capacity INTEGER NOT NULL DEFAULT 6 CHECK (max_capacity >= 1 AND max_capacity <= 30),
  monthly_salary INTEGER NOT NULL DEFAULT 4000,
  status TEXT NOT NULL DEFAULT 'On Duty' CHECK (status IN ('On Duty', 'Off Shift')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Members Directory Table
CREATE TABLE IF NOT EXISTS public.members (
  member_id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  blood_group TEXT NOT NULL CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  emergency_contact TEXT NOT NULL DEFAULT 'On File',
  plan_type TEXT NOT NULL CHECK (plan_type IN ('6_MONTHS', '1_YEAR')),
  plan_fee NUMERIC(10,2) NOT NULL,
  join_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  assigned_trainer_id TEXT REFERENCES public.trainers(trainer_id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Expiring Soon', 'Expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Public Member Booking Requests Table
CREATE TABLE IF NOT EXISTS public.member_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  blood_group TEXT NOT NULL CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  emergency_contact TEXT NOT NULL DEFAULT 'On File',
  plan_type TEXT NOT NULL CHECK (plan_type IN ('6_MONTHS', '1_YEAR')),
  preferred_trainer_id TEXT REFERENCES public.trainers(trainer_id) ON DELETE SET NULL,
  preferred_start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Public Trainer Application / Booking Requests Table
CREATE TABLE IF NOT EXISTS public.trainer_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  specialty TEXT NOT NULL,
  blood_group TEXT NOT NULL CHECK (blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  shift_start TEXT NOT NULL DEFAULT '06:00',
  shift_end TEXT NOT NULL DEFAULT '14:00',
  max_capacity INTEGER NOT NULL DEFAULT 6 CHECK (max_capacity >= 1 AND max_capacity <= 30),
  experience_notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Attendance Check-In / Check-Out Logs Table
CREATE TABLE IF NOT EXISTS public.attendance_logs (
  log_id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES public.members(member_id) ON DELETE CASCADE,
  date DATE NOT NULL,
  check_in_time TEXT NOT NULL,
  check_out_time TEXT,
  duration_minutes INTEGER,
  zone TEXT NOT NULL DEFAULT 'Strength Floor',
  status TEXT NOT NULL DEFAULT 'Inside' CHECK (status IN ('Inside', 'Completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Payments & Invoices Table
CREATE TABLE IF NOT EXISTS public.payments (
  payment_id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('6_MONTHS', '1_YEAR')),
  amount NUMERIC(10,2) NOT NULL,
  payment_date DATE NOT NULL,
  method TEXT NOT NULL DEFAULT 'Card',
  status TEXT NOT NULL DEFAULT 'Paid',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Grant table and schema privileges to Supabase API roles (anon & authenticated)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.trainers,
  public.members,
  public.member_bookings,
  public.trainer_bookings,
  public.attendance_logs,
  public.payments
TO anon, authenticated;

-- Enable Row Level Security (RLS)
ALTER TABLE public.trainers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainer_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Policies allowing the portal to submit bookings and sync club operations
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'trainers' AND policyname = 'trainers_portal_access') THEN
    CREATE POLICY trainers_portal_access ON public.trainers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'members' AND policyname = 'members_portal_access') THEN
    CREATE POLICY members_portal_access ON public.members FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'member_bookings' AND policyname = 'member_bookings_portal_access') THEN
    CREATE POLICY member_bookings_portal_access ON public.member_bookings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'trainer_bookings' AND policyname = 'trainer_bookings_portal_access') THEN
    CREATE POLICY trainer_bookings_portal_access ON public.trainer_bookings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'attendance_logs' AND policyname = 'attendance_logs_portal_access') THEN
    CREATE POLICY attendance_logs_portal_access ON public.attendance_logs FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'payments' AND policyname = 'payments_portal_access') THEN
    CREATE POLICY payments_portal_access ON public.payments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
