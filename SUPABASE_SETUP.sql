-- ═══════════════════════════════════════════════════════════════════
-- ORPI DÉCLIC IMMO — Configuration Supabase
-- Copiez-collez ce script dans :
-- Supabase Dashboard → SQL Editor → New query → Exécuter
-- ═══════════════════════════════════════════════════════════════════

-- 1. Créer la table principale
CREATE TABLE IF NOT EXISTS orpi_data (
  id          BIGSERIAL PRIMARY KEY,
  agence_id   TEXT NOT NULL,
  collection  TEXT NOT NULL,
  data        JSONB NOT NULL DEFAULT '[]',
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (agence_id, collection)
);

-- 2. Index pour les requêtes fréquentes
CREATE INDEX IF NOT EXISTS idx_orpi_data_agence_collection
  ON orpi_data (agence_id, collection);

-- 3. Activer les mises à jour en temps réel (Realtime)
ALTER TABLE orpi_data REPLICA IDENTITY FULL;

-- 4. Politique de sécurité : accès libre avec la clé anonyme
--    (adapté pour une app interne — pas de données publiques sensibles)
ALTER TABLE orpi_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "acces_libre_orpi" ON orpi_data
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- 5. Activer Realtime sur cette table
--    (à faire aussi dans Dashboard → Realtime → Tables → cocher orpi_data)
BEGIN;
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime FOR TABLE orpi_data;
COMMIT;

-- ═══════════════════════════════════════════════════════════════════
-- VÉRIFICATION : cette requête doit retourner la table créée
-- SELECT * FROM orpi_data LIMIT 5;
-- ═══════════════════════════════════════════════════════════════════
