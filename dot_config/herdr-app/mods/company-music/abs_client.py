"""Audiobookshelf client for the Pixel HQ MusicBox.

Config: ~/.config/pixel-hq/audiobookshelf.json  {"url": "https://abs.example.com", "token": "<API token>"}
The file must not be readable by group/others (chmod 600). Nothing here is ever written to the repo.
Only the configured server is contacted; redirects are never followed, so the token cannot leak to another host.
Playable items are addressed as abs://<libraryItemId>[/<episodeId>].
"""
import json
import os
import re
import time
from concurrent.futures import ThreadPoolExecutor
import urllib.error
import urllib.parse
import urllib.request

CONFIG_PATH = os.environ.get("PIXEL_HQ_ABS_CONFIG") or os.path.expanduser("~/.config/pixel-hq/audiobookshelf.json")
TIMEOUT = 8
ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,80}$")
TOKEN_RE = re.compile(r"^[A-Za-z0-9._~+/=-]{8,4096}$")
MAX_LIBRARIES = 5
MAX_RESULTS = 30
MIME_TYPES = ["audio/mpeg", "audio/mp4", "audio/aac", "audio/flac", "audio/ogg", "audio/opus", "audio/x-m4b", "audio/webm"]


class AbsError(Exception):
    pass


def num(value, default=0.0):
    try:
        out = float(value or 0)
    except (TypeError, ValueError):
        return default
    return out if out == out and abs(out) != float("inf") else default


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


_opener = urllib.request.build_opener(_NoRedirect)


def load_config():
    try:
        st = os.stat(CONFIG_PATH)
    except FileNotFoundError:
        raise AbsError(
            f'Audiobookshelf is not set up. Create {CONFIG_PATH} with {{"url": "https://your-server", "token": "..."}} and chmod 600 it.'
        ) from None
    except OSError as e:
        raise AbsError(f"Cannot read Audiobookshelf config: {e.strerror or e}") from None
    if os.name != "nt" and st.st_mode & 0o077:
        raise AbsError(f"{CONFIG_PATH} is readable by others. Run: chmod 600 {CONFIG_PATH}")
    try:
        with open(CONFIG_PATH, encoding="utf-8") as f:
            cfg = json.load(f)
    except (OSError, ValueError):
        raise AbsError(f"{CONFIG_PATH} is not valid JSON.") from None
    url = str(cfg.get("url") or "").strip().rstrip("/")
    token = str(cfg.get("token") or "").strip()
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc or parsed.query or parsed.fragment or any(c in url for c in "\r\n\0\t "):
        raise AbsError("Audiobookshelf url must be a plain http:// or https:// address.")
    if not TOKEN_RE.match(token):
        raise AbsError("Audiobookshelf token is missing or contains unexpected characters.")
    return url, token


def api(method, path, body=None, timeout=TIMEOUT, raw_limit=None):
    base, token = load_config()
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Authorization": f"Bearer {token}", "Accept": "application/json"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(  # noqa: S310 - scheme validated in load_config
        base + path, data=data, headers=headers, method=method)
    try:
        with _opener.open(req, timeout=timeout) as resp:
            raw = resp.read(raw_limit or 8 * 1024 * 1024)
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            raise AbsError("Audiobookshelf rejected the API token.") from None
        if 300 <= e.code < 400:
            raise AbsError("Audiobookshelf redirected the request; use the final server URL in the config.") from None
        raise AbsError(f"Audiobookshelf returned HTTP {e.code}.") from None
    except (urllib.error.URLError, OSError):
        raise AbsError(f"Cannot reach Audiobookshelf at {urllib.parse.urlsplit(base).netloc}.") from None
    if raw_limit:
        return raw
    if not raw.strip():
        return {}
    try:
        return json.loads(raw.decode("utf-8", errors="replace"))
    except ValueError:
        raise AbsError("Audiobookshelf sent an unreadable response.") from None


def parse_abs_url(url):
    m = re.match(r"^abs://([A-Za-z0-9_-]{1,80})(?:/([A-Za-z0-9_-]{1,80}))?$", str(url or "").strip())
    if not m:
        raise AbsError("Invalid Audiobookshelf item.")
    return m.group(1), m.group(2)


def auth_headers(stream_url):
    """Authorization header for a stream URL on the configured server (public session tracks need none)."""
    try:
        base, token = load_config()
    except AbsError:
        return {}
    if not str(stream_url).startswith(base + "/") or "/public/" in stream_url:
        return {}
    return {"Authorization": f"Bearer {token}"}


def _author(md):
    name = md.get("authorName") or md.get("author")
    if not name and isinstance(md.get("authors"), list):
        name = ", ".join(str(a.get("name")) for a in md["authors"] if isinstance(a, dict) and a.get("name"))
    return str(name or "")


def _entry(li_id, title, uploader, duration, episode_id=None, progress=None):
    if not ID_RE.match(str(li_id or "")) or (episode_id and not ID_RE.match(str(episode_id))):
        return None
    return {
        "id": f"{li_id}-{episode_id}" if episode_id else str(li_id),
        "title": str(title or "Untitled"),
        "uploader": str(uploader or ""),
        "duration": int(num(duration)),
        "url": f"abs://{li_id}/{episode_id}" if episode_id else f"abs://{li_id}",
        "source": "abs",
        "progress": progress,
    }


def _from_item(li):
    """Playable entries for one library item: the book itself, or the newest podcast episodes."""
    media = li.get("media") or {}
    md = media.get("metadata") or {}
    if li.get("mediaType") == "podcast" or "episodes" in media or media.get("numEpisodes") is not None:
        recent = li.get("recentEpisode")
        if isinstance(recent, dict):
            return [_entry(li.get("id"), recent.get("title"), md.get("title"), recent.get("duration"), recent.get("id"))]
        full = api("GET", f"/api/items/{urllib.parse.quote(str(li.get('id')))}?expanded=1")
        eps = (full.get("media") or {}).get("episodes") or []
        eps = sorted(eps, key=lambda e: e.get("publishedAt") or 0, reverse=True)[:5]
        return [_entry(li.get("id"), e.get("title"), md.get("title"), e.get("duration"), e.get("id")) for e in eps]
    return [_entry(li.get("id"), md.get("title"), _author(md), media.get("duration"))]


def _libraries():
    libs = api("GET", "/api/libraries").get("libraries") or []
    return [l for l in libs if ID_RE.match(str(l.get("id") or ""))][:MAX_LIBRARIES]


COVER_MAX_AGE = 7 * 24 * 3600
COVER_MAX_BYTES = 1024 * 1024


def _fetch_cover(cover_dir, li_id):
    """Download the cover once into cover_dir (the app can't send auth headers for images). Returns the file name or None."""
    name = f"{li_id}.jpg"
    path = os.path.join(cover_dir, name)
    try:
        if os.path.exists(path) and time.time() - os.path.getmtime(path) < COVER_MAX_AGE:
            return name
        data = api("GET", f"/api/items/{li_id}/cover?width=160&format=jpeg", timeout=6, raw_limit=COVER_MAX_BYTES)
        if not data.startswith(b"\xff\xd8"):
            return None
        tmp = f"{path}.tmp.{os.getpid()}"
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, path)
        return name
    except (AbsError, OSError):
        return name if os.path.exists(path) else None


def _attach_covers(results, cover_dir):
    if not cover_dir or not results:
        return
    try:
        os.makedirs(cover_dir, mode=0o700, exist_ok=True)
    except OSError:
        return
    ids = sorted({r["url"][len("abs://"):].split("/")[0] for r in results})
    with ThreadPoolExecutor(max_workers=6) as pool:
        covers = dict(zip(ids, pool.map(lambda i: _fetch_cover(cover_dir, i), ids)))
    for r in results:
        r["cover"] = covers.get(r["url"][len("abs://"):].split("/")[0])


def _recent_progress():
    """{item or item/episode: (lastUpdate, fraction)} for unfinished media, from the user's own progress."""
    out = {}
    for mp in api("GET", "/api/me").get("mediaProgress") or []:
        if not isinstance(mp, dict) or mp.get("isFinished"):
            continue
        key = f"{mp.get('libraryItemId')}/{mp.get('episodeId')}" if mp.get("episodeId") else str(mp.get("libraryItemId"))
        out[key] = (num(mp.get("lastUpdate")), min(1.0, max(0.0, num(mp.get("progress")))))
    return out


def search(query, cover_dir=None):
    """Empty query: what you are listening to, most recent first (newest additions if nothing is in progress).
    Otherwise books by title and by author, plus podcast episodes."""
    query = str(query or "").strip()
    results, seen = [], set()

    def add(entries):
        for e in entries:
            if e and e["url"] not in seen and len(results) < MAX_RESULTS:
                seen.add(e["url"])
                results.append(e)

    try:
        libs = _libraries()
        if query:
            q = urllib.parse.quote(query)
            authors = []
            for lib in libs:
                data = api("GET", f"/api/libraries/{lib['id']}/search?q={q}&limit=8")
                for key in ("book", "podcast"):
                    for hit in data.get(key) or []:
                        li = hit.get("libraryItem") if isinstance(hit, dict) else None
                        if li:
                            add(_from_item(li))
                for hit in (data.get("authors") or [])[:2]:
                    if isinstance(hit, dict) and ID_RE.match(str(hit.get("id") or "")):
                        authors.append((hit["id"], lib["id"]))
            for author_id, lib_id in authors[:3]:
                data = api("GET", f"/api/authors/{author_id}?include=items&library={lib_id}")
                for li in (data.get("libraryItems") or [])[:8]:
                    add(_from_item(li))
        else:
            progress = _recent_progress()
            started = []
            for li in api("GET", "/api/me/items-in-progress").get("libraryItems") or []:
                for e in _from_item(li):
                    if e and e["url"][len("abs://"):] in progress:
                        e["progress"] = progress[e["url"][len("abs://"):]][1]
                        started.append((progress[e["url"][len("abs://"):]][0], e))
            started.sort(key=lambda t: t[0], reverse=True)
            add([e for _, e in started])
            if not results:
                for lib in libs:
                    data = api("GET", f"/api/libraries/{lib['id']}/items?limit=6&sort=addedAt&desc=1&minified=1&page=0")
                    for li in (data.get("results") or [])[:6]:
                        add(_from_item(li))
    except AbsError as e:
        return {"status": "error", "error": str(e), "results": []}
    _attach_covers(results, cover_dir)
    return {"status": "ok", "query": query, "source": "abs", "results": results}


def start_session(item_id, episode_id=None):
    base, _ = load_config()
    if not ID_RE.match(item_id) or (episode_id and not ID_RE.match(episode_id)):
        raise AbsError("Invalid Audiobookshelf item.")
    path = f"/api/items/{item_id}/play" + (f"/{episode_id}" if episode_id else "")
    sess = api("POST", path, {
        "deviceInfo": {"clientName": "Pixel HQ", "deviceId": "pixel-hq"},
        "forceDirectPlay": True,
        "forceTranscode": False,
        "supportedMimeTypes": MIME_TYPES,
    }, timeout=20)
    sid = str(sess.get("id") or "")
    if not ID_RE.match(sid):
        raise AbsError("Audiobookshelf did not start a playback session.")
    origin = urllib.parse.urlsplit(base)
    tracks = []
    for t in sess.get("audioTracks") or []:
        full = urllib.parse.urljoin(base + "/", str(t.get("contentUrl") or ""))
        parts = urllib.parse.urlsplit(full)
        if (parts.scheme, parts.netloc) != (origin.scheme, origin.netloc):
            raise AbsError("Audiobookshelf returned a track on a different host; refusing to play it.")
        tracks.append({"url": full, "start": num(t.get("startOffset")), "dur": num(t.get("duration"))})
    tracks.sort(key=lambda t: t["start"])
    if not tracks:
        raise AbsError("This item has no playable audio.")
    duration = num(sess.get("duration")) or tracks[-1]["start"] + tracks[-1]["dur"]
    current = num(sess.get("currentTime"))
    if duration and current >= duration - 5:
        current = 0.0  # already finished: start over
    title = str(sess.get("displayTitle") or "Audiobook")
    author = str(sess.get("displayAuthor") or "")
    return {
        "session": sid,
        "tracks": tracks,
        "duration": int(duration),
        "current": max(0.0, current),
        "title": f"{title} · {author}" if author else title,
    }


def track_index(tracks, t):
    idx = 0
    for i, tr in enumerate(tracks):
        if tr["start"] <= t:
            idx = i
    return idx


def sync(session, current_time, listened, duration, close=False):
    """Push progress to the server; True on success. Never raises (a flaky server must not stop playback)."""
    if not ID_RE.match(str(session or "")):
        return False
    try:
        api("POST", f"/api/session/{session}/{'close' if close else 'sync'}", {
            "currentTime": round(max(0.0, num(current_time)), 2),
            "timeListened": int(max(0, num(listened))),
            "duration": int(num(duration)),
        }, timeout=5)
        return True
    except AbsError:
        return False
