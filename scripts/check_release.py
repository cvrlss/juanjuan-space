"""Verify the Pages ZIP."""
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile


def verify(path):
    with ZipFile(path) as archive:
        names = set(archive.namelist())
        if 'index.html' not in names:
            raise ValueError('缺少根目录 index.html')
        html = archive.read('index.html').decode('utf8')
        if '/*DOCS*/' in html or '/*CODE*/' in html or 'ICON_SRC' in html:
            raise ValueError('这是未构建的源码模板，部署后会白屏。请选择 juanjuan-pages-lazy.zip')
        marker = 'const resources={'
        if marker not in html or "go(firstView)" not in html:
            raise ValueError('与按需加载版的启动代码不匹配')
        assets, _ = json.JSONDecoder().raw_decode(html, html.index(marker) + len(marker) - 1)
        assets.pop('integrity')
        referenced = set(assets.values()) | set(re.findall(r'media/[0-9a-f]{24}\.(?:gif|png|webp)', html))
        if names != referenced | {'index.html'} or len(names) != len(archive.namelist()):
            raise ValueError('发布包文件清单不匹配，请重新构建')
        for name in referenced:
            data = archive.read(name)
            digest = sha256(data).hexdigest()
            if digest[:14] not in name:
                raise ValueError('内容校验不通过 ' + name)
            if name.endswith('.json'):
                json.loads(data)
        print('已核验发布包', len(names), '个文件')

if __name__ == '__main__':
    default = Path(__file__).resolve().parents[1] / 'build' / 'juanjuan-pages-lazy.zip'
    verify(sys.argv[1] if len(sys.argv)>1 else default)
