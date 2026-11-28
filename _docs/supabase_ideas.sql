-- ==============================================================================
-- FikirHane: Proje içi fikirler (MVP 1 · Adım 5)
-- Önce: supabase_project_core.sql (sıra: supabase_README.md)
-- Supabase Dashboard -> SQL Editor'da çalıştırın. Tekrar çalıştırılabilir.
--
-- Kurallar
--   * Fikir = projeye bağlı öneri ("şu özellik olsa?"). Yalnızca proje üyeleri görür.
--   * Her üye fikir sunar, fikirleri beğenir ve yorum yazar.
--   * Kabul / ret yalnızca sahip (decide_idea). Ret notu zorunlu (≤ 500), kabul notu isteğe bağlı.
--   * Karar verilen fikir düzenlenemez, karar geri alınmaz; yorum almaya devam eder.
--   * Yazan kişi açık fikrini düzenler / siler. Sahip her fikri silebilir.
--   * Yorumu yazan kişi ya da sahip siler. Yorum düzenlenmez.
--   * Arşivli projeye yeni fikir sunulamaz.
--   Sınırlar: başlık ≤ 120, açıklama ≤ 2000, yorum 1–1000 karakter.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 0. Önkoşul
-- ------------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regprocedure('public.is_project_member(uuid)') IS NULL THEN
    RAISE EXCEPTION 'Önce supabase_project_core.sql çalıştırılmalı'
      USING HINT = 'Sıra: _docs/supabase_README.md. Bu betik hiçbir değişiklik yapmadı.';
  END IF;
END;
$$;

-- ------------------------------------------------------------------------------
-- 1. Tablolar
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_ideas (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  -- Hesap silinirse fikir kalır, yazar "silinmiş kullanıcı" görünür
  author_id     UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  title         TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  description   TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'rejected')),
  decision_note TEXT NOT NULL DEFAULT '' CHECK (char_length(decision_note) <= 500),
  decided_by    UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (status <> 'rejected' OR char_length(trim(decision_note)) > 0)
);
CREATE INDEX IF NOT EXISTS fh_ideas_project ON public.project_ideas (project_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS fh_ideas_author  ON public.project_ideas (author_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.project_idea_likes (
  idea_id    UUID NOT NULL REFERENCES public.project_ideas(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (idea_id, user_id)
);
CREATE INDEX IF NOT EXISTS fh_idea_likes_user ON public.project_idea_likes (user_id);

CREATE TABLE IF NOT EXISTS public.project_idea_comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id    UUID NOT NULL REFERENCES public.project_ideas(id) ON DELETE CASCADE,
  -- RLS'i hızlı tutmak için projeden kopya (tetikleyici doldurur, istemci değeri yok sayılır)
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id    UUID DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  body       TEXT NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS fh_idea_comments_idea ON public.project_idea_comments (idea_id, created_at);

-- ------------------------------------------------------------------------------
-- 2. Tetikleyiciler
-- ------------------------------------------------------------------------------
-- Fikir: yazar sunucuda, karar alanları yalnızca decide_idea ile değişir
CREATE OR REPLACE FUNCTION public.fh_ideas_before_write()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_deciding BOOLEAN := coalesce(current_setting('fikirhane.deciding_idea', true), '') = 'on';
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF EXISTS (SELECT 1 FROM public.projects p WHERE p.id = NEW.project_id AND p.archived_at IS NOT NULL) THEN
      RAISE EXCEPTION 'Arşivli projeye fikir sunulamaz' USING ERRCODE = 'P0020';
    END IF;
    NEW.author_id := coalesce((SELECT auth.uid()), NEW.author_id);
    NEW.status := 'open';
    NEW.decision_note := '';
    NEW.decided_by := NULL;
    NEW.decided_at := NULL;
    NEW.created_at := now();
  ELSE
    NEW.id := OLD.id;
    NEW.project_id := OLD.project_id;
    NEW.author_id := OLD.author_id;
    NEW.created_at := OLD.created_at;

    IF NOT v_deciding THEN
      IF OLD.status <> 'open' THEN
        RAISE EXCEPTION 'Karar verilen fikir düzenlenemez' USING ERRCODE = 'P0021';
      END IF;
      -- Karar alanları dışarıdan değişmez
      NEW.status := OLD.status;
      NEW.decision_note := OLD.decision_note;
      NEW.decided_by := OLD.decided_by;
      NEW.decided_at := OLD.decided_at;
    END IF;
  END IF;

  NEW.title := trim(NEW.title);
  NEW.description := trim(coalesce(NEW.description, ''));
  NEW.decision_note := trim(coalesce(NEW.decision_note, ''));
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fh_ideas_before_write ON public.project_ideas;
CREATE TRIGGER fh_ideas_before_write
  BEFORE INSERT OR UPDATE ON public.project_ideas
  FOR EACH ROW EXECUTE FUNCTION public.fh_ideas_before_write();

-- Yorum: yazar ve proje sunucuda
CREATE OR REPLACE FUNCTION public.fh_idea_comments_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  SELECT i.project_id INTO NEW.project_id FROM public.project_ideas i WHERE i.id = NEW.idea_id;
  IF NEW.project_id IS NULL THEN
    RAISE EXCEPTION 'Fikir bulunamadı' USING ERRCODE = 'P0022';
  END IF;
  NEW.user_id := coalesce((SELECT auth.uid()), NEW.user_id);
  NEW.body := trim(NEW.body);
  NEW.created_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fh_idea_comments_before_insert ON public.project_idea_comments;
CREATE TRIGGER fh_idea_comments_before_insert
  BEFORE INSERT ON public.project_idea_comments
  FOR EACH ROW EXECUTE FUNCTION public.fh_idea_comments_before_insert();

-- ------------------------------------------------------------------------------
-- 3. RLS
-- ------------------------------------------------------------------------------
ALTER TABLE public.project_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_idea_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_idea_comments ENABLE ROW LEVEL SECURITY;

-- Fikir
DROP POLICY IF EXISTS "fh_ideas_select" ON public.project_ideas;
CREATE POLICY "fh_ideas_select" ON public.project_ideas FOR SELECT TO authenticated
  USING (public.is_project_member(project_id));

DROP POLICY IF EXISTS "fh_ideas_insert" ON public.project_ideas;
CREATE POLICY "fh_ideas_insert" ON public.project_ideas FOR INSERT TO authenticated
  WITH CHECK (author_id = (SELECT auth.uid()) AND public.is_project_member(project_id));

DROP POLICY IF EXISTS "fh_ideas_update_author" ON public.project_ideas;
CREATE POLICY "fh_ideas_update_author" ON public.project_ideas FOR UPDATE TO authenticated
  USING (author_id = (SELECT auth.uid()) AND status = 'open' AND public.is_project_member(project_id))
  WITH CHECK (author_id = (SELECT auth.uid()) AND public.is_project_member(project_id));

DROP POLICY IF EXISTS "fh_ideas_delete" ON public.project_ideas;
CREATE POLICY "fh_ideas_delete" ON public.project_ideas FOR DELETE TO authenticated
  USING (
    (author_id = (SELECT auth.uid()) AND status = 'open' AND public.is_project_member(project_id))
    OR public.is_project_owner(project_id)
  );

REVOKE ALL ON public.project_ideas FROM anon;
REVOKE UPDATE, TRUNCATE ON public.project_ideas FROM authenticated;
GRANT SELECT, INSERT, DELETE ON public.project_ideas TO authenticated;
GRANT UPDATE (title, description) ON public.project_ideas TO authenticated;

-- Beğeni
DROP POLICY IF EXISTS "fh_idea_likes_select" ON public.project_idea_likes;
CREATE POLICY "fh_idea_likes_select" ON public.project_idea_likes FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.project_ideas i
                  WHERE i.id = idea_id AND public.is_project_member(i.project_id)));

DROP POLICY IF EXISTS "fh_idea_likes_insert" ON public.project_idea_likes;
CREATE POLICY "fh_idea_likes_insert" ON public.project_idea_likes FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.project_ideas i
                 WHERE i.id = idea_id AND public.is_project_member(i.project_id))
  );

DROP POLICY IF EXISTS "fh_idea_likes_delete" ON public.project_idea_likes;
CREATE POLICY "fh_idea_likes_delete" ON public.project_idea_likes FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.project_idea_likes FROM anon;
REVOKE UPDATE, TRUNCATE ON public.project_idea_likes FROM authenticated;
GRANT SELECT, INSERT, DELETE ON public.project_idea_likes TO authenticated;

-- Yorum
DROP POLICY IF EXISTS "fh_idea_comments_select" ON public.project_idea_comments;
CREATE POLICY "fh_idea_comments_select" ON public.project_idea_comments FOR SELECT TO authenticated
  USING (public.is_project_member(project_id));

DROP POLICY IF EXISTS "fh_idea_comments_insert" ON public.project_idea_comments;
CREATE POLICY "fh_idea_comments_insert" ON public.project_idea_comments FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND public.is_project_member(project_id));

DROP POLICY IF EXISTS "fh_idea_comments_delete" ON public.project_idea_comments;
CREATE POLICY "fh_idea_comments_delete" ON public.project_idea_comments FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_project_owner(project_id));

REVOKE ALL ON public.project_idea_comments FROM anon;
REVOKE UPDATE, TRUNCATE ON public.project_idea_comments FROM authenticated;
GRANT SELECT, DELETE ON public.project_idea_comments TO authenticated;
GRANT INSERT (idea_id, body) ON public.project_idea_comments TO authenticated;

-- ------------------------------------------------------------------------------
-- 4. RPC'ler
-- ------------------------------------------------------------------------------
-- Sahip: kabul / ret (ret notu zorunlu)
CREATE OR REPLACE FUNCTION public.decide_idea(p_idea_id UUID, p_accept BOOLEAN, p_note TEXT DEFAULT '')
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_idea RECORD;
  v_note TEXT := trim(coalesce(p_note, ''));
BEGIN
  SELECT i.id, i.project_id, i.status INTO v_idea
    FROM public.project_ideas i WHERE i.id = p_idea_id FOR UPDATE;

  IF NOT FOUND OR NOT public.is_project_owner(v_idea.project_id) THEN
    RAISE EXCEPTION 'Fikir bulunamadı' USING ERRCODE = 'P0022';
  END IF;
  IF v_idea.status <> 'open' THEN
    RAISE EXCEPTION 'Bu fikir için zaten karar verilmiş' USING ERRCODE = 'P0023';
  END IF;
  IF NOT p_accept AND v_note = '' THEN
    RAISE EXCEPTION 'Reddederken kısa bir not yazmalısınız' USING ERRCODE = 'P0024';
  END IF;
  IF char_length(v_note) > 500 THEN
    RAISE EXCEPTION 'Not en fazla 500 karakter olabilir' USING ERRCODE = 'P0025';
  END IF;

  -- Yazım korumasına "karar veriliyor" bilgisi (yalnızca bu işlem içinde)
  PERFORM set_config('fikirhane.deciding_idea', 'on', true);
  UPDATE public.project_ideas
     SET status = CASE WHEN p_accept THEN 'accepted' ELSE 'rejected' END,
         decision_note = v_note,
         decided_by = (SELECT auth.uid()),
         decided_at = now()
   WHERE id = p_idea_id;
  PERFORM set_config('fikirhane.deciding_idea', 'off', true);

  RETURN CASE WHEN p_accept THEN 'accepted' ELSE 'rejected' END;
END;
$$;

REVOKE ALL ON FUNCTION public.decide_idea(UUID, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decide_idea(UUID, BOOLEAN, TEXT) TO authenticated;

-- Fikir listesi: yazar, sayaçlar, "ben beğendim mi" tek sorguda.
-- Açık fikirler önce (en çok beğenilen üstte), sonra kararlılar (en yeni üstte).
CREATE OR REPLACE FUNCTION public.get_project_ideas(p_project_id UUID, p_status TEXT DEFAULT NULL)
RETURNS TABLE (
  id              UUID,
  project_id      UUID,
  title           TEXT,
  description     TEXT,
  status          TEXT,
  decision_note   TEXT,
  decided_at      TIMESTAMPTZ,
  decided_by_name TEXT,
  author_id       UUID,
  author_username TEXT,
  author_name     TEXT,
  author_avatar   TEXT,
  like_count      INT,
  comment_count   INT,
  liked_by_me     BOOLEAN,
  created_at      TIMESTAMPTZ,
  updated_at      TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT i.id, i.project_id, i.title, i.description, i.status, i.decision_note, i.decided_at,
         coalesce(nullif(trim(d.full_name), ''), d.username),
         i.author_id, a.username, coalesce(nullif(trim(a.full_name), ''), a.username), a.avatar_url,
         lc.n, cc.n,
         EXISTS (SELECT 1 FROM public.project_idea_likes l
                  WHERE l.idea_id = i.id AND l.user_id = (SELECT auth.uid())),
         i.created_at, i.updated_at
    FROM public.project_ideas i
    LEFT JOIN public.profiles a ON a.id = i.author_id
    LEFT JOIN public.profiles d ON d.id = i.decided_by
    CROSS JOIN LATERAL (SELECT count(*)::INT AS n FROM public.project_idea_likes l WHERE l.idea_id = i.id) lc
    CROSS JOIN LATERAL (SELECT count(*)::INT AS n FROM public.project_idea_comments c WHERE c.idea_id = i.id) cc
   WHERE i.project_id = p_project_id
     AND public.is_project_member(p_project_id)
     AND (p_status IS NULL OR i.status = p_status)
   ORDER BY (i.status = 'open') DESC,
            CASE WHEN i.status = 'open' THEN lc.n END DESC NULLS LAST,
            coalesce(i.decided_at, i.created_at) DESC
   LIMIT 300;
$$;

REVOKE ALL ON FUNCTION public.get_project_ideas(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_project_ideas(UUID, TEXT) TO authenticated;

-- Bir fikrin yorumları (eskiden yeniye)
CREATE OR REPLACE FUNCTION public.get_idea_comments(p_idea_id UUID)
RETURNS TABLE (
  id              UUID,
  idea_id         UUID,
  user_id         UUID,
  author_username TEXT,
  author_name     TEXT,
  author_avatar   TEXT,
  body            TEXT,
  created_at      TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT c.id, c.idea_id, c.user_id, a.username,
         coalesce(nullif(trim(a.full_name), ''), a.username), a.avatar_url,
         c.body, c.created_at
    FROM public.project_idea_comments c
    LEFT JOIN public.profiles a ON a.id = c.user_id
   WHERE c.idea_id = p_idea_id
     AND public.is_project_member(c.project_id)
   ORDER BY c.created_at
   LIMIT 500;
$$;

REVOKE ALL ON FUNCTION public.get_idea_comments(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_idea_comments(UUID) TO authenticated;

-- Panom: sunduğum fikirlerin durumu (hâlâ üyesi olduğum projelerde)
CREATE OR REPLACE FUNCTION public.get_my_ideas()
RETURNS TABLE (
  id            UUID,
  project_id    UUID,
  project_title TEXT,
  title         TEXT,
  status        TEXT,
  decision_note TEXT,
  decided_at    TIMESTAMPTZ,
  like_count    INT,
  comment_count INT,
  created_at    TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT i.id, i.project_id, p.title, i.title, i.status, i.decision_note, i.decided_at,
         (SELECT count(*)::INT FROM public.project_idea_likes l WHERE l.idea_id = i.id),
         (SELECT count(*)::INT FROM public.project_idea_comments c WHERE c.idea_id = i.id),
         i.created_at
    FROM public.project_ideas i
    JOIN public.projects p ON p.id = i.project_id
   WHERE i.author_id = (SELECT auth.uid())
     AND public.is_project_member(i.project_id)
   ORDER BY coalesce(i.decided_at, i.created_at) DESC
   LIMIT 100;
$$;

REVOKE ALL ON FUNCTION public.get_my_ideas() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_ideas() TO authenticated;
