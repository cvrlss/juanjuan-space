"""Existing bookmarks, D1 columns and content references must survive a release."""
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
import sqlite3

root = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from build_bank import build_bank

def read(path):
    return json.loads(path.read_bytes())

class Compatibility(unittest.TestCase):
    def test_latest_only_migration(self):
        migrations=root/'backend/migrations'
        db=sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        db.executescript((migrations/'0001_initial.sql').read_text('utf8'))
        db.execute("INSERT INTO site_owner VALUES(1,'admin','local','mock')")
        db.execute("INSERT INTO site_edits VALUES('q16-0',1,'{}',1)")
        db.execute("UPDATE site_edits SET rev=2,fields=?,updated=2",(json.dumps({'body':'new'}),))
        self.assertEqual(db.execute('SELECT rev FROM site_history').fetchall(),[(1,)])
        before=db.execute('SELECT * FROM site_edits').fetchall()
        for _ in range(2):
            db.executescript((migrations/'0002_latest_only.sql').read_text('utf8'))
        self.assertEqual(db.execute('SELECT * FROM site_edits').fetchall(),before)
        self.assertEqual(db.execute('SELECT * FROM site_owner').fetchall(),[(1,'admin','local','mock')])
        db.execute('UPDATE site_edits SET rev=3')
        self.assertEqual(db.execute('SELECT rev FROM site_edits').fetchall(),[(3,)])
        self.assertEqual(db.execute("SELECT name FROM sqlite_master WHERE name IN ('site_history','keep_edits')").fetchall(),[])

    def test_old_keys_and_field_limits(self):
        new=read(root/'build/catalog.json')
        retired=read(root/'content/interview/retired.json')
        merged=retired['merged']
        retired_keys=['q'+key for key in retired['removed']+sum(merged.values(),[])]
        self.assertEqual(len(set(retired_keys)),len(retired_keys))
        self.assertTrue(set(retired_keys).isdisjoint(new))
        for target in merged:
            self.assertIn('q'+target,new)
        history=set()
        for row in read(root/'tests/legacy.json'):
            for key in row['ids']:
                history.add(key)
                if key in retired_keys:
                    continue
                with self.subTest(key=key):
                    for field,limit in row['fields'].items():
                        self.assertGreaterEqual(new[key][field],limit)
        self.assertEqual(history-set(new),set(retired_keys))

    def test_insert_and_reorder(self):
        with TemporaryDirectory() as tmp:
            base=Path(tmp)
            folder=base/'backend'
            folder.mkdir(parents=True)
            (base/'bank.json').write_text('{"0":"backend/example.md"}','utf8')
            ids=['0-0','0-1','0-2']
            for order in [ids,['0-2','0-9','0-0','0-1']]:
                body=''.join(f'## 题目 {i} <!-- q:{i} -->\n\n答案 {i}\n\n' for i in order)
                (folder/'example.md').write_text('# 测试专题\n\n'+body,'utf8')
                docs,_=build_bank(None,base)
                self.assertEqual([q['id'] for q in docs[0]['qs']],order)
                for q in docs[0]['qs']:
                    self.assertIn(q['id'],q['a'])

    def test_study_layouts(self):
        sheet=read(root/'build/shell.json')
        groups=read(root/'build/groups.json')
        docs=sheet['docs']
        indices=[i for i in range(len(docs)) if i not in (16,18)]
        self.assertEqual(len(indices),26)
        self.assertEqual(sum(len(docs[i]['qs']) for i in indices),220)
        self.assertEqual(groups['q12-7'],'bank-11')
        sources=[]
        for i in indices:
            cards=docs[i]['qs']
            self.assertTrue(cards[0]['section'])
            for n,card in enumerate(cards,1):
                self.assertTrue(card.get('toc',card['t']).startswith(f'{n}. '))
                parts=card.get('parts',[card])
                if card['id']=='12-3':
                    self.assertEqual([p['id'] for p in parts],['12-9','12-3'])
                else:
                    self.assertEqual(card['id'],parts[0]['id'])
                for part in parts:
                    key='q'+part['id']
                    self.assertEqual(groups[key],f'bank-{i}')
                    sources.append(key)
        self.assertEqual(len(sources),244)
        self.assertCountEqual(sources,[key for key in groups if key.startswith('q')
                                      and int(groups[key].split('-')[1]) in indices])

    def test_interview_review_order(self):
        docs=read(root/'build/shell.json')['docs']
        expected={
            15:'15-2 15-8 15-3 15-4 16-22 15-6', 24:'24-0 24-5 24-2 24-6 24-12 24-8 24-10 24-11 24-14',
            22:'22-2 22-3 22-5 22-6 22-11 22-7 22-9 22-10 22-1', 23:'23-0 23-3 23-5 23-2 23-8 23-11',
            17:'17-1 17-0', 21:'21-0 21-9 21-4 21-5 21-7', 26:'26-1 26-3 26-16 26-7 26-8 26-5',
            25:'25-0 25-1 25-4 25-3 25-2', 27:'27-1 27-2 27-3 27-4 27-5 27-6 27-7 27-0 27-9 27-11 27-8 27-10',
        }
        for i,order in expected.items():
            self.assertEqual([q['id'] for q in docs[i]['qs']],order.split())
            for j,q in enumerate(docs[i]['qs'],1):
                self.assertNotIn('parts',q)
                self.assertTrue(q['t'].startswith(f'{j}. '))
        for i,pos,ids in [(8,3,['8-7','8-8']), (12,7,['12-9','12-3']),
                          (14,14,['14-12','14-13']), (14,15,['14-14','14-16']),
                          (16,12,['16-11','16-9'])]:
            self.assertEqual([p['id'] for p in docs[i]['qs'][pos-1]['parts']],ids)
        self.assertEqual([len(docs[i]['qs']) for i in [8,12,14]],[9,7,15])

    def test_redis_cards(self):
        sheet=read(root/'build/shell.json')
        cards=sheet['docs'][18]['qs']
        self.assertEqual(len(cards),16)
        self.assertEqual([i for i,q in enumerate(cards,1) if q.get('section')],[1,4,7,11,12])
        self.assertEqual([q['id'] for q in cards],
                         [f'18-{i}' for i in (5,1,2,3,20,7,9,13,10,11,8,6,14,15,19,0)])
        ids=[part['id'] for q in cards for part in q.get('parts',[q])]
        self.assertCountEqual(ids,[f'18-{i}' for i in range(21)])
        for i,q in enumerate(cards,1):
            self.assertTrue(q.get('toc',q['t']).startswith(f'{i}. '))

    def test_resources(self):
        sheet=read(root/'build/shell.json')
        catalog=read(root/'build/catalog.json')
        groups=read(root/'build/groups.json')
        self.assertEqual(set(catalog),set(groups))
        base=root/'build/out' if (root/'build/out').exists() else root/'backend/public'
        def load(name):
            return read(base/sheet['paths'][name])
        search=load('search')
        self.assertEqual(set(search),{key for key in catalog if not key.startswith('u')})
        for name in set(groups.values()):
            rows=load(name)
            for key,row in rows.items():
                self.assertEqual(groups[key],name)
                self.assertIn(key,search)
                self.assertLessEqual(set(row)-{'heading'},set(catalog[key]))
            if name.startswith('algo-'):
                n=name[5:]
                self.assertTrue(rows['a'+n]['body'].strip() and rows['z'+n]['body'].strip())
                self.assertIn('class ',rows['j'+n]['code'])
        for i,doc in enumerate(sheet['docs']):
            rows=load(f'bank-{i}')
            for card in doc['qs']:
                for q in card.get('parts',[card]):
                    row=rows['q'+q['id']]
                    self.assertTrue(row['body'] and row['heading'])
        for i,unit in enumerate(sheet['cc']['units']):
            rows=load(f'course-{i}')
            for section in unit['sections']:
                key=f"s{i}-{section['uid']}"
                for block in section['blocks']:
                    if 'html' in block:
                        self.assertTrue(rows[key][block['key']].strip())
        review=load('review')
        for q in sheet['cc']['q']:
            self.assertTrue(review['r'+str(q['id'])]['body'].strip())

if __name__=='__main__':
    unittest.main()
