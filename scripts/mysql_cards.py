"""Group MySQL prompts for study without rewriting the source Markdown or D1 keys."""
import re
from build_bank import plain, Text

# Permanent question IDs (zero-based suffixes), independent of display order.
# All members remain separate, editable sources. The first ID owns study progress.
CARDS = [
    ('索引', '', [2]),
    ('', '', [5]),
    ('', '聚簇索引、非聚簇索引、回表与覆盖索引', [6, 7]),
    ('', '最左前缀原则与联合索引案例', [8, 18, 19]),
    ('', '', [3]),
    ('SQL 优化', '', [0]),
    ('', '', [1]),
    ('事务与日志', 'ACID 四大特性及实现原理', [13, 14]),
    ('', '事务隔离级别与三种并发读问题', [4, 12]),
    ('', 'MVCC 的实现原理', [23]),
    ('', '三大日志的区别与作用', [15, 16]),
    ('数据库架构', '分库分表及水平、垂直拆分', [9, 11]),
    ('', '', [10]),
    ('', '', [17]),
    ('其他高频问题', '', [20]),
    ('', '', [21]),
]


def split_logs(source):
    # Move the last list item to its own entry. A future change to this boundary
    # must fail the build rather than dropping text or guessing another split.
    title = re.sub(r'^\d+[.、]\s*', '', source['t'])
    logs, sep, isolation = title.partition('？')
    assert sep and 'MVCC' in isolation
    body = source['a']
    head, marker, tail = body.partition('<li>隔离性如何保证（MVCC）')
    assert marker and head.count('<li>') == 3 and '<li>' not in tail
    left = head + '</ol></aside>'
    right = '<aside class="color2"><ul>' + marker + tail.replace('</ol>', '</ul>', 1)
    def text(html):
        parser = Text()
        parser.feed(html)
        return ''.join(parser.v)
    assert text(body) == text(left) + text(right)
    return (dict(id=source['id'], t=logs + sep, h=logs + sep, a=left),
            dict(id='16-23', t=isolation, h=isolation, a=right))


def renumber(card, number):
    card['h'] = re.sub(r'^(<span[^>]*>)\d+([.、])', rf'\g<1>{number}\2', card['h'])
    assert plain(card['h']) == re.sub(r'^\d+', str(number), card['t'])
    card['t'] = plain(card['h'])


def organize_mysql(topic, practice):
    sources = {q['id']: q.copy() for q in topic['qs']}
    assert set(sources) == {f'16-{i}' for i in range(23)}
    sources['16-15'], sources['16-23'] = split_logs(sources['16-15'])
    # Keep the published answer and existing study records under their original key.
    ranking = sources.pop('16-22')
    renumber(ranking, len(practice['qs']) + 1)
    practice['qs'].append(ranking)
    cards = []
    for number, (section, label, ids) in enumerate(CARDS, 1):
        parts = [sources.pop(f'16-{i}') for i in ids]
        if label:
            # Preserve every original prompt, only stripping its old auto-number.
            for p in parts:
                p['h'] = re.sub(r'^<span[^>]*>\d+[.、]</span>\s*', '', p['h'])
                assert plain(p['h']) == re.sub(r'^\d+[.、]\s*', '', p['t'])
                p['t'] = plain(p['h'])
            if ids == [4, 12]:
                parts.reverse()  # Define the three read phenomena before the table.
            card = dict(id=f'16-{ids[0]}', t=f'{number}. {label}', parts=parts)
        else:
            card, = parts
            renumber(card, number)
        if section:
            card['section'] = section
        cards.append(card)
    assert not sources and len(cards) == 16
    topic['qs'] = cards
