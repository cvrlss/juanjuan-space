"""Exercise the HTTP hand-off without production credentials or a live service."""
import base64
import hashlib
import http.client
import json
from pathlib import Path
import secrets
import socket
import sys
import tempfile
import unittest
from unittest import mock

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root/'server/deploy'))
import chunks
import publish
import receive


def sha(data):
    return hashlib.sha256(data).hexdigest()


class TestFrontendRetention(unittest.TestCase):
    def pack(self, version, live=None):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            files = {}
            for name, data in [('index.html', version.encode()),
                               ('assets/main-'+version*8+'.js', ('js '+version).encode()),
                               ('assets/ui-'+version*8+'.css', ('style '+version).encode()),
                               ('assets/vue-12345678.js', b'shared'),
                               ('data/content-'+version+'.json', version.encode())]:
                path = folder/Path(name).name
                path.write_bytes(data)
                files['public/'+name] = path
            chunks.include_chunks(files, folder, live.__getitem__ if live else None)
            return {'/'+name[7:] if name!='public/index.html' else '/': path.read_bytes()
                    for name, path in files.items()}

    def test_only_keep_the_last_distinct_frontend(self):
        first = self.pack('a')
        second = self.pack('b', first)
        self.assertEqual(second['/'], b'b')
        self.assertEqual(second['/assets/main-aaaaaaaa.js'], b'js a')
        self.assertEqual(second['/assets/ui-aaaaaaaa.css'], b'style a')
        self.assertNotIn('/data/content-a.json', second)
        self.assertEqual(self.pack('b', second), second)
        third = self.pack('c', second)
        self.assertIn('/assets/main-bbbbbbbb.js', third)
        self.assertNotIn('/assets/main-aaaaaaaa.js', third)
        self.assertNotIn('/assets/ui-aaaaaaaa.css', third)
        self.assertEqual(third['/assets/vue-12345678.js'], b'shared')

    def test_refuse_incorrect_or_non_asset_sources(self):
        live = self.pack('a')
        live['/assets/main-aaaaaaaa.js'] = b'mismatched'
        with self.assertRaisesRegex(ValueError, 'Corrupt'):
            self.pack('b', live)
        for path in ('../app-12345678.js', 'secret.env', 'source-12345678.js.map',
                     '/data/x-12345678.js', 'https://example.invalid/main-01234567.js'):
            with self.assertRaises(ValueError):
                chunks.checked({path: sha(b'data')})

    def test_require_a_matching_active_index(self):
        live = self.pack('a')
        index = '/'+chunks.inventory(sha(live['/']))
        metadata = json.loads(live[index])
        metadata['home'] = sha(b'other')
        live[index] = json.dumps(metadata).encode()
        with self.assertRaisesRegex(ValueError, 'active site'):
            self.pack('b', live)


class TestRelease(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.auth = Path(tmp.name)/'verifier'
        self.token = secrets.token_urlsafe(36)
        self.header = 'Basic '+base64.b64encode(('jjactions:'+self.token).encode()).decode()
        self.auth.write_text(sha(self.header.encode()), 'ascii')
        self.archive = Path(tmp.name)/'package'
        self.archive.write_bytes(b'only a fixture')
        self.digest = sha(self.archive.read_bytes())
        self.head = sha(b'page')
        self.manifest = sha(b'new')
        self.active = sha(b'old')
        self.calls = []
        self.uploads = 0
        temporary_file = tempfile.TemporaryFile
        for patch in [mock.patch.object(receive, 'AUTH', self.auth),
                      mock.patch.object(receive, 'gate', self.gate),
                      mock.patch.object(receive.tempfile, 'TemporaryFile',
                                        lambda **kw: temporary_file(dir=tmp.name))]:
            patch.start()
            self.addCleanup(patch.stop)

    def gate(self, command, stream=None):
        self.calls.append(command)
        if command == 'status':
            return ['release: test', 'manifest: '+self.active, 'JJ_DEPLOY_READY']
        self.assertEqual(command, 'deploy '+self.digest)
        self.assertEqual(stream.read(), self.archive.read_bytes())
        self.active = self.manifest
        return ['JJ_DEPLOY_OK test']

    def send(self, method, auth, data=b'', digest='', path=receive.PATH, extra=''):
        client, server = socket.socketpair()
        with client, server:
            for sock in (client, server):
                sock.settimeout(2)
            client.sendall((f'{method} {path} HTTP/1.1\r\nAuthorization: {auth}\r\n'
                            f'X-Juan-SHA256: {digest}\r\nContent-Length: {len(data)}\r\n'
                            f'{extra}\r\n').encode()+data)
            client.shutdown(socket.SHUT_WR)
            receive.Release(server, ('localhost', 0), None)
            response = http.client.HTTPResponse(client)
            response.begin()
            return response.status, response.read()

    def request(self, path, *, auth=None, upload=None, digest=None):
        if path != receive.PATH:
            self.assertIsNone(auth)
            self.assertIn(path, ['/', '/api/library?view=index'])
            return b'page' if path == '/' else b'{"owner":false,"items":[]}'
        if upload:
            self.uploads += 1
            code, data = self.send('POST', auth, upload.read(), digest)
        else:
            code, data = self.send('GET', auth)
        self.assertEqual(code, 200)
        return data

    def run_publisher(self, request):
        with mock.patch.object(publish, 'request', request):
            return publish.publish(self.archive, self.digest, self.manifest, self.head, self.token)

    def test_auth_and_bounds(self):
        body = self.archive.read_bytes()
        self.assertEqual(self.send('GET', '')[0], 403)
        self.assertEqual(self.send('POST', 'other', body, self.digest)[0], 403)
        self.assertEqual(self.send('GET', self.header, path='/admin')[0], 403)
        self.assertEqual(self.send('POST', self.header, body, 'x')[0], 400)
        self.assertEqual(self.send('POST', self.header, body, sha(b'x'))[0], 422)
        self.assertEqual(self.send('POST', self.header, body, self.digest,
                                   extra='Content-Length: 10\r\n')[0], 400)
        with mock.patch.object(receive, 'LIMIT', 1):
            self.assertEqual(self.send('POST', self.header, body, self.digest)[0], 400)
        self.assertEqual(self.calls, [])

    def test_publish_once_then_no_restart(self):
        for _ in range(2):
            self.assertEqual(self.run_publisher(self.request), 'test')
        self.assertEqual(self.uploads, 1)
        self.assertEqual(self.calls.count('deploy '+self.digest), 1)

    def test_validate_artifact_before_sending(self):
        self.archive.write_bytes(b'mismatched')
        with self.assertRaises(ValueError):
            self.run_publisher(self.request)
        self.assertEqual(self.calls, [])

    def test_failed_activation_fails_workflow(self):
        def stale(path, **kw):
            if kw.get('upload'):
                return b'{}'
            return self.request(path, **kw)
        with self.assertRaisesRegex(RuntimeError, 'not active'):
            self.run_publisher(stale)

    def test_interrupted_response_does_not_repeat_upload(self):
        def interrupted(path, **kw):
            result = self.request(path, **kw)
            if kw.get('upload'):
                raise ConnectionResetError()
            return result
        with mock.patch.object(publish.time, 'sleep'):
            self.assertEqual(self.run_publisher(interrupted), 'test')
        self.assertEqual(self.uploads, 1)

    def test_public_checks_cannot_report_false_success(self):
        for target in ('/', '/api/library?view=index'):
            def broken(path, **kw):
                return b'{}' if path == target else self.request(path, **kw)
            with self.assertRaises(RuntimeError):
                self.run_publisher(broken)

    def test_gate_errors_do_not_leak_raw_output(self):
        with mock.patch.object(receive, 'gate', side_effect=OSError('internal data')):
            code, data = self.send('GET', self.header)
            self.assertEqual(code, 503)
            self.assertEqual(json.loads(data), {'ok': False})


if __name__ == '__main__':
    unittest.main()
