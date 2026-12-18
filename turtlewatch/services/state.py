"""Persistent settings with optimistic concurrency; simulation is not clinical state."""
from turtlewatch.db import connection

class Conflict(Exception):
    pass

def settings(path):
    with connection(path) as db:
        return dict(db.execute('SELECT language_level, display_language, revision FROM settings WHERE id=1').fetchone())

def update_settings(path, level, display_language, revision):
    with connection(path) as db:
        result = db.execute('UPDATE settings SET language_level=?, display_language=?, revision=revision+1 WHERE id=1 AND revision=?', (level,display_language,revision))
        if result.rowcount != 1:
            raise Conflict()
        return dict(db.execute('SELECT language_level, display_language, revision FROM settings WHERE id=1').fetchone())
