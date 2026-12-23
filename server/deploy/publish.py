"""GitHub Actions client. Send one verified bundle to the existing ECS website."""
import base64
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import ssl
import sys
import time

HOST = '47.93.144.215'
PATH = '/_juanjuan/release'
NETWORK = (OSError, http.client.HTTPException)


def request(path, *, auth=None, upload=None, digest=None):
    # HTTPSConnection validates the IP certificate and never follows redirects.
    conn = http.client.HTTPSConnection(HOST, context=ssl.create_default_context(), timeout=35)
    try:
        headers = {'Cache-Control': 'no-cache', 'Accept-Encoding': 'identity'}
        if auth:
            if path != PATH:
                raise ValueError('unexpected destination')
            headers['Authorization'] = auth
        else:
            headers['X-Juan'] = '1'
        if upload is not None:
            conn.connect()
            conn.sock.settimeout(420)
            headers['Content-Type'] = 'application/octet-stream'
            headers['Content-Length'] = str(os.fstat(upload.fileno()).st_size)
            headers['X-Juan-SHA256'] = digest
            conn.request('POST', path, body=upload, headers=headers)
        else:
            conn.request('GET', path, headers=headers)
        response = conn.getresponse()
        if response.status != 200:
            raise RuntimeError(f'{path} returned HTTP {response.status}')
        return response.read(2*1024*1024)
    finally:
        conn.close()


def read(path, auth=None):
    for attempt in range(3):
        try:
            return request(path, auth=auth)
        except NETWORK:
            if attempt == 2:
                raise
            time.sleep(3)


def check_status(auth):
    info = json.loads(read(PATH, auth))
    if (not re.fullmatch('[0-9a-f]{64}', info['manifest'])
            or not re.fullmatch('[a-zA-Z0-9_.-]{1,100}', info['release'])):
        raise ValueError('bad server status')
    return info


def publish(package, digest, manifest, home, token):
    if not re.fullmatch('[a-zA-Z0-9_-]{48}', token):
        raise ValueError('missing ECS publishing credential')
    if not all(re.fullmatch('[a-f0-9]{64}', v) for v in (digest, manifest, home)):
        raise ValueError('missing build checksums')
    auth = 'Basic ' + base64.b64encode(('jjactions:' + token).encode()).decode('ascii')
    with package.open('rb') as src:
        if hashlib.file_digest(src, 'sha256').hexdigest() != digest:
            raise ValueError('artifact does not match the build')
        before = check_status(auth)
        print('Current release:', before['release'], flush=True)
        if before['manifest'] != manifest:
            src.seek(0)
            try:
                request(PATH, auth=auth, upload=src, digest=digest)
            except NETWORK:
                # The connection can drop after activation. Never replay a POST.
                print('Upload response interrupted. Checking active release.', flush=True)
                time.sleep(8)
        else:
            print('Identical manifest. Skipping upload and restart.')
    after = check_status(auth)
    if after['manifest'] != manifest:
        raise RuntimeError('the expected release is not active')
    if hashlib.sha256(read('/')).hexdigest() != home:
        raise RuntimeError('public homepage does not match the build')
    data = json.loads(read('/api/library?view=index'))
    if data.get('owner') is not False or not isinstance(data.get('items'), list):
        raise RuntimeError('public library health check failed')
    return after['release']


if __name__ == '__main__':
    version = publish(Path(sys.argv[1]), os.environ['ARCHIVE_SHA'], os.environ['MANIFEST_SHA'],
                      os.environ['HOME_SHA'], os.environ.pop('ECS_PUBLISH_TOKEN'))
    print('Verified ECS release:', version)
    with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8') as out:
        print(f'### [卷卷空间](https://{HOST}/) 已核验\n', file=out)
        print(f'提交 `{os.environ["GITHUB_SHA"]}`，服务器版本 `{version}`。', file=out)
        print(f'\n发布清单 `{os.environ["MANIFEST_SHA"]}`，首页及题库接口正常。', file=out)
