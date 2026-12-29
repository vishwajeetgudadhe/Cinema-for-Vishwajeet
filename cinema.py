# Cinema for Vishwajeet: the night job.
# It asks TMDB where each film can be watched in India (the answers come from JustWatch), and OMDb for the Rotten Tomatoes score.
# It writes live.json for the app and live.csv for the Google Sheet. The keys are repository secrets: TMDB_KEY and OMDB_KEY.
import json, os, re, sys, time, csv, threading, unicodedata, urllib.request, urllib.parse, urllib.error, datetime
from concurrent.futures import ThreadPoolExecutor

TMDB = os.environ.get('TMDB_API', 'https://api.themoviedb.org/3')
OMDB = os.environ.get('OMDB_API', 'https://www.omdbapi.com/')
KEY, OKEY = os.environ.get('TMDB_KEY', '').strip(), os.environ.get('OMDB_KEY', '').strip()
LAND = 'IN'
OMDB_A_DAY = int(os.environ.get('OMDB_A_DAY', '950'))
TODAY = datetime.date.today()
DAY = (TODAY - datetime.date(1970, 1, 1)).days
# one name for each service, whatever TMDB calls it
SAME = [('Netflix', 'Netflix'), ('Amazon Prime Video', 'Prime Video'), ('Prime Video', 'Prime Video'), ('MUBI', 'MUBI'), ('Hotstar', 'JioHotstar'), ('JioCinema', 'JioHotstar'),
        ('Sony Liv', 'SonyLIV'), ('SonyLIV', 'SonyLIV'), ('Zee5', 'ZEE5'), ('MX Player', 'MX Player'), ('Lionsgate', 'Lionsgate Play'), ('Sun Nxt', 'Sun NXT'), ('Hoichoi', 'hoichoi'),
        ('YouTube', 'YouTube'), ('Apple TV+', 'Apple TV+'), ('Apple TV Plus', 'Apple TV+'), ('Apple TV', 'Apple TV'), ('Google Play', 'Google Play'), ('Crunchyroll', 'Crunchyroll')]


def one_name(n):
    for a, b in SAME:
        if a.lower() in n.lower():
            return b
    return n.strip()


class Stop(Exception):
    pass


gate, last = threading.Lock(), [0.0]


def ask(url, params, head=None, pause=0.028):
    """one question, asked again when the other side is busy"""
    for turn in range(5):
        with gate:  # not more than about 35 questions a second
            wait = last[0] + pause - time.time()
            if wait > 0:
                time.sleep(wait)
            last[0] = time.time()
        try:
            r = urllib.request.Request(url + '?' + urllib.parse.urlencode(params), headers={'Accept': 'application/json', 'User-Agent': 'cinema-for-vishwajeet', **(head or {})})
            with urllib.request.urlopen(r, timeout=30) as f:
                return json.loads(f.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code == 401:
                raise Stop('401')
            if e.code == 404:
                return None
            time.sleep(min(20, float(e.headers.get('Retry-After') or 1.5 * (turn + 1))))
        except Exception:
            time.sleep(1.5 * (turn + 1))
    return None


def tmdb(path, **p):
    if KEY.startswith('eyJ'):
        return ask(TMDB + path, p, {'Authorization': 'Bearer ' + KEY})
    return ask(TMDB + path, {**p, 'api_key': KEY})


fold = lambda s: re.sub('[^a-z0-9]', '', unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower())


def find(f):
    """the TMDB number of a film: by its IMDb number, or else by its name, its year and its director"""
    if f['tt']:
        j = tmdb('/find/' + f['tt'], external_source='imdb_id') or {}
        for kind, key in (('movie', 'movie_results'), ('tv', 'tv_results')):
            if j.get(key):
                return kind, j[key][0]['id']
        return None
    last_names = [fold(n.split(' ')[-1]) for n in f['d'].split(', ') if n and n != 'Unknown']
    for name in dict.fromkeys(x for x in (f['t'], f['o']) if x):
        for y in (f['y'], f['y'] + 1, f['y'] - 1):
            for m in ((tmdb('/search/movie', query=name, primary_release_year=y) or {}).get('results') or [])[:4]:
                c = tmdb('/movie/%d/credits' % m['id']) or {}
                who = ' '.join(fold(x['name']) for x in c.get('crew', []) if x.get('job') == 'Director')
                if any(n and n in who for n in last_names):
                    return 'movie', m['id']
    return None


def names(crew, jobs, n):
    return list(dict.fromkeys(x['name'] for x in crew if x.get('job') in jobs))[:n]


def places(j):
    p = ((j or {}).get('results') or {}).get(LAND) or {}
    get = lambda *k: sorted({one_name(x['provider_name']) for y in k for x in p.get(y, [])})
    stream = get('flatrate', 'free', 'ads')
    return stream, [x for x in get('rent', 'buy') if x not in stream]


def look(f, old):
    """everything about one film"""
    where = (old.get('q') or 'movie', old['z']) if old.get('z') else find(f)
    if not where:
        return f, None, None
    kind, z = where
    j = tmdb('/%s/%d' % (kind, z), append_to_response='credits,external_ids,watch/providers')
    if not j:
        return f, None, None
    crew = j.get('credits', {}).get('crew', [])
    o = {'z': z}
    if kind == 'tv':
        o['q'] = 'tv'
        n, m = j.get('number_of_episodes') or 0, (j.get('episode_run_time') or [0])[0]
        if n and m:
            o['e'] = [n, m]
        o['w'] = [x['name'] for x in j.get('created_by', [])][:3]
        o['c'] = ' '.join(j.get('origin_country') or [])
    else:
        o['w'] = names(crew, ('Screenplay', 'Writer', 'Story', 'Author'), 4)
        o['k'] = names(crew, ('Director of Photography', 'Cinematography'), 2)
        o['u'] = names(crew, ('Original Music Composer', 'Music'), 2)
        o['c'] = ' '.join(j.get('origin_country') or [x['iso_3166_1'] for x in j.get('production_countries', [])])
        if j.get('runtime'):
            o['l'] = j['runtime']
    o['p'], o['n'], o['a'] = j.get('poster_path') or '', j.get('title') or j.get('name') or '', [x['name'] for x in j.get('credits', {}).get('cast', [])[:4]]
    tt = (j.get('external_ids') or {}).get('imdb_id') or ''
    if not f['tt'] and tt:
        o['x'] = tt
    o['y'] = DAY
    return f, {k: v for k, v in o.items() if v or k == 'y'}, places(j.get('watch/providers'))


def main():
    here = json.load(open('data.json', encoding='utf-8'))
    try:
        old = json.load(open('live.json', encoding='utf-8'))
    except Exception:
        old = {}
    first = not old.get('at')
    keep = old.get('f', {})
    nm, sv = old.get('nm', []), old.get('sv', [])
    ix = {n: i for i, n in enumerate(nm)}

    def num(n, table=nm, index=ix):
        if n not in index:
            index[n] = len(table)
            table.append(n)
        return index[n]
    si = {n: i for i, n in enumerate(sv)}
    films = []
    for a in here['films']:
        a = a + [''] * (16 - len(a))
        films.append({'id': a[0], 'k': a[1], 't': a[2], 'o': a[3], 'y': a[4], 'd': a[5], 'tt': a[15] or (a[0] if a[0].startswith('tt') else ''), 'seen': False})
    mine = {f['tt'] for f in films if f['tt']}
    for a in here['seen']:
        if 'tt' + a[0] not in mine and a[5] in 'fds':
            films.append({'id': 'tt' + a[0], 'k': a[5], 't': a[1], 'o': '', 'y': a[2], 'd': a[7], 'tt': 'tt' + a[0], 'seen': True})
    rank = {i: n for n, i in enumerate(here.get('best', []))}
    films.sort(key=lambda f: (f['seen'], rank.get(f['id'], 9999)))
    say = []
    # 1. TMDB: people, pictures, and where it streams
    if KEY:
        try:
            tmdb('/configuration')
        except Stop:
            sys.exit('TMDB does not accept the key. Look at the secret TMDB_KEY: it must be the API key from themoviedb.org, Settings, API, without any space.')
        todo = [f for f in films if not keep.get(f['id'], {}).get('y') and not (keep.get(f['id'], {}).get('no', 0) > DAY - 30) or keep.get(f['id'], {}).get('y', DAY) < DAY - 90]
        fast = [f for f in films if not f['seen'] and keep.get(f['id'], {}).get('z') and f not in todo] if len(todo) < 4000 else []
        found = 0

        def store(f, o, w):
            k = keep.setdefault(f['id'], {})
            if o is None and w is None:
                k['no'] = DAY
                return
            if o:
                for x in ('w', 'k', 'u', 'a'):
                    if x in o:
                        o[x] = [num(n) for n in o[x]]
                for x in ('no', 'w', 'k', 'u', 'a', 'p', 'e', 'l', 'c', 'n'):
                    k.pop(x, None)
                k.update(o)
            if w is not None and not f['seen']:
                before = {x[0]: x[1] for x in k.get('s', [])}
                k['s'] = [[i, before.get(i, 0 if first else DAY)] for i in (num(n, sv, si) for n in w[0])]
                k['r'] = [num(n, sv, si) for n in w[1]]
                for x in ('s', 'r'):
                    if not k[x]:
                        k.pop(x)
        with ThreadPoolExecutor(8) as pool:
            for n, (f, o, w) in enumerate(pool.map(lambda f: look(f, keep.get(f['id'], {})), todo), 1):
                store(f, o, w)
                found += o is not None
                if n % 250 == 0:
                    print('  %d of %d films looked up' % (n, len(todo)), flush=True)

            def again(f):
                k = keep[f['id']]
                j = tmdb('/%s/%d/watch/providers' % (k.get('q') or 'movie', k['z']))
                return f, (places(j) if j else None)
            for f, w in pool.map(again, fast):
                if w is not None:
                    store(f, {}, w)
        on = sum(1 for f in films if not f['seen'] and keep.get(f['id'], {}).get('s'))
        old['at'] = DAY
        say.append('%d films looked up, %d of them found. %d films of your list and your shelf stream in India today.' % (len(todo) + len(fast), found + len(fast), on))
    else:
        say.append('The secret TMDB_KEY is missing, so nobody could ask where the films stream.')
    # 2. OMDb: Rotten Tomatoes, IMDb, Metacritic. A free key may ask a thousand times a day, so the best matches come first
    if OKEY:
        left, got, stop = OMDB_A_DAY, 0, ''
        want = [f for f in films if not f['seen'] and f['k'] in 'fdt' and (f['tt'] or keep.get(f['id'], {}).get('x'))]
        age = lambda f: keep.get(f['id'], {}).get('o', 0)
        want.sort(key=lambda f: (age(f) > 0, age(f), rank.get(f['id'], 9999)))
        want = [f for f in want if age(f) < DAY - 120][:left]

        def score(f):
            try:
                return f, ask(OMDB, {'i': f['tt'] or keep[f['id']]['x'], 'apikey': OKEY})
            except Stop:
                return f, 'stop'
        with ThreadPoolExecutor(4) as pool:
            for f, j in pool.map(score, want):
                if j == 'stop' or (j and 'limit' in str(j.get('Error', '')).lower()):
                    stop = 'OMDb says no: the thousand questions of today are used up, or the key is not confirmed yet (there is a link in their mail).'
                    continue
                if not j:
                    continue
                k = keep.setdefault(f['id'], {})
                k['o'] = DAY
                if j.get('Response') != 'True':
                    continue
                got += 1
                for r in j.get('Ratings', []):
                    if r.get('Source') == 'Rotten Tomatoes' and r['Value'].endswith('%'):
                        k['t'] = int(r['Value'][:-1])
                m, i, v = j.get('Metascore', ''), j.get('imdbRating', ''), j.get('imdbVotes', '').replace(',', '')
                if m.isdigit():
                    k['m'] = int(m)
                if re.fullmatch(r'\d+(\.\d)?', i):
                    k['i'] = float(i)
                if v.isdigit():
                    k['v'] = int(v)
                g = j.get('Genre', '')
                if g and g != 'N/A':
                    k['g'] = g
        rest = sum(1 for f in films if not f['seen'] and f['k'] in 'fdt' and (f['tt'] or keep.get(f['id'], {}).get('x')) and not age(f))
        say.append('%d scores fetched.%s %s' % (got, ' %d are still to come, the next ones tonight.' % rest if rest else ' That is all of them.', stop))
    else:
        say.append('The secret OMDB_KEY is missing, so there are no scores from Rotten Tomatoes.')
    if not KEY and not OKEY:
        sys.exit('\n'.join(say) + '\nSettings, Secrets and variables, Actions, New repository secret.')
    ids = {f['id'] for f in films}
    keep = {i: k for i, k in keep.items() if i in ids}
    out = {'at': old.get('at', 0), 'sv': sv, 'nm': nm, 'f': keep}
    json.dump(out, open('live.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    # 3. the same for the Google Sheet
    with open('live.csv', 'w', encoding='utf-8', newline='') as h:
        w = csv.writer(h)
        w.writerow(['ID', 'Streams in India', 'Rotten Tomatoes', 'IMDb', 'Metacritic', 'Written by', 'Camera', 'Music', 'New since', 'Poster'])
        for f in films:
            k = keep.get(f['id'])
            if not k or len(k) < 2:
                continue
            new = max([d for _, d in k.get('s', [])] or [0])
            w.writerow([f['tt'] or f['id'], ', '.join(sv[i] for i, _ in k.get('s', [])), k.get('t', ''), k.get('i', ''), k.get('m', '')] + [', '.join(nm[i] for i in k.get(x, [])) for x in 'wku'] + [str(datetime.date(1970, 1, 1) + datetime.timedelta(new)) if new else '', k.get('p', '')])
    print('\n'.join(say))
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8').write('\n\n'.join(say) + '\n')


if __name__ == '__main__':
    main()
