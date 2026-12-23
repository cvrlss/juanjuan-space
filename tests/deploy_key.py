"""Local checks only. No cloud, SSH, sudo, service restart or real key required."""
import io
import os
from pathlib import Path
import sys
import tarfile
import tempfile
import unittest
from unittest import mock

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root/'server/deploy'))
import gate


def bundle(entries):
    stream = io.BytesIO()
    with tarfile.open(fileobj=stream, mode='w:gz') as out:
        for name, content in entries:
            member = tarfile.TarInfo(name)
            if content is None:
                member.type = tarfile.SYMTYPE
                member.linkname = 'app.mjs'
                out.addfile(member)
                continue
            member.size = len(content)
            out.addfile(member, io.BytesIO(content))
    stream.seek(0)
    return stream


class TestDeploy(unittest.TestCase):
    def test_unpack_real_bundle(self):
        package = root/'build/juanjuan-release.tar.gz'
        if not package.is_file():
            self.skipTest('Run python server/pack.py for full package check')
        with tempfile.TemporaryDirectory() as tmp, package.open('rb') as stream:
            path = Path(tmp)
            self.assertGreater(gate.unpack(stream, path), 2)
            self.assertEqual((path/'app.mjs').read_bytes(), (root/'build/server/app.mjs').read_bytes())
            self.assertTrue((path/'public/index.html').is_file())

    def test_forbidden_files_and_bad_checksums(self):
        for bad in [[('public/data/a.js', None)], [('outside.txt', b'')],
                    [('app.mjs', b'1'), ('app.mjs', b'2')],
                    [('public/data/../private', b'x')], [('site.sqlite', b'')],
                    [('app.mjs', b'1'), ('public/index.html', b'ok'), ('SHA256SUMS', b'bad')]]:
            with self.subTest(bad=bad), tempfile.TemporaryDirectory() as tmp, self.assertRaises(ValueError):
                gate.unpack(bundle(bad), Path(tmp))

    def test_command_restrictions(self):
        # Windows lacks the Linux fcntl and resource modules. No locks are
        # required to reject a command, even when no command was supplied.
        with mock.patch.dict(sys.modules, {'fcntl':mock.Mock(), 'resource':mock.Mock()}), \
                mock.patch.object(os, 'geteuid', return_value=1001, create=True), \
                mock.patch.object(os, 'umask'), mock.patch.object(gate.subprocess, 'run') as command:
            for name in ['', 'shell', 'bash', 'sftp', 'restart other', 'status; id',
                         'deploy', 'verify xyz', 'deploy '+'1'*64+' extra']:
                with mock.patch.dict(os.environ, SSH_ORIGINAL_COMMAND=name):
                    with self.assertRaisesRegex(ValueError, 'only status'):
                        gate.main()
            command.assert_not_called()

    def test_failure_restores_previous_release(self):
        with mock.patch.object(gate, 'LIVE') as live, mock.patch.object(gate, 'switch') as switch, \
                mock.patch.object(gate, 'healthy', return_value=True), \
                mock.patch.object(gate, 'restart', side_effect=[RuntimeError('down'), None]) as restart:
            live.resolve.return_value = Path('previous')
            with self.assertRaisesRegex(RuntimeError, 'restored'):
                gate.activate(Path('new'))
            self.assertEqual(switch.call_args_list, [mock.call(Path('new')), mock.call(Path('previous'))])
            self.assertEqual(restart.call_count, 2)

    def test_no_switch_when_already_down(self):
        with mock.patch.object(gate, 'LIVE'), mock.patch.object(gate, 'switch') as switch, \
                mock.patch.object(gate, 'healthy', return_value=False):
            with self.assertRaisesRegex(ValueError, 'existing backend'):
                gate.activate(Path('new'))
            switch.assert_not_called()

    def test_install_policy(self):
        template = (root/'server/deploy/install.sh').read_text('utf8')
        self.assertIn('restrict,command="/usr/bin/python3 -I ', template)
        allow = next(s for s in template.splitlines() if s.startswith('jjdeploy ALL='))
        self.assertEqual(allow.split('NOPASSWD: ')[1].split(', '), [
            '/usr/bin/systemctl restart '+gate.SERVICE,
            '/usr/bin/mv -Tf '+gate.NEXT.as_posix()+' '+gate.LIVE.as_posix()])


if __name__ == '__main__':
    unittest.main()
