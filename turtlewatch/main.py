from contextlib import asynccontextmanager
from typing import Literal
from pathlib import Path
import os
from urllib.parse import urlparse
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware
from turtlewatch.db import connection, migrate, SCHEMA_VERSION
from turtlewatch.services.state import settings, update_settings, Conflict

VERSION = '0.10.0-dev.55'
STATIC = Path(__file__).parent / 'static'
MODULES = ['Gesundheitsakte','Dokumentenimport','Verlaufsanalyse','Medikamente','Tablettenoptimierung','Simulator','Wirkungsdatenbank','Blutwertprognose','Einnahmeplanung','Lexikon','Berichte','Datensicherung']

def normalize_host(entry: str) -> str:
    value = entry.strip()
    if not value:
        return ''
    if '://' in value:
        parsed = urlparse(value)
        value = parsed.hostname or ''
    if value.startswith('['):
        closing = value.find(']')
        if closing != -1:
            host = value[1:closing]
            rest = value[closing+1:]
            if not rest or (rest.startswith(':') and rest[1:].isdigit()):
                value = host
    if value and ':' in value and value.count(':') == 1:
        host, port = value.rsplit(':', 1)
        if port.isdigit():
            value = host
    value = value.strip().lower()
    if value and ':' in value and not value.startswith('['):
        value = f'[{value}]'
    return value

def allowed_hosts():
    configured = os.environ.get('TURTLEWATCH_ALLOWED_HOSTS')
    if configured:
        hosts = [normalize_host(h) for h in configured.split(',')]
        hosts = [h for h in hosts if h]
        return hosts or ['localhost','127.0.0.1','[::1]','testserver']
    return ['localhost','127.0.0.1','[::1]','testserver','192.168.0.70']

class SettingsUpdate(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    language_level: int = Field(ge=1,le=3)
    display_language: Literal['de','en','original'] = 'de'
    revision: int = Field(ge=0)

class SettingsResponse(SettingsUpdate):
    pass

class ResetRequest(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    confirm: bool

def create_app(db_path=None):
    path = Path(db_path or os.environ.get('TURTLEWATCH_DB', str(Path.home()/'.turtlewatch'/'turtlewatch.sqlite3')))
    @asynccontextmanager
    async def lifespan(app):
        migrate(path)
        yield
    app = FastAPI(title='Turtlewatch', version=VERSION, lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url='/api/v1/schema')
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=allowed_hosts())
    @app.middleware('http')
    async def protect(request: Request, call_next):
        # No cross-origin writes, no external scripts, no caching of application data.
        if request.method not in ('GET','HEAD','OPTIONS'):
            origin = request.headers.get('origin')
            if origin and origin != str(request.base_url).rstrip('/'):
                return JSONResponse({'error':{'code':'origin','message':'Fremder Ursprung nicht erlaubt'}},403)
            if request.headers.get('sec-fetch-site') == 'cross-site':
                return JSONResponse({'error':{'code':'origin','message':'Fremder Ursprung nicht erlaubt'}},403)
            if request.headers.get('content-type','').split(';')[0].strip().lower() != 'application/json':
                return JSONResponse({'error':{'code':'content_type','message':'JSON erforderlich'}},415)
        response = await call_next(request)
        response.headers['Cache-Control']='no-store'
        response.headers['X-Content-Type-Options']='nosniff'
        response.headers['Content-Security-Policy']="default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"
        response.headers['Referrer-Policy']='no-referrer'
        return response
    @app.exception_handler(RequestValidationError)
    async def invalid(request, exc):
        return JSONResponse({'error':{'code':'validation','message':'Ungültige Eingabe'}},422)
    @app.exception_handler(Conflict)
    async def conflict(request, exc):
        return JSONResponse({'error':{'code':'conflict','message':'Einstellungen wurden zwischenzeitlich geändert. Neu laden.'}},409)
    @app.exception_handler(Exception)
    async def internal(request, exc):
        return JSONResponse({'error':{'code':'internal','message':'Interner Fehler'}},500)
    @app.get('/')
    def index(): return FileResponse(STATIC/'index.html')
    @app.get('/sw.js')
    def service_worker(): return FileResponse(STATIC/'sw.js', media_type='application/javascript')
    @app.get('/manifest.webmanifest')
    def manifest(): return FileResponse(STATIC/'manifest.webmanifest', media_type='application/manifest+json')
    @app.get('/version.json')
    def version():
        latest = os.environ.get('TURTLEWATCH_LATEST_VERSION', VERSION)
        return {'version':VERSION,'latest_version':latest,'update_available':latest != VERSION,
                'update_check_enabled_by_default':False,
                'update_source':'same-origin-service-worker','data_policy':'local-device-only'}
    @app.get('/api/v1/status')
    def status(): return {'version':VERSION,'schema_version':SCHEMA_VERSION,'clinical_ready':False,'health_api':'synthetic_only','health_ui':'synthetic_demo','medication_ui':'synthetic_only','simulator_ui':'synthetic_revisioned','forecast_ready':False,'modules':[{'name':m,'status':'planned'} for m in MODULES]}
    @app.get('/api/v1/settings',response_model=SettingsResponse)
    def read_settings(): return settings(path)
    @app.put('/api/v1/settings',response_model=SettingsResponse)
    def write_settings(body: SettingsUpdate): return update_settings(path,body.language_level,body.display_language,body.revision)
    @app.post('/api/v1/app/reset')
    def reset_local_app(body: ResetRequest):
        if body.confirm is not True:
            return JSONResponse({'error':{'code':'confirmation_required','message':'Reset nicht bestätigt'}},400)
        tables = ('planning_revision','sim_revision','sim_workspace','med_entry','med_plan','health_event','research_run','health_scope')
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE')
            placeholders = ','.join('?' for _ in tables)
            triggers = db.execute(f"SELECT name, sql FROM sqlite_master WHERE type='trigger' AND tbl_name IN ({placeholders})", tables).fetchall()
            for trigger in triggers:
                db.execute('DROP TRIGGER "' + trigger['name'].replace('"', '""') + '"')
            for table in tables:
                if table == 'health_scope':
                    db.execute("DELETE FROM health_scope WHERE kind='simulation'")
                db.execute(f'DELETE FROM {table}')
            db.execute("UPDATE settings SET language_level=2, display_language='de', revision=0 WHERE id=1")
            for trigger in triggers:
                db.execute(trigger['sql'])
        return {'reset':True,'preserved':['ingredient','product','knowledge_fact','knowledge_model_assumption','knowledge_source']}
    from turtlewatch.health import router
    app.include_router(router(path))
    from turtlewatch.medication import router as medication_router
    app.include_router(medication_router(path))
    from turtlewatch.optimizer import router as optimizer_router
    app.include_router(optimizer_router(path))
    from turtlewatch.knowledge import router as knowledge_router
    app.include_router(knowledge_router(path))
    from turtlewatch.simulator import router as simulator_router
    app.include_router(simulator_router(path))
    from turtlewatch.timeline import router as timeline_router
    app.include_router(timeline_router(path))
    from turtlewatch.research import router as research_router
    app.include_router(research_router(path))
    from turtlewatch.nonlinear import router as nonlinear_router
    app.include_router(nonlinear_router())
    from turtlewatch.physiology import router as physiology_router
    app.include_router(physiology_router())
    from turtlewatch.simthyr_port import router as simthyr_router
    app.include_router(simthyr_router())
    from turtlewatch.simthyr_equilibrium import router as equilibrium_router
    app.include_router(equilibrium_router(path))
    from turtlewatch.absorption import router as absorption_router
    app.include_router(absorption_router(path))
    from turtlewatch.systemic import router as systemic_router
    app.include_router(systemic_router(path))
    from turtlewatch.calibration import router as calibration_router
    app.include_router(calibration_router())
    from turtlewatch.calibration_extended import router as extended_calibration_router
    app.include_router(extended_calibration_router(path))
    from turtlewatch.personalized_reference import router as reference_router
    app.include_router(reference_router(path))
    from turtlewatch.equivalence import router as equivalence_router
    app.include_router(equivalence_router(path))
    from turtlewatch.planning import router as planning_router
    app.include_router(planning_router(path))
    app.mount('/static',StaticFiles(directory=STATIC),name='static')
    return app

app = create_app()
