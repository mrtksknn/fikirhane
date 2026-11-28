-- ==============================================================================
-- FikirHane Supabase Storage (Dosya Depolama) ve Tablo Güncelleme Betiği
-- Supabase Dashboard -> SQL Editor alanında çalıştırabilirsiniz.
-- ==============================================================================

-- 1. Projects tablosuna files (JSONB) kolonunun eklenmesi
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS files JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 2. project-files Depolama Alanı (Storage Bucket) Oluşturma
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-files',
  'project-files',
  true,
  10485760, -- 10 MB Maksimum Dosya Boyutu
  ARRAY[
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/svg+xml',
    'application/pdf',
    'text/plain',
    'text/markdown',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/zip'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760;

-- 3. Storage RLS (Row Level Security) Politikaları

-- Yükleme (INSERT): Yalnızca oturum açmış kullanıcılar kendi klasörüne {userId}/* yükleyebilir
DROP POLICY IF EXISTS "Authenticated users can upload project files" ON storage.objects;
CREATE POLICY "Authenticated users can upload project files"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'project-files' AND 
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Görüntüleme (SELECT): Herkes veya proje erişimi olanlar proje dosyalarını okuyabilir
DROP POLICY IF EXISTS "Anyone can view project files" ON storage.objects;
CREATE POLICY "Anyone can view project files"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'project-files');

-- Silme (DELETE): Kullanıcılar yalnızca kendi yükledikleri dosyaları silebilir
DROP POLICY IF EXISTS "Users can delete own project files" ON storage.objects;
CREATE POLICY "Users can delete own project files"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'project-files' AND 
    (storage.foldername(name))[1] = auth.uid()::text
  );
