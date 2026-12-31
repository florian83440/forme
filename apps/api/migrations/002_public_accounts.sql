-- L'inscription est ouverte : la limite à un seul compte disparaît.
ALTER TABLE accounts DROP COLUMN is_only_account;
-- En minuscules. NULL : compte créé avant les e-mails, complété à sa prochaine connexion.
ALTER TABLE accounts ADD COLUMN email text UNIQUE CHECK (email = lower(email));
