-- ==============================================================================
-- LabelLens Supabase PostgreSQL Schema
-- Tables: audits, complaints, profiles
-- Storage: product-labels
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Audit Records Table
CREATE TABLE IF NOT EXISTS public.audits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    product_name TEXT NOT NULL,
    brand TEXT,
    net_quantity TEXT,
    fssai_license TEXT,
    compliance_score NUMERIC DEFAULT 0,
    compliance_status TEXT DEFAULT 'Pending',
    health_score NUMERIC DEFAULT 0,
    hazard_tier TEXT DEFAULT 'Low Risk',
    violations_count INTEGER DEFAULT 0,
    parsed_json JSONB,
    compliance_json JSONB,
    health_json JSONB,
    retrieved_regulations JSONB
);

-- 3. Complaints & Legal Dossiers Table
CREATE TABLE IF NOT EXISTS public.complaints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    complaint_id TEXT UNIQUE NOT NULL,
    audit_id UUID REFERENCES public.audits(id) ON DELETE SET NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    product_name TEXT NOT NULL,
    brand TEXT,
    shop_name TEXT,
    location_address TEXT,
    map_link TEXT,
    fssai_license TEXT,
    batch_number TEXT,
    violation_category TEXT,
    target_authority TEXT,
    action_requested TEXT,
    severity_level TEXT DEFAULT 'Medium Priority',
    status TEXT DEFAULT 'Filed',
    user_remarks TEXT,
    evidence_image_url TEXT,
    complaint_payload JSONB
);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;

-- 5. Open Policies for Authenticated & Public Demo Access
CREATE POLICY "Allow public read on audits" ON public.audits FOR SELECT USING (true);
CREATE POLICY "Allow public insert on audits" ON public.audits FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on complaints" ON public.complaints FOR SELECT USING (true);
CREATE POLICY "Allow public insert on complaints" ON public.complaints FOR INSERT WITH CHECK (true);

-- 6. Storage Bucket for Packaging Photos & Complaint Evidence
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-labels', 'product-labels', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Allow public uploads to product-labels" 
ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'product-labels');

CREATE POLICY "Allow public view on product-labels" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'product-labels');
