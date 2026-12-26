-- Publishing is explicit. Neither column is populated from personal learning data.
CREATE TABLE IF NOT EXISTS site_posts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 kind TEXT NOT NULL CHECK (kind IN ('essay','project')),
 rev INTEGER NOT NULL,
 draft TEXT,
 live TEXT,
 updated INTEGER NOT NULL,
 published INTEGER,
 CHECK (draft IS NOT NULL OR live IS NOT NULL),
 CHECK ((live IS NULL) = (published IS NULL))
);
CREATE INDEX IF NOT EXISTS site_posts_public ON site_posts(kind,published DESC,id DESC) WHERE live IS NOT NULL;
CREATE INDEX IF NOT EXISTS site_posts_owner ON site_posts(kind,updated DESC,id DESC);
