CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Forme est prévue pour une seule personne : la contrainte interdit un second compte.
  is_only_account boolean NOT NULL DEFAULT true UNIQUE CHECK (is_only_account),
  name text NOT NULL,
  password_hash text NOT NULL,
  revision bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE login_sessions (
  token_hash bytea PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_sessions_account_id_idx ON login_sessions (account_id);

-- Une ligne par donnée (repas, séance, pesée...). data est validé par @forme/shared.
-- data IS NULL : donnée supprimée, gardée pour prévenir les autres appareils.
CREATE TABLE records (
  account_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  type text NOT NULL,
  id text NOT NULL,
  data jsonb,
  updated_at bigint NOT NULL,
  revision bigint NOT NULL,
  PRIMARY KEY (account_id, type, id)
);
CREATE UNIQUE INDEX records_revision_idx ON records (account_id, revision);
