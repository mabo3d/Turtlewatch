# Static alpha packaging

From the repository root, run `./pages/build.sh DESTINATION`. The destination must not
exist, and its parent must exist. The build requires `index.html` and `alpha.js`
in this directory and copies only the shell and three explicitly listed local
modules. Its service-worker cache version is derived from all shell inputs.

The worker's scope is its own directory, including on a GitHub Pages subpath.
It precaches the complete shell during installation and does not cache API
responses or user data. An update waits until existing clients leave, unless
the application explicitly sends `SKIP_WAITING` (or
`{type: 'SKIP_WAITING'}`) to the waiting worker after the user agrees.
Activation removes only obsolete alpha caches
for that same scope; it does not delete IndexedDB.

Browser storage remains subject to browser eviction and device loss; encourage
users to keep encrypted backups. A service worker is not itself a backup.
Run `node --test tests/pages_*.test.js` for the focused infrastructure checks.

Publishing requires GitHub Pages to be configured and a manual run of the
**Deploy static alpha to GitHub Pages** workflow with `confirm` set to `deploy`.
No push automatically publishes this artifact.
