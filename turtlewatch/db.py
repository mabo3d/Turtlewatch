"""Local SQLite infrastructure; no clinical records in this release."""
import sqlite3
from contextlib import contextmanager
from pathlib import Path

SCHEMA_VERSION = 8

@contextmanager
def connection(path: Path):
    db = sqlite3.connect(path, timeout=5)
    db.row_factory = sqlite3.Row
    db.execute('PRAGMA foreign_keys=ON')
    try:
        yield db
        db.commit()
    except BaseException:
        db.rollback()
        raise
    finally:
        db.close()

def migrate(path: Path):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    with connection(path) as db:
        db.execute('BEGIN IMMEDIATE')
        version = db.execute('PRAGMA user_version').fetchone()[0]
        if version > SCHEMA_VERSION:
            raise RuntimeError('Datenbankversion neuer als Anwendung')
        if version == 0:
            db.execute('CREATE TABLE settings (id INTEGER PRIMARY KEY CHECK(id=1), language_level INTEGER NOT NULL CHECK(language_level BETWEEN 1 AND 3), revision INTEGER NOT NULL CHECK(revision>=0))')
            db.execute('INSERT INTO settings VALUES (1,2,0)')
            db.execute('PRAGMA user_version=1')
        if version <= 1:
            from turtlewatch.health import DDL
            for statement in DDL: db.execute(statement)
            db.execute('PRAGMA user_version=2')
        if version <= 2:
            from turtlewatch.medication import DDL, seed
            for statement in DDL: db.execute(statement)
            seed(db)
            db.execute('PRAGMA user_version=3')
        if version <= 3:
            from turtlewatch.knowledge import DDL, seed
            for statement in DDL: db.execute(statement)
            seed(db)
            db.execute('PRAGMA user_version=4')
        if version <= 4:
            from turtlewatch.simulator import DDL
            for statement in DDL: db.execute(statement)
            db.execute('PRAGMA user_version=5')
        if version <= 5:
            from turtlewatch.research import DDL
            for statement in DDL: db.execute(statement)
            db.execute('PRAGMA user_version=6')
        if version <= 6:
            from turtlewatch.planning import DDL
            for statement in DDL: db.execute(statement)
            db.execute('PRAGMA user_version=7')
        if version <= 7:
            columns={row[1] for row in db.execute('PRAGMA table_info(settings)')}
            if 'display_language' not in columns:
                db.execute("ALTER TABLE settings ADD COLUMN display_language TEXT NOT NULL DEFAULT 'de' CHECK(display_language IN ('de','en','original'))")
            db.execute('PRAGMA user_version=8')
        from turtlewatch.knowledge import seed_ap11, seed_ap11_dev10, seed_ap11_dev21, seed_ap11_dev22, seed_ap11_dev33
        seed_ap11(db)
        seed_ap11_dev10(db)
        seed_ap11_dev21(db)
        seed_ap11_dev22(db)
        seed_ap11_dev33(db)
        if db.execute('PRAGMA quick_check').fetchone()[0] != 'ok':
            raise RuntimeError('Datenbankintegritätsfehler')
    path.chmod(0o600)
